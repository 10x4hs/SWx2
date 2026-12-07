// SWx2 — 반복 일정 (2026-12-07, Plan → 반복): 매주 정한 요일 · 시각에 하는 일.
//   켜 두면 오늘부터 2주 안의 그 요일마다 하루 계획 한 줄을 만들고(ref = 'routine:<id>:<날>'), 매일 00:05 크론 · 반복 화면을 열 때 하루씩 이어 채워요.
//   알림: RoomHub 알람(hub.js focusTick)이 routineTick 을 불러 시각이 된 회차에 푸시 (미리 알림 · 정각). 푸시는 내용 없이 깨우기만 하고,
//         서비스 워커가 POST /plans/routines/take 로 글을 받아 가요 (받아 간 건 seen — 다른 알림을 가로막지 않게).
//   기록: 반복의 계획 줄(끝냄 · 못함)로 이번 주 · 8주 달성률 · 요일별 · 연속을 계산해요 (계산은 src/lib/routines.js).
//   하루만 지우면 routine_skips 에 적어서, 반복을 고쳐 다시 채워도 그날은 비워 둬요 (plans.js DELETE).
import { json, body, fail, uid, now } from "./http.js";
import { kstToday } from "./lib/day.js";
import { addDays } from "./lib/plan-patterns.js";
import { pushUsers } from "./push.js";
import { focusKick } from "./hub.js";
import { HORIZON, fromMask, fillDays, refOf, parseRef, routineStats, dueNotices, noticeText, isFutureUndone, cleanRoutine } from "./lib/routines.js";

const KST = 9 * 3600e3, MAX_PER_USER = 50;
const nowHM = (t = Date.now()) => new Date(t + KST).toISOString().slice(11, 16);
const kstDay = (t) => new Date(t + KST).toISOString().slice(0, 10);
// ref 범위로 찾기 — 'routine:<id>:' 로 시작하는 줄 = [prefix, prefix 끝 ':' 다음 글자) → plans_user_ref 색인을 타요
const range = (prefix) => [prefix, prefix.slice(0, -1) + String.fromCharCode(prefix.charCodeAt(prefix.length - 1) + 1)];
const inList = (n) => Array.from({ length: n }, () => "?").join(",");

const out = (r, stats = null) => ({ id: r.id, text: r.text, days: fromMask(r.days), start: r.start, mins: r.mins, remind: r.remind, active: !!r.active, from_day: r.from_day, created_at: r.created_at, stats });

async function own(env, id, user) {
  const r = await env.DB.prepare("SELECT * FROM routines WHERE id = ?").bind(id).first();
  if (!r) fail(404, "반복을 찾을 수 없어요.");
  if (r.user_id !== user.id) fail(403, "다른 사람의 반복은 고칠 수 없어요.");
  return r;
}

/** 채운 끝 날 뒤로 오늘 + 13일까지 그 요일마다 한 줄 (지운 날 · 이미 있는 날은 건너뛰어요). 돌려주는 값: 새로 넣은 수 */
export async function fillRoutine(env, r, today = kstToday()) {
  if (!r.active) return 0;
  const { results: sk } = await env.DB.prepare("SELECT day FROM routine_skips WHERE routine_id = ?").bind(r.id).all();
  const { days, to } = fillDays({ mask: r.days, from: r.from_day, filledTo: r.filled_to, today, skips: new Set(sk.map((x) => x.day)) });
  if (to === r.filled_to && !days.length) return 0;
  const t = now();
  const stmts = days.map((d) => env.DB.prepare("INSERT OR IGNORE INTO plans (id, user_id, scope, period, text, done, missed, start, mins, sort, created_at, updated_at, ref) VALUES (?, ?, 'day', ?, ?, 0, 0, ?, ?, ?, ?, ?, ?)")
    .bind(uid(), r.user_id, "D:" + d, r.text, r.start, r.mins, t, t, t, refOf(r.id, d)));
  stmts.push(env.DB.prepare("UPDATE routines SET filled_to = ? WHERE id = ?").bind(to, r.id));
  await env.DB.batch(stmts);
  r.filled_to = to;
  return days.length;
}

/** 앞으로 할 회차만 지워요 (끄기 · 고치기 · 지우기) — 끝냄 · 못함 · 지난 시각은 기록으로 남아요 */
async function removeFuture(env, r, today = kstToday(), hm = nowHM()) {
  const [lo, hi] = range(`routine:${r.id}:`);
  const { results } = await env.DB.prepare("SELECT id, period, start, done, missed FROM plans WHERE user_id = ? AND ref >= ? AND ref < ? AND done = 0 AND missed = 0").bind(r.user_id, lo, hi).all();
  const ids = results.filter((p) => isFutureUndone(p, today, hm)).map((p) => p.id), stmts = [];
  for (let i = 0; i < ids.length; i += 50) {
    const part = ids.slice(i, i + 50);
    stmts.push(env.DB.prepare(`DELETE FROM plans WHERE id IN (${inList(part.length)})`).bind(...part), env.DB.prepare(`DELETE FROM routine_pushes WHERE plan_id IN (${inList(part.length)})`).bind(...part));
  }
  if (stmts.length) await env.DB.batch(stmts);
  return ids.length;
}

/** 사람의 반복 계획 줄 → Map(반복 id → [{ day, done, missed }]) */
async function instancesOf(env, userId) {
  const [lo, hi] = range("routine:");
  const { results } = await env.DB.prepare("SELECT ref, done, missed FROM plans WHERE user_id = ? AND ref >= ? AND ref < ?").bind(userId, lo, hi).all();
  const m = new Map();
  for (const p of results) { const r = parseRef(p.ref); if (!r) continue; if (!m.has(r.id)) m.set(r.id, []); m.get(r.id).push({ day: r.day, done: p.done ? 1 : 0, missed: p.missed ? 1 : 0 }); }
  return m;
}
const withStats = (r, inst, today) => out(r, routineStats(inst.get(r.id) || [], { today, mask: r.days }));
const kick = (env, ec) => (ec?.waitUntil ? ec.waitUntil(focusKick(env)) : focusKick(env));

/** 알람 한 번: 오늘 · 내일 반복 회차 가운데 시각이 된 것을 알리고(기록 + 푸시) 다음 알람 시각을 돌려줘요 — hub.js focusTick 이 불러요 */
export async function routineTick(env, t = Date.now()) {
  const [lo, hi] = range("routine:");
  const { results } = await env.DB.prepare("SELECT id, user_id, period, start, text, mins, ref FROM plans WHERE period IN (?, ?) AND ref >= ? AND ref < ? AND done = 0 AND missed = 0 AND scope = 'day' AND start IS NOT NULL")
    .bind("D:" + kstDay(t), "D:" + kstDay(t + 864e5), lo, hi).all();
  if (!results.length) return { next: null, sent: 0 };
  const rids = [...new Set(results.map((p) => parseRef(p.ref)?.id).filter(Boolean))], pids = results.map((p) => p.id);
  const [rs, sentRows] = await env.DB.batch([
    env.DB.prepare(`SELECT id, remind FROM routines WHERE active = 1 AND id IN (${inList(rids.length)})`).bind(...rids),
    env.DB.prepare(`SELECT plan_id, kind FROM routine_pushes WHERE plan_id IN (${inList(pids.length)})`).bind(...pids),
  ]);
  const remind = new Map(rs.results.map((r) => [r.id, r.remind])), sent = new Set(sentRows.results.map((x) => `${x.plan_id}:${x.kind}`));
  const rows = results.filter((p) => remind.has(parseRef(p.ref)?.id)).map((p) => ({ plan_id: p.id, user_id: p.user_id, day: p.period.slice(2), start: p.start, text: p.text, mins: p.mins, remind: remind.get(parseRef(p.ref).id) }));
  const { due, next } = dueNotices(rows, sent, t);
  if (due.length) {
    await env.DB.batch(due.map((d) => { const n = noticeText(d); return env.DB.prepare("INSERT OR IGNORE INTO routine_pushes (plan_id, kind, user_id, title, body, url, sent_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(d.plan_id, d.kind, d.user_id, n.title, n.body, `/#/calendar/${d.day}`, t); }));
    await pushUsers(env, null, [...new Set(due.map((d) => d.user_id))], { room: "routine" });
  }
  return { next, sent: due.length };
}

/** 매일 00:05 크론: 켜진 반복을 하루씩 이어 채우고, 이틀 지난 알림 기록을 지워요 */
export async function routinesDaily(env, today = kstToday()) {
  const { results } = await env.DB.prepare("SELECT * FROM routines WHERE active = 1 AND (filled_to IS NULL OR filled_to < ?)").bind(addDays(today, HORIZON - 1)).all();
  let added = 0;
  for (const r of results) added += await fillRoutine(env, r, today);
  await env.DB.prepare("DELETE FROM routine_pushes WHERE sent_at < ?").bind(now() - 2 * 864e5).run();
  if (added) await focusKick(env);
  return { routines: results.length, added };
}

export function registerRoutines(on) {
  // 목록 + 기록 (열 때 덜 채운 반복은 이어 채워요 — 크론이 빠져도 2주가 늘 차 있게)
  on("GET", "/plans/routines", async ({ env, ec, user }) => {
    const today = kstToday(), end = addDays(today, HORIZON - 1);
    const { results } = await env.DB.prepare("SELECT * FROM routines WHERE user_id = ? ORDER BY active DESC, start, created_at").bind(user.id).all();
    let added = 0;
    for (const r of results) if (r.active && (!r.filled_to || r.filled_to < end)) added += await fillRoutine(env, r, today);
    if (added) kick(env, ec);
    const inst = await instancesOf(env, user.id);
    return json({ routines: results.map((r) => withStats(r, inst, today)), today });
  });

  // 만들기: { text, days, start, mins, remind } 또는 { from_plan, remind? } (시간표 계획 하나로 — 그 계획이 첫 회가 돼요)
  on("POST", "/plans/routines", async ({ req, env, ec, user }) => {
    const b = await body(req), today = kstToday();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM routines WHERE user_id = ?").bind(user.id).first();
    if ((n?.n || 0) >= MAX_PER_USER) fail(400, `반복은 ${MAX_PER_USER}개까지 만들 수 있어요.`);
    let v, fromDay = today, plan = null;
    if (b.from_plan !== undefined) {
      plan = await env.DB.prepare("SELECT * FROM plans WHERE id = ?").bind(String(b.from_plan)).first();
      if (!plan || plan.user_id !== user.id) fail(404, "계획을 찾을 수 없어요.");
      if (plan.scope !== "day" || !plan.start) fail(400, "시각이 있는 하루 계획만 반복으로 만들 수 있어요.");
      if (parseRef(plan.ref)) fail(409, "이미 반복이에요.");
      fromDay = plan.period.slice(2);
      const c = cleanRoutine({ text: plan.text, days: [new Date(fromDay + "T00:00:00Z").getUTCDay()], start: plan.start, mins: plan.mins || 30, remind: b.remind ?? 0 });
      if (!c.ok) fail(400, c.error);
      v = c.value;
    } else {
      const c = cleanRoutine(b);
      if (!c.ok) fail(400, c.error);
      v = c.value;
    }
    const t = now(), r = { id: uid(), user_id: user.id, text: v.text, days: v.mask, start: v.start, mins: v.mins, remind: v.remind, active: 1, from_day: fromDay < today ? fromDay : today, filled_to: null, created_at: t, updated_at: t };
    const stmts = [env.DB.prepare("INSERT INTO routines (id, user_id, text, days, start, mins, remind, active, from_day, filled_to, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, NULL, ?, ?)")
      .bind(r.id, r.user_id, r.text, r.days, r.start, r.mins, r.remind, r.from_day, t, t)];
    if (plan) stmts.push(env.DB.prepare("UPDATE plans SET ref = ?, updated_at = ? WHERE id = ?").bind(refOf(r.id, fromDay), t, plan.id));
    await env.DB.batch(stmts);
    await fillRoutine(env, r, today);
    kick(env, ec);
    return json({ routine: withStats(r, await instancesOf(env, user.id), today) }, 201);
  });

  // 알림 글 받아 가기 (서비스 워커) — 한 시간 안에 보낸 것 가운데 아직 안 받아 간 것
  on("POST", "/plans/routines/take", async ({ env, user }) => {
    const t = now();
    const { results } = await env.DB.prepare("SELECT plan_id, kind, title, body, url FROM routine_pushes WHERE user_id = ? AND seen_at IS NULL AND sent_at > ? ORDER BY sent_at LIMIT 5").bind(user.id, t - 3600e3).all();
    if (results.length) await env.DB.batch(results.map((x) => env.DB.prepare("UPDATE routine_pushes SET seen_at = ? WHERE plan_id = ? AND kind = ?").bind(t, x.plan_id, x.kind)));
    return json({ notices: results.map((x) => ({ tag: `routine-${x.plan_id}-${x.kind}`, title: x.title, body: x.body, url: x.url })) });
  });

  // 로컬 검사용: 정한 시각으로 알람 한 번 (배포본에서는 막혀요)
  on("POST", "/plans/routines/run", async ({ env, q }) => {
    if (env.PASSWORDLESS !== "1") fail(404, "없는 주소예요.");
    return json(await routineTick(env, Number(q.get("now")) || Date.now()));
  });

  // 고치기: { text?, days?, start?, mins?, remind?, active? } — 이름 · 요일 · 시각 · 길이가 바뀌면 앞날 회차를 새로 채워요
  on("PATCH", "/plans/routines/:id", async ({ req, env, ec, user, params }) => {
    const r = await own(env, params.id, user), b = await body(req), today = kstToday();
    const c = cleanRoutine(b, { partial: true });
    if (!c.ok) fail(400, c.error);
    const v = c.value, active = b.active === undefined ? !!r.active : !!b.active;
    const next = { ...r, text: v.text ?? r.text, days: v.mask ?? r.days, start: v.start ?? r.start, mins: v.mins ?? r.mins, remind: v.remind ?? r.remind, active: active ? 1 : 0, updated_at: now() };
    const reshaped = next.text !== r.text || next.days !== r.days || next.start !== r.start || next.mins !== r.mins;
    if (!active || reshaped) await removeFuture(env, r, today);
    if (active && (reshaped || !r.active)) { next.filled_to = null; if (!r.active) next.from_day = today; }
    await env.DB.prepare("UPDATE routines SET text = ?, days = ?, start = ?, mins = ?, remind = ?, active = ?, from_day = ?, filled_to = ?, updated_at = ? WHERE id = ?")
      .bind(next.text, next.days, next.start, next.mins, next.remind, next.active, next.from_day, next.filled_to, next.updated_at, r.id).run();
    if (active) await fillRoutine(env, next, today);
    kick(env, ec);
    return json({ routine: withStats(next, await instancesOf(env, user.id), today) });
  });

  // 지우기: 앞날 회차는 빼고, 지난 기록(끝냄 · 못함)은 하루 계획에 그대로 남아요
  on("DELETE", "/plans/routines/:id", async ({ env, ec, user, params }) => {
    const r = await own(env, params.id, user);
    const removed = await removeFuture(env, r);
    await env.DB.prepare("DELETE FROM routines WHERE id = ?").bind(r.id).run();
    kick(env, ec);
    return json({ ok: true, removed });
  });
}

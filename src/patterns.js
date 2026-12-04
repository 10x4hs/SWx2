// SWx2 — 계획 패턴 불러오기 (2026-12-04): 'AI로 짜기'가 지난 기록에서 뽑은 패턴을 근거로 계획을 짜게 해요.
//   planPatterns(env, user, { today, time, query, scope, next }) → { days, text, lines, drafts, week, nextWeek, goals, why, usual, similar, vecs } | null (기록이 3일 미만이면 null)
//     week · nextWeek 이번 주 남은 날 · 다음 주의 요일별 초안 { title, say, days: [{ day, items }] } · goals 아직 손 안 댄 이번 주 · 이번 달 목표 (2026-12-04)
//     items[].was: 실제 집중(타이머)에 맞춰 길이를 바꿨으면 원래 길이
//     text   프롬프트에 넣을 사실 요약 · lines 화면에 보여 줄 줄들 (요일 줄까지)
//     drafts 서버가 패턴으로 직접 만든 오늘 · 내일 초안 [{ day, items, say }] — AI 는 이걸 요청에 맞게 고치기만 해요 (작은 모델로 내려가도 내 습관대로).
//            조건 없는 요청('평소대로 오늘 계획 짜 줘')은 AI 없이 이 초안과 say(설명)를 그대로 답해요 (brain.js)
//     why    (그날) → (항목 이름) → 근거 | null — 제안 항목의 근거를 AI 가 아니라 기록에서 붙여요
//   GET /api/plans/patterns?day=YYYY-MM-DD&time=HH:MM[&q=요청] — 같은 패턴 · 초안을 화면(계획 AI 첫 화면)에서 보여 줘요
// 자료는 내 하루 계획(plans, scope day)과 그 자정 사본(day_records 의 plans 칸)뿐이에요 — 일기 · 노트 · 실행 기록 글은 읽지 않아요.
//   자정 사본을 같이 보는 까닭: '오늘로 가져오기'(POST /plans/carry)는 못 끝낸 줄을 통째로 다음 날로 옮겨서, 지금 계획표만 보면 가장 많이 미룬 일이 지난 날에서 사라져요 (mergeHistory).
// 계산은 src/lib/plan-patterns.js (검사: scripts/plan-patterns.test.mjs).
// 벡터: 계획 이름(정리한 key)마다 하나를 plan_vecs 에 둬요. 임베딩은 Workers AI(bge-m3)만 — 바깥 회사로 나가지 않아요.
//   · 요청 한 번에 새 이름은 많아야 16개만 만들어요 (임베딩 한 번 · 자주 · 최근에 한 일부터). 못 만들어도 패턴(횟수 · 시각 · 완료율)은 그대로 나와요
//   · 무료 요금제 한도를 지켜요: D1 질의 3번 (기록 + 자정 사본 묶음 · 벡터 읽기 묶음 · 새 벡터 쓰기 묶음), CPU 는 몇 ms (기록 3,000줄 · 벡터 150개까지)
//   · 문턱(MERGE_COS · SIM_MIN)과 평균 벡터는 진짜 bge-m3 로 재서 골랐어요 — lib/plan-patterns.js 머리말 · scripts/plan-vecs.fixture.json
import { json, DAY_RE } from "./http.js";
import { kstToday } from "./lib/day.js";
import { embed } from "./rag.js";
import { actParts, collectActs, aliasMap, mergeHistory, buildProfile, profileText, draftDay, draftSay, draftWeek, draftSayWeek, goalNeeds, weekDays, isoWeekKey, explain, center, quantize, toB64, fromB64, nearest, lexNearest, queryCore, addDays, toMin, VEC_MODEL, MERGE_COS, SIM_MIN } from "./lib/plan-patterns.js";

const WINDOW_DAYS = 180, MAX_ROWS = 3000, MAX_KEYS = 150, NEW_PER_CALL = 16, IN_SIZE = 90, GOAL_COS = 0.4; // GOAL_COS: 목표 글 ↔ 내 일 이름 (요청 문턱 0.30 보다 엄하게 — 엉뚱한 일을 했다고 목표를 건너뛰지 않게)
const inList = (n) => Array.from({ length: n }, () => "?").join(",");
// 검사용 가짜 AI(AI_MOCK)의 벡터는 글자 조각 해시라 공통 방향이 없어요 → 평균을 빼지 않고, 진짜 벡터와 섞이지 않게 꼬리표도 따로
const kindOf = (env) => (env.__AI_MOCK ? { model: "mock", prep: (v) => (v?.length ? quantize(v) : null) } : { model: VEC_MODEL, prep: center });

async function loadVecs(env, userId, keys) {
  const { model } = kindOf(env);
  const stmts = [];
  for (let i = 0; i < keys.length; i += IN_SIZE) {
    const part = keys.slice(i, i + IN_SIZE);
    stmts.push(env.DB.prepare(`SELECT key, vec, canon FROM plan_vecs WHERE user_id = ? AND model = ? AND key IN (${inList(part.length)})`).bind(userId, model, ...part));
  }
  const out = new Map();
  if (!stmts.length) return out;
  for (const r of await env.DB.batch(stmts)) for (const row of r.results || []) { const vec = fromB64(row.vec); if (vec) out.set(row.key, { vec, canon: row.canon || null }); }
  return out;
}

/**
 * 벡터가 없는 이름을 만들어 저장하고 (대표 표기도 정해요) have 에 덧붙여요. 돌려주는 값: 새로 만든 개수.
 * solo: 목표 글처럼 내 일 이름이 아닌 key — 대표 표기도 되지 않고 다른 이름에 묶이지도 않아요 (목표가 닫힌 뒤에도 일 이름이 목표에 묶여 남지 않게)
 */
async function fillVecs(env, userId, missing, have, solo = new Set()) {
  const part = missing.slice(0, NEW_PER_CALL);
  if (!part.length || !env.AI) return 0;
  const { model, prep } = kindOf(env), data = await embed(env, part);
  const canon = [...have].filter(([k, v]) => !v.canon && !solo.has(k)).map(([key, v]) => ({ key, vec: v.vec }));
  const items = part.map((key, i) => ({ key, vec: prep(data[i]) })).filter((it) => it.vec);
  const alias = aliasMap(items.filter((it) => !solo.has(it.key)), MERGE_COS, canon), at = Date.now();
  const stmts = items.map((it) => env.DB.prepare("INSERT OR REPLACE INTO plan_vecs (user_id, key, vec, canon, model, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(userId, it.key, toB64(it.vec), alias.get(it.key) || null, model, at));
  if (stmts.length) await env.DB.batch(stmts);
  for (const it of items) have.set(it.key, { vec: it.vec, canon: alias.get(it.key) || null });
  return items.length;
}

export async function planPatterns(env, user, { today = kstToday(), time = "", query = "", scope = "day", next = false } = {}) {
  const tomorrow = addDays(today, 1), thisWeek = weekDays(today), nextWeek = next ? weekDays(today, true) : [], last = nextWeek.at(-1) || thisWeek.at(-1);
  // 한 번에: 지난 180일 ~ 초안을 만들 마지막 날까지의 하루 계획 · 지난 날의 자정 사본 · 열린 이번 주 · 이번 달 목표 · 계획마다 실제 집중(타이머) 분
  const from = addDays(today, -WINDOW_DAYS);
  const [live, snap, goalRes, focusRes] = await env.DB.batch([
    env.DB.prepare("SELECT id, period, text, start, mins, done FROM plans WHERE user_id = ? AND scope = 'day' AND period >= ? AND period <= ? ORDER BY period DESC LIMIT ?").bind(user.id, "D:" + from, "D:" + (last > tomorrow ? last : tomorrow), MAX_ROWS),
    env.DB.prepare("SELECT day, json_extract(data, '$.plans') AS plans FROM day_records WHERE user_id = ? AND day >= ? AND day < ? ORDER BY day DESC LIMIT ?").bind(user.id, from, today, WINDOW_DAYS + 1),
    env.DB.prepare("SELECT id, scope, period, text FROM plans WHERE user_id = ? AND done = 0 AND ((scope = 'week' AND period IN (?, ?)) OR (scope = 'month' AND period = ?)) ORDER BY scope DESC, sort, created_at LIMIT 16").bind(user.id, isoWeekKey(today), isoWeekKey(addDays(today, 7)), "M:" + today.slice(0, 7)),
    env.DB.prepare("SELECT plan_id, SUM(mins) AS m FROM logs WHERE user_id = ? AND kind = 'focus' AND plan_id IS NOT NULL AND day >= ? GROUP BY plan_id").bind(user.id, from),
  ]);
  const focus = new Map((focusRes.results || []).map((r) => [r.plan_id, r.m]));
  const snaps = (snap.results || []).map((r) => { try { return { day: r.day, plans: JSON.parse(r.plans || "null") }; } catch { return null; } });
  const rows = mergeHistory((live.results || []).map((r) => ({ day: r.period.slice(2), text: r.text, start: r.start, mins: r.mins, done: r.done, focus: focus.get(r.id) || null })), snaps, today);
  const allGoals = (goalRes.results || []).filter((g) => g.text), wkNow = isoWeekKey(today);
  const goals = allGoals.filter((g) => g.scope === "month" || g.period === wkNow), nextGoals = next ? allGoals.filter((g) => g.scope === "week" && g.period !== wkNow) : [];
  const actKeys = collectActs(rows, { today }).slice(0, MAX_KEYS).map((a) => a.key), actSet = new Set(actKeys);
  const goalKeys = [...goals, ...nextGoals].map((g) => actParts(g.text).key).filter(Boolean), solo = new Set(goalKeys.filter((k) => !actSet.has(k)));
  const keys = [...new Set([...actKeys, ...goalKeys])];
  if (!keys.length) return null;

  // 벡터: 있으면 읽고, 없는 이름은 조금씩 만들어요 (목표 글도 같은 표에). 여기서 틀어져도 패턴은 계속 만들어요
  let have = new Map(), made = 0;
  try {
    have = await loadVecs(env, user.id, keys);
    made = await fillVecs(env, user.id, [...goalKeys.filter((k) => !have.has(k)), ...keys.filter((k) => !have.has(k) && !goalKeys.includes(k))], have, solo);
  } catch (e) { console.warn("plan patterns: vectors skipped —", e?.message || e); }
  const alias = new Map([...have].filter(([k, v]) => v.canon && !solo.has(k) && !solo.has(v.canon)).map(([key, v]) => [key, v.canon]));

  const targets = [...new Set([today, tomorrow, ...thisWeek, ...nextWeek])];
  const p = buildProfile(rows, { today, targets, alias, all: true });
  if (p.span.days < 3) return null;
  const items = p.all.map((a) => ({ ...a, vec: have.get(a.key)?.vec || null }));

  // 이번 요청과 비슷한 지난 일: 군말을 뺀 주제를 임베딩해 내 이름들과 비교 (주제가 없으면 찾지 않아요)
  const core = queryCore(query);
  let similar = [];
  if (core) {
    try { if (env.AI && items.some((it) => it.vec)) similar = nearest(kindOf(env).prep((await embed(env, [core]))[0]), items, 5, SIM_MIN); } catch (e) { console.warn("plan patterns: query embedding skipped —", e?.message || e); }
    if (!similar.length) similar = lexNearest(core, items);
  }

  // 목표 ↔ 내 일: 목표 글 벡터와 가까운 이름 + 이름이 목표 글에 통째로 들어 있거나 그 반대인 것 ("스모크 러닝 매일" ⊃ "스모크 러닝").
  //   낱말 하나만 겹치는 건 안 쳐요 — "영어 회화" 목표를 "영어 단어"로 채웠다고 보지 않게
  const links = new Map([...goals, ...nextGoals].map((g) => {
    const gk = actParts(g.text).key, gv = have.get(gk)?.vec, near = gv ? nearest(gv, items, 3, GOAL_COS).map((h) => h.item.key) : [];
    const lex = gk.length >= 2 ? items.filter((it) => it.key.length >= 2 && (it.key.includes(gk) || gk.includes(it.key))).slice(0, 3).map((it) => it.key) : [];
    return [g.id, [...new Set([...near, ...lex])]];
  }));
  const needs = goalNeeds(p, goals, { rows, alias, today, links });
  // 다음 주 초안: 다음 주 목표 + (다음 주가 아직 이번 달이면) 이번 달 목표 — 이번 주 목표는 이번 주 일이라 넣지 않아요
  const nextMon = nextWeek[0] || null;
  const needsNext = nextMon ? [...goalNeeds(p, nextGoals, { rows, alias, today: nextMon, links, weekLabel: "다음 주" }), ...(nextMon.slice(0, 7) === today.slice(0, 7) ? needs.filter((n) => n.scope === "month") : [])].slice(0, 3) : [];

  // 초안: 오늘(지금 뒤) · 내일 · 이번 주 남은 날 · (요청하면) 다음 주 — 이미 있는 계획은 빼고 그 시간을 피해요
  const takenOf = (day) => rows.filter((r) => r.day === day).map((r) => { const k = actParts(r.text).key; return { key: alias.get(k) || k, start: toMin(r.start), mins: r.mins }; });
  const nowMin = toMin(time), out = (d) => ({ day: d.day, items: d.items.map((x) => ({ text: x.label, start: x.start, mins: x.mins, why: x.why, kind: x.kind, ...(x.was ? { was: x.was } : {}) })) });
  // 오늘 · 내일 초안은 저마다 따로 고르는 안이라, 둘 다 밀린 일과 가장 급한 목표 하나를 넣어요 (주간 초안은 날마다 나눠요)
  const dayDrafts = scope === "month" ? [] : [today, tomorrow].map((day) => ({ day, items: draftDay(p, { day, nowMin: day === today ? nowMin : null, taken: takenOf(day), extra: needs.slice(0, 1) }) }))
    .filter((d) => d.items.length).map((d) => ({ ...out(d), say: draftSay(p, d.items, { day: d.day, today }) }));
  const week = (days, isNext) => { const gs = isNext ? needsNext : needs, w = draftWeek(p, { days, today, nowMin, goals: gs, takenOf }); return w.length ? { title: isNext ? "다음 주" : "이번 주", say: draftSayWeek(p, w, { today, next: isNext, goals: gs, days }), days: w.map(out) } : null; };

  const text = profileText(p, { similar, scope, max: 900, weekdayLines: !dayDrafts.length, fit: false, goals: needs });
  const lines = profileText(p, { similar, scope, max: 1500, goals: needs }).split("\n").slice(1).map((l) => l.replace(/^· /, ""));
  return {
    days: p.span.days, text, lines, drafts: dayDrafts, week: scope === "month" ? null : week(thisWeek, false), nextWeek: nextWeek.length ? week(nextWeek, true) : null,
    goals: needs.map((g) => ({ text: g.text, scope: g.scope, label: g.label })), usual: p.load.done >= 30 ? Math.round(p.load.done / 10) * 10 : null, similar: similar.map((s) => s.item.label), // usual: 평소 하루에 끝내는 양(분)
    why: (day) => explain(p, { day, similar, goals: nextMon && day >= nextMon ? needsNext : needs }), vecs: { have: have.size, made, of: keys.length },
  };
}

export function registerPatterns(on) {
  on("GET", "/plans/patterns", async ({ env, q, user }) => {
    const day = DAY_RE.test(q.get("day") || "") ? q.get("day") : kstToday(), time = /^\d{2}:\d{2}$/.test(q.get("time") || "") ? q.get("time") : "";
    const r = await planPatterns(env, user, { today: day, time, query: (q.get("q") || "").slice(0, 300), next: q.get("next") === "1" });
    return json(r ? { days: r.days, lines: r.lines, drafts: r.drafts, week: r.week, nextWeek: r.nextWeek, goals: r.goals, usual: r.usual, similar: r.similar, vecs: r.vecs }
      : { days: 0, lines: [], drafts: [], week: null, nextWeek: null, goals: [], usual: null, similar: [], vecs: null });
  });
}

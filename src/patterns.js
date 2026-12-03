// SWx2 — 계획 패턴 불러오기 (2026-12-04): 'AI로 짜기'가 지난 기록에서 뽑은 패턴을 근거로 계획을 짜게 해요.
//   planPatterns(env, user, { today, time, query, scope }) → { days, text, lines, drafts, why, usual, similar, vecs } | null (기록이 3일 미만이면 null)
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
import { actParts, collectActs, aliasMap, mergeHistory, buildProfile, profileText, draftDay, draftSay, explain, center, quantize, toB64, fromB64, nearest, lexNearest, queryCore, addDays, toMin, VEC_MODEL, MERGE_COS, SIM_MIN } from "./lib/plan-patterns.js";

const WINDOW_DAYS = 180, MAX_ROWS = 3000, MAX_KEYS = 150, NEW_PER_CALL = 16, IN_SIZE = 90;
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

/** 벡터가 없는 이름을 만들어 저장하고 (대표 표기도 정해요) have 에 덧붙여요. 돌려주는 값: 새로 만든 개수 */
async function fillVecs(env, userId, missing, have) {
  const part = missing.slice(0, NEW_PER_CALL);
  if (!part.length || !env.AI) return 0;
  const { model, prep } = kindOf(env), data = await embed(env, part);
  const canon = [...have].filter(([, v]) => !v.canon).map(([key, v]) => ({ key, vec: v.vec }));
  const items = part.map((key, i) => ({ key, vec: prep(data[i]) })).filter((it) => it.vec);
  const alias = aliasMap(items, MERGE_COS, canon), at = Date.now();
  const stmts = items.map((it) => env.DB.prepare("INSERT OR REPLACE INTO plan_vecs (user_id, key, vec, canon, model, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(userId, it.key, toB64(it.vec), alias.get(it.key) || null, model, at));
  if (stmts.length) await env.DB.batch(stmts);
  for (const it of items) have.set(it.key, { vec: it.vec, canon: alias.get(it.key) || null });
  return items.length;
}

export async function planPatterns(env, user, { today = kstToday(), time = "", query = "", scope = "day" } = {}) {
  const tomorrow = addDays(today, 1);
  // 지난 180일 + 오늘 · 내일 (이미 있는 계획은 초안에서 빼고 그 시간을 피해요) + 지난 날의 자정 사본 — 묶음 한 번
  const from = addDays(today, -WINDOW_DAYS);
  const [live, snap] = await env.DB.batch([
    env.DB.prepare("SELECT period, text, start, mins, done FROM plans WHERE user_id = ? AND scope = 'day' AND period >= ? AND period <= ? ORDER BY period DESC LIMIT ?").bind(user.id, "D:" + from, "D:" + tomorrow, MAX_ROWS),
    env.DB.prepare("SELECT day, json_extract(data, '$.plans') AS plans FROM day_records WHERE user_id = ? AND day >= ? AND day < ? ORDER BY day DESC LIMIT ?").bind(user.id, from, today, WINDOW_DAYS + 1),
  ]);
  const snaps = (snap.results || []).map((r) => { try { return { day: r.day, plans: JSON.parse(r.plans || "null") }; } catch { return null; } });
  const rows = mergeHistory((live.results || []).map((r) => ({ day: r.period.slice(2), text: r.text, start: r.start, mins: r.mins, done: r.done })), snaps, today);
  const keys = collectActs(rows, { today }).slice(0, MAX_KEYS).map((a) => a.key);
  if (!keys.length) return null;

  // 벡터: 있으면 읽고, 없는 이름은 조금씩 만들어요. 여기서 틀어져도 패턴은 계속 만들어요
  let have = new Map(), made = 0;
  try {
    have = await loadVecs(env, user.id, keys);
    made = await fillVecs(env, user.id, keys.filter((k) => !have.has(k)), have);
  } catch (e) { console.warn("plan patterns: vectors skipped —", e?.message || e); }
  const alias = new Map([...have].filter(([, v]) => v.canon).map(([key, v]) => [key, v.canon]));

  const p = buildProfile(rows, { today, targets: [today, tomorrow], alias, all: true });
  if (p.span.days < 3) return null;

  // 이번 요청과 비슷한 지난 일: 군말을 뺀 주제를 임베딩해 내 이름들과 비교 (주제가 없으면 찾지 않아요)
  const core = queryCore(query);
  let similar = [];
  if (core) {
    const items = p.all.map((a) => ({ ...a, vec: have.get(a.key)?.vec || null }));
    try { if (env.AI && items.some((it) => it.vec)) similar = nearest(kindOf(env).prep((await embed(env, [core]))[0]), items, 5, SIM_MIN); } catch (e) { console.warn("plan patterns: query embedding skipped —", e?.message || e); }
    if (!similar.length) similar = lexNearest(core, items);
  }

  // 초안: 오늘(지금 뒤) · 내일. 하루 계획을 짤 때만
  const taken = (day) => rows.filter((r) => r.day === day).map((r) => { const k = actParts(r.text).key; return { key: alias.get(k) || k, start: toMin(r.start), mins: r.mins }; });
  const drafts = scope !== "day" ? [] : [{ day: today, items: draftDay(p, { day: today, nowMin: toMin(time), taken: taken(today) }) }, { day: tomorrow, items: draftDay(p, { day: tomorrow, taken: taken(tomorrow) }) }].filter((d) => d.items.length);
  const out = (d) => ({ day: d.day, say: draftSay(p, d.items, { day: d.day, today }), items: d.items.map((x) => ({ text: x.label, start: x.start, mins: x.mins, why: x.why, kind: x.kind })) });

  const text = profileText(p, { similar, scope, max: 900, weekdayLines: !drafts.length, fit: false });
  const lines = profileText(p, { similar, scope, max: 1500 }).split("\n").slice(1).map((l) => l.replace(/^· /, ""));
  return {
    days: p.span.days, text, lines, drafts: drafts.map(out), usual: p.load.done >= 30 ? Math.round(p.load.done / 10) * 10 : null, similar: similar.map((s) => s.item.label), // usual: 평소 하루에 끝내는 양(분)
    why: (day) => explain(p, { day, similar }), vecs: { have: have.size, made, of: keys.length },
  };
}

export function registerPatterns(on) {
  on("GET", "/plans/patterns", async ({ env, q, user }) => {
    const day = DAY_RE.test(q.get("day") || "") ? q.get("day") : kstToday(), time = /^\d{2}:\d{2}$/.test(q.get("time") || "") ? q.get("time") : "";
    const r = await planPatterns(env, user, { today: day, time, query: (q.get("q") || "").slice(0, 300) });
    return json(r ? { days: r.days, lines: r.lines, drafts: r.drafts, usual: r.usual, similar: r.similar, vecs: r.vecs } : { days: 0, lines: [], drafts: [], usual: null, similar: [], vecs: null });
  });
}

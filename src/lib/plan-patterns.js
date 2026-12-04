// SWx2 — 계획 패턴 (2026-12-04, 'AI로 짜기' 고도화): 지난 하루 계획에서 '내가 보통 어떻게 하는지'를 뽑아요.
//   I/O 없음 — DB · AI 는 src/patterns.js 가 맡고, 여기는 Node 검사(scripts/plan-patterns.test.mjs)로 확인해요.
//   자료: 하루 계획 줄 { day "YYYY-MM-DD", text, start "HH:MM"|null, mins|null, done 0/1 }. 오늘 전날까지만 '지난 기록'이에요.
//   1) actParts      이름 정리 — "수학 문제집 3단원" · "수학 문제집 4단원" → 같은 일 "수학 문제집"
//   2) collectActs   이름별 횟수 (최근 것에 더 무게: 28일마다 절반) · aliasMap 벡터가 아주 비슷한 다른 표기를 한 습관으로
//   3) buildProfile  자주 하는 일 · 그 요일마다 하던 일 · 시간대별 완료율 · 하루 양 · 하루 리듬 · 밀리는 일 · 최근 7일
//   4) profileText   프롬프트에 넣을 짧은 한국어 요약 (Groq 무료 한도가 분당 8천 토큰쯤이라 짧게)
//   벡터: bge-m3 1024차원에서 '계획 이름들의 공통 방향'(plan-mean.js)을 빼고 부호 있는 1바이트로 줄여 base64 로 D1 에 둬요 (1,368자).
//         사람마다 많아야 150개라 그 사람 것만 읽어 Worker 안에서 전부 비교해요 (0.6µs × 150) — Vectorize 무료 한도를 쓰지 않아요.
//   문턱은 진짜 bge-m3 로 재서 골랐어요 (2026-12-04 · 처음 보는 이름 102개 · 같은 뜻 65쌍 · 다른 일 5,086쌍 · 요청 14개):
//     · 평균을 빼기 전: 다른 일끼리도 0.50 (p50) · 같은 뜻 0.82 → 안 갈라져요. 뺀 뒤: 다른 일 -0.01 (p99 0.47) · 같은 뜻 0.60
//     · 같은 뜻 묶기 MERGE_COS 0.75: 같은 뜻 20/65 쌍을 묶고 잘못 묶은 건 '저녁 ↔ 저녁 식사' 하나 (다음으로 헷갈리는 '코딩 연습 ↔ 코딩 테스트' 0.70 은 안 묶여요)
//     · 비슷한 지난 일 SIM_MIN 0.30 (군말 뺀 요청 · 위 5개): 주제 있는 요청 10개 중 9개에서 맞는 일을 찾고, 맞는 것 28 · 엉뚱한 것 6
import { MEAN_B64, MEAN_SCALE } from "./plan-mean.js";

export const VEC_MODEL = "bge-m3/c1"; // 모델 / 평균 벡터 판 — 바뀌면 저장된 벡터를 다시 만들어요
export const MERGE_COS = 0.75, SIM_MIN = 0.3;

const DAY = 864e5, HALF_LIFE = 28;
const pad = (n) => String(n).padStart(2, "0");
const ms = (day) => Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10));
export const addDays = (day, n) => new Date(ms(day) + n * DAY).toISOString().slice(0, 10);
export const dowOf = (day) => new Date(ms(day)).getUTCDay(); // 0 = 일
const ageOf = (day, today) => Math.round((ms(today) - ms(day)) / DAY);
export const toMin = (s) => (/^\d{2}:\d{2}/.test(s || "") ? +s.slice(0, 2) * 60 + +s.slice(3, 5) : null);
const toHM = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(Math.round(m) % 60)}`;
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const snap = (x, step) => Math.round(x / step) * step;
const snapHM = (x) => Math.min(1430, snap(x, 10)); // 시각은 10분 단위 · 23:55 가 24:00(=00:00)으로 넘어가지 않게
export const DOW_KO = "일월화수목금토";
export const hm = (mins) => { const m = Math.round(mins), h = Math.floor(m / 60); return h ? (m % 60 ? `${h}시간 ${m % 60}분` : `${h}시간`) : `${m}분`; };

// ---------- 1) 이름 정리 ----------
const STRIP = [
  /\b(?:day|ch|chapter|unit|lesson|part|ep|week|vol|no)\.?\s*\d+\b/gi,                 // Day 12 · ch.3
  /(?:^|[\s(])(?:pp?|#)\.?\s*\d+(?:\s*[-~–]\s*\d+)?/gi,                                 // p.30~45 · #3
  // 단위가 붙은 숫자: 3단원 · 5km · 2시간. 영문자 · 숫자 바로 뒤의 숫자는 이름의 일부라 건드리지 않아요 (CS50 · B2B · mp3)
  /(?<![a-z\d])\d+(?:[.:]\d+)?\s*(?:(?:단원|강|회차|회|장|쪽|페이지|번째|번|주차|일차|차|개|문제|세트|권|편|시간|분|시)(?![가-힣])|(?:km|kg|min|set|k|m|h|p)(?![a-z]))/gi,
  // 띄어 쓴 숫자: "영어 단어 12" · "10:30" · "2-3". 글자에 붙은 숫자는 그대로 (3D · 수학1 · 5월)
  /(?<![a-z\d가-힣])\d+(?:[.:]\d+)?(?![a-z\d가-힣])/gi,
  /[^\p{L}\p{N}]+/gu,                                                                   // 기호 · 이모지
];
const partsCache = new Map(); // 같은 글은 한 번만 (하루 계획은 같은 이름이 많아요)
/** 계획 이름 → { key: 묶는 이름(소문자), label: 회차 · 단위를 뺀 이름, raw: 원래 글 }. 다 지워지면 원래 글 그대로 */
export function actParts(text) {
  const raw = String(text ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();
  let hit = partsCache.get(raw);
  if (!hit) {
    let s = raw;
    for (const re of STRIP) s = s.replace(re, " ");
    const label = s.replace(/\s+/g, " ").trim() || raw;
    hit = { key: label.toLowerCase(), label, raw };
    if (partsCache.size > 5000) partsCache.clear();
    partsCache.set(raw, hit);
  }
  return hit;
}

// ---------- 2) 이름별로 모으기 ----------
// Map key → { key, labels: Map(label → 횟수), raws: Map(원래 글 → 횟수), score, occ: [{ day, age, dow, start(분)|null, mins|null, done, focus(분)|null }] }
// rows[].focus: 그 계획으로 타이머를 켜서 실제로 집중한 분 (logs kind 'focus' 의 합 — 없으면 null)
function group(rows, today, alias) {
  const m = new Map();
  for (const r of rows || []) {
    if (!r || typeof r.day !== "string" || r.day >= today || !r.text) continue;
    const { key: k0, label, raw } = actParts(r.text);
    if (!k0) continue;
    const key = alias?.get(k0) || k0, age = ageOf(r.day, today);
    let a = m.get(key);
    if (!a) m.set(key, (a = { key, labels: new Map(), raws: new Map(), score: 0, occ: [] }));
    a.labels.set(label, (a.labels.get(label) || 0) + 1);
    a.raws.set(raw, (a.raws.get(raw) || 0) + 1);
    a.score += 0.5 ** (age / HALF_LIFE);
    const mins = Number.isFinite(+r.mins) && +r.mins > 0 ? +r.mins : null;
    a.occ.push({ day: r.day, age, dow: dowOf(r.day), start: toMin(r.start), mins, done: r.done ? 1 : 0, focus: Number.isFinite(+r.focus) && +r.focus > 0 ? +r.focus : null });
  }
  return m;
}
// 보여 줄 이름(초안에 넣는 이름): 절반 넘게 같은 글로 썼으면 쓰던 그대로("3D 모델링" · "아침 러닝 5km"), 회차만 바뀌던 일은 공통 이름("수학 문제집")
const top = (m) => [...m].sort((x, y) => y[1] - x[1])[0];
const labelOf = (a) => { const [raw, n] = top(a.raws); return n * 2 >= a.occ.length ? raw : top(a.labels)[0]; };
/**
 * 자정 사본(day_records 의 plans)을 지난 기록에 보태요 — '오늘로 가져오기'는 못 끝낸 줄을 통째로 다음 날로 옮겨서, 지금 계획표만 보면 지난 날에 끝낸 것만 남아요.
 * 사본에는 있는데 지금 그날 계획표에 없는 줄 = 가져갔거나 지운 일 → 사본 그대로 그날 기록으로. 지금 계획표에 있는 줄은 그 값이 더 새 거예요 (뒤늦은 체크).
 * rows: 지금 계획표의 줄 · snaps: [{ day, plans: [{ text, done, start, mins }] }] → 합친 줄
 */
export function mergeHistory(rows, snaps, today) {
  const live = new Map(); // day → Map(글 → 개수)
  for (const r of rows) { if (!live.has(r.day)) live.set(r.day, new Map()); const m = live.get(r.day); m.set(r.text, (m.get(r.text) || 0) + 1); }
  const out = [...rows];
  for (const s of snaps || []) {
    if (!s || !(s.day < today) || !Array.isArray(s.plans)) continue;
    const left = new Map(live.get(s.day) || []);
    for (const pl of s.plans) {
      const text = typeof pl?.text === "string" ? pl.text : "";
      if (!text) continue;
      const n = left.get(text) || 0;
      if (n > 0) { left.set(text, n - 1); continue; }
      out.push({ day: s.day, text, start: pl.start || null, mins: pl.mins ?? null, done: pl.done ? 1 : 0 });
    }
  }
  return out;
}
/** 이름별 횟수 — 자주 · 최근에 한 일이 먼저. 벡터를 만들 이름을 고를 때 써요 */
export function collectActs(rows, { today, alias } = {}) {
  return [...group(rows, today, alias).values()].sort((a, b) => b.score - a.score).map((a) => ({ key: a.key, label: labelOf(a), n: a.occ.length, score: a.score }));
}

// ---------- 벡터 ----------
/** 실수 벡터 → 길이 1 로 맞춘 뒤 부호 있는 1바이트 (-127~127) */
export function quantize(vec) {
  let n = 0;
  for (let i = 0; i < vec.length; i++) n += vec[i] * vec[i];
  n = Math.sqrt(n) || 1;
  const max = Math.max(...Array.from(vec, (x) => Math.abs(x) / n)) || 1, out = new Int8Array(vec.length);
  for (let i = 0; i < vec.length; i++) out[i] = Math.max(-127, Math.min(127, Math.round((vec[i] / n / max) * 127)));
  return out;
}
let MEAN = null;
const meanVec = () => {
  if (!MEAN) { const bin = atob(MEAN_B64), dv = new DataView(Uint8Array.from(bin, (c) => c.charCodeAt(0)).buffer); MEAN = Float32Array.from({ length: bin.length / 2 }, (_, i) => dv.getInt16(i * 2, true) * MEAN_SCALE); }
  return MEAN;
};
/** bge-m3 벡터 → 길이 1 로 맞추고 공통 방향을 뺀 뒤 1바이트로 (저장 · 비교는 모두 이 모양으로) */
export function center(vec) {
  const m = meanVec();
  if (!vec || vec.length !== m.length) return null;
  let n = 0;
  for (let i = 0; i < vec.length; i++) n += vec[i] * vec[i];
  n = Math.sqrt(n) || 1;
  const out = new Float32Array(vec.length);
  for (let i = 0; i < vec.length; i++) out[i] = vec[i] / n - m[i];
  return quantize(out);
}
export const toB64 = (q) => { let s = ""; const u = new Uint8Array(q.buffer, q.byteOffset, q.length); for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
export function fromB64(str) {
  if (typeof str !== "string" || !str) return null;
  try { const bin = atob(str), out = new Int8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; } catch { return null; }
}
// 길이는 벡터마다 한 번만 재요 (대표 표기 150개와 새 이름 16개를 견줄 때 곱셈이 1/3 로 — Workers 무료 CPU 10ms 안에 들게)
const NORM = new WeakMap();
const normOf = (v) => { let n = NORM.get(v); if (n === undefined) { n = 0; for (let i = 0; i < v.length; i++) n += v[i] * v[i]; NORM.set(v, (n = Math.sqrt(n))); } return n; };
export function cosine(a, b) {
  const x = normOf(a), y = normOf(b);
  if (!x || !y) return 0;
  let d = 0;
  for (let i = 0; i < a.length; i++) d += a[i] * b[i];
  return d / (x * y);
}
/** q 와 비슷한 것부터 k개 — items: [{ vec, … }] (vec 없는 건 건너뛰어요) → [{ item, sim }] */
export function nearest(q, items, k = 5, min = 0) {
  const out = [];
  for (const item of items) { if (!item.vec) continue; const sim = cosine(q, item.vec); if (sim >= min) out.push({ item, sim }); }
  return out.sort((a, b) => b.sim - a.sim).slice(0, k);
}
/**
 * 뜻이 같은 다른 표기 묶기 — items: [{ key, vec }] (자주 · 최근 것 먼저 → 먼저 온 표기가 대표), canon: 이미 대표인 것들 [{ key, vec }].
 * 대표와 thr 이상 비슷하면 Map(key → 대표 key) 에 넣고, 아니면 새 대표로 canon 에 덧붙여요.
 */
export function aliasMap(items, thr = 0.9, canon = []) {
  const alias = new Map();
  for (const it of items) {
    if (!it.vec) continue;
    let best = null, bs = thr;
    for (const c of canon) { const s = cosine(it.vec, c.vec); if (s >= bs) { bs = s; best = c; } }
    if (best) alias.set(it.key, best.key); else canon.push({ key: it.key, vec: it.vec });
  }
  return alias;
}

// 요청에서 군말(오늘 · 계획 · 짜 줘 …)을 뺀 주제 — 남는 말이 없으면 "" (그냥 '오늘 계획 짜 줘' 는 비슷한 일을 찾지 않아요)
const FILLER = /(오늘|내일|모레|이번 ?주|다음 ?주|이번 ?달|평소처럼|평소대로|평소|내 패턴대로|패턴대로|계획을?|시간표로?|일정|루틴|바로 제안해|제안해 ?줘|짜 ?줘|세워 ?줘|넣어 ?줘|정리해 ?줘|만들어 ?줘|추천해 ?줘|하고 싶어|해야 해|해야 돼|나가야 해|싶어|있는데|뭐부터|할까|하자|좀|해 ?줘|[?!.,~])/g;
export const queryCore = (text) => String(text ?? "").normalize("NFKC").replace(/\d+\s*(시간|분|개|시)/g, " ").replace(FILLER, " ").replace(/\s+/g, " ").trim().slice(0, 120);
/** 벡터를 못 구했을 때: 주제 낱말(2자 이상)이 이름에 들어 있는 일 — [{ item, sim: 0.5 }] */
export function lexNearest(core, items, k = 5) {
  const words = String(core || "").toLowerCase().split(" ").filter((w) => w.length >= 2);
  return words.length ? items.filter((it) => words.some((w) => it.key.includes(w))).slice(0, k).map((item) => ({ item, sim: 0.5 })) : [];
}

// ---------- 3) 패턴 ----------
const BLOCKS = [["새벽", 0, 360], ["아침", 360, 720], ["낮", 720, 1080], ["저녁", 1080, 1320], ["밤", 1320, 1440]];
const statOf = (occ) => {
  const timed = occ.filter((o) => o.start != null), len = occ.filter((o) => o.mins != null).map((o) => o.mins);
  const start = timed.length >= Math.max(2, occ.length * 0.5) ? snapHM(median(timed.map((o) => o.start))) : null; // 절반 넘게 시각이 있을 때만 '보통 시각'
  const done = occ.reduce((t, o) => t + o.done, 0), focus = occ.filter((o) => o.focus != null).map((o) => o.focus);
  return {
    n: occ.length, done, rate: occ.length ? done / occ.length : 0, start: start == null ? null : toHM(start), mins: len.length ? snap(median(len), 5) || null : null,
    real: focus.length >= 3 ? snap(median(focus), 5) || null : null, // 실제 집중(타이머) — 3번 넘게 잰 일만
  };
};
// 초안 길이: 실제 집중이 계획과 20% 넘게 다르면 실제에 맞춰요 (10분 단위 · 15분 ~ 계획의 두 배) → { mins, was? }
function fitLen(st, mins) {
  const real = st?.real;
  if (!real) return { mins };
  if (!mins) return { mins: Math.max(15, snap(real, 10)) };
  if (Math.abs(real - mins) / mins <= 0.2) return { mins };
  const to = Math.min(mins * 2, Math.max(15, snap(real, 10)));
  return to === mins ? { mins } : { mins: to, was: mins };
}
/**
 * rows → 패턴. today: 오늘(그 전날까지가 지난 기록), targets: 요일 패턴을 볼 날들 (보통 오늘 · 내일), alias: aliasMap 결과
 * { span, acts, weekdays, blocks, load, rhythm, carry, shift, week } (+ all: 모든 일의 통계 — all 을 켰을 때)
 */
export function buildProfile(rows, { today, targets = [today], alias = null, all: wantAll = false } = {}) {
  const g = group(rows, today, alias), all = [...g.values()];
  const days = new Map(); // day → [{ key, start, mins, done }]
  for (const a of all) for (const o of a.occ) { if (!days.has(o.day)) days.set(o.day, []); days.get(o.day).push({ ...o, key: a.key }); }
  const dayKeys = [...days.keys()].sort();
  const span = { days: dayKeys.length, from: dayKeys[0] || null, to: dayKeys[dayKeys.length - 1] || null };

  // 자주 하는 일: 두 번 넘게 한 일만, 최근 무게순 12개
  const acts = all.filter((a) => a.occ.length >= 2).sort((a, b) => b.score - a.score).slice(0, 12)
    .map((a) => ({ key: a.key, label: labelOf(a), ...statOf(a.occ), last: a.occ.reduce((d, o) => (o.day > d ? o.day : d), "") }));

  // 그 요일마다: 기록이 있는 지난 같은 요일 8번 가운데 절반 넘게(적어도 2번) 한 일.
  // 거의 날마다: 그 요일 기록이 아직 2번이 안 될 때만 — 최근 14일 기록(3일 넘게)의 60% 넘는 날에 한 일. 쓴 지 2주가 안 돼도 초안이 나오게 (daily: { n, of })
  //             그 요일 기록이 충분하면 요일 쪽을 믿어요 (평일마다 하는 러닝을 토요일 초안에 넣지 않게)
  const last14 = dayKeys.filter((d) => ageOf(d, today) <= 14), set14 = new Set(last14);
  const weekdays = targets.map((day) => {
    const dow = dowOf(day), past = dayKeys.filter((d) => d < day && dowOf(d) === dow).slice(-8), set = new Set(past);
    const items = all.map((a) => {
      const occ = a.occ.filter((o) => set.has(o.day)), n = new Set(occ.map((o) => o.day)).size;
      if (past.length && n >= Math.max(2, Math.ceil(past.length / 2))) return { key: a.key, label: labelOf(a), ...statOf(occ), n };
      const occ14 = a.occ.filter((o) => set14.has(o.day)), n14 = new Set(occ14.map((o) => o.day)).size;
      return past.length < 2 && last14.length >= 3 && n14 / last14.length >= 0.6 ? { key: a.key, label: labelOf(a), ...statOf(occ14), n: n14, daily: { n: n14, of: last14.length } } : null;
    }).filter(Boolean).sort((x, y) => (x.start || "99") < (y.start || "99") ? -1 : 1).slice(0, 8);
    // 그 요일에 하루를 여는 시각 (주말은 평일보다 늦게 시작하곤 해요) — 초안에서 옮기는 일 · 밀린 일을 이보다 이르게 놓지 않아요
    const firsts = past.map((d) => days.get(d).filter((o) => o.start != null).map((o) => o.start)).filter((x) => x.length).map((x) => Math.min(...x));
    return { day, dow, of: past.length, first: firsts.length ? toHM(snapHM(median(firsts))) : null, items };
  });

  // 최근 8주: 시간대별 완료율 · 최근 4주: 하루 양 · 하루 리듬
  const blocks = BLOCKS.map(([name, from, to]) => {
    const occ = all.flatMap((a) => a.occ.filter((o) => o.age <= 56 && o.start != null && o.start >= from && o.start < to));
    return { name, n: occ.length, rate: occ.length ? occ.reduce((t, o) => t + o.done, 0) / occ.length : 0 };
  }).filter((b) => b.n >= 5);
  const recent = dayKeys.filter((d) => ageOf(d, today) <= 28).map((d) => days.get(d));
  const sum = (list, f) => list.reduce((t, x) => t + f(x), 0), avg = (f) => (recent.length ? sum(recent, f) / recent.length : 0);
  const load = {
    days: recent.length, count: avg((d) => d.length), planned: avg((d) => sum(d, (o) => o.mins || 0)), done: avg((d) => sum(d, (o) => (o.done ? o.mins || 0 : 0))),
    rate: sum(recent, (d) => d.length) ? sum(recent, (d) => sum(d, (o) => o.done)) / sum(recent, (d) => d.length) : 0,
  };
  const timedDays = recent.map((d) => d.filter((o) => o.start != null)).filter((d) => d.length >= 2);
  const rhythm = timedDays.length >= 3
    ? { first: toHM(snapHM(median(timedDays.map((d) => Math.min(...d.map((o) => o.start)))))), last: toHM(snap(median(timedDays.map((d) => Math.max(...d.map((o) => o.start + (o.mins || 30))))), 10)) }
    : null;

  // 밀리는 일: 최근 7일에 이틀 넘게 있었는데 한 번도 못 끝낸 일 (오늘 끝냈으면 더는 밀린 일이 아니에요)
  const doneToday = new Set((rows || []).filter((r) => r && r.day === today && r.done && r.text).map((r) => { const k = actParts(r.text).key; return alias?.get(k) || k; }));
  const carry = all.map((a) => {
    const occ = a.occ.filter((o) => o.age <= 7);
    return occ.length && !occ.some((o) => o.done) && !doneToday.has(a.key) ? { key: a.key, label: labelOf(a), days: new Set(occ.map((o) => o.day)).size } : null;
  }).filter((c) => c && c.days >= 2).sort((x, y) => y.days - x.days).slice(0, 5);

  // 시각을 옮기면 좋은 일: 자주 하는데 거의 못 끝내고(완료 40% 이하), 그 시간대 완료율도 낮을 때 → 완료율이 가장 높은 시간대로
  const best = blocks.length >= 2 ? blocks.reduce((a, b) => (b.rate > a.rate ? b : a)) : null;
  const blockOf = (hmStr) => { const m = toMin(hmStr); return blocks.find((b) => { const [, from, to] = BLOCKS.find((x) => x[0] === b.name); return m >= from && m < to; }) || null; };
  const shift = !best ? [] : acts.filter((a) => a.start && a.n >= 4 && a.rate <= 0.4).map((a) => ({ a, b: blockOf(a.start) }))
    .filter(({ a, b }) => b && b.name !== best.name && b.rate <= 0.5 && best.rate >= a.rate + 0.3).map(({ a, b }) => ({ key: a.key, label: a.label, start: a.start, rate: a.rate, from: b.name, to: best.name })).slice(0, 3);
  // 알맞은 하루 양: 평소 끝내는 양보다 조금 더 (15%), 세우던 양은 넘지 않게 — 30분 단위
  load.fit = load.done >= 30 ? Math.max(30, snap(Math.min(load.done * 1.15, Math.max(load.planned, load.done)), 30)) : null;

  const week = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - 7), d = days.get(day) || [];
    return { day, dow: dowOf(day), n: d.length, done: sum(d, (o) => o.done), mins: sum(d, (o) => o.mins || 0), doneMins: sum(d, (o) => (o.done ? o.mins || 0 : 0)) };
  });
  const out = { span, acts, weekdays, blocks, load, rhythm, carry, shift, week };
  if (wantAll) out.all = all.sort((a, b) => b.score - a.score).map((a) => ({ key: a.key, label: labelOf(a), ...statOf(a.occ) })); // 비슷한 일을 찾을 때: 한 번 한 일까지 모두
  return out;
}

// ---------- 4) 프롬프트에 넣을 글 ----------
const pct = (x) => Math.round(x * 100) + "%";
const md = (day) => `${+day.slice(5, 7)}/${+day.slice(8, 10)}`;
const actLine = (a) => `${a.label} — ${[a.start ? `보통 ${a.start}` : "", a.mins ? hm(a.mins) : "", a.real && a.real !== a.mins ? `실제 집중 ${hm(a.real)}` : "", `${a.n}번`, `완료 ${pct(a.rate)}`].filter(Boolean).join(" · ")}`;
/**
 * 기록이 3일 미만이면 "" (패턴이라 부를 게 없어요). similar: nearest() 결과 (이번 요청과 비슷한 지난 일), scope 가 day 일 때만 요일 줄을 넣어요.
 * weekdayLines: false 면 요일 줄을 빼요 — 프롬프트에는 그 대신 초안(draftText)이 들어가요 (같은 내용을 두 번 보내지 않게).
 * fit: false 면 '알맞은 하루 양'을 빼요 — 작은 모델이 이 숫자에 맞추려고 초안의 길이를 제멋대로 줄여서 (2026-12-04 gpt-oss-20b 로 확인), 화면에서만 보여 줘요
 */
export function profileText(p, { similar = [], max = 1500, scope = "day", weekdayLines = true, fit = true, goals = [] } = {}) {
  if (!p || p.span.days < 3) return "";
  const L = [`[지난 ${p.span.days}일 기록 (${md(p.span.from)}~${md(p.span.to)})]`];
  if (p.load.days) L.push(`· 하루 평균: 계획 ${p.load.count.toFixed(1)}개${p.load.planned >= 10 ? ` · ${hm(p.load.planned)} 세우고 ${hm(p.load.done)} 끝냄` : ""} (완료 ${pct(p.load.rate)})${fit && p.load.fit ? ` → 알맞은 하루 양 약 ${hm(p.load.fit)}` : ""}`);
  if (p.blocks.length >= 2) L.push(`· 시간대별 완료율: ${p.blocks.map((b) => `${b.name} ${pct(b.rate)}`).join(" · ")}`);
  if (p.rhythm) L.push(`· 하루 리듬: 보통 ${p.rhythm.first}에 시작해서 ${p.rhythm.last}에 끝나요`);
  if (scope === "day" && weekdayLines) for (const w of p.weekdays) if (w.items.length) L.push(`· ${DOW_KO[w.dow]}요일마다 (${md(w.day)}): ${w.items.map((a) => `${a.label}${a.start ? " " + a.start : ""}${a.mins ? " " + hm(a.mins) : ""} (${a.daily ? "거의 날마다" : `${w.of}번 중 ${a.n}번`}${a.rate < 0.5 ? `, 끝낸 건 ${a.done}번` : ""})`).join(" | ")}`);
  if (p.carry.length) L.push(`· 밀리고 있는 일: ${p.carry.map((c) => `${c.label} (최근 7일 중 ${c.days}일 못 끝냄)`).join(" | ")}`);
  if (goals.length) L.push(`· 아직 손 안 댄 목표: ${goals.map((g) => `${g.text} (${g.scope === "week" ? "이번 주" : "이번 달"}${g.label !== g.text ? ` · 관련된 일 ${g.label}` : ""})`).join(" | ")}`);
  if (p.shift.length) L.push(`· 시각을 옮기면 좋은 일: ${p.shift.map((x) => `${x.label} (보통 ${x.start} · 완료 ${pct(x.rate)} → 완료율이 높은 ${x.to}에)`).join(" | ")}`);
  const sim = similar.map((s) => s.item).filter(Boolean), shown = new Set(sim.map((a) => a.key));
  if (sim.length) L.push(`· 이번 요청과 비슷한 지난 일: ${sim.map(actLine).join(" | ")}`);
  if (scope === "day") for (const w of p.weekdays) for (const a of w.items) shown.add(a.key); // 요일 줄에 이미 시각 · 길이가 나온 일은 다시 적지 않아요 (프롬프트를 짧게)
  const freq = p.acts.filter((a) => !shown.has(a.key)).slice(0, 6);
  if (freq.length) L.push(`· 자주 하는 일: ${freq.map(actLine).join(" | ")}`);
  const wk = p.week.filter((d) => d.n);
  if (wk.length) L.push(`· 최근 7일 (끝냄/계획): ${wk.map((d) => `${md(d.day)}(${DOW_KO[d.dow]}) ${d.done}/${d.n}`).join(" · ")}`);
  // 길면 덜 중요한 뒤쪽 줄부터, 그래도 길면 '자주 하는 일' 목록을 줄여요
  let out = L.join("\n");
  while (out.length > max && L.length > 2) {
    const i = L.findIndex((x) => x.startsWith("· 자주 하는 일")), parts = i >= 0 ? L[i].split(" | ") : [];
    if (parts.length > 3) L[i] = parts.slice(0, -1).join(" | "); else L.pop();
    out = L.join("\n");
  }
  return out.length > max ? out.slice(0, max) : out;
}

// ---------- 5) 초안 · 근거 — AI 가 알아서 하길 기대하지 않고 서버가 직접 계산해요 (작은 모델로 내려가도 내 습관대로 나오게) ----------
const whyHabit = (w, a) => (a.daily ? `거의 날마다 · ${a.daily.of}일 중 ${a.daily.n}일` : `${DOW_KO[w.dow]}요일마다 · ${w.of}번 중 ${a.n}번`);
const whyCarry = (c) => `최근 7일 중 ${c.days}일 밀림`;
const blockName = (min) => (min == null ? null : (BLOCKS.find(([, from, to]) => min >= from && min < to) || [null])[0]);
// 옮긴 일의 근거 — at: 실제로 놓인 시각(분). 못 끝내던 시간대에 그대로 있으면 사실만 말해요
const whyShift = (x, at = null) => { const to = blockName(at); return !to ? `${x.from}엔 ${pct(x.rate)}만 끝냈어요` : to === x.from ? `이 시각엔 ${pct(x.rate)}만 끝냈어요` : `${x.from}엔 ${pct(x.rate)}만 끝내서 ${to}에`; };
const overlaps = (busy, s, e) => busy.some(([a, b]) => s < b && e > a);
const freeFrom = (busy, from, to, mins) => { for (let t = Math.ceil(from / 10) * 10; t + mins <= to; t += 10) if (!overlaps(busy, t, t + mins)) return t; return null; };
/**
 * 그날 초안 — 그 요일마다 하던 일을 하던 시각에, '시각을 옮기면 좋은 일'과 밀린 일은 잘 끝내는 시간대의 빈 시각에.
 * day: p.weekdays 에 있는 날 · nowMin: 오늘이면 지금(분) — 지난 시각은 빼요 · taken: 그날 이미 있는 계획 [{ key, start(분)|null, mins }]
 * extra: 넣을 목표 항목 (goalNeeds) — 그날 할 일과 같은 일이면 그 줄의 근거를 목표로 바꾸고, 아니면 잘 끝내는 시간대에 놓아요
 * carry: false 면 요일 습관이 아닌 밀린 일은 넣지 않아요 · Set 이면 그 key 만 (주간 초안에서 아직 못 넣은 밀린 일)
 * 길이: 타이머로 잰 실제 집중이 계획과 많이 다르면 실제에 맞춰요 (was = 원래 길이, 근거 끝에 "실제론 …")
 * → [{ key, label, start "HH:MM"|null, mins|null, kind: habit|shift|carry|goal, why, goal?, was? }]
 */
export function draftDay(p, { day, nowMin = null, taken = [], extra = [], carry: withCarry = true } = {}) {
  const w = p?.weekdays?.find((x) => x.day === day);
  if (!w || p.span.days < 3) return [];
  const has = new Set(taken.map((t) => t.key)), busy = taken.filter((t) => t.start != null).map((t) => [t.start, t.start + (t.mins || 30)]);
  const now = nowMin == null ? null : Math.ceil(nowMin / 10) * 10;
  const shift = new Map(p.shift.map((x) => [x.key, x])), carry = new Map(p.carry.map((c) => [c.key, c])), stat = new Map((p.all || p.acts).map((a) => [a.key, a]));
  const fixed = [], floating = [], goalBy = new Map(extra.filter((g) => !has.has(g.key)).map((g) => [g.key, g]));
  const asGoal = (key) => { const g = goalBy.get(key); if (!g) return null; goalBy.delete(key); return { kind: "goal", why: g.why, goal: g.goal }; };
  for (const a of w.items) {
    if (has.has(a.key)) continue;
    const sh = shift.get(a.key), ca = carry.get(a.key), base = { key: a.key, label: a.label, ...asGoal(a.key) };
    const own = base.goal ? { kind: "goal", why: base.why } : null; // 목표와 같은 일이면 근거는 목표
    if (sh) floating.push({ kind: "shift", ...base, mins: a.mins || 30, shift: own ? null : sh, orig: toMin(a.start), back: own || (ca ? { kind: "carry", why: whyCarry(ca) } : { kind: "habit", why: whyHabit(w, a) }) });
    else if (a.start == null && ca) floating.push({ kind: "carry", why: whyCarry(ca), ...base, mins: Math.min(40, a.mins || 30) });
    else fixed.push({ kind: ca ? "carry" : "habit", why: ca ? whyCarry(ca) : whyHabit(w, a), ...base, start: toMin(a.start), mins: a.mins || (a.start ? 30 : null) });
  }
  const carryOk = (k) => withCarry === true || (withCarry instanceof Set && withCarry.has(k));
  for (const c of p.carry) if (carryOk(c.key) && !has.has(c.key) && !w.items.some((a) => a.key === c.key)) floating.push({ kind: "carry", why: whyCarry(c), key: c.key, label: c.label, ...asGoal(c.key), mins: Math.min(40, stat.get(c.key)?.mins || 30) });
  for (const g of goalBy.values()) floating.push({ key: g.key, label: g.label, mins: g.mins, kind: "goal", why: g.why, goal: g.goal });
  for (const it of [...fixed, ...floating]) Object.assign(it, fitLen(stat.get(it.key), it.mins)); // 실제 집중 시간으로 길이 보정

  const out = [];
  for (const it of fixed) { // 하던 시각에 — 그 시각에 다른 계획이 있으면 바로 뒤 빈 시각 (3시간 안)
    if (it.start == null) { out.push(it); continue; }
    if (now != null && it.start < now) continue;
    const s = overlaps(busy, it.start, it.start + it.mins) ? freeFrom(busy, it.start, Math.min(1440, it.start + 180 + it.mins), it.mins) : it.start;
    if (s == null) continue;
    busy.push([s, s + it.mins]); out.push({ ...it, start: s });
  }
  // 옮기는 일 · 밀린 일: 완료율을 아는 시간대 가운데 절반 넘게 끝내는 곳만, 가장 잘 끝내는 곳부터. 하루를 여는 시각보다 이르게는 안 놓아요
  const lo = toMin(w.first) ?? toMin(p.rhythm?.first) ?? 7 * 60;
  const good = p.blocks.filter((b) => b.rate >= 0.5).sort((a, b) => b.rate - a.rate).map((b) => BLOCKS.find((x) => x[0] === b.name));
  const place = (it) => {
    if (!good.length) { // 잘 끝내는 시간대를 모를 때 (시각 없이 쓰거나 어디서도 절반을 못 끝낼 때): 옮길 곳이 없어요 → 하던 시각 그대로, 시각이 없던 일은 시각 없이
      if (it.orig == null) out.push({ ...it, start: null });
      else if ((now == null || it.orig >= now) && !overlaps(busy, it.orig, it.orig + it.mins)) { busy.push([it.orig, it.orig + it.mins]); out.push({ ...it, ...it.back, start: it.orig }); }
      return;
    }
    let s = null;
    for (const [, from, to] of good) { s = freeFrom(busy, Math.max(from, lo, now ?? 0), to, it.mins); if (s != null) break; }
    if (s == null) return; // 오늘은 남은 좋은 시간이 없어요 → 내일 초안에
    busy.push([s, s + it.mins]); out.push({ ...it, start: s, ...(it.shift ? { why: whyShift(it.shift, s) } : {}) });
  };
  floating.forEach(place);
  // 목표와 같은 일로 합쳤는데 그 줄이 빠졌으면 (지난 시각 · 빈 시간 없음) 목표만 따로 남은 좋은 시간에
  for (const g of extra) {
    if (has.has(g.key) || out.some((x) => x.goal === g.goal || x.key === g.key)) continue;
    place({ key: g.key, label: g.label, kind: "goal", why: g.why, goal: g.goal, ...fitLen(stat.get(g.key), g.mins) });
  }
  return out.sort((a, b) => (a.start ?? 1e9) - (b.start ?? 1e9)).slice(0, 10).map(({ shift: _s, orig: _o, back: _b, ...x }) => ({ ...x, start: x.start == null ? null : toHM(x.start), ...(x.was ? { why: `${x.why} · 실제론 ${hm(x.mins)}` } : {}) }));
}
/** 프롬프트에 넣을 초안 줄 — 근거는 옮긴 일 · 밀린 일에만 (평소대로인 일은 이름 · 시각 · 길이만) */
export const draftText = (d) => d.map((x) => `- ${x.start || "(시각 없이)"} ${x.label}${x.mins ? ` ${x.mins}분` : ""}${x.kind !== "habit" ? ` (${x.why})` : ""}`).join("\n");
/**
 * 제안 항목의 근거를 기록에서 찾아 주는 함수를 돌려줘요 — (이름, 시각 "HH:MM"?) → 근거 | null.
 * 순서: 아직 손 안 댄 목표 → 시각을 옮긴 일 → 밀린 일 → 그 요일마다 하던 일 → 자주 하는 일 → 이번 요청과 비슷해서 찾은 지난 일. 이름이 조금 달라도 들어 있는 말로 찾아요
 */
export function explain(p, { day, similar = [], goals = [] } = {}) {
  const w = p.weekdays.find((x) => x.day === day), m = new Map(), put = (k, v) => { if (k && !m.has(k)) m.set(k, v); };
  for (const g of goals) put(g.key, g.why);
  for (const x of p.shift) put(x.key, (start) => whyShift(x, toMin(start)));
  for (const c of p.carry) put(c.key, whyCarry(c));
  if (w) for (const a of w.items) put(a.key, whyHabit(w, a));
  for (const a of p.all || p.acts) if (a.n >= 2) put(a.key, `자주 하는 일 · ${a.n}번${a.start ? ` · 보통 ${a.start}` : ""}`);
  for (const { item: a } of similar) if (a) put(a.key, `지난번엔 ${[a.start, a.mins ? hm(a.mins) : ""].filter(Boolean).join(" · ") || `${a.n}번 했어요`}`);
  const say = (v, start) => (typeof v === "function" ? v(start) : v);
  return (text, start = null) => {
    const k = actParts(text).key;
    if (!k) return null;
    if (m.has(k)) return say(m.get(k), start);
    if (k.length >= 2) for (const [mk, v] of m) if (mk.length >= 2 && (mk.includes(k) || k.includes(mk))) return say(v, start);
    return null;
  };
}

// ---------- 6) 조건 없는 요청은 초안을 그대로 답해요 (AI 없이 · 바로 · Groq 한도를 안 써요) ----------
/**
 * 조건 없이 '평소대로 오늘/내일/이번 주/다음 주 계획 짜 줘' 인가 → { day: "today"|"tomorrow"|"week"|"nextweek" } | null.
 * 주제 · 시간 · 숫자가 있거나, 모레 · 요일 · 주말 · 이번 달 계획이거나, 바로 넣으라는 말이면 아니에요 (초안이 없거나 AI 가 맞춰야 해요)
 */
const WEEK_RE = /이번 ?주|금주|주간/, NEXT_RE = /다음 ?주|담주/;
export function isPlainAsk(text) {
  const t = String(text ?? "").normalize("NFKC").trim();
  const wk = WEEK_RE.test(t) ? "week" : NEXT_RE.test(t) ? "nextweek" : null, rest = t.replace(new RegExp(`${WEEK_RE.source}|${NEXT_RE.source}`, "g"), " ");
  if (!t || t.length > 60 || /\d|모레|글피|요일|주말|다음|이번 ?달|월간|넣어|등록|옮겨|지워|빼 ?줘/.test(rest)) return null;
  if (!/(짜|세워|만들어|제안|추천)/.test(t) || queryCore(rest)) return null;
  return { day: wk || (/내일/.test(rest) ? "tomorrow" : "today") };
}
const jong = (w) => { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; };
const josa = (w, a, b) => w + (jong(w) ? a : b);
const ro = (w) => { const c = String(w).charCodeAt(String(w).length - 1), j = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0; return w + (j && j !== 8 ? "으로" : "로"); }; // 받침 있으면 '으로' (ㄹ 받침은 '로')
/** 초안을 그대로 답할 때의 설명 (사실만: 무엇을 근거로 했고, 무엇을 옮겼고, 합계가 평소와 어떤지). 초안이 비면 "" */
export function draftSay(p, items, { day, today } = {}) {
  if (!items?.length) return "";
  const w = p.weekdays.find((x) => x.day === day), habit = items.some((x) => x.kind === "habit");
  const L = [`지난 ${p.span.days}일 기록으로 ${habit && w ? `평소 ${DOW_KO[w.dow]}요일 흐름대로 ` : ""}${day === today ? "오늘" : "내일"} 시간표를 짰어요.`];
  const shift = new Map(p.shift.map((x) => [x.key, x])), carry = new Map(p.carry.map((c) => [c.key, c]));
  for (const x of items) {
    const sh = x.kind === "shift" && shift.get(x.key), ca = x.kind === "carry" && carry.get(x.key), to = blockName(toMin(x.start));
    if (sh && to && to !== sh.from) L.push(`${sh.from}에는 ${pct(sh.rate)}만 끝내던 ${josa(x.label, "은", "는")} ${to}으로 옮겼어요.`);
    else if (ca) L.push(`최근 7일 중 ${ca.days}일 못 끝낸 ${josa(x.label, "을", "를")} 먼저 넣었어요.`);
  }
  const goals = items.filter((x) => x.kind === "goal"), fixed = items.filter((x) => x.was);
  if (goals.length) L.push(`아직 손 안 댄 ${goals.map((x) => x.why.replace(/ · .*$/, "")).join(" · ")}에 맞춰 ${goals.map((x) => josa(x.label, "을", "를")).join(" · ")} 넣었어요.`);
  if (fixed.length) L.push(`타이머로 잰 실제 집중에 맞춰 ${ro(fixed.map((x) => `${x.label} ${hm(x.mins)}`).join(" · "))} 잡았어요.`);
  const total = items.reduce((t, x) => t + (x.mins || 0), 0);
  if (total) L.push(p.load.fit && total > p.load.fit + 30 ? `합계 ${hm(total)} — 평소 끝내는 양(${hm(p.load.done)})보다 많아요.` : `합계 ${hm(total)}이에요.`);
  return L.join(" ");
}

// ---------- 7) 목표 → 초안 · 주간 초안 (2026-12-04) ----------
/** 그 주 월요일 (ISO 주는 월요일에 시작해요) */
export const mondayOf = (day) => addDays(day, -((dowOf(day) + 6) % 7));
/** 초안을 만들 날들 — 이번 주: 오늘부터 일요일까지 · 다음 주: 다음 월요일부터 일요일까지 */
export function weekDays(today, next = false) {
  const from = next ? addDays(mondayOf(today), 7) : today, to = addDays(mondayOf(today), next ? 13 : 6);
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}
/** "W:2026-W49" — 화면(public/js/util.js periodKey)과 같은 ISO 주 번호 */
export function isoWeekKey(day) {
  const thu = addDays(mondayOf(day), 3), y = +thu.slice(0, 4), w = 1 + Math.floor((ms(thu) - ms(`${y}-01-01`)) / (7 * DAY));
  return `W:${y}-W${pad(w)}`;
}
const shortGoal = (t) => { const s = String(t || "").replace(/\s+/g, " ").trim(); return s.length > 16 ? s.slice(0, 15) + "…" : s; };
/**
 * 아직 손 안 댄 목표 — goals: 열린 이번 주 · 이번 달 목표 [{ id, scope: week|month, text }] · links: Map(목표 id → 관련된 일 key 들, 벡터 · 낱말로 찾은 것)
 * 이번 주 목표는 이번 주(월요일부터 오늘까지), 이번 달 목표는 최근 7일에 관련된 일을 한 번도 끝내지 않았고, 오늘 · 앞날에 잡아 둔 것도 없을 때만.
 * weekLabel: 다음 주 초안에 넣을 다음 주 목표면 "다음 주" (today 는 다음 주 월요일로)
 * → [{ key, label, mins, kind: "goal", goal, text, scope, why }] (이번 주 목표 먼저 · 많아야 3개)
 */
export function goalNeeds(p, goals, { rows = [], alias = null, today, links = new Map(), weekLabel = "이번 주" } = {}) {
  const keyOf = (t) => { const k = actParts(t).key; return alias?.get(k) || k; };
  const rk = (rows || []).filter((r) => r && r.text).map((r) => ({ day: r.day, done: !!r.done, key: keyOf(r.text) }));
  const stat = new Map((p.all || p.acts).map((a) => [a.key, a])), mon = mondayOf(today), out = [];
  for (const g of goals || []) {
    if (!g?.text || !["week", "month"].includes(g.scope)) continue;
    const own = keyOf(g.text), keys = new Set([own, ...(links.get(g.id) || [])].filter(Boolean)), from = g.scope === "week" ? mon : addDays(today, -6);
    if (rk.some((r) => keys.has(r.key) && ((r.done && r.day >= from && r.day <= today) || (!r.done && r.day >= today)))) continue;
    const act = [...keys].map((k) => stat.get(k)).filter(Boolean).sort((a, b) => b.n - a.n)[0];
    out.push({
      key: act?.key || own, label: act?.label || String(g.text).replace(/\s+/g, " ").trim().slice(0, 40), mins: act?.mins || 60 /* 실제 시간 보정은 draftDay 가 한 번만 */, kind: "goal", goal: g.id, text: g.text, scope: g.scope,
      why: g.scope === "week" ? `${weekLabel} 목표 「${shortGoal(g.text)}」 · 아직 0번` : `이번 달 목표 「${shortGoal(g.text)}」 · 최근 7일 0번`,
    });
  }
  return out.sort((a, b) => (a.scope === b.scope ? 0 : a.scope === "week" ? -1 : 1)).slice(0, 3);
}
/**
 * 주간 초안 — 날마다 draftDay: 그 요일에 하던 일 · 밀린 일은 한 번만 (넣을 시간이 없던 날은 다음 날로) · 목표는 하루에 하나씩 (못 넣은 날은 다음 날로).
 * takenOf(day): 그날 이미 있는 계획 · nowMin: 오늘(days 에 today 가 있으면) 지금 → [{ day, items }] (빈 날은 빼요)
 */
export function draftWeek(p, { days, today, nowMin = null, goals = [], takenOf = () => [] } = {}) {
  const pending = [...goals], carryLeft = new Set(p.carry.map((c) => c.key)), out = [];
  days.forEach((day) => {
    const extra = pending.length ? [pending[0]] : [];
    const items = draftDay(p, { day, nowMin: day === today ? nowMin : null, taken: takenOf(day) || [], extra, carry: new Set(carryLeft) });
    if (extra.length && items.some((x) => x.goal === extra[0].goal)) pending.shift();
    for (const x of items) carryLeft.delete(x.key); // 넣은 밀린 일은 다음 날엔 빼고, 못 넣었으면 다음 날로
    if (items.length) out.push({ day, items });
  });
  return out;
}
/** 주간 초안을 그대로 답할 때의 설명 */
export function draftSayWeek(p, w, { today, next = false, goals = [], days = null } = {}) {
  if (!w?.length) return "";
  const ds = days?.length ? days : w.map((d) => d.day), range = `${md(ds[0])}~${md(ds[ds.length - 1])}`; // 요청한 날들로 말해요 (초안이 빈 날이 있어도)
  const L = [`지난 ${p.span.days}일 기록으로 ${next ? `다음 주(${range})` : ds.length === 7 ? `이번 주(${range})` : `이번 주 남은 ${ds.length}일(${range})`} 시간표를 요일마다 하던 대로 짰어요.`];
  const ids = new Set(w.flatMap((d) => d.items.map((x) => x.goal)).filter(Boolean)), gs = goals.filter((g) => ids.has(g.goal));
  if (gs.length) L.push(`아직 손 안 댄 목표 ${gs.map((g) => `「${shortGoal(g.text)}」`).join(" · ")}도 넣었어요.`);
  const avg = w.reduce((t, d) => t + d.items.reduce((u, x) => u + (x.mins || 0), 0), 0) / ds.length;
  if (avg) L.push(`하루 평균 ${hm(snap(avg, 10))}이에요.`);
  return L.join(" ");
}

// SWx2 — 반복 일정 계산 (2026-12-07): I/O 없음. DB · 푸시는 src/routines.js, 검사는 scripts/routines.test.mjs.
//   반복 하나 = 이름 · 요일(비트) · 시작 시각 · 길이 · 미리 알림. 켜 두면 오늘부터 2주(HORIZON) 안의 그 요일마다 하루 계획 한 줄을 만들어요.
//   계획 줄은 ref = "routine:<반복 id>:<원래 날>" 로 반복과 이어져요 (plans_user_ref 고유 색인이라 같은 날 두 번 안 들어가요).
//   채운 끝 날(filled_to)을 적어 두고 그 뒤만 채워요 → 하루를 지우거나 옮겨도 다시 생기지 않아요. 고칠 때 지운 날은 routine_skips 로 기억해요.
import { addDays, dowOf, hm } from "./plan-patterns.js";

export const HORIZON = 14; // 오늘 포함 14일 (오늘 ~ 13일 뒤)
export const REMINDS = [0, 5, 10, 30]; // 미리 알림 (분 전) — 0 = 정각만
const KST = 9 * 3600e3, DUE_EARLY = 20e3, DUE_LATE = 10 * 60e3; // 알람이 20초 일찍 깨도 보내고, 10분 넘게 늦으면 안 보내요 (자동 집중과 같은 기준)
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

// ---------- 요일 ----------
/** [0(일)…6(토)] → 비트 (bit n = 요일 n). 비었거나 잘못된 값이 하나라도 있으면 0 */
export function toMask(days) {
  if (!Array.isArray(days) || !days.length) return 0;
  let m = 0;
  for (const d of days) { if (!Number.isInteger(d) || d < 0 || d > 6) return 0; m |= 1 << d; }
  return m;
}
export const fromMask = (mask) => [0, 1, 2, 3, 4, 5, 6].filter((d) => mask & (1 << d));

// ---------- 채울 날 ----------
/**
 * 새로 채울 날들 — 시작일(from) · 오늘 · (채운 끝 날 + 1) 가운데 가장 늦은 날부터 오늘 + 13일까지, 그 요일이고 지운 날(skips)이 아닌 날.
 * 지난날은 뒤늦게 만들지 않아요. → { days, to: 새 채운 끝 날 }
 */
export function fillDays({ mask, from, filledTo = null, today, skips = new Set(), horizon = HORIZON }) {
  const end = addDays(today, horizon - 1);
  let d = [from, today, filledTo ? addDays(filledTo, 1) : ""].reduce((a, b) => (b > a ? b : a));
  const days = [];
  for (; d <= end; d = addDays(d, 1)) if (mask & (1 << dowOf(d)) && !skips.has(d)) days.push(d);
  return { days, to: filledTo && filledTo > end ? filledTo : end };
}
export const refOf = (id, day) => `routine:${id}:${day}`;
/** ref 가 prefix 로 시작하는 줄의 범위 [lo, hi) — 'ref >= lo AND ref < hi' 로 plans_user_ref 색인을 타요 (prefix 마지막 글자 + 1 이 hi) */
export const refRange = (prefix) => [prefix, prefix.slice(0, -1) + String.fromCharCode(prefix.charCodeAt(prefix.length - 1) + 1)];
export function parseRef(ref) {
  const m = /^routine:([\w-]{1,40}):(\d{4}-\d{2}-\d{2})$/.exec(ref || "");
  return m && DAY_RE.test(m[2]) ? { id: m[1], day: m[2] } : null;
}

// ---------- 기록 ----------
const mondayOf = (day) => addDays(day, -((dowOf(day) + 6) % 7));
const pct = (done, total) => (total ? Math.round((done / total) * 100) : null);
/**
 * 반복 기록 — rows: 그 반복의 계획 줄 [{ day(원래 날), done, missed }]
 *   week   이번 주(월~일) 끝낸 수 / 전체 (앞날 것도 전체에 넣어요)
 *   rate8  최근 8주(오늘 포함 56일) 가운데 끝난 회차의 달성률 — 오늘 것은 끝냈거나 '못함'일 때만 셈해요
 *   byDow  요일마다 같은 셈 (반복 요일 순서) · streak 가장 최근 회차부터 이어서 끝낸 횟수 · next 다음 차례(오늘 포함, 아직 안 한 것)
 */
export function routineStats(rows, { today, mask }) {
  const mon = mondayOf(today), sun = addDays(mon, 6), from8 = addDays(today, -55);
  const closed = rows.filter((r) => r.day < today || (r.day === today && (r.done || r.missed)));
  const in8 = closed.filter((r) => r.day >= from8);
  const wk = rows.filter((r) => r.day >= mon && r.day <= sun);
  const done8 = in8.filter((r) => r.done).length;
  let streak = 0;
  for (const r of [...closed].sort((a, b) => (a.day < b.day ? 1 : -1))) { if (!r.done) break; streak++; }
  const next = rows.filter((r) => r.day >= today && !r.done && !r.missed).map((r) => r.day).sort()[0] || null;
  return {
    week: { done: wk.filter((r) => r.done).length, total: wk.length },
    rate8: { done: done8, total: in8.length, pct: pct(done8, in8.length) },
    byDow: fromMask(mask).map((dow) => { const xs = in8.filter((r) => dowOf(r.day) === dow), dn = xs.filter((r) => r.done).length; return { dow, done: dn, total: xs.length, pct: pct(dn, xs.length) }; }),
    streak, next,
  };
}

// ---------- 알림 ----------
const kstAt = (day, start) => Date.parse(`${day}T${start}:00Z`) - KST;
/**
 * 지금 보낼 알림 — rows: 오늘 · 내일의 반복 계획 [{ plan_id, user_id, day, start, remind, … }] · sent: "plan_id:kind" 보낸 것
 *   kind "pre" = 미리 알림(start − remind 분) · "at" = 정각. 정각이 이미 됐으면 미리 알림은 건너뛰어요.
 * → { due: [{ …row, kind, at }], next: 다음 알람 시각(ms) | null }
 */
export function dueNotices(rows, sent, now) {
  const due = [], future = [];
  for (const r of rows) {
    if (!r.start || !TIME_RE.test(r.start)) continue;
    const t0 = kstAt(r.day, r.start), atDue = t0 <= now + DUE_EARLY;
    const slots = [...(r.remind > 0 && !atDue ? [["pre", t0 - r.remind * 60e3]] : []), ["at", t0]];
    for (const [kind, t] of slots) {
      if (sent.has(`${r.plan_id}:${kind}`)) continue;
      if (t <= now + DUE_EARLY) { if (t >= now - DUE_LATE) due.push({ ...r, kind, at: t }); }
      else future.push(t);
    }
  }
  return { due: due.sort((a, b) => a.at - b.at), next: future.length ? Math.min(...future) : null };
}
/** 같은 반복 · 같은 날의 회차가 여럿이면(미루기 · 넘기기) 하나만 — 그날 제 회차(own)가 먼저. rows: [{ rid, day, own, … }] */
export function oneEach(rows) {
  const pick = new Map();
  for (const r of rows) { const k = `${r.rid}:${r.day}`, o = pick.get(k); if (!o || (r.own && !o.own)) pick.set(k, r); }
  return [...pick.values()];
}
export const noticeText = ({ kind, text, start, mins, remind }) => ({
  title: text,
  body: `${kind === "pre" ? `${remind}분 뒤 시작` : "지금 시작"} · ${start}${mins ? ` · ${hm(mins)}` : ""}`,
});

// ---------- 끄기 · 고치기 ----------
/** 앞으로 할 회차인가 — 끄거나 고칠 때 이것만 빼요 (끝냄 · 못함 · 지난 시각 · 시각 없는 오늘 것은 남겨요) */
export function isFutureUndone(p, today, nowHM) {
  if (p.done || p.missed) return false;
  const day = String(p.period || "").slice(2);
  return day > today || (day === today && !!p.start && p.start > nowHM);
}

// ---------- 입력 검사 ----------
/** 만들기(전부) · 고치기(partial: 준 것만) → { ok, value: { text, mask, start, mins, remind } } | { error } */
export function cleanRoutine(b = {}, { partial = false } = {}) {
  const v = {}, has = (k) => !partial || b[k] !== undefined;
  if (has("text")) {
    const t = String(b.text ?? "").replace(/\s+/g, " ").trim();
    if (!t) return { error: "이름을 적어 주세요." };
    if (t.length > 200) return { error: "이름은 200자까지예요." };
    v.text = t;
  }
  if (has("days")) { const m = toMask(b.days); if (!m) return { error: "요일을 하나 이상 골라 주세요." }; v.mask = m; }
  if (has("start")) { if (!TIME_RE.test(String(b.start ?? ""))) return { error: "시각은 HH:MM 이에요." }; v.start = b.start; }
  if (has("mins")) { const n = b.mins === undefined ? 30 : Math.round(Number(b.mins)); if (!(n >= 5 && n <= 600)) return { error: "길이는 5분~600분이에요." }; v.mins = n; }
  if (has("remind")) { const n = b.remind === undefined ? 0 : Number(b.remind); if (!REMINDS.includes(n)) return { error: "미리 알림은 없음 · 5 · 10 · 30분 전이에요." }; v.remind = n; }
  return { ok: true, value: v };
}

// node --test scripts/routines.test.mjs — 반복 일정 계산 (src/lib/routines.js): 채울 날 · 기록 · 알림 시각 (서버 없이 도는 단위 검사)
import test from "node:test";
import assert from "node:assert/strict";
import { toMask, fromMask, fillDays, refOf, parseRef, refRange, routineStats, dueNotices, noticeText, isFutureUndone, cleanRoutine, oneEach, HORIZON } from "../src/lib/routines.js";

// 기준: 2026-12-04 (금)
const TODAY = "2026-12-04";
const MON_TUE_THU = toMask([1, 2, 4]);

test("요일을 비트로 바꾸고 되돌려요", () => {
  assert.equal(toMask([1, 2, 4]), 0b0010110);
  assert.deepEqual(fromMask(0b0010110), [1, 2, 4]);
  assert.equal(toMask([0, 6]), 0b1000001);
  assert.deepEqual(fromMask(toMask([6, 0, 0, 3])), [0, 3, 6], "겹침 · 순서 정리");
  for (const bad of [[], [7], [-1], [1.5], ["월"], null, undefined, "1,2"]) assert.equal(toMask(bad), 0, JSON.stringify(bad));
  assert.deepEqual(fromMask(0), []);
});

test("켜면 오늘부터 2주 안의 그 요일만 채워요", () => {
  assert.equal(HORIZON, 14);
  const r = fillDays({ mask: MON_TUE_THU, from: TODAY, filledTo: null, today: TODAY, skips: new Set() });
  assert.deepEqual(r.days, ["2026-12-07", "2026-12-08", "2026-12-10", "2026-12-14", "2026-12-15", "2026-12-17"]);
  assert.equal(r.to, "2026-12-17");
  // 금요일도 고르면 오늘(금) · 다음 주 금 (13일 뒤 = 12/17 목까지라 12/18 금은 아직)
  assert.deepEqual(fillDays({ mask: toMask([5]), from: TODAY, filledTo: null, today: TODAY, skips: new Set() }).days, ["2026-12-04", "2026-12-11"]);
  // 시작일(from)이 앞날이면 그날부터
  assert.deepEqual(fillDays({ mask: MON_TUE_THU, from: "2026-12-10", filledTo: null, today: TODAY, skips: new Set() }).days, ["2026-12-10", "2026-12-14", "2026-12-15", "2026-12-17"]);
  assert.deepEqual(fillDays({ mask: 0, from: TODAY, filledTo: null, today: TODAY, skips: new Set() }).days, []);
});

test("이미 채운 날은 다시 채우지 않아요", () => {
  const r = fillDays({ mask: MON_TUE_THU, from: "2026-11-20", filledTo: "2026-12-16", today: TODAY, skips: new Set() });
  assert.deepEqual(r.days, ["2026-12-17"], "12/17(목)만 새로");
  assert.equal(r.to, "2026-12-17");
  const none = fillDays({ mask: MON_TUE_THU, from: TODAY, filledTo: "2026-12-17", today: TODAY, skips: new Set() });
  assert.deepEqual(none.days, []); assert.equal(none.to, "2026-12-17");
  // 오래 안 열었으면 지난날은 건너뛰고 오늘부터 (지난날을 뒤늦게 만들지 않아요)
  assert.deepEqual(fillDays({ mask: MON_TUE_THU, from: "2026-11-01", filledTo: "2026-11-10", today: TODAY, skips: new Set() }).days[0], "2026-12-07");
});

test("지운 날은 다시 생기지 않아요", () => {
  const r = fillDays({ mask: MON_TUE_THU, from: TODAY, filledTo: null, today: TODAY, skips: new Set(["2026-12-08"]) });
  assert.ok(!r.days.includes("2026-12-08"));
  assert.equal(r.days.length, 5);
});

test("ref 만들고 읽기", () => {
  assert.equal(refOf("abc-1", "2026-12-07"), "routine:abc-1:2026-12-07");
  assert.deepEqual(parseRef("routine:abc-1:2026-12-07"), { id: "abc-1", day: "2026-12-07" });
  for (const bad of ["english:2026-12-07", "routine::2026-12-07", "routine:a b:2026-12-07", "routine:x:2026-13-01x", null, ""]) assert.equal(parseRef(bad), null, String(bad));
});

const inst = (day, done = 0, missed = 0) => ({ day, done, missed });
test("이번 주 · 8주 달성률 · 요일별 · 연속을 계산해요", () => {
  // 월 · 목 반복: 지난 4주는 월만 끝냄, 이번 주 월(11/30) 끝냄 · 목(12/3) 끝냄, 다음 주 것(앞날)은 셈 밖
  const rows = [
    inst("2026-11-02", 1), inst("2026-11-05", 0), inst("2026-11-09", 1), inst("2026-11-12", 0),
    inst("2026-11-16", 1), inst("2026-11-19", 0, 1), inst("2026-11-23", 1), inst("2026-11-26", 1),
    inst("2026-11-30", 1), inst("2026-12-03", 1), inst("2026-12-07", 0), inst("2026-12-10", 0),
    inst("2026-10-01", 1), // 8주(56일) 밖
  ];
  const s = routineStats(rows, { today: TODAY, mask: toMask([1, 4]) });
  assert.deepEqual(s.week, { done: 2, total: 2 }, "이번 주(11/30~12/6) 월 · 목");
  assert.deepEqual(s.rate8, { done: 7, total: 10, pct: 70 });
  assert.deepEqual(s.byDow, [{ dow: 1, done: 5, total: 5, pct: 100 }, { dow: 4, done: 2, total: 5, pct: 40 }]);
  assert.equal(s.streak, 4, "12/3 · 11/30 · 11/26 · 11/23 연속, 그 앞 11/19 못함");
  assert.equal(s.next, "2026-12-07");
  const empty = routineStats([], { today: TODAY, mask: toMask([1]) });
  assert.deepEqual(empty, { week: { done: 0, total: 0 }, rate8: { done: 0, total: 0, pct: null }, byDow: [{ dow: 1, done: 0, total: 0, pct: null }], streak: 0, next: null });
});

test("오늘 아직 안 한 건 달성률에서 빼요", () => {
  const rows = [inst("2026-12-03", 1), inst(TODAY, 0)];
  const s = routineStats(rows, { today: TODAY, mask: toMask([4, 5]) });
  assert.deepEqual(s.rate8, { done: 1, total: 1, pct: 100 });
  assert.equal(s.streak, 1);
  assert.deepEqual(s.week, { done: 1, total: 2 }, "이번 주 전체에는 오늘 것도 들어가요");
  assert.equal(s.next, TODAY, "다음 차례는 오늘");
  const s2 = routineStats([inst("2026-12-03", 1), inst(TODAY, 1)], { today: TODAY, mask: toMask([4, 5]) });
  assert.deepEqual(s2.rate8, { done: 2, total: 2, pct: 100 }); assert.equal(s2.streak, 2);
  const s3 = routineStats([inst("2026-12-03", 1), inst(TODAY, 0, 1)], { today: TODAY, mask: toMask([4, 5]) });
  assert.deepEqual(s3.rate8, { done: 1, total: 2, pct: 50 }, "오늘 '못함'으로 표시했으면 넣어요"); assert.equal(s3.streak, 0);
});

const KST = 9 * 3600e3, at = (day, hm) => Date.parse(`${day}T${hm}:00Z`) - KST;
test("정각과 미리 알림 시각을 골라요", () => {
  const rows = [{ plan_id: "p1", user_id: "u1", day: TODAY, start: "19:00", remind: 10, text: "영어 회화", mins: 60 }, { plan_id: "p2", user_id: "u1", day: "2026-12-05", start: "08:00", remind: 0, text: "러닝", mins: 30 }];
  let r = dueNotices(rows, new Set(), at(TODAY, "18:50"));
  assert.deepEqual(r.due.map((d) => [d.plan_id, d.kind]), [["p1", "pre"]]);
  assert.equal(r.next, at(TODAY, "19:00"));
  r = dueNotices(rows, new Set(["p1:pre"]), at(TODAY, "19:00"));
  assert.deepEqual(r.due.map((d) => [d.plan_id, d.kind]), [["p1", "at"]]);
  assert.equal(r.next, at("2026-12-05", "08:00"));
  r = dueNotices(rows, new Set(["p1:pre"]), at(TODAY, "19:30"));
  assert.deepEqual(r.due, [], "10분 넘게 지난 알림은 보내지 않아요");
  r = dueNotices(rows, new Set(), at(TODAY, "18:59") + 45e3);
  assert.deepEqual(r.due.map((d) => d.kind), ["at"], "20초 안쪽이면 정각 알림을 보내요 · 정각이 됐으면 미리 알림은 건너뛰어요");
  r = dueNotices(rows, new Set(["p1:pre", "p1:at", "p2:at"]), at(TODAY, "12:00"));
  assert.deepEqual(r, { due: [], next: null });
  assert.equal(r.due.length, 0);
  // 시각이 없는 건 건너뛰어요
  assert.deepEqual(dueNotices([{ plan_id: "p3", user_id: "u", day: TODAY, start: null, remind: 0 }], new Set(), at(TODAY, "12:00")), { due: [], next: null });
});

test("알림 글", () => {
  assert.deepEqual(noticeText({ kind: "at", text: "영어 회화", start: "19:00", mins: 60, remind: 10 }), { title: "영어 회화", body: "지금 시작 · 19:00 · 1시간" });
  assert.deepEqual(noticeText({ kind: "pre", text: "영어 회화", start: "19:00", mins: 45, remind: 10 }), { title: "영어 회화", body: "10분 뒤 시작 · 19:00 · 45분" });
});

test("끄거나 고칠 때는 앞으로 할 것만 빼요", () => {
  const p = (period, start, done = 0, missed = 0) => ({ period: "D:" + period, start, done, missed });
  const now = "19:00";
  assert.equal(isFutureUndone(p(TODAY, "18:00"), TODAY, now), false, "오늘 지난 시각");
  assert.equal(isFutureUndone(p(TODAY, "21:00"), TODAY, now), true);
  assert.equal(isFutureUndone(p(TODAY, "19:00"), TODAY, now), false, "지금 시작하는 건 남겨요");
  assert.equal(isFutureUndone(p("2026-12-05", "08:00"), TODAY, now), true);
  assert.equal(isFutureUndone(p("2026-12-03", "21:00"), TODAY, now), false);
  assert.equal(isFutureUndone(p("2026-12-05", "08:00", 1), TODAY, now), false, "끝낸 건 남겨요");
  assert.equal(isFutureUndone(p("2026-12-05", "08:00", 0, 1), TODAY, now), false, "못함 표시도 남겨요");
  assert.equal(isFutureUndone(p(TODAY, null), TODAY, now), false, "시각 없는 오늘 것은 남겨요");
});

test("cleanRoutine: 입력 검사", () => {
  assert.deepEqual(cleanRoutine({ text: "  영어 회화 ", days: [1, 2, 4], start: "19:00", mins: 60, remind: 10 }), { ok: true, value: { text: "영어 회화", mask: MON_TUE_THU, start: "19:00", mins: 60, remind: 10 } });
  assert.deepEqual(cleanRoutine({ text: "러닝", days: [6], start: "07:05" }).value, { text: "러닝", mask: toMask([6]), start: "07:05", mins: 30, remind: 0 }, "길이 30분 · 미리 알림 없음이 기본");
  const bad = (b) => cleanRoutine(b).error;
  assert.equal(bad({ text: "", days: [1], start: "19:00" }), "이름을 적어 주세요.");
  assert.equal(bad({ text: "x".repeat(201), days: [1], start: "19:00" }), "이름은 200자까지예요.");
  assert.equal(bad({ text: "a", days: [], start: "19:00" }), "요일을 하나 이상 골라 주세요.");
  assert.equal(bad({ text: "a", days: [1], start: "24:00" }), "시각은 HH:MM 이에요.");
  assert.equal(bad({ text: "a", days: [1], start: "7:00" }), "시각은 HH:MM 이에요.");
  assert.equal(bad({ text: "a", days: [1], start: "19:00", mins: 4 }), "길이는 5분~600분이에요.");
  assert.equal(bad({ text: "a", days: [1], start: "19:00", mins: 601 }), "길이는 5분~600분이에요.");
  assert.equal(bad({ text: "a", days: [1], start: "19:00", remind: 15 }), "미리 알림은 없음 · 5 · 10 · 30분 전이에요.");
  // 고칠 때(partial): 준 것만
  assert.deepEqual(cleanRoutine({ start: "20:30" }, { partial: true }), { ok: true, value: { start: "20:30" } });
  assert.deepEqual(cleanRoutine({ days: [0] }, { partial: true }).value, { mask: 1 });
  assert.equal(cleanRoutine({ days: [] }, { partial: true }).error, "요일을 하나 이상 골라 주세요.");
});

// ---------- 경계 · 빈틈 (변이 검사에서 살아남던 것) ----------
test("채운 끝 날이 2주 뒤보다 멀면 그대로 둬요", () => {
  assert.deepEqual(fillDays({ mask: MON_TUE_THU, from: TODAY, filledTo: "2026-12-30", today: TODAY }), { days: [], to: "2026-12-30" });
});

test("ref 의 날짜는 진짜 날짜만", () => {
  for (const ok of ["2026-01-05", "2026-10-31", "2026-12-19", "2026-12-20", "2026-12-09", "2026-11-30"]) assert.deepEqual(parseRef(`routine:r1:${ok}`), { id: "r1", day: ok }, ok);
  for (const bad of ["2026-00-10", "2026-13-10", "2026-12-00", "2026-12-32", "2026-12-40", "2026-1a-10"]) assert.equal(parseRef(`routine:r1:${bad}`), null, bad);
  assert.equal(parseRef("xroutine:abc:2026-12-07"), null, "앞에 다른 글자");
  assert.equal(parseRef("routine:abc:2026-12-07x"), null, "뒤에 다른 글자");
  assert.equal(parseRef("routine:" + "a".repeat(41) + ":2026-12-07"), null, "id 는 40자까지");
});

test("기록: 8주 첫날 · 일요일 · 미리 끝낸 앞날 · 순서 섞인 다음 차례", () => {
  // 8주 첫날(오늘 − 55일 = 10/10)은 넣고 그 전날은 빼요
  let s = routineStats([inst("2026-10-10", 1), inst("2026-10-09", 1)], { today: TODAY, mask: toMask([5, 6]) });
  assert.deepEqual(s.rate8, { done: 1, total: 1, pct: 100 });
  // 이번 주 일요일(12/6)도 이번 주
  s = routineStats([inst("2026-12-06", 0), inst("2026-12-07", 0)], { today: TODAY, mask: toMask([0, 1]) });
  assert.deepEqual(s.week, { done: 0, total: 1 });
  // 앞날 회차를 미리 끝냈어도 달성률 · 연속에는 그날이 와야 들어가요
  s = routineStats([inst("2026-12-03", 0), inst("2026-12-07", 1)], { today: TODAY, mask: toMask([1, 4]) });
  assert.deepEqual(s.rate8, { done: 0, total: 1, pct: 0 }); assert.equal(s.streak, 0);
  // 다음 차례는 날짜 순서로 가장 이른 것
  assert.equal(routineStats([inst("2026-12-10"), inst("2026-12-07"), inst("2026-12-08")], { today: TODAY, mask: MON_TUE_THU }).next, "2026-12-07");
});

test("알림 경계: 20초 일찍 · 10분 늦게 · 여러 개는 시각 순서", () => {
  const row = (id, start, remind = 0) => ({ plan_id: id, user_id: "u", day: TODAY, start, remind, text: id, mins: 30 });
  const t0 = at(TODAY, "19:00");
  assert.deepEqual(dueNotices([row("a", "19:00")], new Set(), t0 - 20e3).due.map((d) => d.kind), ["at"], "정각 20초 전까지는 보내요");
  assert.deepEqual(dueNotices([row("a", "19:00")], new Set(), t0 - 21e3).due, [], "그보다 이르면 아직");
  assert.deepEqual(dueNotices([row("a", "19:00")], new Set(), t0 + 10 * 60e3).due.map((d) => d.kind), ["at"], "10분 늦은 것까지는 보내요");
  assert.deepEqual(dueNotices([row("a", "19:00")], new Set(), t0 + 10 * 60e3 + 1).due, [], "그보다 늦으면 안 보내요");
  assert.deepEqual(dueNotices([row("a", "19:00", 10)], new Set(), t0 - 20e3).due.map((d) => d.kind), ["at"], "정각이 20초 안이면 미리 알림은 건너뛰어요");
  assert.deepEqual(dueNotices([row("a", "19:00", 10)], new Set(), t0 - 21e3).due.map((d) => d.kind), ["pre"]);
  const both = dueNotices([row("late", "19:00"), row("early", "18:55")], new Set(), t0);
  assert.deepEqual(both.due.map((d) => [d.plan_id, d.at]), [["early", at(TODAY, "18:55")], ["late", t0]]);
  assert.deepEqual(dueNotices([row("bad", "25:00")], new Set(), t0), { due: [], next: null }, "잘못된 시각은 건너뛰어요");
});

test("같은 날 같은 반복은 한 번만 알려요 (미룬 회차와 겹치면 그날 제 회차)", () => {
  const moved = { rid: "r1", day: TODAY, own: false, plan_id: "moved" }, mine = { rid: "r1", day: TODAY, own: true, plan_id: "mine" }, other = { rid: "r2", day: TODAY, own: false, plan_id: "o" }, tom = { rid: "r1", day: "2026-12-05", own: true, plan_id: "t" };
  assert.deepEqual(oneEach([moved, mine, other, tom]).map((r) => r.plan_id), ["mine", "o", "t"]);
  assert.deepEqual(oneEach([mine, moved]).map((r) => r.plan_id), ["mine"]);
  assert.deepEqual(oneEach([moved, { ...moved, plan_id: "moved2" }]).map((r) => r.plan_id), ["moved"], "둘 다 미룬 것이면 먼저 것");
});

test("알림 글 · 앞으로 할 회차: 빈 값", () => {
  assert.deepEqual(noticeText({ kind: "at", text: "명상", start: "07:00", mins: null, remind: 0 }), { title: "명상", body: "지금 시작 · 07:00" });
  assert.equal(isFutureUndone({ start: "21:00", done: 0, missed: 0 }, TODAY, "19:00"), false, "날짜 없는 줄은 빼지 않아요");
});

test("cleanRoutine: 경계 · 고칠 때 준 것만", () => {
  assert.equal(cleanRoutine({ text: "x".repeat(200), days: [1], start: "19:00" }).value.text.length, 200);
  assert.equal(cleanRoutine({ text: " 영어   회화\t반복 ", days: [1], start: "19:00" }).value.text, "영어 회화 반복", "빈칸은 하나로");
  assert.equal(cleanRoutine({ text: "a", days: [1], start: "19:00", mins: 5 }).value.mins, 5);
  assert.equal(cleanRoutine({ text: "a", days: [1], start: "19:00", mins: 600 }).value.mins, 600);
  for (const bad of ["x19:00", "19:00x", "19:60"]) assert.equal(cleanRoutine({ text: "a", days: [1], start: bad }).error, "시각은 HH:MM 이에요.", bad);
  assert.equal(cleanRoutine({ text: "a", days: [1] }).error, "시각은 HH:MM 이에요.", "시각이 없으면");
  assert.equal(cleanRoutine({ days: [1], start: "19:00" }).error, "이름을 적어 주세요.", "이름이 없으면");
  assert.equal(cleanRoutine({ text: null, days: [1], start: "19:00" }).error, "이름을 적어 주세요.");
  assert.deepEqual(cleanRoutine({ text: " 새 이름 " }, { partial: true }).value, { text: "새 이름" });
  assert.deepEqual(cleanRoutine({ mins: 45 }, { partial: true }).value, { mins: 45 });
  assert.deepEqual(cleanRoutine({ remind: 5 }, { partial: true }).value, { remind: 5 });
  assert.deepEqual(cleanRoutine({}, { partial: true }).value, {});
});

// ---------- 속성 기반 (시드 고정 무작위 300번) ----------
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ID = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-";
test("속성: ref 는 만들고 읽으면 그대로 · 범위는 그 앞부분만", () => {
  const r = rng(20261207), pick = (s) => s[Math.floor(r() * s.length)], word = (n) => Array.from({ length: n }, () => pick(ID)).join("");
  for (let i = 0; i < 300; i++) {
    const id = word(1 + Math.floor(r() * 40)), day = new Date(Date.UTC(2000, 0, 1) + Math.floor(r() * 40000) * 864e5).toISOString().slice(0, 10);
    assert.deepEqual(parseRef(refOf(id, day)), { id, day }, refOf(id, day));
    const [lo, hi] = refRange(`routine:${id}:`), inside = refOf(id, day), other = refOf(word(1 + Math.floor(r() * 40)), day);
    assert.ok(lo <= inside && inside < hi, inside);
    assert.equal(lo <= other && other < hi, other.startsWith(`routine:${id}:`), other);
    const [alo, ahi] = refRange("routine:");
    assert.ok(alo <= inside && inside < ahi);
    assert.ok(!("routine;" >= alo && "routine;" < ahi) && !("english:" + day >= alo && "english:" + day < ahi));
  }
});
test("속성: 요일 비트는 되돌리면 같은 집합 · 채운 날은 늘 그 요일 · 2주 안 · 지운 날 밖", () => {
  const r = rng(7);
  for (let i = 0; i < 300; i++) {
    const days = [0, 1, 2, 3, 4, 5, 6].filter(() => r() < 0.4), mask = toMask(days);
    assert.deepEqual(fromMask(mask), days);
    const today = new Date(Date.UTC(2026, 0, 1) + Math.floor(r() * 700) * 864e5).toISOString().slice(0, 10);
    const add = (n) => new Date(Date.parse(today) + n * 864e5).toISOString().slice(0, 10);
    const skips = new Set([add(Math.floor(r() * 14))]), filledTo = r() < 0.5 ? null : add(Math.floor(r() * 20) - 3);
    const { days: out, to } = fillDays({ mask, from: add(Math.floor(r() * 10) - 5), filledTo, today, skips });
    for (const d of out) { assert.ok(days.includes(new Date(d + "T00:00:00Z").getUTCDay())); assert.ok(d >= today && d <= add(13) && !skips.has(d)); if (filledTo) assert.ok(d > filledTo); }
    assert.deepEqual([...out].sort(), out); assert.equal(new Set(out).size, out.length);
    assert.equal(to, filledTo && filledTo > add(13) ? filledTo : add(13));
  }
});

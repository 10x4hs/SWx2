// node --test scripts/routines.test.mjs — 반복 일정 계산 (src/lib/routines.js): 채울 날 · 기록 · 알림 시각 (서버 없이 도는 단위 검사)
import test from "node:test";
import assert from "node:assert/strict";
import { toMask, fromMask, fillDays, refOf, parseRef, routineStats, dueNotices, noticeText, isFutureUndone, cleanRoutine, HORIZON } from "../src/lib/routines.js";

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

// node --test scripts/report.test.mjs — 주간 리포트 계산 (public/js/report-data.js)
import test from "node:test";
import assert from "node:assert/strict";
import { weekInfo, isoWeekOf, catOf, resultOf, buildReport, toMarkdown, hm, hmc, clock } from "../public/js/report-data.js";

const W = weekInfo("2026-W50");
const NOW = { day: "2026-12-08", min: 12 * 60 }; // 화요일 12:00
const P = (day, text, start, mins, extra = {}) => ({ period: "D:" + day, text, start, mins, done: 0, missed: 0, ...extra });

test("주차에서 월요일부터 일요일까지 날짜를 구해요", () => {
  assert.deepEqual(W.days, ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
  assert.equal(W.key, "W:2026-W50"); assert.equal(W.prev, "2026-W49"); assert.equal(W.next, "2026-W51"); assert.equal(W.month, "M:2026-12");
  assert.equal(W.label, "12월 7일 – 13일");
  assert.equal(weekInfo("W:2026-W50").week, "2026-W50");
  const y = weekInfo("2026-W01"); // 해를 넘는 주
  assert.equal(y.days[0], "2025-12-29"); assert.equal(y.prev, "2025-W52"); assert.equal(y.label, "12월 29일 – 1월 4일"); assert.equal(y.month, "M:2026-01");
  assert.equal(weekInfo("2026-W53").days[0], "2026-12-28", "2026 은 53주까지 (1월 1일이 목요일)"); assert.equal(weekInfo("2027-W53"), null, "2027 은 52주까지");
  assert.equal(weekInfo("2020-W53").days[0], "2020-12-28");
  for (const bad of ["", null, "2026-50", "2026-W00", "2026-W54", "x2026-W50"]) assert.equal(weekInfo(bad), null, String(bad));
  assert.equal(isoWeekOf("2026-12-08"), "2026-W50"); assert.equal(isoWeekOf("2027-01-01"), "2026-W53"); assert.equal(isoWeekOf("2026-12-28"), "2026-W53"); assert.equal(isoWeekOf("2026-01-01"), "2026-W01");
});

test("이름이나 프로젝트로 분야를 나눠요", () => {
  assert.equal(catOf("아무거나", "Vertas"), "Vertas", "프로젝트가 먼저");
  assert.equal(catOf("Period 2 · Data Structures"), "수업 · 시험");
  assert.equal(catOf("Exam 1 · Common Math 2"), "수업 · 시험");
  assert.equal(catOf("Study math"), "공부");
  assert.equal(catOf("Go to gym"), "운동");
  assert.equal(catOf("Vibecoding - Vertas update"), "코딩 · 일");
  assert.equal(catOf("Sleep"), "잠");
  assert.equal(catOf("Lunch"), "생활 · 쉼");
  assert.equal(catOf("주간 계획 짜기"), "기타");
  assert.equal(catOf("", "  "), "기타");
  assert.equal(catOf(null), "기타");
});

test("끝낸 비율은 이미 지난 계획만으로 세요", () => {
  const plans = [P("2026-12-07", "A", "09:00", 60, { done: 1 }), P("2026-12-07", "B", "10:00", 30, { missed: 1 }), P("2026-12-07", "C", "11:00", 30), P("2026-12-08", "D", "11:00", 60), P("2026-12-08", "E", "13:00", 30), P("2026-12-09", "F", "09:00", 30)];
  const r = buildReport({ week: W, plans, now: NOW });
  assert.deepEqual(r.days[0].rows.map((x) => x.res), ["ok", "miss", "no"]);
  assert.deepEqual(r.days[1].rows.map((x) => x.res), ["no", "future"], "11:00–12:00 은 끝 시각이 지금(12:00) = 지난 것 · 13:00 은 예정");
  assert.equal(resultOf({ start: "11:00", mins: 60 }, "2026-12-08", NOW), "no", "끝 시각 = 지금 → 지남");
  assert.equal(resultOf({ start: "11:00", mins: 61 }, "2026-12-08", NOW), "future");
  assert.equal(resultOf({ start: null }, "2026-12-08", NOW), "future", "시각 없으면 그날 끝까지");
  assert.equal(resultOf({ start: null }, "2026-12-07", NOW), "no");
  assert.equal(r.totals.n, 4); assert.equal(r.totals.done, 1); assert.equal(r.totals.rate, 25); assert.equal(r.totals.all, 6);
  assert.equal(r.totals.planMin, 240); assert.equal(r.totals.doneMin, 60); assert.equal(r.days[2].rows[0].res, "future");
  assert.equal(r.days[0].rows[0].end, "10:00"); assert.equal(r.totals.missed, 1);
});

test("같은 시각에 겹친 계획을 표시해요", () => {
  const plans = [P("2026-12-07", "가", "19:35", 55, { done: 1 }), P("2026-12-07", "나", "19:35", 55, { done: 1 }), P("2026-12-07", "다", "20:30", 10, { done: 1 }), P("2026-12-07", "라", "21:00", 0, { done: 1 }), P("2026-12-07", "마", "21:00", 30, { done: 1 })];
  const r = buildReport({ week: W, plans, now: NOW });
  assert.deepEqual(r.days[0].rows.map((x) => [x.text, x.overlap]), [["가", true], ["나", true], ["다", false], ["라", false], ["마", false]], "딱 붙은 건 겹침 아님 · 길이 0 은 겹침으로 안 쳐요");
  assert.deepEqual(r.facts.find((f) => f[0] === "같은 시각에 겹친 계획"), ["같은 시각에 겹친 계획", "2개", "시간이 겹치게 잡힌 계획이에요"]);
});

test("자주 못한 일과 지난주 비교를 사실로 뽑아요", () => {
  const plans = [
    P("2026-12-07", "Study math", "16:20", 20, { missed: 1 }), P("2026-12-07", "Study math", "16:45", 20, { missed: 1 }), P("2026-12-07", "Study math", "17:10", 20),
    P("2026-12-07", "HIghthon Tasking", "21:25", 65, { done: 1 }), P("2026-12-07", "Sleep", "01:30", 320, { done: 1 }), P("2026-12-07", "Lunch", "12:40", 20, { done: 1 }),
  ];
  const prev = [P("2026-12-01", "x", "09:00", 30, { done: 1 }), P("2026-12-01", "y", "10:00", 30, { missed: 1 }), P("2026-12-02", "z", "10:00", 30)];
  const r = buildReport({ week: W, plans, prevPlans: prev, now: NOW });
  const f = Object.fromEntries(r.facts.map(([k, b, s]) => [k, [b, s]]));
  assert.deepEqual(f["자주 못한 일"], ["Study math ×3", "같은 이름으로 두 번 넘게 못했어요"]);
  assert.deepEqual(f["가장 길게 한 일 (잠 빼고)"], ["HIghthon Tasking", "월요일 21:25 · 1시간 5분"]);
  assert.equal(r.totals.rate, 50); assert.equal(r.totals.prevRate, 33);
  assert.deepEqual(f["지난주와 비교"], ["달성률 +17%p", "끝낸 시간 +6시간 15분"]);
  assert.deepEqual(f["가장 밀린 날"], ["월요일 12/7", "6개 중 3개 끝냄"]);
  assert.deepEqual(f["가장 잘 끝낸 시간대"], ["15–18시", "그 시간 계획의 0%를 끝냈어요 (3개)"], "3개 넘는 밴드가 15–18시 하나뿐"); // 16:20 · 16:45 · 17:10
  assert.deepEqual(r.cats.map((c) => c.name), ["잠", "코딩 · 일", "생활 · 쉼"]);
  assert.equal(r.heat[0][21], 35); assert.equal(r.heat[0][22], 30); assert.equal(r.heat[0][1], 0, "잠은 히트맵에서 빼요");
});

test("집중 기록이 없는 주는 집중 칸을 빼요", () => {
  const r0 = buildReport({ week: W, plans: [P("2026-12-07", "A", "09:00", 60, { done: 1, focus_mins: 0 })], now: NOW });
  assert.equal(r0.hasFocus, false);
  assert.doesNotMatch(toMarkdown(r0), /집중/);
  const r1 = buildReport({ week: W, plans: [P("2026-12-07", "A", "09:00", 60, { done: 1, focus_mins: 42.4 })], now: NOW });
  assert.equal(r1.hasFocus, true); assert.equal(r1.totals.focusMin, 42);
  assert.match(toMarkdown(r1), /\| 0:42 \|/);
});

test("리포트를 마크다운으로 바꿔요", () => {
  const plans = [P("2026-12-07", "A | B 파이프", "09:00", 60, { done: 1, ref: "routine:r1:2026-12-07", priority: "xhigh" }), P("2026-12-07", "체크할 일", null, null, { status: "doing" }), P("2026-12-07", "끝낸 체크", null, null, { done: 1 })];
  const r = buildReport({ week: W, plans, weekGoals: [{ text: "목표 하나", done: 1, priority: "xhigh" }, { text: "목표 둘", done: 0 }], monthGoals: [{ text: "달 목표", done: 0 }],
    board: [{ text: "보드 일", status: null, due: "2026-12-05" }, { text: "하는 일", status: "c2" }, { text: "끝", status: "done", done: 1 }], cols: [{ id: "c1", name: "할 일" }, { id: "c2", name: "하는 중" }],
    routines: [{ id: "r1", text: "수영", days: [1, 2, 4], start: "07:00", stats: { rate8: { pct: 81 }, streak: 7 } }], now: NOW });
  const m = toMarkdown(r, { who: "hsk" });
  assert.match(m, /^---\ntype: weekly-report\nweek: 2026-W50\nfrom: 2026-12-07\nto: 2026-12-13\nmade: 2026-12-08 12:00\nplan_rate: 100\ndone: 1\/1\n/);
  assert.match(m, /who: hsk/);
  assert.match(m, /# 주간 리포트 · 2026-W50 \(12월 7일 – 13일\)/);
  assert.match(m, /\| 09:00–10:00 \| A \\\| B 파이프 ↻ \(xhigh\) \| 1:00 \| ✓ 끝냄 \|/, "표 안의 | 는 \\| 로");
  assert.match(m, /- \[ \] 체크할 일 \(하는 중\)/); assert.match(m, /- \[x\] 끝낸 체크/);
  assert.match(m, /- \[x\] 목표 하나 \(xhigh\)/); assert.match(m, /- \[ \] 목표 둘/); assert.match(m, /\*\*이번 달 \(0 \/ 1\)\*\*/);
  assert.match(m, /\| 할 일 \(1\) \| 하는 중 \(1\) \| 끝냄 \(1\) \|/); assert.match(m, /보드 일 · 마감 12\/5 · \*\*밀림\*\*/);
  assert.ok(m.split("\n").includes("| 수영 07:00 | ● ·   ·       | 1/1 | 81% | 7회 |"), "반복 줄: 월 했음 · 화 · 목 아직 · 나머지 요일 빈칸");
  assert.equal(r.routines[0].per[0], "ok"); assert.equal(r.routines[0].per[1], "none", "화요일 회차가 없으면 비어 있어요"); assert.equal(r.routines[0].per[2], "off");
  assert.equal(r.board[0].top[0].late, true);
  assert.match(m, /## 눈에 띈 것/);
  const fut = toMarkdown(buildReport({ week: W, plans: [P("2026-12-10", "앞날", "09:00", 30)], now: NOW }));
  assert.match(fut, /\| 목 12\/10 \| 0:30 \| 0:00 \| 예정 1 \|/, "아직 안 온 날은 0/0 대신 예정 n");
  assert.equal(cellSafe(m), true);
});
const cellSafe = (m) => m.split("\n").filter((l) => l.startsWith("| 09:00")).every((l) => l.split(/(?<!\\)\|/).length === 6);

test("빈 주도 리포트가 돼요", () => {
  const r = buildReport({ week: W, now: NOW });
  assert.equal(r.totals.rate, null); assert.equal(r.totals.n, 0); assert.deepEqual(r.facts, []); assert.deepEqual(r.cats, []);
  const m = toMarkdown(r);
  assert.match(m, /plan_rate: null/); assert.match(m, /기록 없음/); assert.match(m, /- 없음/); assert.doesNotMatch(m, /NaN|undefined|Infinity/);
  assert.equal(r.board.length, 1, "칸 정보가 없으면 '할 일' 한 칸"); assert.equal(r.board[0].name, "할 일");
});

test("시간 글자", () => {
  assert.equal(hm(45), "45분"); assert.equal(hm(60), "1시간"); assert.equal(hm(125), "2시간 5분");
  assert.equal(hmc(0), "0:00"); assert.equal(hmc(345), "5:45"); assert.equal(clock(1450), "00:10", "자정 넘김");
});

// 주간 리포트 정답 파일용 '가장자리' 한 주 (scripts/report.test.mjs) — 지난 주 · 집중 없음 · 지난주보다 떨어짐 · 빠진 값 · 보드 칸 갈래 · 줄바꿈 글
//   2026-12-08 에 결과를 한 줄씩 검산하고 고정했어요
import { weekInfo } from "../../public/js/report-data.js";
export const W = weekInfo("2026-W49"), NOW = { day: "2026-12-08", min: 9 * 60 };
const P = (day, text, start, mins, extra = {}) => ({ period: "D:" + day, text, start, mins, done: 0, missed: 0, ...extra });
export const INPUT = {
  week: W, now: NOW, weekStart: 100, weekEnd: 200,
  plans: [
    P("2026-11-30", "첫 줄\n둘째 줄", "09:00", 30, { done: 1, project: "Vertas" }), P("2026-11-30", undefined, "10:00", "45", { missed: 1 }), P("2026-11-30", "길이 이상", "11:00", -5),
    P("2026-11-30", "잠 자기", "23:30", 60, { done: 1 }), P("2026-12-01", "run 5k", "06:00", 30), P("2026-12-01", "run 5k", "07:00", 30), P("2026-12-01", "run 5k", "08:00", 30, { done: 1 }),
    P("2026-12-02", "수영", "07:00", 60, { ref: "routine:r9:2026-12-02", missed: 1 }), P("2026-12-03", "점심", "12:00", 30, { done: 1 }),
    { period: "W:2026-W49", text: "주 목표 (계획 아님)", start: null, mins: null, done: 0, missed: 0 }, P("2026-12-09", "다음 주 것", "09:00", 30),
  ],
  prevPlans: [P("2026-11-23", "a", "09:00", 30, { done: 1 }), P("2026-11-24", "b", "09:00", 30, { done: 1 }), P("2026-11-25", "c", null, null, { done: 1 })],
  nextPlans: [P("2026-12-07", "다음", "09:00", null), P("2026-12-08", "시각 없음", null, null)],
  weekGoals: [{ text: "목표 A", done: 0 }], monthGoals: [],
  board: [{ text: "상태 없음" }, { text: "모르는 칸", status: "x1" }, { text: "끝 표시만", done: 1, done_at: 150 }, { text: "칸만 끝", status: "done", done_at: 50 }, { text: "마감 지난 끝", status: "done", done: 1, due: "2026-12-01", done_at: 120 }],
  cols: [],
  routines: [{ id: "r9", text: "수영", start: "07:00", stats: {} }, { id: "r8", text: "요일 없음" }],
};

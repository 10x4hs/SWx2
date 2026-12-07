// 주간 리포트 정답 파일용 예시 한 주 (scripts/report.test.mjs) — 2026-12-08 에 결과를 한 줄씩 검산하고 고정했어요
import { weekInfo } from "../../public/js/report-data.js";
export const W = weekInfo("2026-W50"), NOW = { day: "2026-12-10", min: 15 * 60 + 5 };
const P = (day, text, start, mins, extra = {}) => ({ period: "D:" + day, text, start, mins, done: 0, missed: 0, ...extra });
export const INPUT = {
  week: W, now: NOW, weekStart: 1000, weekEnd: 9000,
  plans: [
    P("2026-12-07", "Sleep", "00:30", 400, { done: 1 }), P("2026-12-07", "수영", "07:30", 60, { done: 1, ref: "routine:r1:2026-12-07" }), P("2026-12-07", "Period 1 · English", "08:40", 50, { done: 1, focus_mins: 40 }),
    P("2026-12-07", "Study math", "16:20", 20, { missed: 1 }), P("2026-12-07", "Study math", "16:45", 20, { missed: 1 }), P("2026-12-07", "Vibecoding - Vertas", "19:30", 90, { done: 1, priority: "xhigh", focus_mins: 75 }),
    P("2026-12-07", "Watching AI tools", "19:30", 30, { done: 1 }), P("2026-12-07", "Lunch", "12:30", 30, { done: 1 }), P("2026-12-07", "시험 범위 정리", null, null, { status: "doing" }),
    P("2026-12-08", "수영", "07:30", 60, { ref: "routine:r1:2026-12-08" }), P("2026-12-08", "Study math", "16:20", 40), P("2026-12-08", "Go to gym", "20:40", 30, { done: 1 }), P("2026-12-08", "끝낸 체크", null, null, { done: 1 }),
    P("2026-12-09", "Exam 1 · Math", "09:00", 50, { done: 1 }), P("2026-12-09", "Exam 2 · Social", "10:10", 50, { done: 1 }), P("2026-12-09", "Breaking time", "11:00", 10, { done: 1 }),
    P("2026-12-10", "Exam 1 · Science", "09:00", 50, { done: 1 }), P("2026-12-10", "Study for Korean", "14:00", 60, { done: 1 }), P("2026-12-10", "Plannig the Future", "23:00", 60),
    P("2026-12-11", "Exam 1 · English", "09:00", 50),
  ],
  prevPlans: [P("2026-11-30", "Study math", "16:00", 60, { done: 1 }), P("2026-11-30", "Go to gym", "20:00", 30, { missed: 1 }), P("2026-12-01", "Vibecoding", "19:00", 60, { done: 1 }), P("2026-12-02", "Lunch", "12:00", 30)],
  nextPlans: [P("2026-12-14", "Period 1", "08:40", 50), P("2026-12-15", "Period 2", "09:40", 50)],
  weekGoals: [{ text: "Vertas 완성 및 문서", done: 0, priority: "xhigh" }, { text: "시험 잘 보기", done: 1, priority: "medium" }],
  monthGoals: [{ text: "포트폴리오 정리", done: 0 }],
  board: [{ text: "해독 판정", status: "doing" }, { text: "보고서 | 초안", status: null, due: "2026-12-09" }, { text: "끝낸 보드", status: "done", done: 1, done_at: 2000 }, { text: "옛날에 끝낸 보드", status: "done", done: 1, done_at: 500 }],
  cols: [{ id: "todo", name: "할 일" }, { id: "doing", name: "진행 중" }, { id: "done", name: "완료" }],
  routines: [{ id: "r1", text: "수영", days: [1, 2, 4], start: "07:30", stats: { rate8: { pct: 81 }, streak: 7 } }],
};

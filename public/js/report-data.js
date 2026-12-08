// 주간 리포트 계산 (2026-12-08) — 브라우저 · node 둘 다에서 도는 순수 함수 (DOM · fetch 없음). 화면은 views/report.js, 검사는 scripts/report.test.mjs
//   weekInfo("2026-W50") → 그 주 날짜 · 앞뒤 주차 · 달 · buildReport(자료) → 화면 · PDF · MD 가 같이 쓰는 한 덩어리 · toMarkdown(리포트) → .md 글
//   비율은 '이미 지난' 계획만으로 세요 (끝냄 · 못함 · 끝 시각이 지남) — 아직 오지 않은 계획은 '예정'
const DAY = 864e5;
export const DOW = ["월", "화", "수", "목", "금", "토", "일"];
const pad = (n) => String(n).padStart(2, "0");
const ymd = (t) => new Date(t).toISOString().slice(0, 10);
export const toMin = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
export const clock = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
export const hmc = (m) => `${Math.floor(m / 60)}:${pad(m % 60)}`;
export const hm = (m) => (m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}` : `${m}분`);
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8)}`;

/** ISO 주차 "2026-W50" (또는 "W:2026-W50") → { week, key, days[7], prev, next, month, label } · 잘못된 글이면 null */
export function weekInfo(w) {
  const m = /^(?:W:)?(\d{4})-W(\d{2})$/.exec(String(w));
  if (!m) return null;
  const y = +m[1], n = +m[2]; // 범위(1–53 · 그해에 W53 이 있나)는 아래 되돌려 맞춰 보기가 함께 걸러요
  const jan4 = Date.UTC(y, 0, 4), mon1 = jan4 - ((new Date(jan4).getUTCDay() + 6) % 7) * DAY, mon = mon1 + (n - 1) * 7 * DAY;
  if (isoWeekOf(ymd(mon)) !== `${y}-W${pad(n)}`) return null; // 53주가 없는 해의 W53
  const days = Array.from({ length: 7 }, (_, i) => ymd(mon + i * DAY));
  return { week: `${y}-W${pad(n)}`, key: `W:${y}-W${pad(n)}`, days, prev: isoWeekOf(ymd(mon - 7 * DAY)), next: isoWeekOf(ymd(mon + 7 * DAY)), month: `M:${days[3].slice(0, 7)}`, label: `${+days[0].slice(5, 7)}월 ${+days[0].slice(8)}일 – ${days[6].slice(5, 7) === days[0].slice(5, 7) ? "" : `${+days[6].slice(5, 7)}월 `}${+days[6].slice(8)}일` };
}
/** 날짜 "2026-12-08" → ISO 주차 "2026-W50" */
export function isoWeekOf(day) {
  const t = Date.parse(day), dow = (new Date(t).getUTCDay() + 6) % 7, thu = t + (3 - dow) * DAY, y = new Date(thu).getUTCFullYear();
  return `${y}-W${pad(1 + Math.floor((thu - Date.UTC(y, 0, 1)) / (7 * DAY)))}`;
}

// ---------- 분야: 보드 프로젝트가 먼저, 없으면 이름으로 ----------
//   영어는 단어 경계(\b)로 — 'workout' 이 일(work)로, 'brunch' 가 운동(run)으로 가지 않게. 위에서부터 먼저 맞는 쪽 (구체적인 것 먼저)
export const CATS = [
  ["수업 · 시험", /^(period|exam|class|lecture)\b(?!\s*prep)|교시|수업|시험\s?(\d|날)|중간고사|기말고사/i],
  ["잠", /^(sleep|nap)\b|^잠(\s|$)|수면|낮잠/i], // 한글은 \b 로 끊기지 않아요 (\w 가 아니라서) — 공백이나 끝으로
  ["운동", /\b(gym|workout|run|running|jog|swim|swimming|yoga|walk|stretch|stretching|p\.?e\.?)\b|운동|러닝|헬스|수영|체육|요가|스트레칭|산책/i],
  ["공부", /\b(stud(y|ying)|homework|math|english|korean|science|read|reading|newsletter|lecture|review|paper|exam prep)\b|공부|숙제|수학|영어|국어|과학|읽기|독서|강의|리뷰|논문|문제|단어/i],
  ["코딩 · 일", /\b(cod(e|ing)|vibecoding|dev|project|meeting|work|deploy|hackathon|highthon|vertas)\b|vibecod|개발|프로젝트|회의|미팅|업무|배포/i],
  ["생활 · 쉼", /\b(lunch|dinner|breakfast|brunch|meal|shower|break|breaking|laundry|clean|cleaning|ready|packing|roll call|music)\b|식사|점심|저녁|아침|밥|샤워|쉬|휴식|빨래|청소|준비|음악/i],
];
export function catOf(text, project = null) {
  if (project && String(project).trim()) return String(project).trim();
  for (const [name, re] of CATS) if (re.test(String(text ?? ""))) return name;
  return "기타";
}

/** 계획 하나의 결과: ok 끝냄 · miss 못함 · no 지났는데 안 함 · future 예정 */
export const lenOf = (p) => (Number(p.mins) > 0 ? Number(p.mins) : 30); // NaN > 0 은 거짓이라 이상한 값도 30 // 길이가 비면 30분 (day.js · plan-clip 과 같게)
export function resultOf(p, day, now) {
  if (p.done) return "ok";
  if (p.missed) return "miss";
  const end = p.start ? toMin(p.start) + lenOf(p) : 24 * 60;
  return day < now.day || (day === now.day && end <= now.min) ? "no" : "future";
}

/**
 * 리포트 한 덩어리
 * @param {object} a
 *   week: weekInfo(...) · plans: 그 주 하루 계획 [{ period:"D:…", text, start, mins, done, missed, priority, ref, focus_mins, project }]
 *   prevPlans: 지난주 하루 계획 · weekGoals · monthGoals: [{ text, done, priority }] · board: [{ text, status, due, done, project }] · cols: [{ id, name }]
 *   routines: [{ id, text, days:[0..6], start, mins, stats }] · nextPlans: 다음 주 하루 계획 · now: { day:"YYYY-MM-DD", min } (KST)
 */
export function buildReport({ week, plans = [], prevPlans = [], weekGoals = [], monthGoals = [], board = [], cols = [], routines = [], nextPlans = [], now, weekStart = -Infinity, weekEnd = Infinity }) {
  const byDay = new Map(week.days.map((d) => [d, []]));
  for (const p of plans) { const d = String(p.period).slice(2); if (byDay.has(d)) byDay.get(d).push(p); }
  const days = week.days.map((day, i) => {
    const all = byDay.get(day), timed = all.filter((p) => p.start).sort((a, b) => toMin(a.start) - toMin(b.start) || String(a.text).localeCompare(String(b.text)));
    const rows = timed.map((p) => ({ start: p.start, end: clock(toMin(p.start) + lenOf(p)), mins: lenOf(p), text: String(p.text || ""), res: resultOf(p, day, now), focus: Math.max(0, Math.round(+p.focus_mins || 0)), cat: catOf(p.text, p.project), routine: /^routine:/.test(p.ref || ""), prio: p.priority || null, overlap: false }));
    for (let a = 0; a + 1 < rows.length; a++) for (let b = a + 1; b < rows.length; b++) {
      const s1 = toMin(rows[a].start), s2 = toMin(rows[b].start);
      if (s2 >= s1 + rows[a].mins) break; // 시작 순서라 뒤는 더 늦어요
      rows[a].overlap = true; rows[b].overlap = true; // 길이는 늘 1분 이상 (lenOf)
    }
    const closed = rows.filter((r) => r.res !== "future"), ok = rows.filter((r) => r.res === "ok");
    return { day, dow: DOW[i], rows, loose: all.filter((p) => !p.start).map((p) => ({ text: String(p.text || ""), done: !!p.done, status: p.status || null })),
      n: closed.length, all: rows.length, done: ok.length, missed: rows.filter((r) => r.res === "miss").length,
      planMin: sum(rows, "mins"), doneMin: sum(ok, "mins"), focusMin: sum(rows, "focus") };
  });
  const rows = days.flatMap((d) => d.rows.map((r) => ({ ...r, day: d.day, dow: d.dow })));
  const n = sum(days, "n"), done = sum(days, "done"), doneMin = sum(days, "doneMin"), focusMin = sum(days, "focusMin");
  const prevRows = prevPlans.filter((p) => p.start), prevClosed = prevRows.filter((p) => p.done || p.missed || String(p.period).slice(2) < now.day);
  const prevDone = prevRows.filter((p) => p.done), prevDoneMin = prevDone.reduce((a, p) => a + lenOf(p), 0), prevRate = prevClosed.length ? pct(prevDone.length, prevClosed.length) : null;
  const rate = n ? pct(done, n) : null;

  // 분야 (끝낸 시간 · 잠은 따로 세지만 그래프에서는 빼지 않아요)
  const catMin = new Map(), prevCat = new Map();
  for (const r of rows) if (r.res === "ok") catMin.set(r.cat, (catMin.get(r.cat) || 0) + r.mins);
  for (const p of prevDone) { const c = catOf(p.text, p.project); prevCat.set(c, (prevCat.get(c) || 0) + lenOf(p)); }
  const cats = [...catMin].map(([name, min]) => ({ name, min, prevMin: prevCat.get(name) || 0 })).sort((a, b) => b.min - a.min);

  // 시간대 × 요일 (끝낸 분 · 잠 빼고)
  const heat = days.map(() => Array(24).fill(0));
  days.forEach((d, di) => d.rows.forEach((r) => {
    if (r.res !== "ok" || r.cat === "잠") return;
    for (let m = toMin(r.start), end = Math.min(toMin(r.start) + r.mins, 24 * 60); m < end; m++) heat[di][Math.floor(m / 60)]++; // 자정 넘는 몫은 그날 칸 밖
  }));

  // 목표 · 보드 · 반복
  const goal = (g) => ({ text: String(g.text || ""), done: !!g.done, prio: g.priority || null });
  const colName = new Map(cols.map((c) => [c.id, c.name]));
  const colOf = (p) => (p.done || p.status === "done" ? "done" : p.status && colName.has(p.status) ? p.status : (cols[0]?.id ?? "todo"));
  const order = [...cols.filter((c) => c.id !== "done").map((c) => c.id), "done"];
  if (!order.includes("todo") && !cols.length) order.unshift("todo");
  const boardCols = order.map((id) => {
    const items = board.filter((p) => colOf(p) === id && (id !== "done" || !p.done_at || (p.done_at >= weekStart && p.done_at < weekEnd)));
    return { id, name: colName.get(id) || (id === "done" ? "끝냄" : "할 일"), count: items.length, top: items.slice(0, 3).map((p) => ({ text: String(p.text || ""), due: p.due || null, late: !!(p.due && !p.done && p.due < now.day) })) };
  }).filter((c) => c.count || c.id !== "done");
  const routineRows = routines.map((r) => {
    const per = {};
    for (const d of week.days) {
      const dow = (new Date(d).getUTCDay() + 6) % 7; // 0 = 월 (YYYY-MM-DD 는 UTC 로 읽혀요)
      const inst = plans.find((p) => p.ref === `routine:${r.id}:${d}`);
      const res = inst && resultOf(inst, d, now);
      per[dow] = !inst ? (r.days?.includes((dow + 1) % 7) ? "none" : "off") : res === "ok" ? "ok" : res === "future" ? "future" : "miss"; // 하루 표와 같은 판정 (지났는데 안 함 = 못함)
    }
    const w = Object.values(per), wk = w.filter((x) => x === "ok").length, wn = w.filter((x) => x === "ok" || x === "miss").length;
    return { text: String(r.text || ""), start: r.start, days: r.days || [], active: r.active !== false, per, week: `${wk}/${wn}`, r8: r.stats?.rate8?.pct ?? null, streak: r.stats?.streak ?? 0 };
  });

  // 눈에 띈 것 — 기록에서 바로 나오는 사실만
  const facts = [];
  const bands = [];
  for (let h = 0; h < 24; h += 3) { const inB = rows.filter((r) => r.res !== "future" && toMin(r.start) >= h * 60 && toMin(r.start) < (h + 3) * 60); if (inB.length >= 3) bands.push({ h, rate: pct(inB.filter((r) => r.res === "ok").length, inB.length), n: inB.length }); }
  const best = bands.sort((a, b) => b.rate - a.rate || b.n - a.n)[0];
  if (best) facts.push(["가장 잘 끝낸 시간대", `${best.h}–${best.h + 3}시`, `그 시간 계획의 ${best.rate}%를 끝냈어요 (${best.n}개)`]);
  const worst = days.filter((d) => d.n >= 3).sort((a, b) => a.done / a.n - b.done / b.n)[0];
  if (worst && worst.done < worst.n) facts.push(["가장 밀린 날", `${worst.dow}요일 ${md(worst.day)}`, `${worst.n}개 중 ${worst.done}개 끝냄`]);
  const longest = rows.filter((r) => r.res === "ok" && r.cat !== "잠").sort((a, b) => b.mins - a.mins)[0];
  if (longest) facts.push(["가장 길게 한 일 (잠 빼고)", longest.text, `${longest.dow}요일 ${longest.start} · ${hm(longest.mins)}`]);
  const missCount = new Map(); for (const r of rows) if (r.res === "miss" || r.res === "no") missCount.set(r.text, (missCount.get(r.text) || 0) + 1);
  const often = [...missCount].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]);
  if (often.length) facts.push(["자주 못한 일", often.slice(0, 3).map(([t, c]) => `${t} ×${c}`).join(" · "), "같은 이름으로 두 번 넘게 못했어요"]);
  const ov = rows.filter((r) => r.overlap).length;
  if (ov) facts.push(["같은 시각에 겹친 계획", `${ov}개`, "시간이 겹치게 잡힌 계획이에요"]);
  if (rate != null && prevRate != null) facts.push(["지난주와 비교", `달성률 ${rate - prevRate >= 0 ? "+" : ""}${rate - prevRate}%p`, `끝낸 시간 ${doneMin - prevDoneMin >= 0 ? "+" : "−"}${hm(Math.abs(doneMin - prevDoneMin))}`]);

  const nextRows = nextPlans.filter((p) => p.start).map((p) => ({ mins: lenOf(p) }));
  return {
    week, now, days, rows, facts, heat, cats, routines: routineRows, board: boardCols, past: now.day > week.days[6], // 지난 주면 보드의 남은 할 일은 '지금 상태'

    totals: { n, all: rows.length, done, missed: sum(days, "missed"), rate, planMin: sum(days, "planMin"), doneMin, focusMin, prevRate, prevDoneMin, loose: sum(days.map((d) => ({ x: d.loose.length })), "x") },
    hasFocus: focusMin > 0,
    goals: { week: weekGoals.map(goal), month: monthGoals.map(goal) },
    upcoming: { n: nextRows.length, min: sum(nextRows, "mins") },
  };
}
const sum = (a, k) => a.reduce((s, x) => s + (+x[k] || 0), 0);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

// ---------- 마크다운 (기록용) ----------
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
const RES = { ok: "✓ 끝냄", miss: "✗ 못함", no: "– 안 함", future: "· 예정" };
export function toMarkdown(r, { who = "" } = {}) {
  const t = r.totals, L = [];
  L.push("---", "type: weekly-report", `week: ${r.week.week}`, `from: ${r.week.days[0]}`, `to: ${r.week.days[6]}`, `made: ${r.now.day} ${clock(r.now.min)}`,
    `plan_rate: ${t.rate ?? "null"}`, `done: ${t.done}/${t.n}`, `done_minutes: ${t.doneMin}`, `plan_minutes: ${t.planMin}`,
    `goals: ${r.goals.week.filter((g) => g.done).length}/${r.goals.week.length}`, ...(who ? [`who: ${cell(who)}`] : []), "tags: [주간리포트]", "---", "");
  L.push(`# 주간 리포트 · ${r.week.week} (${r.week.label})`, "");
  L.push("## 한 주 요약", "");
  if (!t.all && !r.goals.week.length) L.push("기록 없음", "");
  else {
    L.push("| 끝낸 비율 | 끝낸 시간 | 이번 주 목표 |" + (r.hasFocus ? " 집중 |" : ""), "|---|---|---|" + (r.hasFocus ? "---|" : ""));
    L.push(`| ${t.rate == null ? "–" : `**${t.rate}%**`} (${t.n}개 중 ${t.done}개)${t.prevRate != null && t.rate != null ? ` · 지난주 ${t.rate - t.prevRate >= 0 ? "+" : ""}${t.rate - t.prevRate}%p` : ""} | **${hm(t.doneMin)}** / 계획 ${hm(t.planMin)} | **${r.goals.week.filter((g) => g.done).length} / ${r.goals.week.length}** |` + (r.hasFocus ? ` ${hm(t.focusMin)} |` : ""), "");
    L.push("| 요일 | 계획 | 끝냄 | 끝낸 수 |" + (r.hasFocus ? " 집중 |" : ""), "|---|---:|---:|---:|" + (r.hasFocus ? "---:|" : ""));
    for (const d of r.days) L.push(`| ${d.dow} ${md(d.day)} | ${hmc(d.planMin)} | ${hmc(d.doneMin)} | ${d.n ? `${d.done}/${d.n}` : d.all ? `예정 ${d.all}` : "–"} |` + (r.hasFocus ? ` ${hmc(d.focusMin)} |` : ""));
    L.push("");
  }
  L.push("## 날마다 자세히", "");
  for (const d of r.days) {
    if (!d.all && !d.loose.length) continue;
    L.push(`### ${d.dow}요일 ${md(d.day)} — ${d.n ? `${d.done}/${d.n} 끝냄` : `예정 ${d.all}`} · 계획 ${hmc(d.planMin)} · 끝냄 ${hmc(d.doneMin)}`, "");
    if (d.rows.length) {
      L.push("| 시각 | 할 일 | 길이 | 결과 |" + (r.hasFocus ? " 집중 |" : ""), "|---|---|---:|---|" + (r.hasFocus ? "---:|" : ""));
      for (const x of d.rows) L.push(`| ${x.start}–${x.end} | ${cell(x.text)}${x.routine ? " ↻" : ""}${x.prio ? ` (${x.prio})` : ""}${x.overlap ? " · 겹침" : ""} | ${hmc(x.mins)} | ${RES[x.res]} |` + (r.hasFocus ? ` ${x.focus ? hmc(x.focus) : "–"} |` : ""));
      L.push("");
    }
    if (d.loose.length) { L.push(...d.loose.map((x) => `- [${x.done ? "x" : " "}] ${x.text}${x.status === "doing" ? " (하는 중)" : ""}`), ""); }
  }
  L.push("## 목표", "", `**이번 주 (${r.goals.week.filter((g) => g.done).length} / ${r.goals.week.length})**`);
  L.push(...(r.goals.week.length ? r.goals.week.map((g) => `- [${g.done ? "x" : " "}] ${g.text}${g.prio ? ` (${g.prio})` : ""}`) : ["- 없음"]), "");
  if (r.goals.month.length) L.push(`**이번 달 (${r.goals.month.filter((g) => g.done).length} / ${r.goals.month.length})**`, ...r.goals.month.map((g) => `- [${g.done ? "x" : " "}] ${g.text}`), "");
  if (r.board.length) {
    L.push("## 할 일 보드", "", `| ${r.board.map((c) => `${cell(c.name)} (${c.count})`).join(" | ")} |`, `|${r.board.map(() => "---").join("|")}|`);
    for (let i = 0; i < 3; i++) { if (!r.board.some((c) => c.top[i])) break; L.push(`| ${r.board.map((c) => (c.top[i] ? `${cell(c.top[i].text)}${c.top[i].due ? ` · 마감 ${md(c.top[i].due)}` : ""}${c.top[i].late ? " · **밀림**" : ""}` : "")).join(" | ")} |`); }
    L.push("");
  }
  if (r.routines.length) {
    L.push("## 반복", "", "| 반복 | 월 화 수 목 금 토 일 | 이번 주 | 8주 | 연속 |", "|---|---|---:|---:|---:|");
    const mark = { ok: "●", miss: "○", future: "·", none: "·", off: " " };
    for (const x of r.routines) L.push(`| ${cell(x.text)} ${x.start || ""} | ${[0, 1, 2, 3, 4, 5, 6].map((i) => mark[x.per[i]] || " ").join(" ")} | ${x.week} | ${x.r8 == null ? "–" : x.r8 + "%"} | ${x.streak}회 |`);
    L.push("");
  }
  if (r.cats.length) {
    const tot = r.cats.reduce((a, c) => a + c.min, 0) || 1; // 0 으로 나누지 않게
    L.push("## 시간 쓰임", "", "| 분야 | 끝낸 시간 | 비율 | 지난주 |", "|---|---:|---:|---:|");
    for (const c of r.cats) L.push(`| ${cell(c.name)} | ${hm(c.min)} | ${Math.round((c.min / tot) * 100)}% | ${c.prevMin ? hm(c.prevMin) : "–"} |`);
    L.push("");
  }
  if (r.facts.length) L.push("## 눈에 띈 것", "", ...r.facts.map(([k, b, s]) => `- ${k}: **${cell(b)}** — ${cell(s)}`), ""); // 이름 속 줄바꿈이 목록을 깨지 않게
  return L.join("\n");
}

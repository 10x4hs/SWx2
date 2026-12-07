// 주간 리포트 (#/report · #/report/2026-W50, 2026-12-08) — 그 주의 계획 · 목표 · 할 일 보드 · 반복 · 시간 쓰임을 A4 종이로.
//   [PDF로 저장] = 인쇄 (css/report.css 의 print 가 종이만 남겨요 · 파일 이름은 document.title) · [MD 다운로드] = report-data.js toMarkdown
//   자료는 이미 있는 API 만 써요 (계획 · 목표 · 보드 · 반복). 계산은 js/report-data.js (node 단위 검사)
import { api } from "../api.js";
import { $, esc, toast, today, ymd } from "../util.js";
import { icon } from "../icons.js";
import { weekInfo, isoWeekOf, buildReport, toMarkdown, toMin, clock, hmc, hm, DOW } from "../report-data.js";

// '지금'은 기기 시간 — util.js today() · periodKey 와 같은 기준 (다른 화면과 어긋나지 않게)
const nowLocal = () => { const d = new Date(); return { day: ymd(today()), min: d.getHours() * 60 + d.getMinutes() }; };
const localMs = (day) => { const [y, m, d] = day.split("-").map(Number); return new Date(y, m - 1, d).getTime(); };
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8)}`;
const CC = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)", "var(--c6)", "var(--c7)"]; // 분야 색 — 끝낸 시간 많은 순서로 고정 차례

let inst = null;
export function update(r) { inst?.go(r.week); }

export function mount(root, ctx, r) {
  const S = { week: null, seq: 0, report: null };
  root.innerHTML = `<div class="rp">
    <div class="rp-bar">
      <div class="rp-wk"><a class="icon-btn" id="rp-prev" aria-label="지난 주">${icon.left(18)}</a><b id="rp-title">주간 리포트</b><a class="icon-btn" id="rp-next" aria-label="다음 주">${icon.right(18)}</a></div>
      <div class="rp-acts"><button type="button" class="btn sm ghost" id="rp-md" disabled>MD 다운로드</button><button type="button" class="btn sm accent" id="rp-pdf" disabled>PDF로 저장</button></div>
    </div>
    <div class="rp-state" id="rp-state">불러오는 중…</div>
    <div class="rp-pages" id="rp-pages" hidden></div>
  </div>`;

  async function go(w) {
    const wk = weekInfo(w || isoWeekOf(nowLocal().day)) || weekInfo(isoWeekOf(nowLocal().day));
    if (S.week?.week === wk.week && S.report) return;
    S.week = wk; S.report = null; const seq = ++S.seq;
    $("#rp-title", root).textContent = `${wk.week.replace("-W", "년 ")}주차`;
    $("#rp-prev", root).href = `#/report/${wk.prev}`; $("#rp-next", root).href = `#/report/${wk.next}`;
    $("#rp-state", root).hidden = false; $("#rp-state", root).textContent = "불러오는 중…"; $("#rp-pages", root).hidden = true;
    $("#rp-md", root).disabled = $("#rp-pdf", root).disabled = true;
    document.title = `SWx2-주간리포트-${wk.week}`; // PDF 로 저장할 때 파일 이름
    try {
      const prev = weekInfo(wk.prev), next = weekInfo(wk.next), now = nowLocal();
      const [pl, bd, rt] = await Promise.all([
        api.plans([wk.key, wk.month], undefined, `${prev.days[0]}..${next.days[6]}`),
        Promise.all([api.boardPlans(wk.days[0], localMs(wk.days[0])), api.boardCols()]).catch(() => [{ plans: [] }, { cols: [] }]),
        api.routines().catch(() => ({ routines: [] })),
      ]);
      if (seq !== S.seq) return;
      const all = pl.plans || [], inWeek = (w2) => (p) => p.scope === "day" && w2.days.includes(String(p.period).slice(2));
      S.report = buildReport({
        week: wk, now,
        plans: all.filter(inWeek(wk)), prevPlans: all.filter(inWeek(prev)), nextPlans: all.filter(inWeek(next)),
        weekGoals: all.filter((p) => p.period === wk.key), monthGoals: all.filter((p) => p.period === wk.month),
        board: bd[0].plans || [], cols: bd[1].cols || [], weekStart: localMs(wk.days[0]), weekEnd: localMs(next.days[0]),
        routines: (rt.routines || []).filter((x) => x.active !== false || all.some((p) => String(p.ref || "").startsWith(`routine:${x.id}:`) && inWeek(wk)(p))), // 지금 꺼 둔 반복도 그 주 회차가 있으면
      });
      draw();
    } catch (e) { if (seq === S.seq) { $("#rp-state", root).textContent = e.message || "불러오지 못했어요."; toast(e.message, "err"); } }
  }

  function draw() {
    const R = S.report, box = $("#rp-pages", root);
    box.innerHTML = pages(R, ctx.me).join("");
    box.style.zoom = "1"; $("#rp-state", root).hidden = true; box.hidden = false;
    rebalance(box);
    const all = [...box.querySelectorAll(".rp-page")];
    all.forEach((pg, i) => pg.querySelectorAll(".pg").forEach((x) => (x.textContent = `${i + 1} / ${all.length}`)));
    $("#rp-md", root).disabled = $("#rp-pdf", root).disabled = false;
    fit();
  }
  // 화면에서는 A4 폭(794px)을 칸 폭에 맞게 줄여요 — 인쇄는 zoom 1 (report.css)
  function fit() { const box = $("#rp-pages", root); if (!box || box.hidden) return; const w = root.clientWidth - 8; box.style.zoom = String(Math.min(1, w / 800)); }
  const ro = new ResizeObserver(fit); ro.observe(root);

  root.addEventListener("click", (e) => {
    if (e.target.closest("#rp-pdf")) { if (S.report) print(); return; }
    if (e.target.closest("#rp-md")) {
      if (!S.report) return;
      const blob = new Blob([toMarkdown(S.report, { who: ctx.me?.username || "" })], { type: "text/markdown;charset=utf-8" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `SWx2-주간리포트-${S.week.week}.md`;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
  });
  inst = { go };
  go(r.week);
  return () => { inst = null; ro.disconnect(); document.title = "SWx2"; };
}

// 어림으로 나눈 쪽이 실제로 넘치면(긴 이름이 두세 줄 · 시각 없는 할 일이 많음) 날 · 줄을 새 장으로 옮겨요. 한 장 = A4 297mm
const A4 = 297 * 96 / 25.4;
const over = (pg) => pg.querySelector(".foot").getBoundingClientRect().bottom - pg.getBoundingClientRect().top > A4 - 14 * 96 / 25.4 + 1;
function rebalance(box) {
  for (let guard = 0, pg = box.querySelector(".rp-page"); pg && guard < 80; guard++) {
    const days = pg.querySelector(".days");
    if (!days || !over(pg)) { pg = pg.nextElementSibling; continue; }
    const next = pg.cloneNode(true), nd = next.querySelector(".days"); nd.innerHTML = "";
    const blocks = [...days.children];
    if (blocks.length > 1) { while (over(pg) && days.children.length > 1) nd.prepend(days.lastElementChild); }
    else { // 한 날이 혼자 넘치면 표의 뒤쪽 줄을 '이어서' 로
      const day = blocks[0], body = day.querySelector(".dtab tbody"); if (!body || body.children.length < 2) { pg = pg.nextElementSibling; continue; }
      const cont = day.cloneNode(true), cb = cont.querySelector(".dtab tbody"); cb.innerHTML = "";
      cont.querySelector(".tline")?.remove(); cont.querySelector(".day-h .st")?.remove(); cont.querySelector(".etc")?.remove(); // 시각 없는 할 일은 아래에서 원본을 옮겨요 (두 벌 되지 않게)
      const b = cont.querySelector(".day-h b span"); if (b && !/이어서/.test(b.textContent)) b.textContent += " · 이어서";
      while (over(pg) && body.children.length > 1) cb.prepend(body.lastElementChild);
      const etc = day.querySelector(".etc"); if (etc) cont.append(etc);
      cont.classList.add("first"); nd.append(cont);
    }
    nd.firstElementChild?.classList.add("first");
    pg.after(next); pg = next;
  }
}

// ======================= 종이 그리기 =======================
function pages(R, me) {
  const out = [], W = R.week, who = esc(me?.display_name || me?.username || ""), made = `${md(R.now.day)} ${clock(R.now.min)} 기준`;
  const page = (title, sub, body) => out.push(`<article class="rp-page"><header class="head"><div><div class="k">SWx2 주간 리포트 · ${W.week} · ${esc(W.label)}</div><h1>${title} <span>${sub}</span></h1></div><div class="who"><b>${who}</b><span class="pg"></span></div></header>${body}<footer class="foot"><span>SWx2 · ${made}</span><span class="pg"></span></footer></article>`);
  const t = R.totals, catColor = new Map(R.cats.map((c, i) => [c.name, CC[Math.min(i, CC.length - 1)]]));
  const cc = (name) => catColor.get(name) || "var(--c7)";

  // ---------- 1쪽: 요약 ----------
  const delta = t.rate != null && t.prevRate != null ? t.rate - t.prevRate : null;
  const goalsDone = R.goals.week.filter((g) => g.done).length;
  const rtOk = R.routines.reduce((a, x) => a + +x.week.split("/")[0], 0), rtN = R.routines.reduce((a, x) => a + +x.week.split("/")[1], 0);
  const kpi4 = R.hasFocus ? `<div class="kpi"><span class="k">집중</span><span class="v">${Math.floor(t.focusMin / 60)}<small>시간</small> ${t.focusMin % 60}<small>분</small></span><span class="meter"><i style="width:${Math.min(100, Math.round((t.focusMin / Math.max(1, t.doneMin)) * 100))}%"></i></span><span class="s">끝낸 시간 중 타이머로 잰 시간</span></div>`
    : `<div class="kpi"><span class="k">반복</span><span class="v">${rtOk}<small>/ ${rtN}</small></span><span class="meter"><i style="width:${rtN ? Math.round((rtOk / rtN) * 100) : 0}%"></i></span><span class="s">${R.routines.length ? `반복 ${R.routines.length}개` : "반복 없음"}</span></div>`;
  page("한 주 요약", R.now.day >= W.days[0] && R.now.day <= W.days[6] ? `${md(R.now.day)}까지` : "", (t.all || R.goals.week.length) ? `
    <section class="kpis">
      <div class="kpi hero"><span class="k">끝낸 비율</span><span class="v">${t.rate ?? "–"}<small>${t.rate == null ? "" : "%"}</small></span><span class="meter"><i style="width:${t.rate || 0}%"></i></span><span class="s">지난 계획 ${t.n}개 중 ${t.done}개${delta != null ? ` · <span class="${delta >= 0 ? "up" : "down"}">지난주 ${delta >= 0 ? "+" : ""}${delta}%p</span>` : ""}</span></div>
      <div class="kpi"><span class="k">끝낸 시간</span><span class="v">${Math.floor(t.doneMin / 60)}<small>시간</small> ${t.doneMin % 60}<small>분</small></span><span class="meter"><i style="width:${t.planMin ? Math.round((t.doneMin / t.planMin) * 100) : 0}%"></i></span><span class="s">계획 ${hm(t.planMin)} 중</span></div>
      <div class="kpi"><span class="k">이번 주 목표</span><span class="v">${goalsDone}<small>/ ${R.goals.week.length}</small></span><span class="meter"><i style="width:${R.goals.week.length ? Math.round((goalsDone / R.goals.week.length) * 100) : 0}%"></i></span><span class="s">${R.goals.week.length ? esc(R.goals.week.find((g) => !g.done)?.text || "다 이뤘어요") : "목표 없음"}</span></div>
      ${kpi4}
    </section>
    <section><h2>요일별 계획과 끝낸 시간 <small>단위: 시간</small></h2>${daysChart(R)}<div class="legend"><span><i style="--c:var(--plan)"></i>계획</span><span><i style="--c:var(--accent)"></i>끝냄</span></div></section>
    <section class="two">
      <div><h2>날마다 <small>계획 · 끝냄${R.hasFocus ? " · 집중" : ""}</small></h2><table><thead><tr><th>요일</th><th class="num">계획</th><th class="num">끝냄</th>${R.hasFocus ? `<th class="num">집중</th>` : ""}<th class="num">끝낸 수</th></tr></thead><tbody>${R.days.map((d) => `<tr><td>${d.dow} <span style="color:var(--ink-3)">${md(d.day)}</span></td><td class="num">${hmc(d.planMin)}</td><td class="num">${hmc(d.doneMin)}</td>${R.hasFocus ? `<td class="num">${hmc(d.focusMin)}</td>` : ""}<td class="num">${d.n ? `<span class="pct"><i><b style="width:${Math.round((d.done / d.n) * 100)}%"></b></i>${d.done}/${d.n}</span>` : d.all ? `<span style="color:var(--ink-3)">예정 ${d.all}</span>` : "–"}</td></tr>`).join("")}</tbody></table></div>
      <div><h2>어디에 썼나 <small>끝낸 시간</small></h2>${R.cats.length ? catBar(R, cc) + `<table style="margin-top:2mm"><tbody>${R.cats.slice(0, 7).map((c) => `<tr><td><span class="dot-c" style="--c:${cc(c.name)}"></span>${esc(c.name)}</td><td class="num">${hm(c.min)}</td><td class="num">${Math.round((c.min / (R.cats.reduce((a, x) => a + x.min, 0) || 1)) * 100)}%</td></tr>`).join("")}</tbody></table><p class="note">보드 프로젝트가 없으면 이름으로 나눠요</p>` : `<p class="empty">아직 끝낸 계획이 없어요</p>`}</div>
    </section>` : `<p class="empty">이 주에는 기록이 없어요</p>`);

  // ---------- 날마다 자세히 (쪽이 넘치면 나눠요) ----------
  // 한 장에 들어가는 줄 수 (표 한 줄 = 1, 날 머리 · 시간 막대 · 표 머리 = 5, 시각 없는 할 일 = 2). 많은 날은 다음 장으로 이어요
  const BUDGET = 38, HEAD = 4; // 실측(2026-12-08): 표 한 줄 6.1mm · 날 머리(+ 시간 막대 · 표 머리 · 사이) 23mm ≈ 4줄 · 한 장 235mm ≈ 38줄
  let cur = [], used = 0, names = [];
  const flush = () => { if (!cur.length) return; page("날마다 자세히", names.length > 1 ? `${names[0]} – ${names[names.length - 1]}` : names[0], `<div class="days">${cur.join("")}</div>`); cur = []; used = 0; names = []; };
  for (const d of R.days) {
    if (!d.all && !d.loose.length) continue;
    let rest = d.rows, first = true;
    while (first || rest.length) {
      if (used && BUDGET - used - HEAD < 6) flush(); // 이 장에 6줄도 안 남으면 다음 장에서
      const take = rest.slice(0, BUDGET - used - HEAD), last = take.length === rest.length;
      cur.push(dayBlock(R, d, take, first, last, cc, !used));
      names.push(first ? d.dow : `${d.dow}(이어서)`);
      used += HEAD + take.length + (last && d.loose.length ? 2 : 0);
      rest = rest.slice(take.length); first = false;
      if (rest.length) flush();
    }
  }
  flush();

  // ---------- 목표 · 할 일 · 반복 ----------
  const ORDER = [0, 1, 2, 3, 4, 5, 6];
  page("목표 · 할 일 · 반복", "", `
    <section class="two">
      <div><h2>이번 주 목표 <small>${goalsDone} / ${R.goals.week.length}</small></h2>${R.goals.week.length ? `<ul class="goals">${R.goals.week.map((g) => `<li class="${g.done ? "done" : ""}"><span class="ck${g.done ? " on" : ""}"></span><span>${esc(g.text)}</span>${prioTag(g.prio)}</li>`).join("")}</ul>` : `<p class="empty">목표 없음</p>`}</div>
      <div><h2>이번 달 목표 <small>${R.goals.month.filter((g) => g.done).length} / ${R.goals.month.length}</small></h2>${R.goals.month.length ? `<ul class="goals">${R.goals.month.map((g) => `<li class="${g.done ? "done" : ""}"><span class="ck${g.done ? " on" : ""}"></span><span>${esc(g.text)}</span>${prioTag(g.prio)}</li>`).join("")}</ul>` : `<p class="empty">목표 없음</p>`}</div>
    </section>
    <section><h2>할 일 보드 <small>${R.past ? "끝냄은 이 주에 끝낸 것 · 나머지는 지금 상태" : "칸마다 위에서 3개"}</small></h2><div class="board">${R.board.map((c) => `<div class="col"><h3>${esc(c.name)}<span>${c.count}개</span></h3>${c.top.map((x) => `<div class="card${x.late ? " late" : ""}">${esc(x.text)}${x.due ? `<small>마감 ${md(x.due)}${x.late ? " · 밀림" : ""}</small>` : ""}</div>`).join("")}${c.count > c.top.length ? `<span class="more">+ ${c.count - c.top.length}개 더</span>` : ""}</div>`).join("")}</div></section>
    <section><h2>반복 <small>● 했음 ○ 못함</small></h2>${R.routines.length ? `<table><thead><tr><th>반복</th><th>시각</th><th>월 화 수 목 금 토 일</th><th class="num">이번 주</th><th class="num">8주</th><th class="num">연속</th></tr></thead><tbody>${R.routines.map((x) => `<tr><td>${esc(x.text)}</td><td style="color:var(--ink-2)">${esc(x.start || "")}</td><td><span class="dots">${ORDER.map((i) => `<i class="${x.per[i] === "ok" ? "ok" : x.per[i] === "miss" ? "miss" : x.per[i] === "off" ? "off" : ""}" title="${DOW[i]}"></i>`).join("")}</span></td><td class="num">${x.week}</td><td class="num">${x.r8 == null ? "–" : x.r8 + "%"}</td><td class="num">${x.streak}회</td></tr>`).join("")}</tbody></table>` : `<p class="empty">반복 없음</p>`}</section>`);

  // ---------- 시간 쓰임 · 눈에 띈 것 ----------
  page("시간 쓰임 · 눈에 띈 것", "", `
    <section><h2>언제 끝냈나 <small>시간대 × 요일 · 끝낸 분 (잠 빼고)</small></h2>${heatChart(R)}</section>
    <section><h2>지금 상황 <small>${made}</small></h2><div class="now">
      <div class="box"><span class="k">이번 주 못 끝낸 계획</span><span class="v">${t.n - t.done}개</span></div>
      <div class="box"><span class="k">다음 주에 잡힌 계획</span><span class="v">${R.upcoming.n}개 · ${hm(R.upcoming.min)}</span></div>
      <div class="box"><span class="k">보드에 남은 할 일</span><span class="v">${R.board.filter((c) => c.id !== "done").reduce((a, c) => a + c.count, 0)}개</span></div>
    </div></section>
    <section><h2>눈에 띈 것 <small>기록에서 뽑은 사실</small></h2>${R.facts.length ? `<ul class="facts">${R.facts.map(([k, b, s]) => `<li><span>${esc(k)}</span><div><b>${esc(b)}</b> <em>· ${esc(s)}</em></div></li>`).join("")}</ul>` : `<p class="empty">아직 뽑을 만한 기록이 없어요</p>`}</section>`);
  return out;
}
const prioTag = (p) => (p ? `<span class="prio${p === "xhigh" || p === "max" || p === "high" ? " p1" : ""}">${{ max: "1순위", xhigh: "1순위", high: "2순위", medium: "3순위", low: "4순위" }[p] || esc(p)}</span>` : "<span></span>");
const RES = { ok: "끝냄", miss: "못함", no: "안 함", future: "예정" };

function dayBlock(R, d, rows, first, last, cc, topOfPage) {
  const head = first ? `<div class="day-h"><b>${d.dow}요일<span>${md(d.day)}</span></b><span class="st"><span><em>${d.done}/${d.n}</em> 끝냄</span><span>계획 <em>${hmc(d.planMin)}</em></span><span>끝냄 <em>${hmc(d.doneMin)}</em></span>${R.hasFocus ? `<span>집중 <em>${hmc(d.focusMin)}</em></span>` : ""}${d.missed ? `<span>못함 <em>${d.missed}</em></span>` : ""}</span></div>${tline(d.rows)}` : `<div class="day-h"><b>${d.dow}요일<span>${md(d.day)} · 이어서</span></b></div>`;
  const table = rows.length ? `<table class="dtab"><thead><tr><th>시각</th><th>할 일</th><th class="num">길이</th><th>결과</th>${R.hasFocus ? `<th class="num">집중</th>` : ""}</tr></thead><tbody>${rows.map((x) => `<tr><td class="t">${x.start}–${x.end}</td><td><span class="dot-c" style="--c:${cc(x.cat)}"></span>${esc(x.text)}${x.routine ? `<span class="tag rt">↻ 반복</span>` : ""}${x.prio === "xhigh" || x.prio === "max" ? `<span class="tag p1">1순위</span>` : ""}${x.overlap ? `<span class="tag">겹침</span>` : ""}</td><td class="len">${hmc(x.mins)}</td><td class="r"><span class="res ${x.res}"><i></i>${RES[x.res]}</span></td>${R.hasFocus ? `<td class="f">${x.focus ? hmc(x.focus) : "–"}</td>` : ""}</tr>`).join("")}</tbody></table>` : "";
  const loose = last && d.loose.length ? `<div class="etc"><span class="k">시각 없는 할 일</span>${d.loose.map((x) => `<span>${x.done ? "✓" : x.status === "doing" ? "◐" : "○"} ${esc(x.text)}</span>`).join("")}</div>` : "";
  return `<section class="day${topOfPage ? " first" : ""}">${head}${table}${loose}</section>`;
}
function tline(rows) {
  const W = 640, x = (m) => (Math.min(m, 1440) / 1440) * W;
  let s = `<rect x="0" y="8" width="${W}" height="10" rx="3" fill="#f4f5f7"/>`;
  for (let h = 0; h <= 24; h += 3) s += `<text x="${Math.min(W - 6, Math.max(6, x(h * 60)))}" y="6" text-anchor="middle">${h}</text>`;
  for (const r of rows) {
    if (!r.mins) continue;
    const a = x(toMin(r.start)), w = Math.max(1.5, x(toMin(r.start) + r.mins) - a - .6), tt = `<title>${esc(r.start)} ${esc(r.text)}</title>`;
    s += r.res === "ok" ? `<rect x="${a}" y="8" width="${w}" height="10" rx="1.5" fill="var(--accent)">${tt}</rect>` : r.res === "future" ? `<rect x="${a}" y="8" width="${w}" height="10" rx="1.5" fill="var(--line-2)">${tt}</rect>` : `<rect x="${a + .4}" y="8.4" width="${Math.max(1, w - .8)}" height="9.2" rx="1.5" fill="#fff" stroke="var(--bad)" stroke-width=".9">${tt}</rect>`;
  }
  return `<svg class="tline" viewBox="0 0 640 20" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
}
function daysChart(R) {
  const W = 640, H = 190, L = 30, B = 22, T = 12, max = Math.max(60, ...R.days.map((d) => d.planMin)), top = Math.ceil(max / 60), y = (m) => T + (H - T - B) * (1 - m / (top * 60)), bw = 46;
  let s = ""; const step = top > 12 ? 4 : top > 6 ? 2 : 1;
  for (let h = 0; h <= top; h += step) s += `<line class="grid" x1="${L}" x2="${W}" y1="${y(h * 60)}" y2="${y(h * 60)}"/><text x="${L - 6}" y="${y(h * 60) + 3}" text-anchor="end">${h}</text>`;
  R.days.forEach((d, i) => {
    const cx = L + 22 + i * ((W - L - 44) / 6), x = cx - bw / 2, r = 4;
    const bar = (m, fill, w = bw, dx = 0) => (m ? `<path d="M${x + dx},${H - B} V${y(m) + Math.min(r, (H - B - y(m)) / 2)} q0,-${r} ${r},-${r} H${x + dx + w - r} q${r},0 ${r},${r} V${H - B} Z" fill="${fill}"/>` : "");
    s += `<g><title>${d.dow} ${md(d.day)} · 계획 ${hm(d.planMin)} · 끝냄 ${hm(d.doneMin)}</title>${bar(d.planMin, "var(--plan)")}${bar(d.doneMin, "var(--accent)", bw - 14, 7)}</g>`;
    if (d.planMin && (d.doneMin || d.day <= R.now.day)) s += `<text class="lbl" x="${cx}" y="${y(Math.max(d.doneMin, d.planMin)) - 4}" text-anchor="middle">${hmc(d.doneMin)}</text>`;
    s += `<text x="${cx}" y="${H - 8}" text-anchor="middle"${d.day === R.now.day ? ' class="now"' : ""}>${d.dow} ${md(d.day)}</text>`;
  });
  return `<svg class="chart" viewBox="0 0 640 ${H}" role="img" aria-label="요일별 계획 시간과 끝낸 시간">${s}<line class="base" x1="${L}" x2="${W}" y1="${H - B}" y2="${H - B}"/></svg>`;
}
function catBar(R, cc) {
  const tot = R.cats.reduce((a, c) => a + c.min, 0) || 1; let x = 0, s = "";
  for (const c of R.cats) { const w = (300 * c.min) / tot; s += `<rect x="${x}" y="2" width="${Math.max(0, w - 2)}" height="14" rx="3" fill="${cc(c.name)}"><title>${esc(c.name)} ${hm(c.min)}</title></rect>`; x += w; }
  return `<svg class="chart" viewBox="0 0 300 18" role="img" aria-label="분야별 끝낸 시간 비율">${s}</svg>`;
}
function heatChart(R) {
  const W = 640, L = 30, T = 4, cw = (W - L) / 24, ch = 16, gap = 2, ramp = ["#fbeee6", "#fbd2bd", "#f8b08c", "#f68d5d", "#f47230", "#c4561d"];
  const col = (v) => (v <= 0 ? "#f4f5f7" : ramp[Math.min(ramp.length - 1, Math.floor(v / 11))]);
  let s = "";
  R.days.forEach((d, di) => {
    s += `<text x="${L - 8}" y="${T + di * (ch + gap) + ch / 2 + 3}" text-anchor="end" class="lbl">${d.dow}</text>`;
    for (let h = 0; h < 24; h++) s += `<rect x="${L + h * cw}" y="${T + di * (ch + gap)}" width="${cw - gap}" height="${ch}" rx="2.5" fill="${col(R.heat[di][h])}"><title>${d.dow}요일 ${h}시 · ${R.heat[di][h]}분</title></rect>`;
  });
  for (let h = 0; h <= 21; h += 3) s += `<text x="${L + h * cw + (cw - gap) / 2}" y="${T + 7 * (ch + gap) + 10}" text-anchor="middle">${h}시</text>`;
  return `<svg class="chart" viewBox="0 0 640 ${T + 7 * (ch + gap) + 14}" role="img" aria-label="시간대와 요일별 끝낸 분">${s}</svg><div class="legend"><span style="color:var(--ink-3)">적음</span>${ramp.map((c) => `<span><i style="--c:${c};margin:0"></i></span>`).join("")}<span style="color:var(--ink-3)">많음 (한 시간에 60분)</span></div>`;
}

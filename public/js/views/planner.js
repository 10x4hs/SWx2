// 계획 AI — 유리 구슬 아래에서 대화로 오늘·이번 주·이번 달 계획을 짜고, 제안된 항목을 한 번에 계획에 넣어요.
// 서버 POST /ai/plan 이 도구(내 노트 찾기·읽기, 웹 검색)를 쓰는 AI 를 돌려요. 대화는 이 화면 안에서만(저장 안 함).
// 2026-12-04: 지난 하루 계획에서 뽑은 '내 패턴'(자주 하는 일 · 요일 습관 · 시간대별 완료율 · 밀리는 일)을 근거로 짜요.
//   첫 화면과 답마다 '내 패턴 · 지난 N일'을 펼쳐 볼 수 있고, 제안 항목 아래에 그 근거(why)가 붙어요. '내일 계획'은 그날로 들어가요 (plan.day).
//   첫 화면에는 서버가 패턴으로 만든 오늘(없으면 내일) 초안이 바로 떠요 — AI 를 부르지 않고 한 번에 넣을 수 있어요 (GET /plans/patterns).
import { keepDraft } from "../draft.js";
import { api } from "../api.js";
import { $, esc, toast, ymd, today, nowTime, periodKey, planHash, parseYmd, hm } from "../util.js";
import { icon } from "../icons.js";
import { renderMarkdown } from "../md.js";
import { mountAiPick, aiPrefs, stepsHTML } from "../ai-pick.js";
import { attachImages, splitImageNote } from "../imgattach.js";
import { planTabs } from "../home-tabs.js";

const SCOPES = [["day", "오늘"], ["week", "이번 주"], ["month", "이번 달"]];
const PATTERN_STARTER = "평소 내 패턴대로 오늘 시간표 짜 줘"; // 패턴이 있을 때 첫 번째 시작 글
const WEEK_STARTERS = ["이번 주 계획 짜 줘", "다음 주 계획 짜 줘"]; // 패턴이 있을 때 '이번 주' 탭의 시작 글 — 요일별 초안이 바로 나와요
// 오늘이 아닌 날의 제안: 내일 · 모레 · 12월 8일 (화)
const dayName = (d) => { const a = parseYmd(d), n = Math.round((a - parseYmd(ymd(today()))) / 864e5); return n === 1 ? "내일" : n === 2 ? "모레" : `${a.getMonth() + 1}월 ${a.getDate()}일 (${"일월화수목금토"[a.getDay()]})`; };
const planLabel = (plan) => (plan.days ? plan.title || "이번 주" : plan.scope === "day" && plan.day ? dayName(plan.day) : SCOPES.find(([k]) => k === plan.scope)[1]);
const planPeriod = (plan) => (plan.days ? "D:" + plan.days[0].day : plan.scope === "day" && plan.day ? "D:" + plan.day : periodKey(plan.scope, today()));
// 제안 카드의 묶음: 요일별 시간표(plan.days — 날마다 하루 계획으로) 또는 한 기간의 항목들
const groupsOf = (plan) => (plan.days ? plan.days : [{ day: null, items: plan.items || [] }]);
const dayShort = (d) => { const a = parseYmd(d), n = Math.round((a - parseYmd(ymd(today()))) / 864e5); return `${n === 0 ? "오늘 · " : n === 1 ? "내일 · " : ""}${a.getMonth() + 1}/${a.getDate()} (${"일월화수목금토"[a.getDay()]})`; };
const sumMins = (items) => items.reduce((t, it) => t + (it.mins || 0), 0);
// AI 에게 준 패턴 그대로 — "자주 하는 일: a | b" 를 제목 + 줄들로
const basisHTML = (b) => (b?.days >= 3 && b.lines?.length ? `<details class="pl-basis"><summary>내 패턴 · 지난 ${b.days}일</summary><dl>${b.lines.map((l) => { const i = l.indexOf(": "), head = i > 0 ? l.slice(0, i) : "", rest = i > 0 ? l.slice(i + 2) : l; return `${head ? `<dt>${esc(head)}</dt>` : ""}${rest.split(" | ").map((x) => `<dd>${esc(x)}</dd>`).join("")}`; }).join("")}</dl></details>` : "");
// 다음 질문 때 AI 가 방금 제안한 항목을 알도록 (답 글에는 plan 코드 블록이 빠져 있어요)
const planNote = (m) => (m.plan && groupsOf(m.plan).some((g) => g.items.length) ? `\n\n[제안한 계획${m.plan.day ? " " + m.plan.day : ""}]\n${groupsOf(m.plan).map((g) => `${g.day ? g.day + "\n" : ""}${g.items.map((it) => `- ${it.start || "(시각 없이)"} ${it.text}${it.mins ? ` ${it.mins}분` : ""}`).join("\n")}`).join("\n")}${m.added ? `\n(이 가운데 ${m.added}개를 계획에 넣었어요)` : ""}` : "");
const STARTERS = {
  day: ["오늘 저녁 3시간 있는데 뭐부터 할까?", "오늘 계획을 시간표로 짜 줘", "내 노트 중 복습할 것 골라서 오늘 계획에 넣어 줘"],
  week: ["이번 주 공부 계획 짜 줘. 평일 저녁 2시간, 주말 4시간 가능해", "시험이 다음 주야. 이번 주 복습 계획 세워 줘", "지난 주에 못 한 것 포함해서 이번 주 계획 정리해 줘"],
  month: ["이번 달 목표 3개로 정리하고 주별로 나눠 줘", "이번 달에 [[SQL]] 노트 시리즈 끝내는 계획 세워 줘", "자격증 준비 한 달 계획 만들어 줘"],
};

export function mount(root, ctx, r) {
  const SAVE = "trio-planner";
  const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE) || "null"); } catch { return null; } })();
  const okScope = (v) => ["day", "week", "month"].includes(v), msgs0 = Array.isArray(saved?.msgs) ? saved.msgs.filter((m) => !m.pending) : [];
  // 이어 가던 대화가 있으면 그 기간 그대로 — Plan 탭의 'AI로 짜기'는 #/planner/day 로 오지만, 주 · 달 대화를 '오늘'로 바꿔 버리면 다음 답이 오늘 계획으로 가요
  const S = { scope: msgs0.length && okScope(saved?.scope) ? saved.scope : okScope(r.scope) ? r.scope : okScope(saved?.scope) ? saved.scope : "day", msgs: msgs0, busy: false, plan: null, model: "", pat: null };
  if (r.scope && r.scope !== S.scope) history.replaceState(null, "", "#/planner/" + S.scope);
  // 다른 화면에 갔다 와도 대화가 남게 (이 기기에만)
  const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify({ scope: S.scope, msgs: S.msgs.filter((m) => !m.pending).slice(-30) })); } catch {} };
  root.innerHTML = planTabs("ai") + `
    <div class="pl" id="pl">
      <header class="pl-top">
        <a class="icon-btn sm" href="#/ai" aria-label="AI 튜터로">${icon.left(16)}</a>
        <button type="button" class="btn sm ghost" id="pl-new" title="대화를 비우고 새로">${icon.plus(14)}새 대화</button>
        <div class="seg" role="tablist" aria-label="어느 기간">${SCOPES.map(([k, l]) => `<button type="button" role="tab" data-scope="${k}" aria-selected="${k === S.scope}">${l}</button>`).join("")}</div>
        <div id="pl-pick"></div>
      </header>
      <div class="pl-body" id="pl-body">
        <div class="pl-inner" id="pl-inner"></div>
      </div>
      <form class="pl-compose" id="pl-form">
        <div class="att-tray" id="pl-att" hidden></div>
        <div class="pl-box glass">
          <button class="icon-btn att-btn" type="button" id="pl-img" aria-label="이미지 붙이기" title="시간표 · 시험 공지 · 과제 사진을 넣으면 그걸 보고 계획을 짜요">${icon.image(18)}</button>
          <textarea id="pl-q" rows="1" maxlength="4000" placeholder="무엇을 계획할까요? 시간·목표·시험일을 적어 주면 더 정확해요" aria-label="계획 요청"></textarea>
          <button class="send" type="submit" id="pl-send" aria-label="보내기">${icon.arrowRight(18)}</button>
        </div>
      </form>
    </div>`;
  const inner = $("#pl-inner", root), body = $("#pl-body", root), q = $("#pl-q", root);
  mountAiPick($("#pl-pick", root));
  const draft = keepDraft(q, "planner");
  const att = attachImages({ tray: $("#pl-att", root), button: $("#pl-img", root), paste: [q], drop: [$("#pl-form", root)] });

  function hero() {
    const l = SCOPES.find(([k]) => k === S.scope)[1], pat = basisHTML(S.pat);
    const d = S.scope === "day" && !S.heroAdded ? S.pat?.drafts?.[0] : null; // 오늘 초안 (남은 게 없으면 내일) — 방금 넣었으면 다음 초안을 바로 들이밀지 않아요
    const wk = S.scope === "week" && !S.heroAdded ? S.pat?.week : null; // 이번 주 남은 날의 요일별 초안
    S.hero = d ? { plan: { scope: "day", day: d.day === ymd(today()) ? null : d.day, items: d.items }, basis: S.pat } : wk ? { plan: { scope: "day", title: wk.title, days: wk.days }, basis: S.pat } : null;
    const starters = pat && S.scope === "day" ? [PATTERN_STARTER, ...STARTERS.day.filter((s) => s !== "오늘 계획을 시간표로 짜 줘")] : pat && S.scope === "week" ? [...WEEK_STARTERS, ...STARTERS.week.slice(0, 2)] : STARTERS[S.scope];
    return `<div class="pl-hero">
      <div class="orb" aria-hidden="true"><div class="orb-glass"></div><div class="orb-ic">${icon.plans(30)}</div><div class="orb-shadow"></div></div>
      <h1 class="pl-title">${l} 계획, 같이 짜요</h1>
      ${pat || `<p class="muted">${esc(ctx.me.display_name)}님의 노트와 계획을 보고 제안해요. 시간이 얼마나 있는지, 목표가 뭔지 말해 주세요.</p>`}
      ${S.hero ? planCard(S.hero.plan, "hero", S.pat?.usual) : S.heroAdded && S.scope !== "month" ? `<p class="faint pl-added">✓ ${S.heroAdded.n}개를 계획에 넣었어요 · <a href="${planHash({ scope: "day", period: S.heroAdded.period })}">보러 가기</a></p>` : ""}
      <div class="pl-starters">${starters.map((s) => `<button type="button" class="glass" data-starter="${esc(s)}">${esc(s)}</button>`).join("")}</div>
    </div>`;
  }
  function planCard(plan, idx, usual = null) {
    const l = planLabel(plan), gs = groupsOf(plan), n = gs.reduce((t, g) => t + g.items.length, 0), total = plan.scope === "day" && !plan.days ? sumMins(plan.items) : 0;
    const row = (it, key) => `<li><label><input type="checkbox" checked data-item="${key}"><span>${esc(it.text)}${it.why ? `<small class="pl-why">${esc(it.why)}</small>` : ""}</span>${it.start ? `<em>${esc(it.start)}</em>` : ""}${it.mins ? `<em>${it.mins}분</em>` : ""}</label></li>`;
    const head = plan.days
      ? `<b>${icon.plans(14)} ${esc(l)} 시간표 제안 · ${gs.length}일 · ${n}개</b>${usual ? `<span class="faint pl-total">평소 하루에 끝내는 양 ${esc(hm(usual))}</span>` : ""}`
      : `<b>${icon.plans(14)} ${esc(l)} 계획 제안 · ${n}개</b>${total ? `<span class="faint pl-total">합계 ${esc(hm(total))}${usual ? ` · 평소 끝내는 양 ${esc(hm(usual))}` : ""}</span>` : ""}`;
    const list = plan.days
      ? gs.map((g, gi) => `<section class="pl-day"><h4>${esc(dayShort(g.day))}${sumMins(g.items) ? `<span class="faint pl-total">합계 ${esc(hm(sumMins(g.items)))}</span>` : ""}</h4><ul>${g.items.map((it, i) => row(it, `${gi}:${i}`)).join("")}</ul></section>`).join("")
      : `<ul>${gs[0].items.map((it, i) => row(it, `0:${i}`)).join("")}</ul>`;
    return `<div class="pl-plan glass" data-plan="${idx}">
      <div class="pl-plan-h">${head}</div>
      ${list}
      <div class="row" style="justify-content:flex-end;gap:6px"><button type="button" class="btn sm accent" data-add="${idx}">${icon.plus(14)}${esc(l)} ${plan.days ? "시간표" : "계획"}에 넣기</button></div>
    </div>`;
  }
  function draw() {
    if (!S.msgs.length) { inner.innerHTML = hero(); return; }
    inner.innerHTML = S.msgs.map((m, i) => m.role === "user"
      ? `<div class="ask"><div class="bubble glass">${esc(splitImageNote(m.content).q)}${splitImageNote(m.content).n ? ` <small class="faint">🖼 ${splitImageNote(m.content).n}장</small>` : ""}</div></div>`
      : `<article class="pl-ans glass ${m.pending ? "live" : ""}">
          <header><span class="orb mini" aria-hidden="true"><span class="orb-glass"></span></span><span class="chip">${esc(m.model || "AI")}</span>${m.pending ? `<span class="faint">${esc(m.status || "생각하는 중…")}</span>` : ""}</header>
          ${stepsHTML(m.steps)}${basisHTML(m.basis)}
          ${m.error ? `<p class="ans-err">${esc(m.error)}</p>` : ""}
          ${m.content ? `<div class="md">${renderMarkdown(m.content)}</div>` : m.pending ? `<p class="typing"><span></span><span></span><span></span></p>` : ""}
          ${m.plan && !m.added ? planCard(m.plan, i, m.basis?.usual) : m.added ? `<p class="faint pl-added">✓ ${m.added}개를 계획에 넣었어요 · <a href="${planHash({ scope: m.plan.days ? "day" : m.plan.scope, period: m.period || planPeriod(m.plan) })}">보러 가기</a></p>` : ""}
        </article>`).join("");
  }
  const toBottom = () => { body.scrollTop = body.scrollHeight; };

  async function send(text) {
    text = text.trim(); const images = att.list(); if ((!text && !images.length) || S.busy) return;
    text = text || "이 이미지를 보고 계획을 짜 줘";
    S.busy = true; $("#pl-send", root).disabled = true;
    const mine = { role: "user", content: text + (images.length ? `\n\n[첨부 이미지 ${images.length}장 — 읽는 중]` : "") };
    S.msgs.push(mine); att.clear();
    const ans = { role: "assistant", content: "", pending: true, steps: [], model: "" };
    S.msgs.push(ans); q.value = ""; draft.clear(); autosize(); draw(); toBottom();
    const t = today(), pref = aiPrefs();
    try {
      const r = await api.planAi({
        messages: S.msgs.filter((m) => !m.pending && (m.role === "user" || m.content)).map((m) => ({ role: m.role, content: m === mine ? text : m.content + (m.role === "assistant" ? planNote(m) : "") })), images,
        scope: S.scope, model: pref.model || undefined, web: pref.web,
        periods: { day: periodKey("day", t), week: periodKey("week", t), month: periodKey("month", t), year: periodKey("year", t) }, day: ymd(t), time: nowTime(),
      });
      mine.content = r.image_note ? `${text}\n\n${r.image_note}` : text; // 다음 질문에서도 사진 내용을 기억하게
      Object.assign(ans, { content: r.text, model: r.model, steps: r.steps || [], plan: r.plan, basis: r.basis || null, pending: false, changed: !!r.changed });
    } catch (e) { mine.content = text; Object.assign(ans, { error: e.message, pending: false }); }
    finally { S.busy = false; $("#pl-send", root).disabled = false; persist(); draw(); toBottom(); if (ans.changed) window.dispatchEvent(new CustomEvent("trio:changed", { detail: { kind: "plans" } })); }
  }
  async function addPlan(i) {
    const m = i === "hero" ? S.hero : S.msgs[i]; if (!m?.plan) return;
    const card = inner.querySelector(`[data-plan="${i}"]`);
    const picked = groupsOf(m.plan).flatMap((g, gi) => g.items.map((it, j) => ({ it, day: g.day, key: `${gi}:${j}` }))).filter((x) => card.querySelector(`[data-item="${x.key}"]`)?.checked);
    if (!picked.length) return toast("넣을 항목을 하나 이상 체크해 주세요.", "err");
    const period = planPeriod(m.plan), l = planLabel(m.plan), scope = m.plan.days ? "day" : m.plan.scope;
    card.querySelector("[data-add]").disabled = true;
    let n = 0;
    for (const { it, day } of picked) { // 요일별 시간표는 날마다 그날 하루 계획으로
      try { await api.addPlan({ scope, period: day ? "D:" + day : period, text: it.text, ...(scope === "day" && it.start ? { start: it.start } : {}), ...(scope === "day" && it.mins ? { mins: it.mins } : {}) }); n++; }
      catch (e) { toast(e.message, "err"); }
    }
    m.added = n; m.period = period; persist(); ctx.changed?.("plans"); ctx.refreshSide?.(); toast(`${n}개를 ${l} ${m.plan.days ? "시간표" : "계획"}에 넣었어요.`);
    if (i === "hero" && n) S.heroAdded = { n, period }; // 하나도 못 넣었으면 초안을 그대로 둬요
    draw();
  }
  const autosize = () => { q.style.height = "auto"; q.style.height = Math.min(200, q.scrollHeight) + "px"; };

  root.addEventListener("click", (e) => {
    const st = e.target.closest("[data-starter]"); if (st) return send(st.dataset.starter);
    const sc = e.target.closest("[data-scope]"); if (sc) { S.scope = sc.dataset.scope; if (S.heroAdded) { S.heroAdded = null; S.pat = null; loadPat(); /* 방금 넣은 걸 뺀 초안을 다시 받아요 */ } root.querySelectorAll("[data-scope]").forEach((b) => b.setAttribute("aria-selected", String(b === sc))); history.replaceState(null, "", "#/planner/" + S.scope); persist(); if (!S.msgs.length) draw(); return; }
    const ad = e.target.closest("[data-add]"); if (ad) return addPlan(ad.dataset.add === "hero" ? "hero" : +ad.dataset.add);
    if (e.target.closest("#pl-new")) { if (S.busy) return; S.msgs = []; S.heroAdded = null; if (S.pat) S.pat = { ...S.pat, drafts: [], week: null, nextWeek: null }; persist(); draw(); loadPat(); q.focus(); return; } // 새 대화: 옛 초안은 비우고 (이미 넣은 걸 또 넣지 않게) 그사이 넣은 계획을 뺀 초안을 다시 받아요
  });
  $("#pl-form", root).addEventListener("submit", (e) => { e.preventDefault(); send(q.value); });
  q.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(q.value); } });
  q.addEventListener("input", autosize);
  draw(); toBottom();
  // 내 패턴 · 초안: 첫 화면에서 바로 (기록이 3일 넘게 있을 때만 나와요)
  let alive = true;
  function loadPat() { api.planPatterns(ymd(today()), nowTime()).then((p) => { if (!alive) return; S.pat = p; if (!S.msgs.length) draw(); }).catch(() => {}); }
  loadPat();
  return () => { alive = false; };
}

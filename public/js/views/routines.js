// 반복 — 매주 같은 요일 · 같은 시각에 하는 일 (Plan 탭 줄의 '반복', #/routines)
//   켜 두면 앞으로 2주치가 하루 계획(시간표)에 저절로 들어가고, 정각(과 고른 미리 알림)에 푸시가 와요 (src/routines.js).
//   체크는 시간표에서 하던 대로 — 여기선 이번 주 x/n · 최근 8주 달성률 · 요일별 · 연속을 봐요.
//   카드를 누르면 그 자리에서 고치기 · 스위치로 켜고 끄기 (끄면 앞으로 안 한 것만 빠지고 지난 기록은 남아요) · ⋯/우클릭 메뉴.
import { api } from "../api.js";
import { $, esc, toast } from "../util.js";
import { planTabs } from "../home-tabs.js";
import { openMenu, closeMenu } from "../ctxmenu.js";
import { moreBtn } from "../row-more.js";
import { askPush } from "../auto-focus.js";

const DOW = ["일", "월", "화", "수", "목", "금", "토"];
const WEEK = [1, 2, 3, 4, 5, 6, 0]; // 월요일부터
const LENS = [10, 15, 20, 30, 45, 60, 90, 120, 180];
const REMIND = [[0, "정각 알림"], [5, "5분 전 · 정각"], [10, "10분 전 · 정각"], [30, "30분 전 · 정각"]];

const hm = (m) => { const h = Math.floor(m / 60); return h ? (m % 60 ? `${h}시간 ${m % 60}분` : `${h}시간`) : `${m}분`; };
const toMin = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const same = (a, b) => a.length === b.length && b.every((d) => a.includes(d));
const dayLabel = (days) => (days.length === 7 ? "매일" : same(days, [1, 2, 3, 4, 5]) ? "평일" : same(days, [0, 6]) ? "주말" : WEEK.filter((d) => days.includes(d)).map((d) => DOW[d]).join(" · "));
const nextLabel = (day) => { const d = new Date(day + "T00:00:00Z"); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${DOW[d.getUTCDay()]})`; };
const kst = () => new Date(Date.now() + 9 * 3600e3); // 서버가 KST 로 채우고 알려요 — 기본 요일 · 시각도 KST 로
const kstDow = () => kst().getUTCDay();
const nextHour = () => clock(Math.min(23 * 60, (kst().getUTCHours() + 1) * 60));

export function mount(root, ctx) {
  const S = { list: null, edit: null, busy: false };
  root.innerHTML = planTabs("routine") + `
    <div class="rt">
      <h1 class="gl-title">반복</h1>
      <ul class="rt-list" id="rt-list" aria-live="polite"><li class="faint gl-load">불러오는 중…</li></ul>
      <div id="rt-new"></div>
    </div>`;
  document.title = "반복 · SWx2";

  // 새로 만들기 · 고치기 같은 폼 (r 이 있으면 고치기)
  const form = (r = null) => {
    const days = r ? r.days : [kstDow()], start = r ? r.start : nextHour(), mins = r ? r.mins : 30, remind = r ? r.remind : 0;
    const lens = LENS.includes(mins) ? LENS : [...LENS, mins].sort((a, b) => a - b);
    return `<form class="rt-form${r ? " edit" : ""}" data-form="${r ? esc(r.id) : ""}" autocomplete="off">
      <input class="input rt-text" name="text" maxlength="200" placeholder="반복할 일" aria-label="반복할 일" value="${r ? esc(r.text) : ""}"${r ? "" : " required"}>
      <div class="rt-days" role="group" aria-label="요일">${WEEK.map((d) => `<button type="button" class="rt-day" data-day="${d}" aria-pressed="${days.includes(d)}">${DOW[d]}</button>`).join("")}</div>
      <div class="rt-opts">
        <input class="input" type="time" name="start" step="300" value="${esc(start)}" aria-label="시각" required>
        <select class="select" name="mins" aria-label="길이">${lens.map((n) => `<option value="${n}"${n === mins ? " selected" : ""}>${hm(n)}</option>`).join("")}</select>
        <select class="select" name="remind" aria-label="알림">${REMIND.map(([n, l]) => `<option value="${n}"${n === remind ? " selected" : ""}>${l}</option>`).join("")}</select>
        <span class="rt-acts">${r ? `<button type="button" class="btn sm ghost" data-cancel>취소</button><button class="btn sm accent">저장</button>` : `<button class="btn sm accent">추가</button>`}</span>
      </div>
    </form>`;
  };

  const stat = (r) => {
    const s = r.stats || {}, w = s.week || { done: 0, total: 0 }, r8 = s.rate8 || { pct: null, done: 0, total: 0 };
    if (!r.active && !w.total && !r8.total) return ""; // 꺼 두고 기록도 없으면 숫자 줄 없이
    const dows = (s.byDow || []).slice().sort((a, b) => WEEK.indexOf(a.dow) - WEEK.indexOf(b.dow));
    return `<div class="rt-stats">
      <div class="rt-s"><b>${w.done}<small>/${w.total}</small></b><span>이번 주</span></div>
      <div class="rt-s" title="최근 8주 ${r8.done}/${r8.total}"><b>${r8.pct == null ? "–" : r8.pct + "<small>%</small>"}</b><span>8주</span></div>
      <div class="rt-s"><b>${s.streak || 0}<small>회</small></b><span>연속</span></div>
      <ol class="rt-dow" aria-label="요일별 달성률 (8주)">${dows.map((x) => `<li style="--v:${x.pct ?? 0}%"${x.total ? "" : ' class="none"'} title="${DOW[x.dow]}요일 ${x.done}/${x.total}" aria-label="${DOW[x.dow]}요일 ${x.pct == null ? "기록 없음" : x.pct + "%"}"><i></i><span>${DOW[x.dow]}</span></li>`).join("")}</ol>
    </div>`;
  };
  const card = (r) => {
    if (S.edit === r.id) return `<li class="rt-card editing" data-id="${esc(r.id)}">${form(r)}</li>`;
    const e = toMin(r.start) + r.mins, when = `${dayLabel(r.days)} · ${r.start}–${clock(e)} · ${hm(r.mins)}${r.remind ? ` · ${r.remind}분 전 알림` : ""}`;
    return `<li class="rt-card${r.active ? "" : " off"}" data-id="${esc(r.id)}">
      <div class="rt-top">
        <button type="button" class="rt-main" data-edit="${esc(r.id)}" aria-label="${esc(r.text)} 고치기"><b class="rt-name">${esc(r.text)}</b><span class="rt-when">${esc(when)}</span>${r.active && r.stats?.next ? `<span class="rt-next">다음 ${esc(nextLabel(r.stats.next))}</span>` : ""}</button>
        <label class="switch rt-on"><input type="checkbox" data-on="${esc(r.id)}"${r.active ? " checked" : ""} aria-label="${esc(r.text)} 반복 켜기"><span></span></label>
        ${moreBtn(r.text)}
      </div>
      ${stat(r)}
    </li>`;
  };
  function draw() {
    const ul = $("#rt-list", root); if (!S.list) return;
    ul.innerHTML = S.list.length ? S.list.map(card).join("") : `<li class="gl-empty"><p>아직 반복이 없어요.</p></li>`;
    if (S.edit) ul.querySelector(".rt-form .rt-text")?.focus();
  }
  async function load() {
    try { const { routines } = await api.routines(); S.list = routines || []; draw(); }
    catch (e) { toast(e.message, "err"); }
  }
  const changed = () => ctx.changed?.("plans");
  const put = (r) => { S.list = S.list.map((x) => (x.id === r.id ? r : x)); };
  const read = (f) => ({
    text: f.text.value.trim(),
    days: [...f.querySelectorAll(".rt-day[aria-pressed=true]")].map((b) => +b.dataset.day),
    start: f.start.value, mins: +f.mins.value, remind: +f.remind.value,
  });

  async function setOn(r, on) {
    const old = r.active; r.active = on; draw();
    try { const { routine } = await api.patchRoutine(r.id, { active: on }); put(routine); draw(); changed(); toast(on ? "시간표에 다시 넣었어요." : "앞으로 할 것만 뺐어요."); }
    catch (err) { r.active = old; draw(); toast(err.message, "err"); }
  }
  async function remove(r) {
    if (!confirm(`'${r.text}' 반복을 지울까요? 앞으로 할 것만 빠지고 지난 기록은 남아요.`)) return;
    const keep = S.list; S.list = S.list.filter((x) => x.id !== r.id); draw();
    try { await api.deleteRoutine(r.id); changed(); } catch (err) { S.list = keep; draw(); toast(err.message, "err"); }
  }

  root.addEventListener("click", (e) => {
    const day = e.target.closest(".rt-day");
    if (day) { day.setAttribute("aria-pressed", String(day.getAttribute("aria-pressed") !== "true")); return; }
    if (e.target.closest("[data-cancel]")) { S.edit = null; draw(); return; }
    const ed = e.target.closest("[data-edit]");
    if (ed && S.list) { S.edit = ed.dataset.edit; draw(); }
  });
  root.addEventListener("change", (e) => {
    const t = e.target.closest("[data-on]"); if (!t || !S.list) return;
    const r = S.list.find((x) => x.id === t.dataset.on); if (r) setOn(r, t.checked);
  });
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && S.edit && e.target.closest(".rt-form.edit")) { S.edit = null; draw(); } });
  root.addEventListener("submit", async (e) => {
    const f = e.target.closest(".rt-form"); if (!f) return;
    e.preventDefault();
    if (S.busy || !S.list) return;
    const v = read(f), id = f.dataset.form;
    if (!v.text) return f.text.focus();
    if (!v.days.length) return toast("요일을 하나 이상 골라 주세요.", "err");
    if (!id) askPush(); // 알림 허락은 누른 순간에 물어야 해요
    S.busy = true;
    try {
      if (id) { const { routine } = await api.patchRoutine(id, v); put(routine); S.edit = null; draw(); }
      else { const { routine } = await api.addRoutine(v); S.list.push(routine); draw(); $("#rt-new", root).innerHTML = form(); toast(routine.stats?.next ? `${nextLabel(routine.stats.next)}부터 시간표에 넣었어요.` : "시간표에 넣었어요."); }
      changed();
    } catch (err) { toast(err.message, "err"); }
    finally { S.busy = false; }
  });
  // 우클릭 · ⋯ → 고치기 · 켜기/끄기 · 삭제
  root.addEventListener("contextmenu", (e) => {
    const li = e.target.closest(".rt-card:not(.editing)"); if (!li || !S.list) return;
    const r = S.list.find((x) => x.id === li.dataset.id); if (!r) return;
    openMenu(e, { title: r.text, items: [{ k: "edit", label: "고치기" }, { k: "on", label: r.active ? "끄기" : "켜기" }, { sep: true }, { k: "del", label: "삭제", danger: true }],
      onPick: (k) => { if (k === "edit") { S.edit = r.id; draw(); } else if (k === "on") setOn(r, !r.active); else if (k === "del") remove(r); } });
  });

  $("#rt-new", root).innerHTML = form();
  load();
  return () => closeMenu();
}

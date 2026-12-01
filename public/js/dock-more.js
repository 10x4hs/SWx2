// SWx2 — Dock '더보기': 아직 못 여는 앱(잠긴 기능 · 신청 전/승인 전)은 Dock 칸을 차지하지 않고 이 타일 하나 뒤로 모여요 (2026-11-16).
// 내가 Dock 에서 뺀 앱(dock-apps.js, 2026-12-01)도 여기로 — 위쪽 줄: 누르면 그 앱이 열리고, 'Dock 에 다시 두기'로 되돌려요.
// 타일을 누르면 작은 창: 잠긴 앱마다 이름 · 무엇인지 · 잠긴 이유 + '사용 신청' (잠긴 화면 features.js 의 신청과 같은 API).
// 관리자 전용(SVM)은 다른 사람에게 아예 없는 앱이라 여기에도 안 나와요 (서버도 404).
// 타일은 #dock-list 맨 끝에 붙지만 data-dock 이 없어서 끌기 · 폴더 · 순서 저장에서는 빠지고, 확대(magnify)는 같이 받아요.
import { api } from "./api.js";
import { $, esc, toast, ymd, today } from "./util.js";
import { appIcon } from "./icons.js";
import { NAV_FEATURE, loadFeatures } from "./features.js";
import { navHref } from "./dock-memory.js";
import { setOffDock, isOffDock } from "./dock-apps.js";

let ctx, redraw, here, off = [], locked = [];
const LOCK = `<svg width="9" height="10" viewBox="0 0 9 10" aria-hidden="true"><rect x="0.5" y="4.2" width="8" height="5.3" rx="1.4" fill="currentColor"/><path d="M2.3 4.4V3a2.2 2.2 0 0 1 4.4 0v1.4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>`;
const icOf = (n) => n.img ? `<span class="app-ic ic-img ic-${n.key}"><img src="${n.img}" alt="" draggable="false" decoding="async"></span>` : appIcon(n.icon || n.key);
const pop = () => $("#dock-more-pop"), btn = () => $("#dock-more-btn");

// Dock 이 그릴 타일 (뺀 앱 · 잠긴 앱이 없으면 빈 글자 = 타일 없음). 지금 화면이 그 앱 중 하나면 타일에 '지금 여기' 점
export function moreTile(offList, lockedList, curNav) {
  off = offList; locked = lockedList;
  if (!off.length && !locked.length) { closeMore(false); return ""; }
  const open = !!pop() && !pop().hidden, count = [off.length ? `Dock 에서 뺀 앱 ${off.length}개` : "", locked.length ? `잠긴 앱 ${locked.length}개` : ""].filter(Boolean).join(" · ");
  return `<button type="button" class="rail-btn dock-more-btn" id="dock-more-btn" aria-haspopup="dialog" aria-expanded="${open}" aria-controls="dock-more-pop" aria-label="더보기 · ${count}" data-tip="더보기"${isHere(curNav) ? ` aria-current="page"` : ""}>${appIcon("more")}</button>`;
}
const isHere = (nav) => [...off, ...locked].some((n) => n.key === nav);

export function initDockMore(deps) {
  ({ ctx, redraw, here } = deps);
  document.addEventListener("click", (e) => {
    if (e.target.closest?.("#dock-more-btn")) { e.preventDefault(); pop() && !pop().hidden ? closeMore() : openMore(); return; }
    const p = pop(); if (p && !p.hidden && e.target.isConnected && !e.target.closest("#dock-more-pop")) closeMore(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && pop() && !pop().hidden) { e.stopPropagation(); closeMore(); } }, true);
  window.addEventListener("resize", () => { if (pop() && !pop().hidden) place(); });
  // 화면을 옮기면 창은 닫고, '지금 여기' 점은 새 화면에 맞게 (Dock 을 다시 그리지 않아도)
  window.addEventListener("hashchange", () => { closeMore(false); const b = btn(); if (b) isHere(here?.()) ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); });
}

// 뺀 앱 줄: 이름을 누르면 그 앱 (Dock 아이콘처럼 보던 곳으로) · 오른쪽 'Dock 에 다시 두기'
const offRows = () => off.map((n) => `<li class="dm-row dm-off">
      <a class="dm-app" href="${navHref(n, ymd(today()))}">${icOf(n)}<span class="dm-txt"><b>${esc(n.label)}</b></span></a>
      <button type="button" class="btn ghost sm dm-back" data-k="${n.key}" aria-label="${esc(n.label)} Dock 에 다시 두기">Dock 에 다시 두기</button>
    </li>`).join("");

function rows() {
  const all = ctx.features?.all || {}, pend = ctx.features?.pending || [];
  return locked.map((n) => {
    const f = NAV_FEATURE[n.key], waiting = pend.includes(f);
    return `<li class="dm-row${waiting ? " wait" : ""}">
      <a class="dm-app" href="${n.hash}" title="${esc(all[f] || n.label)}">${icOf(n)}<span class="dm-txt"><b>${esc(n.label)}</b><small><span class="dm-lock" aria-hidden="true">${LOCK}</span>${waiting ? "신청함" : "잠김"}${all[f] ? " · " + esc(all[f]) : ""}</small></span></a>
      ${waiting ? `<span class="dm-state" role="status">승인 기다리는 중</span>` : `<button type="button" class="btn ghost sm dm-req" data-f="${f}" aria-label="${esc(n.label)} 사용 신청">사용 신청</button>`}
    </li>`;
  }).join("");
}

function draw(p) {
  const what = off.length && locked.length ? "Dock 에서 뺀 앱과 아직 잠긴 앱이에요. 잠긴 앱은 사용 신청을 하면 관리자가 열어 줘요."
    : off.length ? "Dock 에서 뺀 앱이에요. 눌러서 열거나 Dock 에 다시 둘 수 있어요."
    : "아직 잠긴 앱이에요. 사용 신청을 하면 관리자가 확인하고 열어 줘요.";
  p.innerHTML = `<header class="dm-head"><h2 id="dock-more-t">더보기</h2><p>${what}</p></header>
    <ul class="dm-list">${offRows()}${rows()}</ul>
    ${off.length ? `<a class="dm-ask" href="#/settings/screen">Dock 에 보일 앱 고르기 →</a>` : ""}${locked.length ? `<a class="dm-ask" href="#/room/help">관리자에게 물어보기 →</a>` : ""}`;
}
// 창을 열거나 다시 그린 뒤 초점: 뺀 앱이 있으면 첫 앱 (Enter = 열기), 잠긴 앱만 있으면 예전처럼 첫 '사용 신청'
const focusFirst = (p) => (off.length ? p.querySelector(".dm-app") : p.querySelector(".dm-req") || p.querySelector(".dm-app"))?.focus({ preventScroll: true });

function openMore() {
  if (!off.length && !locked.length) return;
  document.querySelectorAll("body > #dock-more-pop").forEach((x) => x.remove());
  const p = document.createElement("section");
  p.id = "dock-more-pop"; p.className = "dock-more-pop glass";
  p.setAttribute("role", "dialog"); p.setAttribute("aria-labelledby", "dock-more-t");
  draw(p);
  document.body.append(p);
  p.addEventListener("click", onPick);
  btn()?.setAttribute("aria-expanded", "true");
  place();
  focusFirst(p);
}

export function closeMore(refocus = true) {
  const p = pop(); if (!p) return;
  p.remove();
  const b = btn(); b?.setAttribute("aria-expanded", "false");
  if (refocus) b?.focus({ preventScroll: true });
}

// 컴퓨터: Dock(왼쪽 세로) 오른쪽, 타일 높이에 맞춰 · 폰: Dock(아래 가로) 바로 위 (좌우는 CSS)
function place() {
  const p = pop(), b = btn(), rail = document.querySelector(".rail.dock"); if (!p || !rail) return;
  const rr = rail.getBoundingClientRect(), br = (b || rail).getBoundingClientRect();
  if (rr.width > rr.height) { p.style.top = p.style.left = ""; p.style.bottom = Math.round(innerHeight - rr.top + 10) + "px"; return; }
  p.style.bottom = "";
  p.style.left = Math.round(rr.right + 12) + "px";
  p.style.top = Math.round(Math.max(12, Math.min(br.top - 12, innerHeight - p.offsetHeight - 12))) + "px";
}

// 'Dock 에 다시 두기' → Dock 이 바로 다시 그려져요 (prefs → dock.js). 창에 남은 앱이 있으면 창도 새로 · 없으면 창이 닫히고 초점은 돌아온 아이콘으로
function putBack(key, i) {
  setOffDock(key, false);
  toast("Dock 에 다시 뒀어요.");
  const p = pop();
  if (!p) { $(`#dock-list [data-dock="nav:${key}"]`)?.focus({ preventScroll: true }); return; }
  draw(p); place();
  const backs = p.querySelectorAll(".dm-back");
  backs.length ? backs[Math.min(i, backs.length - 1)].focus({ preventScroll: true }) : focusFirst(p);
}

async function onPick(e) {
  if (e.target.closest(".dm-app, .dm-ask")) { closeMore(false); return; } // 앱 이름 → 그 앱 (잠긴 앱은 잠긴 화면 — 이유 쓰기 · 관리자에게 묻기)
  const back = e.target.closest(".dm-back");
  if (back) { e.stopPropagation(); putBack(back.dataset.k, [...pop().querySelectorAll(".dm-back")].indexOf(back)); return; }
  const b = e.target.closest(".dm-req"); if (!b) return;
  e.stopPropagation();
  b.disabled = true;
  const f = b.dataset.f;
  try {
    const r = await api.requestFeature(f, "");
    if (r.open) { await loadFeatures(ctx); closeMore(false); redraw(); toast(isOffDock(Object.keys(NAV_FEATURE).find((k) => NAV_FEATURE[k] === f)) ? "이미 열려 있어요. 더보기에서 열 수 있어요." : "이미 열려 있어요. Dock 에 올렸어요."); return; }
    if (!(ctx.features.pending ||= []).includes(f)) ctx.features.pending.push(f);
    toast("사용 신청을 보냈어요.");
    const p = pop(); if (p) { draw(p); place(); p.querySelector(".dm-req, .dm-app")?.focus({ preventScroll: true }); }
  } catch (err) { b.disabled = false; toast(err.message, "err"); }
}

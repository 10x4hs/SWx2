// SWx2 — Dock: 대화방 안 읽은 배지 + 사용자 페이지 아이콘 · 메뉴 (app.js 에서 나눴어요).
import { api } from "./api.js";
import { $, $$, esc, ymd, today, toast, kstDay } from "./util.js";
import { appIcon } from "./icons.js";
import { openMenu } from "./ctxmenu.js";
import { openRename } from "./customize.js";
import { sortByOrder } from "./dock-drag.js";
import { isHidden, hidePage } from "./hidden-pages.js";
import { isOpen, NAV_FEATURE } from "./features.js";
import { navHref, onDockClick } from "./dock-memory.js";
import { initFolders, openSet, setOpen, fromDrop, folderItems, folderPick, folderMenu } from "./dock-folders.js";
import { splitPhoneDock, PHONE_SLOTS, PHONE_Q } from "./phone-dock.js";
import { initDockMore, moreTile } from "./dock-more.js";
import { isOffDock, KEEP } from "./dock-apps.js";

// ctx · NAV · parseRoute · 지금 보는 화면(lastView)은 app.js 가 갖고 있어서 init 으로 받아요 (app.js 를 import 하면 순환이라서요)
let ctx, NAV, parseRoute, getLastView;
// 리스너 · 타이머는 app.js 에서 부르는 자리(= 예전 위치)에서 한 번만 걸어요
export function initDock(deps) {
  ({ ctx, NAV, parseRoute, getLastView } = deps);
  initFolders({ ctx, save: saveDock });
  initDockMore({ ctx, redraw: drawDock, here: () => parseRoute().nav, promote: (key) => saveDock({ order: [key, ...$$("#dock-list > [data-dock]").map((x) => x.dataset.dock).filter((k) => k !== key)], folders: ctx.me.dock_folders || {} }) });
  setInterval(() => { if (ctx.me && document.visibilityState === "visible") refreshUnread(); }, 60_000);
  window.addEventListener("trio:changed", (e) => { if (e.detail?.kind === "room") refreshUnread(); });
  window.addEventListener("room-live", (e) => { if (e.detail?.from !== ctx.me?.id) refreshUnread(); }); // 새 메시지 → 배지 바로
  window.addEventListener("trio:changed", (e) => { if (e.detail?.kind === "pages") loadDockPages(); });
  window.addEventListener("trio:prefs", (e) => { if (e.detail?.keys?.includes("dock_hidden")) drawDock(); });
  matchMedia(PHONE_Q).addEventListener?.("change", () => drawDock()); // 폰 ↔ 컴퓨터 폭이 바뀌면 앞 5칸 나누기를 다시 // Dock 에 보일 앱 (dock-apps.js) — 설정 · 더보기 · 다른 기기
  document.addEventListener("contextmenu", (e) => { const a = e.target.closest("[data-page]"); if (a) pageMenu(e, a.dataset.page); const f = e.target.closest?.(".dock-fold-btn"); if (f) folderMenu(e, f.closest("[data-folder]").dataset.folder); });
  document.addEventListener("click", (e) => { const f = e.target.closest?.(".dock-fold-btn"); if (f) toggleFolder(f.closest("[data-folder]")); }); // 폴더: 누르면 펼치고 · 다시 누르면 접어요
  document.addEventListener("click", (e) => { const a = e.target.closest?.("a.rail-btn[data-nav]"); if (a) onDockClick(a); }, true); // 보던 곳으로 가는 길이면 스크롤도 같이
}

// until 이 지난 메뉴는 Dock 에서 빠져요 (한국 시간 기준) — 주소로 들어가면 결과는 볼 수 있어요
// when(me) 이 있는 메뉴는 그 사람에게만 (예: 일기 = 일기 모임)
const navLive = () => NAV.filter((n) => (!n.until || kstDay() <= n.until) && (!n.when || n.when(ctx.me)));

// 아이폰 Dock처럼 앱 아이콘만. 이름은 마우스를 올리면, 지금 화면은 옆에 점. data-dock = 순서를 기억하는 이름
// 못 여는 앱(잠긴 기능)과 내가 Dock 에서 뺀 앱(dock-apps.js)은 여기 안 와요 — '더보기' 타일 하나 뒤로 (dock-more.js)
const navItem = (n) => `<a class="rail-btn" href="${navHref(n, ymd(today()))}" data-nav="${n.key}" data-dock="nav:${n.key}" draggable="false" aria-label="${n.label}" data-tip="${n.label}">${n.img ? `<span class="app-ic ic-img ic-${n.key}"><img src="${n.img}" alt="" draggable="false" decoding="async"></span>` : appIcon(n.icon || n.key)}${n.badge ? `<span class="dock-ping" aria-hidden="true"></span><span class="dock-badge" id="${n.badge}" hidden></span>` : ""}</a>`;

// ---------- Dock 배지: 대화방 안 읽은 개수 ----------
// 로그인해 있으면 60초마다. 대화방이 열려 있을 땐 그 화면이 스스로 폴링하니 여기선 쉬어요.
export async function refreshUnread() {
  if (!ctx.me || !$("#room-badge")) return;
  if (getLastView() === "room") { $("#room-badge").hidden = true; ping(false); return; }
  try {
    const r = await api.roomUnread();
    const n = Number(r.total ?? r.unread) || 0; // 우리 셋 + 1:1 전부 합친 수
    unreadText = n ? (n > 9 ? "9+" : String(n)) : "";
    // 기다리는 사이 Dock 이 다시 그려졌을 수 있어요 (페이지 목록이 먼저 오면) — 그래서 지금 있는 배지를 다시 찾아요
    const el = $("#room-badge"); if (!el) return;
    el.textContent = unreadText || "0";
    el.hidden = n === 0;
    ping(n > 0);
    syncMorePing();
  } catch {}
}

// ---------- Dock 사용자 페이지: 내 것 + 셋이 공유한 것. 길게 누르거나 오른쪽 클릭 → 수정 · 공개 · 순서 · 삭제 ----------
let dockPages = [];
export const getDockPages = () => dockPages; // 팔레트가 페이지 목록을 읽어요
// Dock 아이콘: 이모지 하나 또는 사이트 파비콘 주소
export const pageIcon = (ic) => /^https?:\/\//.test(ic || "") ? `<img class="page-fav" src="${esc(ic)}" alt="" loading="lazy">` : `<span class="page-emoji">${esc(ic || "✨")}</span>`;
// 파비콘을 못 받으면 🔗 로 — error 는 위로 안 올라와서 잡는 단계(capture)에서 한 곳이 다 들어요 (onerror= 는 script-src 가 막아요)
document.addEventListener("error", (e) => {
  if (e.target instanceof HTMLImageElement && e.target.matches(".ic-page > .page-fav")) e.target.replaceWith(Object.assign(document.createElement("span"), { className: "page-emoji", textContent: "🔗" }));
}, true);
export async function loadDockPages() {
  try { dockPages = (await api.pages()).pages || []; } catch { dockPages = []; }
  drawDockPages();
}
function drawDockPages() { drawDock(); }
let unreadText = ""; // 다시 그려도 대화 배지가 사라지지 않게
export function drawDock() {
  const el = $("#dock-list"); if (!el || !ctx.me) return;
  const cur = parseRoute();
  const pageItem = (p) => `<a class="rail-btn rail-page${p.mine ? "" : " shared"}" href="#/p/${p.id}" data-nav="p:${p.id}" data-page="${p.id}" data-dock="page:${p.id}" draggable="false" aria-label="${esc(p.title)}" data-tip="${esc(p.title)}${p.mine ? "" : ` · ${esc(ctx.user(p.user_id)?.display_name || "")}`}"><span class="app-ic ic-page">${pageIcon(p.icon)}</span></a>`;
  const live = navLive(), canOpen = (n) => isOpen(ctx, NAV_FEATURE[n.key]), off = live.filter((n) => canOpen(n) && isOffDock(n.key));
  // 뺀 앱은 순서 · 폴더를 입히기 전에 걸러요 (숨긴 페이지처럼) — 폴더 안에 있었으면 그 폴더에서만 안 보이고, 다시 두면 그 폴더로
  const entries = [...live.filter((n) => canOpen(n) && !off.includes(n)).map((n) => ({ key: "nav:" + n.key, html: navItem(n) })), ...dockPages.filter((p) => p.place !== "study" && !isHidden(p)).map((p) => ({ key: "page:" + p.id, html: pageItem(p) }))];
  // 폰: 앞 5칸만 선반에 — 나머지 칸은 .ph-over 로 숨기고 '더보기' 격자로 (phone-dock.js). 컴퓨터는 그대로 모두
  const items = sortByOrder(withFolders(entries), ctx.me.dock_order), phone = matchMedia(PHONE_Q).matches;
  const { over } = phone ? splitPhoneDock(items.map((x) => x.key)) : { over: [] };
  el.innerHTML = items.map((x) => x.html).join("") + moreTile(off, live.filter((n) => !canOpen(n)), cur.nav, over.length, phone);
  $$(":scope > [data-dock]", el).forEach((x, i) => x.classList.toggle("ph-over", phone && i >= PHONE_SLOTS));
  const nv = CSS.escape(cur.nav || ""), mb = $("#dock-more-btn");
  if (mb && el.querySelector(`:scope > .ph-over [data-nav="${nv}"], :scope > .ph-over[data-nav="${nv}"]`)) mb.setAttribute("aria-current", "page"); // 지금 앱이 밀린 칸이면 타일에 점 (뺀 · 잠긴 앱 점은 moreTile 이 이미)
  $$("[data-nav]", el).forEach((a) => { if (a.dataset.nav === cur.nav) a.setAttribute("aria-current", "page"); });
  // 폴더 타일: 안 아이콘 4개까지 작게 (2x2). 접혀 있을 때 지금 화면이 안에 있으면 타일에 점 (CSS :has 라 화면을 옮겨도 따라가요)
  $$("[data-folder]", el).forEach((f) => {
    f.querySelector(".fold-grid").innerHTML = $$(".dock-fold-items .app-ic", f).slice(0, 4).map((ic) => `<span class="fold-mini">${ic.outerHTML}</span>`).join("");
  });
  const b = $("#room-badge"); if (b && unreadText) { b.textContent = unreadText; b.hidden = false; ping(true); }
  syncMorePing();
}
// 폰: 새 메시지 배지가 있는 앱이 더보기 쪽으로 밀려 있으면 더보기 타일에 같은 표시
function syncMorePing() { const mb = $("#dock-more-btn"); if (mb) mb.classList.toggle("has-unread", !!$("#dock-list > .ph-over .dock-badge:not([hidden]), #dock-list > .ph-over.has-unread")); }
// 폴더 묶기: 폴더 안 아이콘은 폴더 타일 하나로 (안 보이는 아이콘은 건너뛰어요 · 하나도 안 보이면 폴더도 안 그려요)
function withFolders(entries) {
  const folders = ctx.me.dock_folders || {}, byKey = new Map(entries.map((x) => [x.key, x])), inside = new Set(), open = openSet(), out = [];
  for (const [id, f] of Object.entries(folders)) {
    const kids = f.items.map((k) => byKey.get(k)).filter((x) => x && !inside.has(x.key));
    if (!kids.length) continue;
    kids.forEach((x) => inside.add(x.key));
    const on = open.has(id), name = esc(f.name);
    out.push({ key: "folder:" + id, html: `<div class="dock-folder${on ? " open" : ""}" data-dock="folder:${id}" data-folder="${id}"><button type="button" class="rail-btn dock-fold-btn" aria-expanded="${on}" aria-controls="dfi-${id}" aria-label="${name}" data-tip="${name}"><span class="app-ic fold-grid"></span><span class="dock-ping" aria-hidden="true"></span></button><div class="dock-fold-items" id="dfi-${id}" role="group" aria-label="${name}">${kids.map((x) => x.html).join("")}</div></div>` });
  }
  return [...entries.filter((x) => !inside.has(x.key)), ...out];
}
function toggleFolder(f) {
  const on = !f.classList.contains("open");
  f.classList.toggle("open", on); f.querySelector(".dock-fold-btn").setAttribute("aria-expanded", String(on));
  setOpen(f.dataset.folder, on);
}
// 설정 → 화면 → 'Dock 에 보일 앱' 에 나올 앱: 지금 열 수 있는 앱 중 Home · Plan 빼고 (잠긴 앱은 이미 '더보기' · SVM 은 관리자에게만)
export const offableApps = () => navLive().filter((n) => !KEEP.has(n.key) && isOpen(ctx, NAV_FEATURE[n.key]));
// 끌어 놓으면 화면에 보이는 아이콘 순서만 와요 — 뺀 앱은 예전 순서의 자리(바로 앞 아이콘 뒤)를 그대로 지켜요. 다시 두면 원래 자리로
//   순서를 저장한 적이 없으면 기본 순서(NAV)가 예전 순서예요 · 폴더 안에 있는 앱은 폴더가 기억하니 건너뛰어요
function keepOffSlots(order, folders) {
  const old = ctx.me.dock_order?.length ? ctx.me.dock_order : navLive().map((n) => "nav:" + n.key), out = [...order];
  const inFolder = (k) => Object.values(folders || {}).some((f) => f.items.includes(k));
  old.forEach((k, i) => {
    if (out.includes(k) || !k.startsWith("nav:") || !isOffDock(k.slice(4)) || inFolder(k)) return;
    const prev = old.slice(0, i).reverse().find((x) => out.includes(x));
    out.splice(prev ? out.indexOf(prev) + 1 : 0, 0, k);
  });
  return out;
}
// 저장 (끌어 놓기 · 폴더 메뉴): 화면부터 바꾸고, 실패하면 되돌려요
export async function saveDock({ order, folders }) {
  order = keepOffSlots(order, folders);
  const prev = [ctx.me.dock_order, ctx.me.dock_folders];
  ctx.me.dock_order = order; ctx.me.dock_folders = folders; drawDock();
  try { const r = await api.updateMe({ dock_order: order, dock_folders: folders }); ctx.me.dock_order = r.user.dock_order; ctx.me.dock_folders = r.user.dock_folders; }
  catch (err) { [ctx.me.dock_order, ctx.me.dock_folders] = prev; drawDock(); toast(err.message || "Dock 을 저장하지 못했어요.", "err"); }
}
// dock-drag.js 의 onDrop: 끈 결과(+ 폴더 묶기) → 저장
export function dropDock(st) {
  const shown = new Set($$("#dock-list [data-dock]").map((x) => x.dataset.dock));
  return saveDock(fromDrop(st, shown));
}
// 새 메시지 표시: Message 아이콘 왼쪽에 주황 막대 (처음 켜질 때 한 번 반짝)
let pingOn = false; // 다시 그릴 때는 반짝이지 않게 (꺼져 있다가 켜질 때만)
function ping(on) {
  const a = $("#room-badge")?.closest(".rail-btn"); if (!a) return;
  a.classList.toggle("has-unread", on);
  a.closest("[data-folder]")?.querySelector(".dock-fold-btn").classList.toggle("has-unread", on); // 폴더 안이면 폴더 타일에도
  if (on && !pingOn) { a.classList.add("ping-new"); setTimeout(() => a.classList.remove("ping-new"), 1600); }
  pingOn = on;
}
export async function pageMenu(e, id) {
  const p = dockPages.find((x) => x.id === id); if (!p) return;
  openMenu(e, {
    title: `${p.icon} ${p.title}`,
    items: [...(p.mine ? [
      { k: "open", label: "열기" }, { k: "rename", label: "이름 · 아이콘 바꾸기…" }, { k: "edit", label: "고치기 (AI · 코드 · 설정)" },
      { k: "share", label: p.shared ? "공개 끄기 (나만)" : "셋에게 공개 (친구는 보기만)" },
      { sep: true }, { k: "del", label: "삭제", danger: true },
    ] : [{ k: "open", label: "열기" }, { k: "rename", label: "이름 · 아이콘 바꾸기…" }, { k: "copy", label: "내 페이지로 복사해서 고치기" }, { sep: true }, { k: "hide", label: "내 화면에서 숨기기" }]), ...folderItems("page:" + id)],
    onPick: async (k) => {
      if (k.startsWith("fold-")) return folderPick(k, "page:" + id, e);
      try {
        if (k === "open") ctx.go("#/p/" + id);
        else if (k === "rename") { openRename("page:" + id); return; } // 내 Dock 에서만 바뀌는 이름 · 아이콘 (페이지 자체 제목은 그대로)
        else if (k === "edit") { ctx.go("#/p/" + id); setTimeout(() => $("#up-edit")?.click(), 400); }
        else if (k === "share") { await api.updatePage(id, { shared: !p.shared }); toast(p.shared ? "이제 나만 봐요." : "셋의 Dock 에 떠요. 친구는 보기만 해요."); }
        else if (k === "hide") { await hidePage(p); if (location.hash === "#/p/" + id) ctx.go("#/"); return; }
        else if (k === "del") { if (!confirm(`'${p.title}' 페이지를 지울까요? 되돌릴 수 없어요.`)) return; await api.deletePage(id); toast("지웠어요."); if (location.hash === "#/p/" + id) ctx.go("#/"); }
        else if (k === "copy") { const full = (await api.page(id)).page; const r = await api.addPage({ title: `${full.title} 사본`, icon: full.icon, purpose: full.purpose, files: full.files, place: full.place }); toast("내 페이지로 복사했어요."); ctx.go((r.page.place === "study" ? "#/study/" : "#/p/") + r.page.id); }
        loadDockPages();
      } catch (err) { toast(err.message || "실패했어요."); }
    },
  });
}
// 폰에서 길게 누르기(끌기 · 메뉴)는 dock-drag.js 가 맡아요

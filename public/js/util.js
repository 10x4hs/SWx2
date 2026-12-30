// Shared helpers: escaping, dates, periods.

export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
// 남이 적은 링크를 href 에 넣을 때: http(s) · mailto · 앱 안 주소(/…)만. javascript: 같은 건 '#' 으로 (esc 는 따옴표만 막아요)
export const safeHref = (u) => { const s = String(u ?? "").trim(); return /^(https?:|mailto:)/i.test(s) || /^\/(?!\/)/.test(s) ? s : "#"; };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const pad = (n) => String(n).padStart(2, "0");
// 한국 시각(KST)의 오늘 "YYYY-MM-DD" — 서버(Workers)는 UTC 라서 날짜 경계를 이걸로 맞춰요
export const kstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const pct = (x) => Math.round(clamp(x) * 100);
// 사람 동그라미: 사진(avatar · 사진 주소)이 있으면 사진, 없으면 이름 첫 글자. 모든 화면이 이걸 써요
import { swipeOut } from "./phone-touch.js";
import { statusBadge } from "./status.js";
export const avatar = (u, cls = "", title = "") => {
  const color = esc(u?.color || "var(--m0)"), t = title ? ` title="${esc(title)}"` : "";
  // 서버가 주는 주소(/api/avatar/<id>?v=버전 — 1년 캐시) 또는 고르는 중인 사진(data URL, 프로필 미리보기)
  const pic = typeof u?.avatar === "string" && (/^\/api\/avatar\/[A-Za-z0-9_-]+\?v=[A-Za-z0-9._-]+$/.test(u.avatar) || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u.avatar)) ? u.avatar : null;
  if (pic) return `<span class="av pic ${cls}" style="--c:${color};--pic:url('${pic}')"${t} role="img" aria-label="${esc(u?.display_name || "")}">${statusBadge(u?.status)}</span>`;
  return `<span class="av ${cls}" style="--c:${color}"${t}>${esc(initial(u?.display_name))}${statusBadge(u?.status)}</span>`;
};
export const initial = (name) => (String(name || "").trim()[0] || "?").toUpperCase();

export function debounce(fn, ms) {
  let t;
  const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  d.flush = (...a) => { clearTimeout(t); fn(...a); };
  d.cancel = () => clearTimeout(t);
  return d;
}

export function hm(mins) {
  mins = Math.max(0, Math.round(mins || 0));
  const h = Math.floor(mins / 60), m = mins % 60;
  return h ? (m ? `${h}시간 ${m}분` : `${h}시간`) : `${m}분`;
}
export const toMin = (t) => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + m; };
export const toTime = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
export const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

// ---------- dates (always local time) ----------
export const DOW = ["일", "월", "화", "수", "목", "금", "토"];

export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };

export function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  return { y, w: Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7) };
}
function mondayOf(y, w) {
  const jan4 = new Date(y, 0, 4);
  const mon1 = addDays(jan4, -((jan4.getDay() + 6) % 7));
  return addDays(mon1, (w - 1) * 7);
}

// period keys match the API: Y:2026 · M:2026-09 · W:2026-W40 · D:2026-09-28
export function periodKey(scope, d) {
  if (scope === "year") return `Y:${d.getFullYear()}`;
  if (scope === "month") return `M:${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  if (scope === "week") { const { y, w } = isoWeek(d); return `W:${y}-W${pad(w)}`; }
  return `D:${ymd(d)}`;
}
export function periodStart(key) {
  const [p, v] = key.split(":");
  if (p === "Y") return new Date(+v, 0, 1);
  if (p === "M") { const [y, m] = v.split("-").map(Number); return new Date(y, m - 1, 1); }
  if (p === "W") { const [y, w] = v.split("-W").map(Number); return mondayOf(y, w); }
  return parseYmd(v);
}
export function periodEnd(key) {
  const s = periodStart(key), p = key[0];
  if (p === "Y") return new Date(s.getFullYear() + 1, 0, 1);
  if (p === "M") return new Date(s.getFullYear(), s.getMonth() + 1, 1);
  if (p === "W") return addDays(s, 7);
  return addDays(s, 1);
}
const scopeOf = (key) => ({ Y: "year", M: "month", W: "week", D: "day" }[key[0]]);
export function shiftPeriod(key, n) {
  const s = periodStart(key), scope = scopeOf(key);
  if (scope === "year") return periodKey(scope, new Date(s.getFullYear() + n, 0, 1));
  if (scope === "month") return periodKey(scope, new Date(s.getFullYear(), s.getMonth() + n, 1));
  if (scope === "week") return periodKey(scope, addDays(s, 7 * n));
  return periodKey(scope, addDays(s, n));
}
export function elapsed(key, at = new Date()) {
  const s = periodStart(key), e = periodEnd(key);
  return clamp((at - s) / (e - s));
}
export function dayOfYear(d) { return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 1)) / 864e5) + 1; }
export function daysInYear(y) { return Math.round((new Date(y + 1, 0, 1) - new Date(y, 0, 1)) / 864e5); }

export function pace(done, time, total) {
  if (!total) return { cls: "idle", text: "아직 계획이 없어요" };
  if (done >= 1) return { cls: "good", text: "모두 완료" };
  const diff = Math.round((done - time) * 100);
  if (diff >= 0) return { cls: "good", text: `시간보다 앞섬 +${diff}%p` };
  if (diff > -15) return { cls: "warn", text: `조금 뒤처짐 ${diff}%p` };
  return { cls: "bad", text: `많이 뒤처짐 ${diff}%p` };
}

// 하루 점수 = 계획 35 + 실행 65 (서버 scoreOf 와 같은 식).
// 실행 = 끝낸 일의 무게 / 전체 무게 · 무게 = 우선순위(low 1 … max 5, 없으면 2) × 걸리는 시간(없으면 30분)
const PRIO_W = { low: 1, medium: 2, high: 3, xhigh: 4, max: 5 };
export function dayScore(plans, goal) {
  const planned = plans.reduce((s, p) => s + (p.mins || 0), 0);
  const doneMins = plans.filter((p) => p.done).reduce((s, p) => s + (p.mins || 0), 0);
  const count = plans.length, doneCount = plans.filter((p) => p.done).length;
  const plan = clamp((planned || count * 30) / Math.max(30, goal || 240));
  const w = (p) => (PRIO_W[p.priority] || 2) * (p.mins || 30);
  const all = plans.reduce((s, p) => s + w(p), 0), got = plans.filter((p) => p.done).reduce((s, p) => s + w(p), 0);
  const exec = all ? got / all : 0;
  return { planned, doneMins, count, doneCount, plan, exec, score: count ? Math.round(35 * plan + 65 * exec) : null };
}

// 원형 진행 링 (SVG)
export function ring(value, { size = 120, stroke = 10, time = null, label = "", big = null, sub = "" } = {}) {
  const c = size / 2, r = c - stroke / 2 - 4, C = 2 * Math.PI * r, v = clamp(value);
  const arc = v > 0 ? `<circle class="ring-val" cx="${c}" cy="${c}" r="${r}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${(C * v).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 ${c} ${c})"/>` : "";
  let tick = "";
  if (time != null) {
    const a = (clamp(time) * 360 - 90) * Math.PI / 180, r0 = r - stroke / 2 - 4, r1 = r + stroke / 2 + 4;
    tick = `<line class="ring-tick" x1="${(c + r0 * Math.cos(a)).toFixed(2)}" y1="${(c + r0 * Math.sin(a)).toFixed(2)}" x2="${(c + r1 * Math.cos(a)).toFixed(2)}" y2="${(c + r1 * Math.sin(a)).toFixed(2)}"/>`;
  }
  return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(label)}">
    <circle class="ring-trk" cx="${c}" cy="${c}" r="${r}" stroke-width="${stroke}"/>${arc}${tick}
    <text class="ring-big" x="${c}" y="${c + (sub ? 4 : 7)}" text-anchor="middle">${big ?? pct(v)}<tspan class="ring-pc">${big == null ? "%" : ""}</tspan></text>
    ${sub ? `<text class="ring-sub" x="${c}" y="${c + 22}" text-anchor="middle">${esc(sub)}</text>` : ""}
  </svg>`;
}

export function toast(msg, kind = "") {
  if (!msg) return; // 조용한 오류(예: 비밀번호를 먼저 바꿔야 할 때)는 띄우지 않아요
  let host = document.getElementById("toasts");
  const el = document.createElement("div");
  el.className = "toast " + kind;
  el.setAttribute("role", "status");
  el.textContent = msg;
  host.appendChild(el);
  swipeAway(el);
  setTimeout(() => el.classList.add("out"), 2600);
  setTimeout(() => el.remove(), 3000);
}
// 폰: 토스트를 옆으로 밀면 바로 닫혀요 (phone-touch.js swipeOut — 80px 넘게 밀거나 빠르게 튕기면)
function swipeAway(el) {
  let x0 = null, t0 = 0;
  let last = 0; // pointercancel 의 좌표는 0 일 때가 있어서 마지막으로 본 좌표를 써요
  el.addEventListener("pointerdown", (e) => { if (e.button !== 0 || (e.pointerType === "mouse" && !matchMedia("(max-width: 860px)").matches)) return; x0 = last = e.clientX; t0 = e.timeStamp; el.classList.add("swiping"); el.setPointerCapture?.(e.pointerId); });
  el.addEventListener("pointermove", (e) => { if (x0 == null) return; last = e.clientX; const dx = last - x0; el.style.transform = `translateX(${dx}px)`; el.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 200)); });
  const end = (e) => {
    if (x0 == null) return;
    const dx = last - x0, gone = e.type === "pointerup" && swipeOut(dx, e.timeStamp - t0); x0 = null; el.classList.remove("swiping"); // 스크롤로 넘어가면(pointercancel) 닫지 않고 제자리
    if (gone) { el.style.transition = "transform .18s ease, opacity .18s ease"; el.style.transform = `translateX(${dx > 0 ? 120 : -120}%)`; el.style.opacity = "0"; setTimeout(() => el.remove(), 180); }
    else { el.style.transform = ""; el.style.opacity = ""; }
  };
  el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
}

export function planHash(p) {
  if (p.period === "B:") return "#/checklist/board"; // 하는 날 없는 보드 카드
  const v = p.period.slice(2);
  return p.scope === "day" ? "#/calendar/" + v : `#/goals/${p.scope}/${v}`;
}

// ---------- 공부 시간 = 집중 기록 + 영어 블록 분 (캘린더 · 회고 · 홈이 같은 뜻) ----------
export const focusOf = (logs = []) => logs.reduce((n, l) => n + (l.kind === "focus" ? l.mins || 0 : 0), 0);
export const englishOf = (en) => (en ? en.minutes ?? Object.values(en.blocks || {}).reduce((n, m) => n + (+m || 0), 0) : 0);
export const studyMins = ({ focus = 0, english = 0 } = {}) => Math.max(0, Math.round((+focus || 0) + (+english || 0)));

// SWx2 — 계획 화면의 '오늘' 두 가지 (2026-12-01, .grill/plan-study-today-2026-12-01.md)
//   1) 오늘 공부: 영어 · MBA · Code Flow 의 오늘 몫을 제안만 해요. 누르면 빈 시각에 블록으로 들어가고(ref = '<앱>:<날>'),
//      그 앱에서 공부한 분이 블록 길이를 채우면 서버가 끝냄으로 바꿔요 (src/plans.js studyTick). 안 누르면 아무 일도 없고 다음 날 새로 떠요.
//      자동으로 시각을 박지 않는 건 일부러예요 — 앱이 알아서 일정을 바꾸면 믿음이 깨진다는 사용자 불만이 많았어요.
//   2) 지난 계획 정리: 지난 7일 동안 못 끝낸 계획을 한 장씩 → 오늘로 · 내일로 · 못했어요 · 지우기. 3번 넘게 미룬 건 표시.
//      공부 블록(ref)은 넘기지 않아요 — 매일 새로 시작.
import { api } from "./api.js";
import { esc, hm, toMin, toTime, nowTime, ymd, parseYmd, addDays, toast } from "./util.js";
import { isOpen } from "./features.js";
import { getPref } from "./prefs.js";
import { loadData, position, targetsFor, taskFor, sprintLabel } from "./english/data.js";

const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

// 그날 제안할 공부들 [{ app, name, what, mins, href, done(그날 공부한 분) }]
export async function studyItems(ctx, day, { english, courses = {} }) {
  const out = [];
  if (isOpen(ctx, "study")) {
    try {
      const d = await loadData(), pos = position(d, day);
      if (!pos.before && !pos.after) {
        const mins = targetsFor(d, day).reduce((a, b) => a + b.target, 0), t = taskFor(d, day);
        if (mins > 0) out.push({ app: "english", name: "영어", what: cut(t?.task || t?.week_title || t?.patterns || sprintLabel(pos.sprint), 60), mins, href: `#/english/today/${day}`, done: english?.minutes || 0 });
      }
    } catch {}
  }
  const course = (app, feat, name, pref, def, href) => {
    const c = courses[app];
    if (isOpen(ctx, feat) && c?.started) out.push({ app, name, what: "오늘 몫 — 복습 · 새 카드", mins: Number(getPref(pref, def)) || def, href, done: c.minutes || 0 });
  };
  course("mba", "biz", "MBA", "mba_min", 90, "#/mba/today");
  course("dev", "dev", "Code Flow", "dev_min", 45, "#/sw/dev/today");
  return out;
}

// 지금 이후 첫 빈 시각 (10분 단위로 올림). 그날 안에 자리가 없으면 null = 시각 없이 (그날 할 것 줄)
export function freeSlot(plans, mins, fromMin) {
  const busy = plans.filter((p) => p.start).map((p) => [toMin(p.start), toMin(p.start) + (p.mins || 30)]).sort((a, b) => a[0] - b[0]);
  let t = Math.ceil(fromMin / 10) * 10;
  for (const [a, b] of busy) { if (t + mins <= a) break; if (b > t) t = Math.ceil(b / 10) * 10; }
  return t + mins <= 1440 ? toTime(t) : null;
}

export function studyCard(items, plans, day) {
  if (!items.length) return "";
  const rows = items.map((it) => {
    const p = plans.find((x) => x.ref === `${it.app}:${day}`), got = Math.min(it.done, p?.mins || it.mins);
    const state = !p ? `<button type="button" class="btn sm" data-st-add="${it.app}" aria-label="${esc(it.name)} ${hm(it.mins)} 시간표에 넣기">시간표에 넣기</button>`
      : `<span class="dp-st-state">${p.done ? "끝 ✓" : `${p.start ? esc(p.start) + " · " : ""}${got}/${p.mins || it.mins}분`}</span>`;
    return `<li class="dp-st-row${p?.done ? " done" : p ? " in" : ""}">
      <a class="dp-st-main" href="${it.href}"><b>${esc(it.name)}</b><span>${esc(it.what)}</span></a>
      <span class="dp-st-min">${hm(p?.mins || it.mins)}</span>${state}</li>`;
  }).join("");
  return `<section class="dp-st" aria-labelledby="dp-st-t"><h3 id="dp-st-t">오늘 공부</h3><ul class="dp-st-list">${rows}</ul>
    <p class="dp-st-hint">넣으면 지금 이후 빈 시각에 들어가요. 그 앱에서 블록 길이만큼 공부하면 저절로 체크돼요.</p></section>`;
}

export async function addStudy(it, plans, day, isToday) {
  const start = freeSlot(plans, it.mins, isToday ? toMin(nowTime()) : 9 * 60);
  const text = `${it.name} · ${it.what}`;
  const { plan } = await api.addPlan({ scope: "day", period: "D:" + day, text: cut(text, 200), start, mins: it.mins, ref: `${it.app}:${day}` });
  toast(start ? `${start}에 넣었어요.` : "오늘은 빈 시각이 없어서 시각 없이 넣었어요.");
  return plan;
}

// ---------- 지난 계획 정리 ----------
export async function leftovers(day) {
  const d = parseYmd(day), from = ymd(addDays(d, -7)), to = ymd(addDays(d, -1));
  const { plans } = await api.plans([], undefined, `${from}..${to}`);
  return (plans || []).filter((p) => p.scope === "day" && !p.done && !p.missed && !p.ref)
    .sort((a, b) => a.period.localeCompare(b.period) || (a.start || "99").localeCompare(b.start || "99"));
}

export const leftBanner = (n) => (n ? `<div class="banner dp-banner dp-left"><p>지난 7일 동안 못 끝낸 계획이 <b>${n}개</b> 있어요.</p>
  <button class="btn sm" type="button" data-left-open>하나씩 정리하기</button></div>` : "");

const relOf = (period, day) => {
  const n = Math.round((parseYmd(day) - parseYmd(period.slice(2))) / 864e5), d = parseYmd(period.slice(2));
  return `${n === 1 ? "어제" : `${n}일 전`} · ${d.getMonth() + 1}월 ${d.getDate()}일`;
};

// 한 장씩 넘기는 창. 끝나면(닫으면) onDone(바뀐 수)
export function openLeftovers(list, day, onDone) {
  const tomorrow = "D:" + ymd(addDays(parseYmd(day), 1));
  let i = 0, changed = 0;
  const dlg = document.createElement("dialog");
  dlg.className = "dp-rp"; dlg.setAttribute("aria-labelledby", "dp-rp-t");
  const draw = () => {
    const p = list[i];
    dlg.innerHTML = `<header class="dp-rp-head"><h2 id="dp-rp-t">지난 계획 정리</h2><span class="faint" aria-live="polite">${i + 1} / ${list.length}</span></header>
      <article class="dp-rp-card">
        <p class="dp-rp-when">${esc(relOf(p.period, day))}${p.start ? ` · ${esc(p.start)}` : ""}${p.mins ? ` · ${hm(p.mins)}` : ""}${p.moved >= 3 ? ` <span class="chip dp-moved" title="다른 날로 ${p.moved}번 옮겼어요">${p.moved}번 미룸</span>` : ""}</p>
        <p class="dp-rp-text">${esc(p.text)}</p>
        ${p.moved >= 3 ? `<p class="dp-rp-tip faint">자꾸 미뤄지면 더 작게 쪼개거나, 이번엔 지워도 괜찮아요.</p>` : ""}
      </article>
      <div class="dp-rp-acts">
        <button type="button" class="btn accent" data-rp="today">오늘로</button>
        <button type="button" class="btn ghost" data-rp="tomorrow">내일로</button>
        <button type="button" class="btn ghost" data-rp="missed">못했어요</button>
        <button type="button" class="btn ghost" data-rp="delete">지우기</button>
      </div>
      <button type="button" class="btn ghost sm dp-rp-close" data-rp="close">나중에</button>`;
    dlg.querySelector("[data-rp=today]").focus();
  };
  dlg.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-rp]"); if (!b) { if (e.target === dlg) dlg.close(); return; }
    const act = b.dataset.rp;
    if (act === "close") { dlg.close(); return; }
    const p = list[i];
    dlg.querySelectorAll("[data-rp]").forEach((x) => (x.disabled = true));
    try {
      if (act === "today") await api.updatePlan(p.id, { period: "D:" + day });
      else if (act === "tomorrow") await api.updatePlan(p.id, { period: tomorrow });
      else if (act === "missed") await api.updatePlan(p.id, { missed: true });
      else if (act === "delete") await api.deletePlan(p.id);
      changed++;
      if (++i >= list.length) { toast("지난 계획을 다 정리했어요."); dlg.close(); return; }
      draw();
    } catch (err) { toast(err.message, "err"); dlg.querySelectorAll("[data-rp]").forEach((x) => (x.disabled = false)); }
  });
  dlg.addEventListener("close", () => { dlg.remove(); onDone?.(changed); });
  document.body.append(dlg);
  draw();
  dlg.showModal();
}

// 코드로 꾸미기 (Dock 아이콘 우클릭) — e2e.mjs 가 부르는 구역 "customize" (컴퓨터만: 우클릭 메뉴) · 2026-12-26
//   JS 칸이 없고, 예전에 저장된 JS 는 실행도 전송도 안 되고, 저장 · 이름 바꾸기 · 되돌리기 뒤에도 DB 에 남아요. CSS · HTML · 이름 · 아이콘은 그대로
import { execFileSync } from "node:child_process";

export async function customizeE2E({ ctx, p, go, BASE, H, ok, tv, until }) {
  const sq = (q) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "dsm-mafia", "--local", "--json", "--command", q], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }))[0].results;
  const uid = (await (await ctx.request.get(BASE + "/api/me")).json()).user.id, OLD = "window.__old = 1";
  const row = (slot) => sq(`SELECT css, html, js, label, icon FROM view_custom WHERE user_id = '${uid}' AND slot = '${slot}'`)[0];
  const fresh = () => p.evaluate(async () => { for (const n of await caches.keys()) if (n.startsWith("dsm-api-")) await caches.delete(n); });
  const menu = async (sel, label) => { await p.click(sel, { button: "right" }); await p.locator(".cm button, .cm [role=menuitem]").filter({ hasText: label }).first().click(); };
  try {
    sq(`INSERT INTO view_custom (user_id, slot, css, html, js, updated_at) VALUES ('${uid}', 'nav:calendar', '.host-calendar{outline:3px solid rgb(1, 2, 3)}', '<b id="cz-t">내 머리말</b>', '${OLD}', 1), ('${uid}', 'ui:search', '', '', '${OLD}', 1)`);
    await fresh(); const sent = p.waitForResponse((r) => r.url().endsWith("/api/custom")).then((r) => r.text()).catch(() => "");
    await go("#/", 1500); const text = await sent;
    await p.evaluate(() => { location.hash = "#/calendar"; }); // HTML 은 꾸민 값을 받은 뒤 여는 화면부터 끼워져요
    const a = await until(() => p.evaluate(() => document.querySelector("#cz-t") && { old: window.__old, html: document.querySelector(".custom-html #cz-t").textContent, css: getComputedStyle(document.querySelector(".host-calendar")).outlineColor }));
    ok(a && a.old === undefined && a.html === "내 머리말" && a.css === "rgb(1, 2, 3)" && text.includes("내 머리말") && !text.includes("__old"), `${tv} · 꾸미기 — CSS · HTML 은 그대로, 저장된 JS 는 안 오고 안 돌아요 (${JSON.stringify(a)})`);
    // 편집 창: CSS · HTML · Source 만
    await menu('[data-dock="nav:calendar"]', "코드로 꾸미기");
    const tabs = await p.evaluate(() => [...document.querySelectorAll(".cz-tabs [data-t]")].map((x) => x.dataset.t).join());
    await p.fill('.cz [data-p="css"]', ".host-calendar{outline:3px solid rgb(4, 5, 6)}"); await p.click(".cz [data-save]");
    await p.waitForSelector(".cz-back", { state: "detached" });
    const css = await p.evaluate(() => getComputedStyle(document.querySelector(".host-calendar")).outlineColor), r1 = row("nav:calendar");
    ok(tabs === "css,html,src" && css === "rgb(4, 5, 6)" && r1.js === OLD && r1.html.includes("cz-t"), `${tv} · 꾸미기 창 — 탭 ${tabs} · CSS 저장 · 예전 JS 보관`);
    // 이름 · 아이콘
    await menu('[data-dock="nav:calendar"]', "이름 · 아이콘");
    await p.fill("#cz-rn-name", "일정표"); await p.click('.cz-rn [data-ic="app:notes"]'); await p.click(".cz-rn [data-save]");
    await p.waitForSelector(".cz-back", { state: "detached" });
    const tip = await p.evaluate(() => document.querySelector('[data-dock="nav:calendar"]').dataset.tip), r2 = row("nav:calendar");
    ok(tip === "일정표" && r2.label === "일정표" && r2.icon === "app:notes" && r2.js === OLD && r2.css.includes("4, 5, 6"), `${tv} · 이름 · 아이콘 바꾸기 — ${tip} · 예전 JS 보관`);
    // 되돌리기
    await menu('[data-dock="nav:calendar"]', "원래대로");
    const back = await until(() => p.evaluate(() => !document.querySelector("#cz-t") && document.querySelector('[data-dock="nav:calendar"]').dataset.tip !== "일정표")), r3 = row("nav:calendar"), r4 = row("ui:search");
    ok(back && r3?.js === OLD && !r3.css && !r3.html && r3.label === null && r4?.js === OLD, `${tv} · 되돌리기 — 화면은 원래대로 · 예전 JS 는 DB 에 남아요`);
  } finally { sq(`DELETE FROM view_custom WHERE user_id = '${uid}'`); await fresh().catch(() => {}); }
}

// ㊲ 주간 리포트 (2026-12-08, js/views/report.js · js/report-data.js · css/report.css) — e2e.mjs 가 컴퓨터 · 폰 크기마다 불러요
//   몇 시에 돌려도 같게: 자료는 '지난주'(다 지난 시각)에 넣고, 목표 화면의 리포트 버튼 → 이번 주 → ◀ 로 지난주를 봐요
//   1) 목표 → 리포트 버튼 → #/report/<이번 주> · ◀ → 지난주 · 요약 숫자 · 날마다 표 · 목표 · 반복 · 계획 50개 날도 종이 밖으로 안 넘쳐요
//   2) MD 다운로드 → SWx2-주간리포트-<주차>.md · 그 주 기록이 들어 있어요
//   3) 인쇄 모양 → Dock · 도구줄은 숨고 종이만
import { weekInfo, isoWeekOf } from "../public/js/report-data.js";
import { readFile } from "node:fs/promises";

export async function reportE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs }) {
  const D = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), cur = weekInfo(isoWeekOf(D)), prev = weekInfo(cur.prev), made = [], tag = `리포트검사${w}`;
  const mk = async (data) => { const pl = (await (await ctx.request.post(BASE + "/api/plans", { headers: H, data })).json()).plan; made.push(pl.id); return pl; };
  const set = (id, data) => ctx.request.patch(BASE + "/api/plans/" + id, { headers: H, data });
  try {
    // 지난주 월: 끝냄 · 못함 · 안 함 / 화: 계획 50개 (쪽 나누기) / 주 목표 하나
    const a = await mk({ scope: "day", period: "D:" + prev.days[0], text: `${tag} 끝낸 일 | 파이프`, start: "09:00", mins: 60 }); await set(a.id, { done: true });
    const b = await mk({ scope: "day", period: "D:" + prev.days[0], text: `${tag} 못한 일`, start: "10:00", mins: 30 }); await set(b.id, { missed: true });
    await mk({ scope: "day", period: "D:" + prev.days[0], text: `${tag} 안 한 일`, start: "11:00", mins: 30 });
    for (let i = 0; i < 50; i++) { const t = 6 * 60 + i * 15; await mk({ scope: "day", period: "D:" + prev.days[1], text: `${tag} 많은 날 ${i + 1}`, start: `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`, mins: 10 }); }
    await mk({ scope: "week", period: prev.key, text: `${tag} 주 목표`, priority: "xhigh" });
    // 수: 두세 줄로 꺾이는 긴 이름 20개 + 시각 없는 할 일 25개 — 어림보다 길어도 종이 밖으로 숨지 않아요
    const long = "아주 긴 계획 이름이 두세 줄로 꺾여도 종이 밖으로 사라지지 않는지 보는 검사 ".repeat(3).trim();
    for (let i = 0; i < 20; i++) await mk({ scope: "day", period: "D:" + prev.days[2], text: `${tag} 긴 ${i + 1} ${long}`.slice(0, 200), start: `${String(8 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`, mins: 20 });
    for (let i = 0; i < 25; i++) await mk({ scope: "day", period: "D:" + prev.days[2], text: `${tag} 체크 ${i + 1}` });

    // 1) 목표 → 리포트 → ◀
    await go("#/goals/week", "#gl-report:not([hidden])");
    await p.click("#gl-report");
    await p.waitForSelector(".rp-page", { timeout: 10000 }).catch(() => {});
    const h1 = await p.evaluate(() => location.hash);
    await p.click("#rp-prev");
    const h2 = await p.waitForFunction((wk) => location.hash === `#/report/${wk}`, prev.week, { timeout: 8000 }).then(() => p.evaluate(() => location.hash), () => p.evaluate(() => location.hash));
    await p.waitForFunction((wk) => location.hash === `#/report/${wk}` && document.title.includes(wk) && document.querySelector(".rp-page"), prev.week, { timeout: 10000 }).catch(() => {});
    await p.waitForFunction((t) => document.querySelector("#rp-pages")?.textContent.includes(t), `${tag} 주 목표`, { timeout: 10000 }).catch(() => {});
    const v = await p.evaluate((t) => {
      const pages = [...document.querySelectorAll(".rp-page")], txt = document.querySelector("#rp-pages").textContent;
      return { pages: pages.length, hero: document.querySelector(".kpi.hero .v")?.textContent.replace(/\s+/g, ""), title: document.title, goal: txt.includes(`${t} 주 목표`), pipe: txt.includes(`${t} 끝낸 일 | 파이프`),
        many: [...document.querySelectorAll(".dtab td")].filter((td) => td.textContent.startsWith(`${t} 많은 날`)).length,
        longN: [...document.querySelectorAll(".dtab td")].filter((td) => td.textContent.startsWith(`${t} 긴 `)).length, checks: [...document.querySelectorAll(".day .etc span")].filter((x) => x.textContent.includes(`${t} 체크 `)).length, // 시각 없는 할 일 목록 안에서만 (보드 칸에도 위 3개가 나와요)
        tooTall: pages.filter((pg) => pg.getBoundingClientRect().height > 297 * 96 / 25.4 + 2).length, missRes: !!document.querySelector(".res.miss"), noRes: !!document.querySelector(".res.no"),
        overflow: pages.map((pg) => Math.round(pg.getBoundingClientRect().bottom - pg.querySelector(".foot").getBoundingClientRect().bottom)).filter((x) => x < 0).length, hOver: document.documentElement.scrollWidth - innerWidth };
    }, tag);
    // 끝낸 비율: 지난 계획 73개(월 3 · 화 50 · 수 20, 다 지난 시각) 중 끝낸 것 1개 → 1%
    ok(h1 === `#/report/${cur.week}` && v.title === `SWx2-주간리포트-${prev.week}` && v.hero === "1%" && v.goal && v.pipe && v.many === 50 && v.longN === 20 && v.checks === 25 && v.tooTall === 0 && v.missRes && v.noRes && v.pages >= 4 && v.overflow === 0 && v.hOver <= 0 && !getErrs().length,
      `${tv} · 리포트 화면에서 그 주 기록이 보여요 — 버튼 → ${h1} · ◀ → ${v.title} · ${v.pages}장 · 끝낸 비율 ${v.hero} · 목표 ${v.goal} · 많은 날 ${v.many}줄 · 긴 이름 ${v.longN} · 체크 ${v.checks} · A4 넘는 장 ${v.tooTall} · 못함 ${v.missRes} · 안 함 ${v.noRes} · 넘친 장 ${v.overflow} · 가로 넘침 ${v.hOver}${getErrs().length ? " — " + getErrs()[0] : ""}`);

    // 2) MD 다운로드
    const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 8000 }), p.click("#rp-md")]);
    const md = await readFile(await dl.path(), "utf8");
    ok(dl.suggestedFilename() === `SWx2-주간리포트-${prev.week}.md` && md.startsWith(`---\ntype: weekly-report\nweek: ${prev.week}\n`) && md.includes(`${tag} 끝낸 일 \\| 파이프`) && md.includes(`- [ ] ${tag} 주 목표 (xhigh)`) && md.includes("✗ 못함") && md.includes("– 안 함"),
      `${tv} · MD 를 내려받아요 — ${dl.suggestedFilename()} · ${md.length}자`);

    // 3) 인쇄 모양
    await p.emulateMedia({ media: "print" });
    const pr = await p.evaluate(() => ({ dock: getComputedStyle(document.querySelector(".rail")).display, bar: getComputedStyle(document.querySelector(".rp-bar")).display, tabs: document.querySelector(".home-tabs") ? getComputedStyle(document.querySelector(".home-tabs")).display : "none", page: getComputedStyle(document.querySelector(".rp-page")).display, zoom: getComputedStyle(document.querySelector(".rp-pages")).zoom, shadow: getComputedStyle(document.querySelector(".rp-page")).boxShadow }));
    await p.emulateMedia({ media: "screen" });
    // 리포트를 본 뒤 다른 화면을 인쇄해도 그 화면은 그대로 (리포트 인쇄 규칙은 리포트가 떠 있을 때만)
    await go("#/goals/week", ".gl");
    await p.emulateMedia({ media: "print" });
    const other = await p.evaluate(() => ({ main: getComputedStyle(document.querySelector("#main")).display, host: !!document.querySelector("#main > .host-goals") }));
    await p.emulateMedia({ media: "screen" });
    ok(other.main !== "none" && other.host, `${tv} · 리포트를 본 뒤 다른 화면 인쇄는 그대로 — 목표 화면 인쇄 main ${other.main}`);
    ok(pr.dock === "none" && pr.bar === "none" && pr.tabs === "none" && pr.page !== "none" && String(pr.zoom) === "1" && pr.shadow === "none", `${tv} · PDF 로 저장할 때는 리포트 종이만 찍혀요 — Dock ${pr.dock} · 도구줄 ${pr.bar} · 종이 ${pr.page} · zoom ${pr.zoom}`);
    ok(h2 === `#/report/${prev.week}` && v.title.endsWith(prev.week), `${tv} · 지난 주 · 다음 주로 넘겨 봐요 — ◀ ${cur.week} → ${h2}`);
  } finally {
    for (const id of made) await ctx.request.delete(BASE + "/api/plans/" + id, { headers: H }).catch(() => {});
  }
}

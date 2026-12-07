// ㉟ 폰 모던 글래스 (2026-12-07, css/phone.css · js/phone-dock.js) — e2e.mjs 가 컴퓨터 · 폰 크기마다 불러요
//   폰: Dock 은 앱 5칸 + 더보기(밀린 앱 격자 · 검색 · 타이머) + 프로필 한 줄 · 시간표는 요약 카드 · 요일 줄 아래로 격자가 첫 화면 안에서 시작 ·
//       시간표 · 반복 · 홈의 보이는 글자는 일곱 단계(11 · 13 · 15 · 17 · 22 · 30 · 48px)만 (Dock 아이콘 그림 속 글자는 빼요)
//   컴퓨터: 세로 Dock 에 모든 앱 · 폰 전용 요약 카드 · 요일 줄은 안 보여요
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const STEPS = [11, 13, 15, 17, 22, 30, 48];

// 검사를 병렬로 돌릴 때 쓰는 임시 팀(t_team_…)의 대화방 주소는 서버가 400 으로 받아요 — 실제 팀에는 없는 일이라 그 콘솔 오류만 빼요
const onlyTempTeamRoom = (errs, bad) => errs.filter((e) => !(/status of 400/.test(e) && bad.length && bad.every((u) => /^\/api\/room\?room=team%3At_team_/.test(u.replace(/^\d+ \w+ /, "")))));

export async function phoneGlassE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs }) {
  const D = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), made = [], bad4 = [];
  const on4 = (r) => { if (r.status() >= 400 && r.url().startsWith(BASE)) bad4.push(`${r.status()} ${r.request().method()} ${r.url().slice(BASE.length)}`); }; // 콘솔 '400' 오류가 어느 요청인지 같이 적어요
  p.on("response", on4);
  const plan = (await (await ctx.request.post(BASE + "/api/plans", { headers: H, data: { scope: "day", period: "D:" + D, text: "글래스 검사", start: "10:00", mins: 60 } })).json()).plan; made.push(plan.id);
  try {
    if (w >= 861) {
      await go("#/calendar/" + D, "#dp-grid");
      const desk = await p.evaluate(() => ({
        apps: [...document.querySelectorAll("#dock-list > [data-dock]")].filter((x) => getComputedStyle(x).display !== "none").length,
        all: document.querySelectorAll("#dock-list > [data-dock]").length, over: document.querySelectorAll("#dock-list > .ph-over").length,
        sum: getComputedStyle(document.querySelector("#ph-sum") || document.body).display, week: getComputedStyle(document.querySelector(".ph-week") || document.body).display,
        search: !!document.querySelector("#open-palette")?.offsetWidth,
      }));
      ok(desk.apps === desk.all && desk.over === 0 && desk.sum === "none" && desk.week === "none" && desk.search,
        `${tv} · 컴퓨터 화면은 바뀌지 않아요 — Dock 앱 ${desk.apps}/${desk.all} · 숨김 ${desk.over} · 요약 카드 ${desk.sum} · 요일 줄 ${desk.week} · 검색 버튼 ${desk.search}`);
      return;
    }

    // 1) Dock: 앱 5칸 + 더보기 + 프로필, 한 줄 · 넘침 없음
    await go("#/routines", ".rt");
    const dock = await p.evaluate(() => {
      const vis = (x) => x && getComputedStyle(x).display !== "none" && x.getBoundingClientRect().width > 0;
      const apps = [...document.querySelectorAll("#dock-list > [data-dock]")].filter(vis), more = document.querySelector("#dock-more-btn"), me = document.querySelector("#me-row");
      const rs = [...apps, more, me].filter(vis).map((x) => x.getBoundingClientRect());
      const overlap = rs.some((a, i) => rs.some((b, j) => j > i && a.right > b.left + 1 && b.right > a.left + 1));
      const row = Math.max(...rs.map((r) => r.top)) - Math.min(...rs.map((r) => r.top)) < 4;
      return { apps: apps.length, more: vis(more), me: vis(me), overlap, row, inside: rs.every((r) => r.left >= 0 && r.right <= innerWidth), over: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    ok(dock.apps === 5 && dock.more && dock.me && !dock.overlap && dock.row && dock.inside && !dock.over,
      `${tv} · 폰 Dock 에는 아이콘 5개와 더보기만 보여요 — 앱 ${dock.apps} · 더보기 ${dock.more} · 프로필 ${dock.me} · 겹침 ${dock.overlap} · 한 줄 ${dock.row} · 화면 안 ${dock.inside} · 가로 넘침 ${dock.over}`);

    // 2) 더보기 → 밀린 앱 격자 → 하나 누르면 그 앱
    await p.click("#dock-more-btn");
    await p.waitForSelector("#dock-more-pop .dm-tile", { timeout: 4000 }).catch(() => {});
    const grid = await p.evaluate(() => ({ tiles: [...document.querySelectorAll("#dock-more-pop .dm-tile")].map((a) => a.dataset.nav), ids: (() => { const all = [...document.querySelectorAll("[id]")].map((x) => x.id); return all.length - new Set(all).size; })(), acts: document.querySelectorAll("#dock-more-pop [data-act]").length,
      hidden: [...document.querySelectorAll("#dock-list > .ph-over")].map((x) => x.dataset.nav || x.querySelector("[data-nav]")?.dataset.nav) }));
    const target = grid.tiles[0];
    if (target) await p.click(`#dock-more-pop .dm-tile[data-nav="${target}"]`);
    await sleep(900);
    const after = await p.evaluate(() => ({ hash: location.hash, pop: !!document.querySelector("#dock-more-pop"), cur: document.querySelector("#dock-more-btn")?.getAttribute("aria-current") }));
    ok(grid.tiles.length >= 1 && grid.tiles.join() === grid.hidden.join() && grid.ids === 0 && grid.acts >= 2 && !after.pop && after.hash !== "#/routines" && after.cur === "page",
      `${tv} · 더보기를 누르면 나머지 앱이 격자로 떠요 — 격자 ${grid.tiles.join(",")} · 겹친 id ${grid.ids} · 검색 · 타이머 · 페이지 추가 ${grid.acts} · 누름 → ${after.hash} · 더보기 점 ${after.cur}`);

    // 2-1) 밀린 칸 '↑' → Dock 맨 앞(선반)으로 · 저장돼요
    await go("#/routines", ".rt");
    await p.click("#dock-more-btn"); await p.waitForSelector("#dock-more-pop [data-front]", { timeout: 4000 }).catch(() => {});
    const key = await p.evaluate(() => document.querySelector("#dock-more-pop [data-front]")?.dataset.front);
    if (key) await p.click(`#dock-more-pop [data-front="${key}"]`);
    await sleep(1200);
    const pr = await p.evaluate(() => ({ first: document.querySelector("#dock-list > [data-dock]")?.dataset.dock, shelf: [...document.querySelectorAll("#dock-list > [data-dock]:not(.ph-over)")].length }));
    const saved = (await (await ctx.request.get(BASE + "/api/me", { headers: H })).json()).user.dock_order || [];
    await ctx.request.patch(BASE + "/api/me", { headers: H, data: { dock_order: null } });
    ok(key && pr.first === key && saved[0] === key && pr.shelf === 5, `${tv} · 더보기 칸을 Dock 앞으로 — ${key} → 맨 앞 ${pr.first} · 저장 ${saved[0]} · 선반 ${pr.shelf}칸`);

    // 3) 시간표: 요약 카드 · 요일 줄 아래로 격자가 첫 화면 안에서
    await go("#/calendar/" + D, "#dp-grid");
    await p.waitForSelector("#ph-sum:not([hidden])", { timeout: 4000 }).catch(() => {});
    const day = await p.evaluate(() => {
      const r = (s) => document.querySelector(s)?.getBoundingClientRect(), dock = r(".rail.dock");
      const grid = r("#dp-scroll"), sum = r("#ph-sum"), week = r(".ph-week");
      return { sum: !!sum?.height, week: !!week?.height, gridTop: Math.round(grid?.top ?? 9999), dockTop: Math.round(dock?.top ?? 0), order: sum && week && grid && sum.top < week.top && week.top < grid.top,
        big: document.querySelector("#ph-sum .ph-big")?.textContent.replace(/\s+/g, ""), days: document.querySelectorAll(".ph-week a").length, cur: document.querySelector(".ph-week a[aria-current='date']")?.getAttribute("href") };
    });
    ok(day.sum && day.week && day.order && day.gridTop < day.dockTop - 120 && /^\d+\/\d+$/.test(day.big || "") && day.days === 7 && day.cur === "#/calendar/" + D,
      `${tv} · 폰 시간표는 위가 짧고 시간표가 첫 화면에 보여요 — 요약 "${day.big}" · 요일 ${day.days}칸 · 격자 시작 ${day.gridTop}px (Dock ${day.dockTop}px)`);

    // 4) 글자 일곱 단계 (시간표 · 반복 · 홈)
    const bad = [];
    for (const h of ["#/calendar/" + D, "#/routines", "#/"]) {
      await go(h, 1600);
      const off = await p.evaluate((OK) => {
        const ok = new Set(OK), out = new Set();
        const walk = document.createTreeWalker(document.querySelector("#app") || document.body, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          const e = n.parentElement; if (!n.textContent.trim() || !e || e.closest("svg, [hidden], .app-ic")) continue; // Dock 아이콘 그림 속 글자(달력 '월요일')는 빼요
          const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!r.width || r.bottom < 0 || r.top > innerHeight || cs.visibility === "hidden" || +cs.opacity === 0) continue;
          const fs = Math.round(parseFloat(cs.fontSize) * 10) / 10; if (fs && !ok.has(fs)) out.add(`${fs}px ${e.tagName.toLowerCase()}.${e.className}`);
        }
        return [...out];
      }, STEPS);
      if (off.length) bad.push(`${h}: ${off.slice(0, 4).join(" | ")}`);
    }
    ok(!bad.length && !onlyTempTeamRoom(getErrs(), bad4).length, `${tv} · 폰 글자는 일곱 단계 크기만 써요${bad.length ? " — " + bad.join(" ; ") : ""}${onlyTempTeamRoom(getErrs(), bad4).length ? " — 오류 " + onlyTempTeamRoom(getErrs(), bad4)[0] + " · " + bad4.join(" | ") : ""}`);
  } finally {
    p.off("response", on4);
    for (const id of made) await ctx.request.delete(BASE + "/api/plans/" + id, { headers: H }).catch(() => {});
  }
}

// ㊱ 폰 손맛 · 불편 고치기 (2026-12-07, css/phone.css · js/phone-touch.js) — e2e.mjs 가 폰 크기에서만 검사해요
//   1) 입력 · 고르기 칸은 16px 이상 (iPhone 이 초점 때 화면을 확대하지 않게)
//   2) 26px 아이콘 버튼 · 반복 스위치는 가장자리 9px 바깥을 눌러도 그 버튼 (손가락 크기 44px)
//   3) 토스트를 옆으로 밀면 바로 닫혀요
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 검사를 병렬로 돌릴 때 쓰는 임시 팀(t_team_…)의 대화방 주소는 서버가 400 으로 받아요 — 실제 팀에는 없는 일이라 그 콘솔 오류만 빼요
const onlyTempTeamRoom = (errs, bad) => errs.filter((e) => !(/status of 400/.test(e) && bad.length && bad.every((u) => /^\/api\/room\?room=team%3At_team_/.test(u.replace(/^\d+ \w+ /, "")))));

export async function phoneTouchE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs }) {
  if (w >= 861) return;
  const D = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), made = [], rts = [], bad4 = [];
  const on4 = (r) => { if (r.status() >= 400 && r.url().startsWith(BASE)) bad4.push(r.url().slice(BASE.length)); };
  p.on("response", on4);
  made.push((await (await ctx.request.post(BASE + "/api/plans", { headers: H, data: { scope: "day", period: "D:" + D, text: "손맛 검사", start: "10:00", mins: 30 } })).json()).plan.id);
  rts.push((await (await ctx.request.post(BASE + "/api/plans/routines", { headers: H, data: { text: "손맛 반복", days: [1, 3], start: "07:00", mins: 30 } })).json()).routine?.id);
  try {
    // 1) 입력칸 16px 이상
    const bad = [];
    for (const h of ["#/calendar/" + D, "#/routines", "#/checklist/list", "#/goals/week", "#/planner/day", "#/room/chat", "#/notes"]) {
      await go(h, 1600);
      const small = await p.evaluate(() => [...document.querySelectorAll("input, select, textarea")].filter((e) => {
        if (/^(checkbox|radio|range|color|file|hidden)$/.test(e.type)) return false;
        const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
        return parseFloat(getComputedStyle(e).fontSize) < 16;
      }).map((e) => `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}.${[...e.classList].join(".")} ${getComputedStyle(e).fontSize}`));
      if (small.length) bad.push(`${h}: ${small.join(", ")}`);
    }
    ok(!bad.length, `${tv} · 폰 입력칸은 눌러도 화면이 커지지 않아요${bad.length ? " — " + bad.join(" | ") : " (7개 화면 모두 16px 이상)"}`);

    // 2) 작은 버튼 바깥 9px 를 눌러도 그 버튼
    await go("#/calendar/" + D, "#dp-grid");
    const hits = await p.evaluate(() => {
      const out = [];
      for (const s of ['.dp-step a.icon-btn[aria-label="다음날"]', '.dp-step a.icon-btn[aria-label="전날"]']) {
        const e = document.querySelector(s); if (!e) { out.push(`${s} 없음`); continue; }
        const r = e.getBoundingClientRect(), pts = [[r.left - 8, r.top + r.height / 2], [r.right + 8, r.top + r.height / 2], [r.left + r.width / 2, r.top - 8], [r.left + r.width / 2, r.bottom + 8]];
        const miss = pts.filter(([x, y]) => !document.elementFromPoint(x, y)?.closest(s)).length;
        out.push(`${e.getAttribute("aria-label")} ${Math.round(r.width)}px 바깥 놓침 ${miss}/4`);
      }
      const today = document.querySelector(".dp-step .dp-today"); // '오늘'은 다음날 · 전날 쪽 넓힌 칸에 가려지지 않아요
      if (today && today.offsetWidth && getComputedStyle(today).visibility !== "hidden") { const r = today.getBoundingClientRect(); const okT = [[r.left + 2, r.top + r.height / 2], [r.right - 2, r.top + r.height / 2]].every(([x, y]) => document.elementFromPoint(x, y)?.closest(".dp-today")); out.push(`오늘 가장자리 ${okT ? "그대로" : "가려짐"}`); }
      const pick = document.querySelector(".dp-pick"); // 날짜 고르기는 숨은 날짜 칸이 눌려요
      if (pick) { const r = pick.getBoundingClientRect(); out.push(`날짜 고르기 ${document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.matches("input[type=date]") ? "칸" : "가려짐"}`); }
      return out;
    });
    await go("#/routines", ".rt-card");
    const sw = await p.evaluate(() => {
      const e = document.querySelector(".rt-card .rt-on"); if (!e) return "스위치 없음";
      const s = e.querySelector("span").getBoundingClientRect(), y = s.top + s.height / 2;
      const hit = [document.elementFromPoint(s.left + s.width / 2, s.top - 9), document.elementFromPoint(s.left + s.width / 2, s.bottom + 9)].every((x) => x?.closest(".rt-on"));
      return `스위치 ${Math.round(s.width)}x${Math.round(s.height)} 위아래 9px ${hit ? "눌림" : "놓침"} · ${Math.round(y)}`;
    });
    const allHit = hits.every((x) => / 놓침 0\/4$|그대로$| 칸$/.test(x)) && /눌림/.test(sw);
    ok(allHit, `${tv} · 작은 버튼도 손가락 크기로 눌려요 — ${hits.join(" · ")} · ${sw}`);

    // 3) 토스트 밀어서 닫기
    await p.evaluate(async () => { const m = await import("/js/util.js"); m.toast("밀어서 닫기 검사"); });
    const t = p.locator("#toasts .toast", { hasText: "밀어서 닫기 검사" });
    await t.waitFor({ timeout: 2000 }).catch(() => {});
    const bb = await t.boundingBox();
    if (bb) { await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width / 2 + 140, bb.y + bb.height / 2, { steps: 6 }); await p.mouse.up(); }
    await sleep(400);
    const left = await t.count();
    ok(!!bb && left === 0 && !onlyTempTeamRoom(getErrs(), bad4).length, `${tv} · 토스트를 옆으로 밀면 닫혀요 — 떴음 ${!!bb} · 남은 토스트 ${left}${onlyTempTeamRoom(getErrs(), bad4).length ? " — " + onlyTempTeamRoom(getErrs(), bad4)[0] : ""}`);
  } finally {
    p.off("response", on4);
    for (const id of made) await ctx.request.delete(BASE + "/api/plans/" + id, { headers: H }).catch(() => {});
    for (const id of rts) if (id) await ctx.request.delete(BASE + "/api/plans/routines/" + id, { headers: H }).catch(() => {});
  }
}

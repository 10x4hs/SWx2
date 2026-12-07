// ㉞ 반복 일정 (2026-12-07) — e2e.mjs 가 컴퓨터 · 폰 크기마다 불러요
//   1) Plan 탭 줄의 '반복' → 폼에서 이름 · 요일(오늘 + 내일) · 시각 · 길이 · 미리 알림 → 추가 → 카드(요일 · 시각 · 이번 주 0/n · 다음 날짜)
//   2) 내일 시간표에 그 블록이 ↻ 표시와 함께 · 우클릭 메뉴에 '반복 설정'
//   3) 시간표에서 시각 있는 계획을 우클릭 → '매주 반복으로' → ↻ 가 붙고 반복 목록에 들어가요
//   4) 스위치로 끄면 앞으로 할 것이 빠지고 (카드는 흐리게) · ⋯ 메뉴 → 삭제 (확인 창)
//   5) 가로 넘침 없음 · 콘솔 오류 없음
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DOW = ["일", "월", "화", "수", "목", "금", "토"];

export async function routinesE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs }) {
  const api = async (path, opt = {}) => (await ctx.request.fetch(BASE + "/api" + path, { headers: H, ...opt })).json();
  const k = new Date(Date.now() + 9 * 3600e3), D = k.toISOString().slice(0, 10), day = (n) => new Date(Date.parse(D) + n * 864e5).toISOString().slice(0, 10);
  const TOM = day(1), dowT = new Date(D + "T00:00:00Z").getUTCDay(), dowM = (dowT + 1) % 7;
  const name = `e2e 반복 ${w}-${Date.now().toString(36)}`, made = [];
  const mine = async () => ((await api("/plans/routines")).routines || []).filter((r) => r.text === name || r.text.startsWith(name));
  const inst = async () => ((await api(`/plans?days=${D}..${day(13)}`)).plans || []).filter((x) => x.text === name && /^routine:/.test(x.ref || ""));
  const block = (text) => p.evaluate((t) => { const b = [...document.querySelectorAll("#dp-grid [data-id]")].find((x) => x.querySelector("[data-edit]")?.textContent === t); if (!b) return null; b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 12), tag: b.querySelector(".rt-tag")?.textContent || "" }; }, text);
  const menu = async (text) => { await block(text); await sleep(200); const b = await block(text); if (!b) return []; await p.mouse.click(b.x, b.y, { button: "right" }); await p.waitForSelector(".cm", { timeout: 3000 }).catch(() => {}); return p.evaluate(() => [...document.querySelectorAll(".cm [data-k]")].map((x) => x.dataset.k)); };
  try {
    // 1) 반복 탭에서 만들기
    await go("#/routines", ".rt-form");
    await p.fill(".rt-form .rt-text", name);
    await p.click(`#rt-new .rt-day[data-day="${dowM}"]`);
    await p.fill('#rt-new input[name="start"]', "06:10");
    await p.selectOption('#rt-new select[name="mins"]', "45");
    await p.selectOption('#rt-new select[name="remind"]', "10");
    await p.click("#rt-new button.accent");
    await p.waitForFunction((t) => [...document.querySelectorAll(".rt-card .rt-name")].some((x) => x.textContent === t), name, { timeout: 8000 }).catch(() => {});
    const card = await p.evaluate((t) => { const c = [...document.querySelectorAll(".rt-card")].find((x) => x.querySelector(".rt-name")?.textContent === t); return c ? { when: c.querySelector(".rt-when")?.textContent || "", next: c.querySelector(".rt-next")?.textContent || "", week: c.querySelector(".rt-s b")?.textContent || "", on: c.querySelector("[data-on]")?.checked, dows: c.querySelectorAll(".rt-dow li").length } : null; }, name);
    const r0 = (await mine())[0]; if (r0) made.push(r0.id);
    const n0 = (await inst()).length;
    ok(card && card.on && /06:10–06:55 · 45분 · 10분 전 알림/.test(card.when) && card.when.includes(DOW[dowM]) && /^다음 /.test(card.next) && /^0\/\d$/.test(card.week) && card.dows === 2 && r0?.days.length === 2 && n0 >= 3 && n0 <= 5,
      `${tv} · 반복 탭에서 만들기 — 카드 "${card?.when}" · ${card?.next} · 이번 주 ${card?.week} · 요일 막대 ${card?.dows} · 2주치 ${n0}개`);

    // 2) 내일 시간표에 ↻ · 우클릭 '반복 설정'
    await go("#/calendar/" + TOM, "#dp-grid");
    const b = await block(name);
    const items = await menu(name); await p.keyboard.press("Escape"); await sleep(150);
    ok(b?.tag === "↻" && items.includes("routine") && !items.includes("repeat"), `${tv} · 반복 탭에서 만들고 시간표에서 보여요 — 내일 블록 표시 "${b?.tag}" · 메뉴 ${items.join(",")}`);

    // 3) 시간표 우클릭 → 매주 반복으로
    const solo = name + " 시간표";
    const plan = (await api("/plans", { method: "POST", data: { scope: "day", period: "D:" + TOM, text: solo, start: "21:00", mins: 30 } })).plan;
    await go("#/calendar/" + TOM, "#dp-grid");
    const items2 = await menu(solo);
    if (items2.includes("repeat")) await p.click('.cm [data-k="repeat"]');
    await p.waitForFunction((t) => [...document.querySelectorAll("#dp-grid [data-id]")].some((x) => x.querySelector("[data-edit]")?.textContent === t && x.querySelector(".rt-tag")), solo, { timeout: 6000 }).catch(() => {});
    const b2 = await block(solo), r2 = (await mine()).find((r) => r.text === solo); if (r2) made.push(r2.id);
    const ref = ((await api(`/plans?periods=D:${TOM}`)).plans || []).find((x) => x.id === plan.id)?.ref || "";
    ok(items2.includes("repeat") && b2?.tag === "↻" && r2?.start === "21:00" && r2?.days.join() === String(dowM) && ref === `routine:${r2?.id}:${TOM}`,
      `${tv} · 시간표 우클릭 '매주 반복으로' — 블록 ${b2?.tag || "표시 없음"} · 반복 ${r2 ? `${DOW[r2.days[0]]} ${r2.start}` : "없음"} · ref ${ref ? "붙음" : "없음"}`);

    // 4) 끄기 → 앞으로 할 것 빠짐 · 삭제
    await go("#/routines", ".rt-card");
    const sw = await p.$(`.rt-card[data-id="${r0?.id}"] .rt-on`);
    await sw?.click();
    await p.waitForSelector(`.rt-card.off[data-id="${r0?.id}"]`, { timeout: 6000 }).catch(() => {});
    const n1 = (await inst()).filter((x) => !x.done && x.period > "D:" + D).length;
    p.once("dialog", (d) => d.accept());
    const more = await p.$(`.rt-card[data-id="${r0?.id}"] .row-more`);
    await more?.click(); await p.waitForSelector('.cm [data-k="del"]', { timeout: 3000 }).catch(() => {});
    await p.click('.cm [data-k="del"]').catch(() => {});
    await p.waitForFunction((id) => !document.querySelector(`.rt-card[data-id="${id}"]`), r0?.id, { timeout: 6000 }).catch(() => {});
    const left = (await mine()).filter((r) => r.id === r0?.id).length;
    const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    ok(n1 === 0 && left === 0 && !over && !getErrs().length, `${tv} · 반복 끄기 · 지우기 — 앞날 ${n1}개 남음 · 목록에 ${left}개 · 가로 넘침 ${over}${getErrs().length ? " — " + getErrs()[0] : ""}`);
  } finally {
    for (const id of made) await ctx.request.delete(BASE + "/api/plans/routines/" + id, { headers: H }).catch(() => {});
    const left = ((await api(`/plans?days=${day(-1)}..${day(14)}`)).plans || []).filter((x) => x.text.startsWith(name));
    for (const x of left) await ctx.request.delete(BASE + "/api/plans/" + x.id, { headers: H }).catch(() => {});
  }
}

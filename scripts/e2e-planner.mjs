// ㉝ 계획 AI — 내 패턴으로 짜기 (2026-12-04) — e2e.mjs 가 컴퓨터 · 폰 크기마다 불러요
//   지난 14일 하루 계획을 넣어 두고 (날마다 07:00 러닝 · 15:00 수학 · 늘 못 끝내는 23:00 일기 · 최근 3일 밀린 보고서):
//   1) #/planner/day 첫 화면: '내 패턴 · 지난 N일' 을 펼치면 요일 습관 · 시간대별 완료율이 보이고, 초안 카드에 항목마다 근거가 붙어요
//   2) "내일 계획 짜줘" → AI 를 부르지 않고 바로 ('내 패턴' 표시) 내일 초안: 하던 일은 하던 시각에, 못 끝내는 밤 일기는 아침으로, 밀린 보고서도
//   3) '내일 계획에 넣기' → 서버의 내일 계획에 들어가고 '보러 가기' 가 내일을 가리켜요 · 가로 넘침 · 오류 없음
//   4) '이번 주' 탭: 남은 날마다 요일별 초안 카드 → '이번 주 시간표에 넣기' 로 날마다 그날 계획에
// 오늘 초안은 지금 몇 시냐에 따라 달라져서 (지난 시각은 빠져요) 내용은 내일 초안으로 확인해요.
import { execFileSync } from "node:child_process";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sql = (c) => execFileSync("npx", ["wrangler", "d1", "execute", "dsm-mafia", "--local", "--command", c], { stdio: "ignore" });

export async function plannerE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs }) {
  const api = async (path, opt = {}) => (await ctx.request.fetch(BASE + "/api" + path, { headers: H, ...opt })).json();
  const k = new Date(Date.now() + 9 * 3600e3), D = k.toISOString().slice(0, 10), day = (n) => new Date(Date.parse(D) + n * 864e5).toISOString().slice(0, 10), TOM = day(1);
  const uid = (await api("/me")).user.id, tag = "e2e-pl-" + w + "-" + Date.now().toString(36), t = Date.now(), q = (v) => (v == null ? "NULL" : `'${v}'`);
  const rows = [];
  for (let i = 1; i <= 14; i++) {
    rows.push([day(-i), `플래너 러닝 ${i}km`, "07:00", 30, 1], [day(-i), `플래너 수학 문제집 ${i}단원`, "15:00", 90, i % 2], [day(-i), "플래너 야식 일기", "23:00", 30, 0]);
    if (i <= 3) rows.push([day(-i), "플래너 밀린 보고서", null, null, 0]);
  }
  sql(`INSERT INTO plans (id, user_id, scope, period, text, done, start, mins, sort, created_at, updated_at) VALUES ${rows.map((x, i) => `('${tag}-${i}', '${uid}', 'day', 'D:${x[0]}', '${x[1]}', ${x[4]}, ${q(x[2])}, ${x[3] ?? "NULL"}, ${i}, ${t}, ${t})`).join(", ")}`);
  try {
    await p.evaluate(() => { try { localStorage.removeItem("trio-planner"); } catch {} });
    await go("#/planner/day", ".pl-hero .pl-basis");
    await p.waitForSelector(".pl-hero .pl-plan", { timeout: 6000 }).catch(() => {});
    await p.click(".pl-hero .pl-basis summary"); await sleep(200);
    const hero = await p.evaluate(() => ({
      chip: document.querySelector(".pl-hero .pl-basis summary")?.textContent || "", open: document.querySelector(".pl-hero .pl-basis")?.open === true,
      basis: document.querySelector(".pl-hero .pl-basis dl")?.innerText || "", card: document.querySelector(".pl-hero .pl-plan-h")?.innerText || "",
      items: document.querySelectorAll(".pl-hero .pl-plan li").length, whys: document.querySelectorAll(".pl-hero .pl-plan .pl-why").length,
      starter: document.querySelector("[data-starter]")?.textContent || "", over: document.documentElement.scrollWidth > innerWidth + 1,
    }));
    ok(/^내 패턴 · 지난 \d+일$/.test(hero.chip) && hero.open && /요일마다/.test(hero.basis) && /시간대별 완료율/.test(hero.basis) && /플래너 러닝 07:00 30분/.test(hero.basis),
      `${tv} · 계획 AI 첫 화면 — "${hero.chip}" 를 펼치면 요일 습관 · 시간대별 완료율`);
    ok(/(오늘|내일) 계획 제안 · \d+개/.test(hero.card) && /합계 /.test(hero.card) && hero.items >= 1 && hero.whys === hero.items && hero.starter === "평소 내 패턴대로 오늘 시간표 짜 줘" && !hero.over,
      `${tv} · 계획 AI 첫 화면 — 초안 카드 "${hero.card.replace(/\n/g, " · ")}" · 항목 ${hero.items}개 모두 근거 · 가로 넘침 ${hero.over}`);

    // 2) 조건 없는 요청은 AI 없이 바로
    await p.fill("#pl-q", "내일 계획 짜줘"); await p.press("#pl-q", "Enter");
    await p.waitForSelector(".pl-ans:not(.live) .pl-plan", { timeout: 8000 }).catch(() => {});
    const ans = await p.evaluate(() => {
      const a = document.querySelector(".pl-ans"), li = [...(a?.querySelectorAll(".pl-plan li") || [])].map((x) => ({ t: x.querySelector("span")?.firstChild?.textContent || "", why: x.querySelector(".pl-why")?.textContent || "", at: x.querySelector("em")?.textContent || "" }));
      return { chip: a?.querySelector(".chip")?.textContent || "", text: a?.querySelector(".md")?.innerText || "", head: a?.querySelector(".pl-plan-h")?.innerText || "", basis: a?.querySelector(".pl-basis summary")?.textContent || "", li, btn: a?.querySelector("[data-add]")?.textContent.trim() || "" };
    });
    const by = Object.fromEntries(ans.li.map((x) => [x.t, x]));
    ok(ans.chip === "내 패턴" && /내일 시간표를 짰어요/.test(ans.text) && /^내일 계획 제안 · \d+개/.test(ans.head) && /^내 패턴 · 지난 \d+일$/.test(ans.basis) && ans.btn === "내일 계획에 넣기",
      `${tv} · 계획 AI '내일 계획 짜줘' — AI 없이 바로 ("${ans.chip}") · "${ans.head.replace(/\n/g, " · ")}"`);
    ok(by["플래너 러닝"]?.at === "07:00" && /요일마다/.test(by["플래너 러닝"].why) && by["플래너 수학 문제집"]?.at === "15:00" && by["플래너 야식 일기"]?.at < "12:00" && by["플래너 야식 일기"].why === "밤엔 0%만 끝내서 아침에" && /밀림/.test(by["플래너 밀린 보고서"]?.why || ""),
      `${tv} · 계획 AI 초안 — 하던 일은 하던 시각 · 못 끝내는 밤 일기는 아침(${by["플래너 야식 일기"]?.at})으로 · 밀린 보고서 (${ans.li.map((x) => `${x.at} ${x.t}`).join(" | ")})`);

    // 3) 넣기 → 내일 계획에
    await p.click(".pl-ans [data-add]");
    await p.waitForSelector(".pl-ans .pl-added", { timeout: 8000 }).catch(() => {});
    const added = await p.evaluate(() => ({ text: document.querySelector(".pl-ans .pl-added")?.textContent || "", href: document.querySelector(".pl-ans .pl-added a")?.getAttribute("href") || "" }));
    const saved = ((await api(`/plans?periods=D:${TOM}`)).plans || []).filter((x) => x.text.startsWith("플래너 "));
    ok(/개를 계획에 넣었어요/.test(added.text) && added.href.includes(TOM) && saved.length === ans.li.length && saved.some((x) => x.text === "플래너 러닝" && x.start === "07:00" && x.mins === 30) && !getErrs().length,
      `${tv} · 계획 AI 넣기 — 내일(${TOM}) 계획에 ${saved.length}개 · 보러 가기 ${added.href}${getErrs().length ? " — " + getErrs()[0] : ""}`);

    // 4) '이번 주' 탭: 남은 날마다 요일별 초안 → 넣으면 날마다 그날 계획으로
    await p.click("#pl-new"); await sleep(300);
    await p.click('[data-scope="week"]');
    await p.waitForSelector(".pl-hero .pl-plan .pl-day", { timeout: 8000 }).catch(() => {});
    const wk = await p.evaluate(() => ({
      head: document.querySelector(".pl-hero .pl-plan-h")?.innerText || "", days: [...document.querySelectorAll(".pl-hero .pl-day h4")].map((h) => h.innerText.split("\n")[0]),
      n: document.querySelectorAll(".pl-hero .pl-plan li").length, whys: document.querySelectorAll(".pl-hero .pl-plan .pl-why").length, btn: document.querySelector(".pl-hero [data-add]")?.textContent.trim() || "",
      starter: document.querySelector("[data-starter]")?.textContent || "", over: document.documentElement.scrollWidth > innerWidth + 1,
    }));
    ok(/^이번 주 시간표 제안 · \d+일 · \d+개/.test(wk.head) && wk.days.length >= 1 && /^오늘 · /.test(wk.days[0]) && wk.n >= wk.days.length && wk.whys === wk.n && wk.btn === "이번 주 시간표에 넣기" && wk.starter === "이번 주 계획 짜 줘" && !wk.over,
      `${tv} · 계획 AI 이번 주 — "${wk.head.split("\n")[0]}" (${wk.days.join(" | ")}) · 항목 ${wk.n}개 모두 근거 · 가로 넘침 ${wk.over}`);
    const before = (await api(`/plans?days=${D}..${day(6)}`)).plans?.filter((x) => x.text.startsWith("플래너 ")).length || 0;
    await p.click(".pl-hero [data-add]");
    await p.waitForSelector(".pl-hero .pl-added", { timeout: 8000 }).catch(() => {});
    const after = ((await api(`/plans?days=${D}..${day(6)}`)).plans || []).filter((x) => x.text.startsWith("플래너 ")), perDay = new Set(after.map((x) => x.period));
    ok(after.length - before === wk.n && perDay.size >= wk.days.length, `${tv} · 계획 AI 이번 주 넣기 — ${after.length - before}개가 ${perDay.size}일에 나눠 들어갔어요`);
  } finally {
    sql(`DELETE FROM plans WHERE user_id = '${uid}' AND text LIKE '플래너 %'; DELETE FROM plan_vecs WHERE user_id = '${uid}' AND key LIKE '플래너%'`);
    await p.evaluate(() => { try { localStorage.removeItem("trio-planner"); } catch {} }).catch(() => {});
  }
}

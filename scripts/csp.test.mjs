// script-src 규칙 (public/_headers) 과 그걸 깨는 코드가 새로 들어오지 않는지 — 서버 없이. 브라우저에서 정말 움직이는지는 e2e 의 csp 구역
//   인라인 스크립트 · onclick= 같은 속성 · eval · 다른 CDN 의 스크립트는 규칙을 켜면(지금은 시험 모드) 안 돌아요
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { scriptGate } from "../src/lib/script-gate.js";
import { watchCsp, PROBE } from "./lib/csp-watch.mjs";

const PUB = new URL("../public/", import.meta.url), SRC = new URL("../src/", import.meta.url);
const read = (base, f) => readFileSync(new URL(f, base), "utf8");
const files = (base, re) => readdirSync(fileURLToPath(base), { recursive: true }).map((f) => f.replaceAll("\\", "/")).filter((f) => re.test(f)).sort();

test("_headers: 막는 CSP 는 그대로, script-src 는 시험 모드로 한 번", () => {
  const lines = read(PUB, "_headers").split("\n").map((l) => /^\s+(content-security-policy[\w-]*):\s*(.+?)\s*$/i.exec(l)).filter(Boolean).map((m) => [m[1].toLowerCase(), m[2]]);
  assert.deepEqual(lines, [
    ["content-security-policy", "frame-ancestors 'self'; object-src 'none'; base-uri 'self'"],
    // YouTube 는 IFrame API 가 정말 부르는 두 길만: iframe_api → /s/player/<판>/www-widgetapi.js (호스트를 통째로 열면 그 안의 다른 스크립트 · 넘겨 주기 주소도 열려요)
    ["content-security-policy-report-only", "script-src 'self' https://www.youtube.com/iframe_api https://www.youtube.com/s/player/; object-src 'none'; base-uri 'self'"],
  ]);
});

// 글 속에서 규칙을 깨는 모양을 찾아요
const HANDLER = /[\s"'`/]on[a-z]{3,}\s*=\s*\\?["'`{$]/i; // <img onerror="…"> · 템플릿 속 onclick="${…}"
const BARE = /[\s"'`/]on(?:error|load|unload|beforeunload|(?:dbl|aux)?click|context|contextmenu|change|input|submit|reset|focus|blur|focusin|focusout|scroll|wheel|resize|message|hashchange|popstate|toggle|play|pause|ended|begin|end|repeat|copy|cut|paste|select|invalid|(?:key|mouse|pointer|touch|drag|animation|transition)[a-z]*)\s*=\s*[^\s=>]/i; // 따옴표 없는 <body onload=init()>
const SRC_ATTR = /(?:^|[\s"'/])src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i; // data-src 는 src 가 아니에요
const TAG = /<script\b([^>]*)>/gi;
export function problems(name, text) {
  const out = [];
  for (const m of text.matchAll(TAG)) {
    const at = SRC_ATTR.exec(m[1].replace(/\\(?=["'])/g, "")), src = at?.[1] ?? at?.[2] ?? at?.[3];
    if (!src) out.push("인라인 <script>"); else if (/^(https?:)?\/\//.test(src)) out.push("바깥 <script src> " + src);
  }
  const html = /\.(html|svg)$/.test(name);
  // js 에서는 HTML 조각 안의 속성만 (el.onclick = … 처럼 코드로 다는 건 괜찮아요)
  for (const m of text.match(html ? /<[a-z][^<>]*/gi : /<[a-z][^<>]*?[\s"'`/]on[a-z]{3,}\s*=[^<>]*/gi) || []) { const x = HANDLER.exec(m) || BARE.exec(m); if (x) out.push("인라인 on…= " + x[0].trim()); }
  if (/\bnew\s+Function\s*\(|(^|[^\w.$])eval\s*\(|\bset(Timeout|Interval)\s*\(\s*["'`]/.test(text)) out.push("eval · new Function");
  if (/setAttribute\(\s*["'`]on[a-z]+["'`]/i.test(text)) out.push('setAttribute("on…")');
  if (/(href|src|action)\s*=\s*\\?["'`]\s*javascript:/i.test(text)) out.push("javascript: 주소");
  if (/\.srcdoc\b|\bsrcdoc\s*=/.test(text)) out.push("srcdoc (앱의 CSP 를 물려받아요)");
  for (const m of text.matchAll(/\.src\s*=\s*(?:[A-Z_]+\s*\+\s*)?["'`](https?:\/\/[^"'`]+\.m?js[^"'`]*|https:\/\/www\.youtube\.com\/iframe_api)["'`]/g)) if (m[1] !== "https://www.youtube.com/iframe_api") out.push("바깥 스크립트 " + m[1]);
  // 만들어 붙이는 <script>: 주소가 우리 길("/…")이나 YouTube API 라고 눈에 보여야 해요 (CDN + "x.min.js" 처럼 이어 붙인 주소도 잡아요)
  for (const m of text.matchAll(/createElement\(\s*["'`]script["'`]\s*\)[\s\S]{0,200}?\.src\s*=\s*([^;,\n]+)/g)) if (!/^["'`](\/(?!\/)|https:\/\/www\.youtube\.com\/iframe_api["'`])/.test(m[1])) out.push("모르는 스크립트 주소 " + m[1].trim());
  for (const m of text.matchAll(/\bimport\s*(?:\(|[^"'`;()]*?\bfrom\s*)?\s*["'`](https?:\/\/[^"'`]+)/g)) out.push("바깥 import " + m[1]);
  return [...new Set(out)];
}
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[\s;{}])\/\/.*$/gm, "$1"); // 주석 속 예시는 빼요

test("찾는 눈이 살아 있어요 (어긴 예 · 괜찮은 예)", () => {
  for (const [name, t] of [["a.html", "<script>x</script>"], ["a.html", '<script type="module">x</script>'], ["a.html", '<script src="https://cdn.jsdelivr.net/a.js"></script>'], ["a.html", '<body onload="x()">'], ["a.svg", "<svg onload='x()'>"],
    ["a.html", "<body onload=init()>"], ["a.html", '<script data-src="/js/a.js">init()</script>'], ["a.html", "<script src=https://cdn.jsdelivr.net/a.js></script>"], ["a.js", "h = `<img src=x onerror=go()>`"], ["a.js", "h = '<svg/onload=go()>'"],
    ["a.js", 'h = `<img src="${u}" onerror="this.remove()">`'], ["a.js", "h = '<b onclick=\"' + f + '\">'"], ["a.js", 'new Function("el", code)'], ["a.js", "x = eval(s)"], ["a.js", 'setTimeout("x()", 1)'], ["a.js", 'e.setAttribute("onclick", s)'],
    ["a.js", 'h = `<a href="javascript:x()">`'], ["a.js", "f.srcdoc = html"], ["a.js", 's.src = "https://cdn.jsdelivr.net/npm/k/k.min.js"'], ["a.js", 'const s = document.createElement("script"); s.src = CDN + "katex.min.js";'], ["a.js", 'import x from "https://esm.sh/x"'], ["a.js", 'await import("https://esm.sh/x")']]) assert.ok(problems(name, t).length, t);
  for (const [name, t] of [["a.html", '<script src="/js/a.js"></script><script type="module" src="/js/app.js"></script>'], ["a.html", "<script src=/js/a.js></script>"], ["a.js", "s.onload = () => ok(); el.onclick = f;"], ["a.js", 'import { a } from "./b.js"; import("./views/x.js")'], ["a.js", "const evalScore = medieval(1)"], ["a.js", 's.src = "https://www.youtube.com/iframe_api"'], ["a.js", 'const s = document.createElement("script"); s.src = "/vendor/katex/katex.min.js";'], ["a.js", 'on("GET", "/a", f)']]) assert.deepEqual(problems(name, t), [], t);
});

// 규칙을 어기는 게 아닌 조각: 왜 괜찮은지 같이 적어요. 파일이 아니라 그 조각 하나만 빼고 봐요 → 같은 파일에 또 들어오면 걸려요
const OK = {
  "js/api-panel.js": ["\n<script>\n"],              // 페이지 만드는 법 예제 글 (esc 로 글자만 보여 줘요 — 사용자 페이지 안에서 도는 코드)
  "js/views/news.js": ['createElement("script"); s.src = src;'], // loadScript(src): 부르는 곳이 모두 "/vendor/…" 인지 아래에서 봐요
  "js/page-runner.js": ["<script[^>]+src=", '<script data-f="${path}">'], // 미리보기에 끼우는 회원 코드 (sandbox 틀 안, 앱의 CSP 가 아님)
};
const known = (f, text) => (OK[f] || []).reduce((t, x) => { assert.equal(t.split(x).length, 2, `${f}: 빼기로 한 조각이 꼭 하나여야 해요 — ${x}`); return t.replace(x, () => ""); }, text);
test("우리 화면 코드에 인라인 스크립트 · on…= · eval · 다른 CDN 스크립트가 없어요", () => {
  const list = files(PUB, /\.(html|svg|m?js)$/).filter((f) => !f.startsWith("vendor/")), bad = [];
  assert.ok(list.length > 150 && list.includes("index.html") && list.includes("papers/embed.html") && list.includes("sw.js"), String(list.length));
  for (const f of list) for (const x of problems(f, /js$/.test(f) ? known(f, strip(read(PUB, f))) : read(PUB, f).replace(/<!--[\s\S]*?-->/g, ""))) bad.push(`public/${f}: ${x}`);
  const calls = [...read(PUB, "js/views/news.js").matchAll(/loadScript\(([^)]*)\)/g)].map((m) => m[1]); // 지구본 · 지도 라이브러리
  assert.ok(calls.length && calls.every((x) => /^["'`]\/vendor\//.test(x)), calls.join());
  // 화면이 innerHTML 로 그리는 내용 파일 (책 · 경영 · 논문 …)
  for (const f of files(PUB, /\.(json|md)$/)) { const t = read(PUB, f); if (/<script\b|<[a-z][^<>]*\son[a-z]{3,}\s*=\s*\\?["']/i.test(t)) bad.push(`public/${f}: 내용 속 스크립트 · on…=`); }
  assert.deepEqual(bad, []);
});
test("남이 준 라이브러리도 eval 을 안 써요 · KaTeX 는 CSS 와 같은 버전 · 라이선스가 같이 있어요", () => {
  for (const f of files(PUB, /^vendor\/.*\.m?js$/)) assert.doesNotMatch(read(PUB, f), /\bnew Function\(|(^|[^\w.$])eval\(/, f);
  const css = /katex@([\d.]+)\/dist/.exec(read(PUB, "js/blocks/math.js"))[1];
  assert.ok(read(PUB, "vendor/katex/katex.min.js").includes(`version:"${css}"`), css);
  assert.match(read(PUB, "vendor/katex/LICENSE"), /MIT License/);
});
test("서버가 만드는 화면(oauth)에 인라인 스크립트가 없어요 — 인라인은 자기 CSP 가 있는 /px/ · /pf/ 만", () => {
  const bad = files(SRC, /\.js$/).filter((f) => !["proxy.js", "pages.js", "agent.js"].includes(f)).flatMap((f) => problems(f, strip(read(SRC, f))).map((x) => `src/${f}: ${x}`)); // agent.js 는 남의 글에서 <script> 를 지우는 정규식
  assert.deepEqual(bad, []);
});

test("index.html: 첫 화면 전 · 복구 스크립트는 모듈보다 먼저, 기다리게 하는 보통 스크립트로", () => {
  const head = read(PUB, "index.html").split("</head>")[0], tags = [...head.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
  assert.deepEqual(tags, ['<script src="/js/boot-theme.js">', '<script src="/js/boot-recover.js">', '<script type="module" src="/js/app.js">', '<script type="module" src="/js/pwa.js">']);
  for (const f of ["js/boot-theme.js", "js/boot-recover.js"]) assert.doesNotMatch(strip(read(PUB, f)), /^\s*(import|export)\b/m, f); // 모듈이 깨져도 혼자 돌아야 해요
});
test("배포가 찍는 목록(sw.js)에 새 파일이 들어가고, 큰 KaTeX 는 처음 쓸 때 받아요", () => {
  const run = (a) => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("./assets.mjs", import.meta.url)), a], { encoding: "utf8" }));
  const list = run("--list"), hashes = run("--hashes");
  for (const f of ["/js/boot-theme.js", "/js/boot-recover.js", "/js/papers/easy-redirect.js", "/js/papers/embed-board.js"]) assert.ok(list.includes(f) && hashes[f], f);
  assert.ok(!list.includes("/vendor/katex/katex.min.js"));
});

test("회원 파일 · 프록시는 앱 화면(same-origin)이 부르면 거절, 페이지 자신 · iframe · 새 탭 · 헤더 없는 요청은 통과", () => {
  const gate = (path, site, mode, dest) => { const url = new URL("https://a.example" + path); return scriptGate(new Request(url, { headers: Object.fromEntries([["sec-fetch-site", site], ["sec-fetch-mode", mode], ["sec-fetch-dest", dest]].filter(([, v]) => v)) }), url)?.status || 0; };
  for (const p of ["/pf/x/app.js", "/pf/x/~t/app.js", "/px/t/aaaa"]) {
    for (const d of ["script", "empty", "worker", "style"]) assert.equal(gate(p, "same-origin", "no-cors", d), 403, p + d); // 서비스 워커를 거치면 empty
    assert.equal(gate(p, "same-origin", "cors", "script"), 403); // type=module
    assert.equal(gate(p, "cross-site", "no-cors", "script"), 0); // sandbox 페이지 자신
    assert.equal(gate(p, "same-origin", "navigate", "iframe"), 0); assert.equal(gate(p, "none", "navigate", "document"), 0); assert.equal(gate(p), 0);
  }
  assert.equal(gate("/api/notes/file/a", "same-origin", "no-cors", "script"), 403); assert.equal(gate("/api/x", "same-origin", "same-origin", "worker"), 403);
  for (const [p, m, d] of [["/api/me", "cors", "empty"], ["/api/notes/file/a", "no-cors", "image"], ["/", "navigate", "document"], ["/api/room/ws", "websocket", "websocket"]]) assert.equal(gate(p, "same-origin", m, d), 0, p);
});

test("위반 감시: 앞 구역이 낸 위반은 끝까지 남고, 일부러 어긴 화면(PROBE)의 것만 따로 모여요", async () => {
  let report; const browser = { newContext: async () => ({ exposeBinding: async (_, f) => { report = (doc, rule) => f(null, { doc, rule }); }, addInitScript: async () => {} }) };
  const csp = watchCsp(browser, "http://a.test"); await browser.newContext();
  report("http://a.test/", "앞 구역"); report("http://a.test" + PROBE + "#/", "일부러"); report("http://a.test/pf/x/index.html", "회원 코드"); report("https://www.youtube.com/embed/x", "바깥"); report("about:srcdoc", "물려받음");
  csp.probe.splice(0); assert.deepEqual(csp.seen.map((v) => v.rule), ["앞 구역", "물려받음"]);
  // 검사 코드가 모은 위반을 지우면 '0건' 이 거짓이 돼요
  for (const f of readdirSync(fileURLToPath(new URL(".", import.meta.url))).filter((x) => /^e2e.*\.mjs$/.test(x))) assert.doesNotMatch(readFileSync(new URL(f, import.meta.url), "utf8"), /csp\.(take|seen\s*=|seen\.(splice|length\s*=[^=]|pop|shift))/, f);
});

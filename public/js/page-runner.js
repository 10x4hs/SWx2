// 사용자 페이지 러너 — /pf/<id>/index.html 을 sandbox iframe 에 띄우고(allow-same-origin 없음 → 쿠키 · fetch("/api") 못 씀),
// 페이지 안 브리지(public/js/page-bridge.js)와 postMessage 로 이야기해요. 부를 수 있는 앱 API 는 허용 목록(page-guard.js)만:
// 내 페이지는 페이지 규칙에 적힌 것, 남이 공유한 페이지는 이 페이지 저장소 · /me · /users 만.
// 저장 없이 미리보기도 같은 iframe · 같은 주소예요: 서버가 빈 틀(page-preview.js)을 주면 누른 순간의 고친 html 을 넘겨요.
// kind=url 페이지는 바깥 사이트를 그대로 iframe 으로 (브리지 없음).
import { api } from "./api.js";
import { toast, ymd, today, esc } from "./util.js";
import { pageApiBlock, pageApiFilter } from "./page-guard.js";

const VARS = ["--bg", "--page-bg", "--paper", "--ink", "--ink-2", "--ink-3", "--line", "--line-2", "--glass", "--glass-3", "--hover", "--accent", "--accent-soft", "--font", "--c-blue", "--c-green", "--c-amber", "--c-rose", "--c-teal", "--c-purple", "--m0", "--m1", "--m2"];
function themeInfo() {
  const cs = getComputedStyle(document.documentElement), v = (k) => cs.getPropertyValue(k).trim();
  const dark = document.documentElement.dataset.theme === "dark" || (document.documentElement.dataset.theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  const cssVars = Object.fromEntries(VARS.map((k) => [k, v(k)]).filter(([, x]) => x));
  return { cssVars, theme: { dark, bg: v("--page-bg") || v("--bg"), ink: v("--ink"), ink2: v("--ink-2"), ink3: v("--ink-3"), line: v("--line"), accent: v("--accent"), blue: v("--c-blue"), green: v("--c-green"), amber: v("--c-amber"), rose: v("--c-rose"), teal: v("--c-teal"), font: v("--font") } };
}

// 저장 없이 미리보기: 고친 파일들로 html 한 장을 만들어요 (같이 고친 css · js 는 인라인으로, 나머지 상대 경로는 저장된 파일로 가요)
function previewHtml(files) {
  const tag = `<script src="/js/page-bridge.js"></script>`;
  let html = files["index.html"] || "<p>index.html 이 없어요.</p>";
  for (const [path, content] of Object.entries(files)) {
    if (/\.css$/i.test(path)) html = html.replace(new RegExp(`<link[^>]+href=["']\\.?/?${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>`, "i"), () => `<style data-f="${path}">${content.replace(/<\/style/gi, "<\\/style")}</style>`);
    if (/\.m?js$/i.test(path)) html = html.replace(new RegExp(`<script[^>]+src=["']\\.?/?${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>\\s*</script>`, "i"), () => `<script data-f="${path}">${content.replace(/<\/script/gi, "<\\/script")}</script>`);
  }
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + tag) : tag + html;
}

export function mountRunner(host, ctx, page, { preview = null } = {}) {
  const readonly = page.user_id !== ctx.me.id;
  const f = document.createElement("iframe");
  f.className = "upage-frame"; f.title = page.title;
  if (page.kind === "url") return mountBrowser(host, ctx, page, f);
  f.setAttribute("sandbox", "allow-scripts allow-forms allow-modals allow-popups allow-downloads allow-pointer-lock");
  // 미리보기를 누른 순간의 내용만 써요: 그 뒤에 고친 것은 다시 누르기 전까지 틀에 안 가요 (돌고 있는 페이지 코드가 스스로 새로 고쳐도 같은 내용)
  const draft = preview ? previewHtml(preview) : "";
  // 미리보기 열쇠: 우리가 연 주소의 틀만 알아요 → 틀이 다른 사이트로 옮겨 갔으면 안 줘요
  const key = preview ? Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, "0")).join("") : "";
  // sandbox iframe 안의 하위 요청(style.css · app.js …)에는 로그인 쿠키가 안 붙어요 → 페이지 파일 토큰을 주소에 넣어요(/pf/<id>/~<토큰>/)
  const load = (token) => {
    const dir = `/pf/${encodeURIComponent(page.id)}/${token ? `~${token}/` : ""}`;
    f.src = `${dir}index.html?${preview ? "preview=1&k=" + key : "v=" + (page.updated_at || 0)}`;
  };
  api.pageFileToken(page.id).then((r) => load(r.token), () => load(null));
  host.replaceChildren(f);

  // 사람별 서버 저장소 (예전 기기별 localStorage 값이 있으면 처음 한 번 옮겨요)
  const storeKey = `trio.page.${page.id}.store`;
  let stateP = null, saveT = null;
  const state = () => stateP || (stateP = api.pageState(page.id).then((r) => {
    let d = r.data || {};
    try { const old = JSON.parse(localStorage.getItem(storeKey) || "null"); if (old && !Object.keys(d).length) { d = old; api.savePageState(page.id, d).catch(() => {}); } localStorage.removeItem(storeKey); } catch {}
    return d;
  }).catch(() => ({})));
  const saveSoon = (d) => { clearTimeout(saveT); saveT = setTimeout(() => api.savePageState(page.id, d).catch((e) => toast(e.message)), 400); };
  const boot = () => {
    const { cssVars, theme } = themeInfo();
    f.contentWindow?.postMessage({ trio: true, type: "boot", me: { id: ctx.me.id, display_name: ctx.me.display_name, color: ctx.me.color }, users: ctx.users.map((u) => ({ id: u.id, display_name: u.display_name, color: u.color })), today: ymd(today()), readonly, theme, cssVars, page: { id: page.id, title: page.title } }, "*");
  };
  async function handle(m) {
    if (m.type === "api") {
      // 허용 목록만 (page-guard.js) — 남이 공유한 페이지는 이 페이지 저장소 · /me · /users 만, 돌려줄 때도 공개 칸만
      const no = pageApiBlock(m.method, m.path, { readonly, pageId: page.id });
      if (no) throw new Error(no);
      return pageApiFilter(m.method, m.path, await api.raw(m.method, m.path, m.body), readonly);
    }
    if (m.type === "go") { if (/^#\//.test(m.hash || "")) ctx.go(m.hash); return true; }
    if (m.type === "toast") { toast(String(m.text || "").slice(0, 200)); return true; }
    if (m.type === "store.get") return (await state())[String(m.key)] ?? null;
    if (m.type === "store.all") return await state();
    if (m.type === "store.set") { const s = await state(); if (m.value === null || m.value === undefined) delete s[String(m.key)]; else s[String(m.key)] = m.value; saveSoon(s); return true; }
    if (m.type === "others") { try { return (await api.pageStates(page.id)).states; } catch { return [{ user_id: ctx.me.id, display_name: ctx.me.display_name, color: ctx.me.color, data: await state() }]; } }
    throw new Error("모르는 요청");
  }
  const onMsg = async (e) => {
    if (e.source !== f.contentWindow) return;
    const m = e.data; if (!m || !m.trio) return;
    if (m.type === "hello") { boot(); return; }
    if (m.type === "preview-ready") { // 빈 틀(page-preview.js)이 떴어요 → 그 문서가 준 길(port)로만 넘겨요. 그 사이 틀이 다른 문서로 바뀌면 길도 같이 사라져요
      if (preview && m.k === key) e.ports[0]?.postMessage(draft);
      return;
    }
    if (!m.id) return;
    try { f.contentWindow.postMessage({ trio: true, id: m.id, result: await handle(m) }, "*"); }
    catch (err) { f.contentWindow.postMessage({ trio: true, id: m.id, error: err.message || "실패했어요." }, "*"); }
  };
  const onChanged = (e) => f.contentWindow?.postMessage({ trio: true, type: "change", kind: e.detail?.kind || "" }, "*");
  window.addEventListener("message", onMsg);
  window.addEventListener("trio:changed", onChanged);
  return () => { window.removeEventListener("message", onMsg); window.removeEventListener("trio:changed", onChanged); f.remove(); };
}

// ---------- URL 페이지 = 내장 브라우저 ----------
// 1) 그 사이트가 iframe 을 허용하면 그대로(로그인도 돼요)  2) 막으면(YouTube 등) 우리 서버 프록시(/px/)로 — 실험: 로그인 안 됨 · 사이트마다 깨질 수 있음
const b64u = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
let tokenCache = null;
async function proxyToken() {
  if (tokenCache && tokenCache.exp > Date.now() + 60e3) return tokenCache.token;
  const r = await api.proxyToken(); tokenCache = { token: r.token, exp: Date.now() + (r.ttl || 3600e3) }; return r.token;
}
function mountBrowser(host, ctx, page, f) {
  let mode = "direct", cur = page.url, alive = true;
  host.innerHTML = `<div class="pxbar">
      <button class="icon-btn sm" type="button" data-px="back" title="뒤로">‹</button><button class="icon-btn sm" type="button" data-px="forward" title="앞으로">›</button><button class="icon-btn sm" type="button" data-px="reload" title="새로고침">⟳</button>
      <form class="px-addr" id="px-addr"><input class="input" id="px-url" value="${esc(page.url)}" spellcheck="false" aria-label="주소"></form>
      <span class="chip px-mode" id="px-mode">확인 중…</span>
    </div><div class="px-body"></div>`;
  const body = host.querySelector(".px-body"), modeEl = host.querySelector("#px-mode"), urlEl = host.querySelector("#px-url");
  const setMode = (m, why) => { mode = m; modeEl.textContent = m === "direct" ? "직접" : m === "proxy" ? "프록시 · 로그인 안 됨" : "막힘"; modeEl.className = `chip px-mode ${m}`; modeEl.title = why || (m === "proxy" ? "이 사이트는 끼워 넣기를 막아서 우리 서버가 대신 받아와요 (실험). 로그인은 안 되고 일부가 깨질 수 있어요." : ""); };
  async function load(url) {
    cur = url; urlEl.value = url; body.innerHTML = `<p class="faint" style="padding:16px">여는 중…</p>`;
    let check = { embeddable: true };
    try { check = await api.embedCheck(url); } catch (e) { check = { embeddable: false, reason: e.message }; }
    if (!alive) return;
    f.remove(); f.removeAttribute("sandbox");
    if (check.embeddable) {
      setMode("direct");
      f.setAttribute("allow", "fullscreen; clipboard-write; autoplay; picture-in-picture");
      f.referrerPolicy = "no-referrer"; f.src = url;
    } else {
      try {
        const t = await proxyToken();
        setMode("proxy", check.reason);
        f.setAttribute("sandbox", "allow-scripts allow-forms allow-popups allow-modals allow-pointer-lock allow-downloads allow-presentation");
        f.setAttribute("allow", "fullscreen; autoplay; picture-in-picture");
        f.src = `/px/${t}/${b64u(check.final || url)}`;
      } catch (e) { setMode("blocked", e.message); body.innerHTML = `<div class="px-blocked"><p>이 사이트는 끼워 넣기를 막고, 프록시도 열지 못했어요.</p><a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">새 창으로 열기</a></div>`; return; }
    }
    body.replaceChildren(f);
  }
  host.querySelectorAll("[data-px]").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.px;
    if (mode === "proxy") f.contentWindow?.postMessage({ px: true, type: k }, "*");
    else if (k === "reload") f.src = f.src; else try { k === "back" ? f.contentWindow.history.back() : f.contentWindow.history.forward(); } catch { toast("직접 띄운 사이트는 안에서 뒤로 가기를 눌러 주세요."); }
  }));
  host.querySelector("#px-addr").addEventListener("submit", (e) => { e.preventDefault(); let u = urlEl.value.trim(); if (!u) return; if (!/^https?:\/\//i.test(u)) u = /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(u) ? "https://" + u : "https://www.google.com/search?q=" + encodeURIComponent(u); load(u); });
  const onMsg = (e) => { if (e.source !== f.contentWindow) return; const m = e.data; if (m && m.px && m.type === "nav" && m.url) { cur = m.url; if (document.activeElement !== urlEl) urlEl.value = m.url; } };
  window.addEventListener("message", onMsg);
  load(page.url);
  return () => { alive = false; window.removeEventListener("message", onMsg); f.remove(); };
}

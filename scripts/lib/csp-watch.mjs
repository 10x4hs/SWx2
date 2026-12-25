// 화면 검사 내내 CSP 위반(막은 것, 그리고 시험 모드 규칙이 생기면 그것도)을 모아요 — e2e.mjs 가 끝에 하나라도 있으면 실패로 쳐요.
// 우리 앱 문서만 봐요: /pf/ · /px/ 는 회원 · 바깥 사이트 코드라 자기 CSP 를 일부러 어겨 보는 검사가 있고, YouTube 같은 바깥 iframe 은 우리 것이 아니에요.
// 위반은 여기서 아무도 지우지 않아요. 일부러 어겨 보는 화면은 주소를 PROBE 로 열어요 → 그 문서의 것만 probe 에 따로 모여요 (정확히 무엇이 났는지는 csp 구역이 봐요).
export const PROBE = "/?csp-probe";
export function watchCsp(browser, BASE) {
  const seen = [], probe = [];
  const ours = (u) => (u.startsWith(BASE) ? !/^\/p[fx]\//.test(new URL(u).pathname) : !/^https?:/.test(u)); // about:srcdoc · blob: 은 앱의 CSP 를 물려받아요
  const raw = browser.newContext.bind(browser);
  browser.newContext = async (opt) => {
    const c = await raw(opt);
    await c.exposeBinding("__cspSeen", (_, v) => { if (ours(v.doc)) (v.doc.split("#")[0] === BASE + PROBE ? probe : seen).push(v); });
    await c.addInitScript(() => addEventListener("securitypolicyviolation", (e) => window.__cspSeen({ doc: e.documentURI, at: location.hash, mode: e.disposition, rule: e.effectiveDirective, blocked: e.blockedURI, file: `${e.sourceFile || ""}:${e.lineNumber || 0}`, sample: e.sample })));
    return c;
  };
  const show = (v) => `${v.mode} ${v.rule} ← ${v.blocked} (${v.doc.replace(BASE, "")}${v.at} ${v.file.replace(BASE, "")}${v.sample ? " " + v.sample : ""})`;
  return { seen, probe, show };
}

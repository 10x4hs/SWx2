// script-src 'self' 의 빈틈 막기: 회원이 쓴 코드(/pf/ 페이지 파일)와 바깥 사이트 코드(/px/ 프록시)도 우리 주소에서 나가서,
// 앱 화면에 끼어든 <script src="/pf/…/app.js"> 가 'self' 로 통과해요. 그래서 앱 화면이 부른 요청은 서버가 거절해요.
//   앱 화면이 부르면        Sec-Fetch-Site: same-origin (서비스 워커를 거치면 Dest 가 empty 로 바뀌어서 Dest 만 봐서는 몰라요)
//   sandbox 페이지가 부르면 Sec-Fetch-Site: cross-site (출처가 없는 문서라서) → 자기 app.js · style.css 는 그대로 받아요
//   iframe · 새 탭으로 열기 Sec-Fetch-Mode: navigate → 응답의 sandbox CSP 가 가둬요
// 나머지 Worker 주소(/api …)는 스크립트로 부를 때만 거절해요 (올린 파일은 형식 + nosniff 로도 막혀 있어요).
// (public/sw.js 는 두 길을 건드리지 않아요 — 옛 서비스 워커가 남은 탭도 위 규칙으로 막혀요)
// 이 헤더는 브라우저가 붙이고 페이지 코드는 못 고쳐요. 없는 요청(옛 브라우저 · curl · http 사설 IP)은 지나가요.
const SCRIPT = /^(script|worker|sharedworker|serviceworker|audioworklet|paintworklet)$/;

export function scriptGate(req, url) {
  const h = (k) => req.headers.get("sec-fetch-" + k) || "";
  if (h("site") !== "same-origin") return null;
  const no = /^\/p[fx]\//.test(url.pathname) ? h("mode") !== "navigate" : SCRIPT.test(h("dest"));
  return no ? new Response("앱 화면에서는 부를 수 없는 파일이에요.", { status: 403, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } }) : null;
}

// '저장 없이 미리보기'의 빈 틀 — /pf/<id>/…/index.html?preview=1 이 이 스크립트만 든 문서를 줘요 (src/pages.js servePageFile).
// 부모(앱, page-runner.js)가 저장 전 파일로 만든 html 을 보내면 이 문서 자리에 그대로 써요.
// 왜 srcdoc 이 아닌가: srcdoc 은 앱 화면의 CSP 를 물려받아서 페이지 코드(인라인으로 끼운 js)가 script-src 에 막혀요.
// document.open 은 주소 · sandbox · CSP 를 바꾸지 않아서, 저장한 페이지와 똑같은 울타리(쿠키 없음 · connect-src 는 우리 서버만) 안에서 돌아요
(() => {
  if (parent === window) return;
  const app = location.origin; // sandbox 라 이 문서의 출처는 "null" 이지만 주소는 우리 서버예요
  const take = (e) => {
    if (e.source !== parent || e.origin !== app || !e.data?.trio || e.data.type !== "preview" || typeof e.data.html !== "string") return;
    removeEventListener("message", take); // 틀 하나에 한 번만 받아요
    document.open(); document.write(e.data.html); document.close();
  };
  addEventListener("message", take);
  parent.postMessage({ trio: true, type: "preview-ready", k: new URLSearchParams(location.search).get("k") }, app); // k = 앱이 이 주소에 넣어 준 열쇠. 우리 앱이 아닌 곳에 끼워졌으면 아무에게도 안 가요
})();

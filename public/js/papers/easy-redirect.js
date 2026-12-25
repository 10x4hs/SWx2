// /papers/easy.html — 예전 단독 페이지 주소를 앱 안 쉽게 읽기로 넘겨요 (인라인 스크립트는 script-src 가 막아서 파일로)
var p = new URLSearchParams(location.search).get("p");
location.replace("/#/papers/" + (p && /^[a-z0-9]+$/.test(p) ? p + "/easy" : "easy"));

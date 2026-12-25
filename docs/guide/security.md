# 보안 메모


- 가입 API는 기본으로 닫혀 있어요 (`ALLOW_SIGNUP=1` 일 때만 열림)
- 비밀번호: PBKDF2-SHA256 100,000회 + 솔트. 5번 틀리면 5분 잠금
- 비밀번호 바꾸기: 프로필 메뉴 → `POST /api/auth/password` (지금 비밀번호 확인, 새 것 8자 이상, 지금과 달라야 함). 틀리면 로그인과 같은 잠금에 셈. 바꾸면 그 기기만 남기고 다른 로그인은 모두 풀려요. 잊었을 땐 `npm run user:add -- <아이디> <이름> <새 비밀번호> --remote` 로 스터디장이 다시 정해요
- 첫 로그인 비밀번호 바꾸기: 스터디장이 정한 비밀번호(`user:add`)는 `users.must_change_pw = 1` 이에요. 마이그레이션 `0008` 이 기존 계정도 전부 1로 바꿔요 (지금 셋 다 스터디장이 정한 임시 비밀번호라서). 이 표시가 있으면 서버가 `/me` · `/users` · `/auth/*` 말고는 전부 `403 { error, must_change_password: true }` 로 막고, 화면은 닫을 수 없는 비밀번호 창을 띄워요. 비밀번호를 바꾸면 풀려요
  - 로컬(`PASSWORDLESS=1`)은 비밀번호를 안 쓰니 이 표시도 무시해요 (`must_change_pw` 는 항상 false). `npm test` 는 요청에 `x-trio-strict: 1` 헤더를 붙여 배포본처럼 검사해요 — 이 헤더는 검사를 **더 엄격하게만** 하고, 배포본에서는 원래 켜져 있어서 아무 차이가 없어요
- 세션: 무작위 토큰의 SHA-256만 DB에 저장, HttpOnly · SameSite=Lax 쿠키(https에서는 Secure)
- 쓰기 요청은 `x-trio` 헤더 필수(CSRF 방지), 노트 HTML은 DOMPurify로 정리
- 창고 미리보기(`/api/library/preview`)는 서버가 남의 주소를 대신 여는 기능이에요. http(s) 만, 3초 타임아웃, 앞 200KB 만 읽고, 사설 주소는 호스트 이름 문자열로 막아요 (Workers 는 DNS 를 못 풀어서 이름이 사설 IP 로 풀리는 경우까지는 못 잡아요 — Cloudflare 가 내부 주소 연결을 따로 막는 것에 의지). 썸네일은 https 주소만 저장해요
- 대화방: dm 방(`dm:<uidA>:<uidB>`)은 아이디가 든 둘만 읽고 쓸 수 있어요(서버가 403). AI 는 부른 그 방의 메시지 40개와 창고 목록만 프롬프트에 넣어요 — dm 에서 부르면 셋째 사람 메시지는 안 봐요. 개인 노트·일기·계획은 코드상 조회 자체를 안 해요 (`src/room.js` `buildPrompt`)


## https · 브라우저 보안 헤더

- **https 만** (`src/lib/https.js`): http 로 연 첫 화면(`/` · `/index.html`)은 같은 주소의 https 로 영구 이동(301)해요. http 로 온 API · MCP · OAuth · `/pf` · `/px` · 웹소켓은 옮기지 않고 로그인 · DB 를 보기 전에 `403 { error, code: "https_required" }` 로 거절해요 (옮기면 토큰이 이미 평문으로 나간 뒤라서 틀린 설정이 안 보여요). `localhost` · `127.0.0.1` · `[::1]` · 사설 IP 는 http 그대로예요
  - 그래서 첫 화면만 Worker 를 먼저 지나요 (`wrangler.jsonc` 의 `run_worker_first`). 나머지 정적 파일은 http 로 불러도 그대로 나가고, 아래 HSTS 를 한 번 받은 브라우저는 처음부터 https 로 와요
- **HSTS** `max-age=31536000` (1년): 정적 파일은 `public/_headers`, Worker 응답은 `src/lib/https.js`. `includeSubDomains` · `preload` 는 안 써요. 되돌리려면 `max-age=0` 을 내보내야 하고, 이미 받은 브라우저는 다시 들어올 때 풀려요
- **CSP** (`public/_headers`): 막는 규칙은 `frame-ancestors 'self'; object-src 'none'; base-uri 'self'`. **script-src 는 시험 모드**(`Content-Security-Policy-Report-Only`)라 어겨도 막지 않고 그 브라우저 콘솔에만 남아요 (모으는 서버는 없어요)
  - 서비스 워커(`public/sw.js`)는 첫 화면을 캐시에 담을 때 이 머리말들을 같이 담아요. 배포본은 두 번째 방문부터 캐시로 열려서, 빠지면 규칙 없이 떠요
  - 허용: 우리 주소(`'self'`)와 YouTube IFrame API 가 부르는 두 길(`/iframe_api` · `/s/player/`)뿐. 인라인 `<script>` · `onclick=` 같은 속성 · `eval` · `new Function` · 다른 CDN 스크립트를 새로 넣지 마세요. 라이브러리는 `public/vendor/` 에 라이선스와 같이 둬요
  - 첫 화면 전에 돌아야 하는 코드는 `public/js/boot-theme.js`(밝기) · `boot-recover.js`(멈춤 복구). 모듈이 깨져도 돌아야 해서 `import` 없는 보통 스크립트예요
  - 검사: `scripts/csp.test.mjs`(코드에 새로 들어왔는지) · e2e `csp` 구역(막는 모드로 바꿔 끼워 돌려 봐요) · e2e 의 모든 구역에서 위반을 모아 하나라도 있으면 실패(`scripts/lib/csp-watch.mjs`)
- **회원 파일은 앱 화면의 스크립트가 못 돼요** (`src/lib/script-gate.js`): `/pf/`(페이지 파일) · `/px/`(프록시)도 우리 주소라 `'self'` 를 통과해요. 그래서 브라우저가 붙이는 `Sec-Fetch-*` 를 보고, 앱 화면이 부른 요청은 서버가 403 으로 거절해요. sandbox 페이지 자신의 `app.js` 는 출처가 달라서 그대로 돼요. 서비스 워커는 두 길을 건드리지 않아요
  - 남는 틈: `Sec-Fetch-*` 를 안 보내는 옛 브라우저와, 사설 IP 를 http 로 연 개발 화면에서는 못 막아요
- **저장 없이 미리보기**: `/pf/<id>/…/index.html?preview=1` 이 빈 틀(`public/js/page-preview.js`)을 주고, 앱이 **미리보기를 누른 순간의** 내용을 그 문서가 준 `MessagePort` 로 넘겨요 (페이지가 스스로 새로 고치면 같은 내용을 다시 넘기고, 그 뒤에 고친 것은 다시 누르기 전까지 안 가요. 주소에 넣어 둔 열쇠 `k` 를 모르는 문서에는 안 넘겨요). 틀은 주인에게만, 응답 머리말에도 `sandbox`(allow-same-origin 없음)와 `frame-ancestors` 가 있고, 부모 창이 우리 앱일 때만 달라고 해요
- **코드로 꾸미기의 JS 는 없앴어요**: CSS · HTML · 이름 · 아이콘만 돼요. 예전에 저장한 JS 는 `view_custom.js` 에 그대로 남아 있지만 브라우저로 보내지도 실행하지도 않아요. HTML 에 넣은 `onclick=` 은 지금은 돌지만 script-src 를 켜면 멈춰요


## 크레딧

사진 출처와 라이선스는 `public/assets/login/credits.json` 에 있어요. 로그인 화면과 앱 배경(흐리게)은 같은 황금빛 구름 사진을 써요.


# Grill: 웹사이트 보안 점검 고치기 (https · HSTS · script-src)
Date: 2026-12-26

## Intent
외부 보안 점검(C, 71점)의 지적 세 가지를 실제 사이트에서 고치기. 고칠 것을 먼저 알려 주고 확인받은 뒤에 진행.

## Constraints
- workers.dev 는 우리 zone 이 아니라 Cloudflare 의 "Always Use HTTPS" · Transform Rules 를 못 써요 → 코드에서 처리.
- 로컬 개발(http://localhost)은 그대로 열려야 해요.
- 배포 직전마다 사용자에게 다시 확인.

## Key decisions
- Decision: 첫 화면 + API 만 https 강제. Reason: 지적을 고치면서 Worker 요청을 아껴요. Alternative considered: API 만 · 모든 파일.
- Decision: API 의 http 요청은 넘기지 않고 거절. Reason: 토큰이 평문으로 나가는 잘못된 설정을 바로 알 수 있게.
- Decision: Custom JS 기능 제거, 저장된 값은 DB 에 보관. Reason: 'unsafe-eval' 없이 script-src 를 쓰려고. Alternative considered: 기능 유지 + 'unsafe-eval'.
- Decision: script-src 는 Report-Only 로 배포해 확인한 뒤 다음 PR 에서 적용. Alternative considered: 바로 적용. → 같은 날 아래로 바꿈.
- Decision (바꿈): 시험 배포를 빼고 이 PR 에서 script-src 를 바로 막는 규칙으로 켜서 한 번만 배포. 근거: 모든 화면 구역을 막는 채로 검사해 위반이 0건일 때만 배포. 받아들인 것: Custom HTML 안의 onclick 같은 코드는 멈춤.
- Decision: 머지와 배포까지 진행.

## Surfaced assumptions
- .dev 는 HSTS preload 목록에 있어 일반 브라우저 방문자의 http 위험은 점검 결과보다 작아요.
- object-src 'none' 은 이미 있었어요.

## Out of scope
- 자체 도메인으로 옮기기.

# Grill: Plan 중심으로 묶기 — 오늘 공부 제안 · 어제 정리 · Dock 더보기
Date: 2026-12-01

## Intent
매일 쓰는 건 Plan 하나뿐(30일 plans 2,381개 · 5명). 따로 열어야 하는 공부 앱(영어 11/17 재시작 후 0, MBA 3, 나머지 0)을 Plan 으로 끌어와서 "오늘 할 공부"가 계획표 안에서 보이고 끝나게 한다.

## Key decisions
- Decision: A안 — Plan 오늘 화면에 "오늘 공부" 제안 카드(누르면 빈 시간에 블록으로 들어감, 안 누르면 다음 날 새로) + 공부 앱에서 끝내면 그 블록 자동 체크. Reason: 바깥 조사 — 자동 배치(Motion · Reclaim · Google Goals)는 신뢰를 잃고, 사람이 고르는 제안이 낫다. Alternative considered: B(링크 줄만, DB 그대로), C(+친구 현황 · 주간 기록).
- Decision: 어제(지난날) 못 끝낸 계획을 한 장씩 오늘 · 내일 · 지우기로 정리, 3번 넘게 미룬 건 표시. Reason: 쌓인 미완료가 앱을 안 열게 만든다는 불만이 가장 많았고, Structured/Sunsama 식 한 장씩 정리가 잘 됨. 공부 블록은 넘기지 않고 매일 새로.
- Decision: 하루 잡은 시간이 많으면(9시간 넘게) 작게 알려 주기.
- Decision: Dock 더보기 = CIM · Obsidian (사용자 답). 설정 → 화면 → Dock 에서 사람마다 바꿀 수 있게.
- Decision: 운영 DB 에 plans 칸 추가(ref · moved) — 배포 전에 사용자 OK 받기.

## Surfaced assumptions
- day.js 에 drawStudy · drawCarry 코드가 있지만 템플릿에 자리가 없어 죽어 있었다 (되살리거나 지운다).
- 계획 ↔ 공부 앱 연결이 전혀 없었다.

## Out of scope
- 친구 현황 · 연속 기록 (C안), 알림 · 위젯, 자동 시간 배치.

## Outcome (2026-12-01, same day)
- Shipped in PR #227, then reverted: the user saw the leftover banner + "오늘 공부" card on top of the Plan timetable and said "너무 불편해 이거 다시 전으로 돌려".
- Kept: migration 0075 columns (plans.ref, plans.moved) stay in the DB unused — dropping them would need another prod migration. Kept the separate home clock fix.

-- 계획 ↔ 공부 앱 잇기 (2026-12-01): ref = 'english:YYYY-MM-DD' · 'mba:…' · 'dev:…' — 오늘 공부 제안으로 넣은 블록.
--   그 앱에서 그날 공부한 분이 블록 길이를 채우면 서버가 done 으로 바꿔요.
-- moved = 다른 날로 몇 번 미뤘는지 (어제 정리 · 오늘로 가져오기 · 날 바꾸기마다 +1) → 3번 넘으면 화면에 표시
ALTER TABLE plans ADD COLUMN ref TEXT;
ALTER TABLE plans ADD COLUMN moved INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX plans_user_ref ON plans(user_id, ref) WHERE ref IS NOT NULL;

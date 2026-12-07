-- 반복 일정 (2026-12-07, Plan → 반복 · src/routines.js): 매주 정한 요일 · 시각에 하는 일.
--   켜 두면 오늘부터 2주 안의 그 요일마다 하루 계획 한 줄을 만들어요 (plans.ref = 'routine:<id>:<원래 날>', 0075 의 고유 색인으로 하루 한 줄).
--   days      요일 비트 (bit n = 요일 n, 0 = 일요일) · start 'HH:MM' · mins 길이 · remind 미리 알림(분 전, 0 = 정각만)
--   from_day  채우기 시작한 날 · filled_to 여기까지 채웠어요 (그 뒤만 채워서, 하루를 지우거나 옮겨도 다시 생기지 않아요)
CREATE TABLE IF NOT EXISTS routines (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  days INTEGER NOT NULL,
  start TEXT NOT NULL,
  mins INTEGER NOT NULL DEFAULT 30,
  remind INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  from_day TEXT NOT NULL,
  filled_to TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS routines_user ON routines(user_id);
-- 하루만 지운 날 (반복을 고쳐서 다시 채울 때 건너뛰어요)
CREATE TABLE IF NOT EXISTS routine_skips (
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  PRIMARY KEY (routine_id, day)
);
-- 보낸 알림 (계획 줄마다 미리 'pre' · 정각 'at' 한 번씩). 푸시는 내용 없이 깨우기만 해서, 서비스 워커가 /plans/routines/take 로 글을 받아 가요
CREATE TABLE IF NOT EXISTS routine_pushes (
  plan_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  url TEXT NOT NULL,
  sent_at INTEGER NOT NULL,
  PRIMARY KEY (plan_id, kind)
);
CREATE INDEX IF NOT EXISTS routine_pushes_user ON routine_pushes(user_id, sent_at);
-- 기기마다 받아 간 알림 (dev = 푸시 구독 주소의 해시) — 폰 · 맥 둘 다 한 번씩 떠요. 이틀 지나면 크론이 지워요
CREATE TABLE IF NOT EXISTS routine_seen (
  plan_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  dev TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (plan_id, kind, dev)
);

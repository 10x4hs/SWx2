-- 계획 이름 벡터 (2026-12-04, 'AI로 짜기' 패턴 — src/patterns.js): 하루 계획 이름을 정리한 key 마다 벡터 하나.
--   vec   bge-m3 1024차원에서 공통 방향을 빼고 부호 있는 1바이트로 줄여 base64 로 (1,368자).
--         사람마다 많아야 150줄이라 그 사람 것만 읽어 Worker 안에서 전부 비교해요 — Vectorize 무료 한도(약 4,880개, 노트 · CIM 이 써요)를 쓰지 않아요.
--   canon 뜻이 같은 다른 표기의 대표 key ("책읽기" → "책 읽기"). NULL = 자기가 대표.
--   model 벡터를 만든 모델 / 평균 벡터 판 (바뀌면 다시 만들어요)
CREATE TABLE IF NOT EXISTS plan_vecs (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  vec TEXT NOT NULL,
  canon TEXT,
  model TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, key)
);

# AI 키 · 뜻으로 찾기(RAG)

## AI 키 (무료)

`.dev.vars` (git에 안 올라가요) 에 한 줄씩:

```bash
GEMINI_API_KEY=AQ....
GROQ_API_KEY=gsk_...
COHERE_API_KEY=...
MIMO_API_KEY=sk-...        # 선택
ZHIPU_API_KEY=...          # 선택
OPENROUTER_API_KEY=sk-or-... # 선택
KILO_API_KEY=...           # 선택
OLLAMA_API_KEY=...         # 선택
INVITE_CODE=...
PASSWORDLESS=1             # 로컬 전용
```

| 키 | 받는 곳 | 쓰는 곳 · 메모 |
|---|---|---|
| `GEMINI_API_KEY` | https://aistudio.google.com → Get API key | 채팅(Gemini Flash/Pro), 노트 정리 1순위. 무료, 카드 없음. 새 키는 `AQ.` 로 시작 |
| `GROQ_API_KEY` | https://console.groq.com/keys | 채팅(GPT-OSS 120B → 20B → Qwen), 정리 2순위. 아주 빠름. 무료는 분당 약 8천 토큰이라 긴 정리는 다음 순서로 넘겨요 |
| `COHERE_API_KEY` | https://dashboard.cohere.com/api-keys | 채팅(Command A), 정리 3순위, **비슷한 노트 찾기(임베딩 `embed-multilingual-v3.0`)**. 무료(Trial) 키는 한 달 호출 수가 제한돼요 |
| `MIMO_API_KEY` | 샤오미 MiMo 개발자 플랫폼 (`api.xiaomimimo.com`) | 채팅(MiMo, 따로 선택), 정리 4순위. 추론 과정 표시 |
| `ZHIPU_API_KEY` | https://open.bigmodel.cn → API Keys | 채팅(GLM 4.5 Flash, 따로 선택), 정리 5순위. 무료지만 느려요(수십 초). 4.6 은 무료 키가 429 |
| `OPENROUTER_API_KEY` | https://openrouter.ai/keys | 채팅(`openrouter/free` — 그때그때 되는 무료 모델로 자동), 정리 6순위. 실제로 답한 모델은 상태 줄에 보여요 |
| `KILO_API_KEY` | https://app.kilo.ai → API Keys | 채팅(`kilo-auto/free` 자동 → `stepfun/step-3.7-flash:free`), 정리 7순위. 유료 모델은 크레딧 오류라 무료만 |
| `OLLAMA_API_KEY` | https://ollama.com → Settings → Keys | 채팅(`nemotron-3-ultra` → `gpt-oss:120b`), 정리 마지막 순서. 큰 모델이라 조금 느려요 |

- 채팅의 **전체 비교** = Gemini · Groq · Cohere 세 답을 나란히. 키가 없는 모델은 건너뛰어요.
- 노트 정리/생성(JSON)은 Gemini → Groq → Cohere → MiMo → Zhipu → OpenRouter → Kilo → Ollama 순서로 되는 곳을 써요. 대화방 AI(`aiText`)는 Groq → Gemini → Cohere → MiMo → Zhipu → OpenRouter → Kilo → Ollama. 뒤의 넷은 JSON 모드가 없어서 코드 펜스를 벗기고 `{ }` 만 골라 읽어요.
- `COHERE_API_KEY` 가 없거나 임베딩이 실패하면 '비슷한 노트 후보' 없이 예전처럼 정리해요.

키는 브라우저로 나가지 않고 Worker 비밀값에만 있어요. 사람당 하루 200개 질문 제한(`src/ai.js` 의 `DAILY_LIMIT`).

## 뜻으로 찾기 · 근거 달린 CIM 튜터 (`src/rag.js`)

글자 찾기(D1 FTS5 trigram)와 뜻 찾기(Workers AI `@cf/baai/bge-m3` 1024차원 + Vectorize cosine)를 RRF(k=60)로 섞어요.
D1 `chunks` 표가 원본이고 Vectorize 는 다시 만들 수 있는 색인이라, 벡터가 늦게 보이거나(쓰기 후 30초~몇 분) 실패해도 글자 찾기는 바로 돼요.

- **무엇을 넣나**: CIM 카드 399장(모두 같이, namespace `cim`) · 내 노트(namespace `u:<내 id>`, 서버가 세션 사람으로 정해요). CIM 문제 1,995개는 벡터 없이 글자 찾기만(맞으면 그 카드로). 일기는 안 넣어요.
- **어디에 보이나**: ⌘K 팔레트의 '뜻으로 찾기' 칸(`GET /api/search/semantic?q=`, 노트는 누구나 · CIM 카드는 cim 기능이 있는 사람만) · CIM AI 튜터의 [1] 근거 링크와 '근거' 칩(`POST /api/apps/cim/ask`).
- **벡터 색인 둘**: 배포본 `VECTORS` = `swx2-chunks`, `wrangler dev` = `VECTORS_DEV` = `swx2-chunks-dev`(`remote: true`). `VECTORS` 는 remote 가 아니라 로컬에서는 아예 닿지 않아요(로컬 표시 `PASSWORDLESS=1` 로 고름 — `vecIndex`). 두 색인 모두 메타데이터 색인 `kind` · `user_id` 가 있어요.
- **채우기**: 노트는 저장 · 지우기 때 뒤에서(`waitUntil`) 바뀐 조각만 다시 임베딩. 다른 길(Brain · MCP)로 바뀐 노트와 CIM 은 매시 크론(`ragCron`)이 천천히 — 처음엔 CIM 2장씩, 노트 40개 · 임베딩 96조각씩. 빨리 채우려면 `BASE=… node scripts/rag-index.mjs`(관리자).
- **무료 한도**: 저장 5M 차원(계정 전체) ≈ 4,880개 → 노트 벡터는 `RAG_NOTE_VEC_MAX`(기본 3000) · 사람마다 `RAG_USER_VEC_MAX`(1500)까지, 넘는 조각은 `skip`(글자 찾기만). 크론 임베딩은 하루 `RAG_DAILY_NEURONS`(4000, 무료 10,000 중) 어림값 안에서.
- **평가**: `BASE=http://127.0.0.1:8797 node scripts/rag-eval.mjs` — CIM 문제 → 그 카드 150개로 recall@1/5/10 · MRR. 2026-10-23 결과로 고른 기본값: 섞기(hybrid, RRF 같은 무게) · 글자 찾기는 낱말을 trigram 조각으로(어미가 붙어도 맞게) · 문제 행 벌점 2.0 · reranker 끔(`bge-reranker-base` 가 한국어에서 오히려 떨어뜨렸어요) · 노트 이웃(1-hop 링크) 끔 · '근거 있음' 기준 코사인 0.47 (상관없는 질문 최고 0.455, CIM 질문 하위 10% 0.556). 바꾸려면 `RAG_RERANK=1` · `RAG_NEIGHBORS=1` · `RAG_MIN_COS=…`.
- **개인 자료**: 튜터 근거에 내 노트가 들어가면 무료 데이터로 학습하지 않는 Groq 로만 보내요. 거기가 안 되면 노트를 빼고 CIM 근거로만 다시 물어요.
- **주의 — `wrangler d1 export`**: D1 내보내기는 가상 표(FTS5)가 있으면 실패해요. 내보내기 전에 `DROP TABLE chunks_fts;` → 내보내기 → `migrations/0067_chunks.sql` 의 `CREATE VIRTUAL TABLE` · 트리거 셋을 다시 실행하고 `INSERT INTO chunks_fts(chunks_fts) VALUES('rebuild');` (내용은 `chunks` 에 다 있어요).


## 계획 AI — 내 패턴으로 짜기 (`src/patterns.js` · `src/lib/plan-patterns.js`)
'AI로 짜기'(`POST /api/ai/plan`)는 지난 180일의 내 하루 계획(이름 · 시각 · 길이 · 끝냄)에서 패턴을 뽑아 근거로 써요. 일기 · 노트는 읽지 않아요.

- **뽑는 것**: 자주 하는 일(보통 시각 · 길이 · 완료율) · 그 요일마다 하던 일 · 시간대별 완료율 · 하루 양 · 하루 리듬 · 밀리는 일 · 시각을 옮기면 좋은 일 · 최근 7일. 이름은 숫자 · 단위를 빼서 묶어요("수학 문제집 3단원" = "수학 문제집").
- **초안은 서버가 직접**: 그 요일에 하던 일을 하던 시각에 놓고, 못 끝내는 밤 일 · 밀린 일은 잘 끝내는 시간대의 빈 시각으로 옮겨요(이미 있는 계획 · 지난 시각은 피해요). AI 는 이 초안을 요청에 맞게 고치기만 해요 — Groq 가 작은 모델로 내려가도 내 습관대로 나오게.
- **조건 없는 요청은 AI 없이**: "평소대로 오늘/내일 계획 짜 줘"처럼 주제 · 시간 조건이 없는 첫 요청은 초안을 그대로 답해요(`model: "내 패턴"`). 바로 나오고 Groq 한도를 안 써요.
- **근거는 기록에서**: 제안 항목의 `why`("금요일마다 · 5번 중 5번" · "밤엔 16%만 끝내서 아침에" · "최근 7일 중 4일 밀림")는 AI 가 쓰지 않고 서버가 기록에서 찾아 붙여요.
- **벡터(내부 RAG)**: 계획 이름마다 bge-m3 벡터 하나를 D1 `plan_vecs` 에 둬요(공통 방향을 빼고 1바이트로 줄여 base64 1,368자). 사람마다 많아야 150개라 그 사람 것만 읽어 Worker 안에서 전부 비교해요 — Vectorize 무료 한도를 쓰지 않아요. 쓰임 둘: ① 뜻이 같은 다른 표기 묶기("책읽기" = "책 읽기", 문턱 0.75) ② 이번 요청과 비슷한 지난 일 찾기("수학 위주로" → 수학 모의고사 · 수학 문제집, 문턱 0.30, 요청에서 '오늘 · 계획 · 짜 줘' 같은 군말은 빼고).
- **문턱을 고른 방법**: bge-m3 는 짧은 한국어끼리 서로 다른 일이어도 0.5 쯤 비슷하게 나와요. 일반적인 계획 이름 223개의 평균 벡터(`src/lib/plan-mean.js`)를 빼면 다른 일은 0 근처(p99 0.47), 같은 뜻은 0.6 쯤으로 벌어져요. 처음 보는 이름 102개 · 요청 14개로 잰 값이 `plan-patterns.js` 머리말에 있고, 진짜 벡터 20개(`scripts/plan-vecs.fixture.json`)로 단위 검사가 지켜요.
- **화면**: 계획 AI 첫 화면(오늘 탭)에 '내 패턴 · 지난 N일'(펼치면 AI 에게 준 사실 그대로)과 오늘 초안 카드가 떠요(`GET /api/plans/patterns?day=&time=`). 답마다 같은 칩이 붙고, 카드 머리에 합계와 평소 끝내는 양이 나와요.
- **목표 → 초안 (2026-12-04)**: 열린 이번 주 · 이번 달 목표마다 관련된 내 일을 찾아요(목표 글 벡터와 0.40 넘게 가까운 이름 + 이름이 목표 글에 통째로 들어 있는 것). 이번 주 목표는 이번 주에, 이번 달 목표는 최근 7일에 관련된 일을 한 번도 끝내지 않았고 앞으로 잡아 둔 것도 없으면, 잘 끝내는 시간대에 넣어요(하루 초안엔 가장 급한 하나, 주간 초안엔 하루 하나씩). 근거: "이번 주 목표 「…」 · 아직 0번".
- **실제 시간으로 길이 보정**: 계획마다 타이머 집중(`logs` kind focus · plan_id)을 더해서, 3번 넘게 잰 일은 실제 집중의 중앙값이 계획과 20% 넘게 다르면 초안 길이를 실제에 맞춰요(10분 단위 · 15분 ~ 계획의 두 배). 근거 끝에 "실제론 1시간".
- **주간 초안**: "이번 주 계획 짜 줘"(오늘 ~ 일요일) · "다음 주 계획 짜 줘"(다음 월 ~ 일)는 날마다 그 요일 습관으로 초안을 만들어 AI 없이 바로 답해요(`plan.days`). 밀린 일은 첫날만, 목표는 하루 하나씩. 조건을 말하면 AI 가 요일별 초안을 고쳐서 `{"days":[…]}` 로 답하고, 주 계획 탭에서는 이번 주(‘다음 주’라고 하면 다음 주) 날짜만 받아요. 계획 AI '이번 주' 탭 첫 화면에 요일별 카드가 떠 있고, 넣으면 날마다 그날 하루 계획으로 들어가요.
- **검사**: `node --test scripts/plan-patterns.test.mjs`(계산 · 문턱) · smoke `plan-patterns` · e2e `planner`.

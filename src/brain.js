// AI 두뇌: 내 노트를 옵시디언처럼 정리하고(주제·#태그·[[링크]]·목차 노트), 새 개념 노트를 만들어요.
// AI가 쓰는 부분은 노트 끝의 표시된 구역에만 들어가고, 다시 돌리면 그 구역만 바뀌어요.
import { aiJson } from "./ai.js";
import { noteVectors } from "./rag.js";
import { runAgent, WRITE_TOOLS, runAgentTool, toolSummary, autoResearch, toolSession, NO_DELETE } from "./agent.js";
import { cleanImages, withImages } from "./vision.js";
import { kstToday } from "./lib/day.js";
import { planPatterns } from "./patterns.js";
import { addDays, dowOf, DOW_KO, isPlainAsk } from "./lib/plan-patterns.js";

const PRIO_N = { max: 1, xhigh: 2, high: 3, medium: 4, low: 5 }; // 저장값 → AI 에게 보여 주는 1~5순위
const AI_START = "<!-- ai:start -->", AI_END = "<!-- ai:end -->", MOC_MARK = "<!-- ai:moc -->";
const AI_BLOCK_RE = /\n*<!-- ai:start -->[\s\S]*?<!-- ai:end -->\n*/g;
const MOC_PREFIX = "MOC · ";
const MAX_ORGANIZE = 80;          // 한 번에 정리하는 노트 수
const PROMPT_BUDGET = 28_000;     // AI에게 보내는 본문 글자 수
const EMBED_CHARS = 800;          // 벡터가 없는 노트는 제목 + 앞부분만 임베딩
// bge-m3: 상관없는 한국어 노트끼리 0.35~0.47 쯤 (rag.js minCos 0.47 · onto.js 이웃 0.5 와 같은 눈금) → 0.5부터 후보로
const SIM_MIN = 0.5;
const SIM_TOP = 3;

const stripAi = (text) => text.replace(AI_BLOCK_RE, "").replace(/\s+$/, "");
const cleanTitle = (s) => String(s || "").replace(/[\[\]|#\n]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
const cleanTopic = (s) => cleanTitle(s).slice(0, 16);
const cleanTag = (s) => String(s || "").replace(/^#/, "").trim().replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_\-/]/gu, "").slice(0, 30);
const isMoc = (n) => n.body.startsWith(MOC_MARK);

// ---------- 비슷한 노트 찾기 (Workers AI bge-m3 — rag.js noteVectors) ----------
// 노트 글은 Cohere 같은 바깥 회사로 보내지 않아요 (2026-10-25). 저장된 Vectorize 벡터를 다시 쓰고, 없는 노트만 bge-m3 로.
// 실패하면 null → 그냥 예전처럼 AI 혼자 링크를 골라요
async function embedNotes(env, userId, notes) {
  if (notes.length < 2) return null;
  try {
    const vecs = await noteVectors(env, userId, notes, { text: (n) => `${n.title}\n${stripAi(n.body).slice(0, EMBED_CHARS)}` });
    return vecs.some(Boolean) ? vecs : null;
  } catch (e) { console.log("brain embed", String(e?.message || e)); return null; }
}

// 노트 id → 가장 비슷한 노트 제목 최대 3개
function similarMap(notes, vecs, targets) {
  const map = new Map();
  if (!vecs) return map;
  const idx = new Map(notes.map((n, i) => [n.id, i]));
  for (const t of targets) {
    const a = vecs[idx.get(t.id)];
    if (!a) continue;
    const scored = [];
    notes.forEach((n, j) => {
      if (n.id === t.id) return;
      const b = vecs[j];
      if (!b) return;
      let s = 0;
      for (let k = 0; k < a.length; k++) s += a[k] * b[k];
      if (s >= SIM_MIN) scored.push([s, n.title]);
    });
    scored.sort((x, y) => y[0] - x[0]);
    if (scored.length) map.set(t.id, scored.slice(0, SIM_TOP).map((x) => x[1]));
  }
  return map;
}

const SYSTEM = [
  "너는 옵시디언 볼트를 정리하는 사서야. 사용자의 공부 노트를 읽고 주제를 나누고, 태그를 달고, 서로 관련된 노트를 연결해.",
  "항상 한국어. 주제 이름은 짧은 명사(12자 이내). 태그는 공백 없는 짧은 단어(영문 소문자나 한글).",
  "링크는 반드시 주어진 노트 제목 목록에 있는 제목을 글자 그대로 써. 없는 제목을 지어내지 마.",
].join("\n");

export function registerBrain(on, { json, body, fail, uid, now, indexStmts, MAX_NOTE }) {
  const ask = async (env, system, prompt, prefer = null) => {
    try { return await aiJson(env, system, prompt, prefer, { private: true }); } // 노트 제목 · 본문이 들어가요 → Groq 만
    catch (e) { fail(e.status || 502, e.message || "AI 답을 받지 못했어요."); }
  };

  // 노트 끝 AI 구역을 새로 써요
  function aiBlock(topic, tags, links) {
    const lines = ["---", `**AI 정리** · 주제 [[${MOC_PREFIX}${topic}]]`];
    if (tags.length) lines.push(`태그 ${tags.map((t) => "#" + t).join(" ")}`);
    if (links.length) lines.push(`관련 ${links.map((l) => `[[${l}]]`).join(" · ")}`);
    return `${AI_START}\n${lines.join("\n")}\n${AI_END}`;
  }
  const withAi = (text, block) => `${stripAi(text)}\n\n${block}`.replace(/^\n+/, "");

  // 본문 + 주제 + 링크/태그 색인을 한 묶음으로 (쓰기를 한 번에 해야 DB가 덜 막혀요)
  const bodyStmts = (env, id, text, topic, touch) => [
    touch ? env.DB.prepare("UPDATE notes SET body = ?, topic = ?, updated_at = ? WHERE id = ?").bind(text, topic, now(), id)
      : env.DB.prepare("UPDATE notes SET body = ?, topic = ? WHERE id = ?").bind(text, topic, id),
    ...indexStmts(env, id, text),
  ];

  // 주제마다 목차(MOC) 노트: 그 주제 노트 목록 + 요약. 사용자가 고쳐 쓴 목차(표시가 사라진 것)는 건드리지 않아요.
  async function rebuildMoc(env, user, topic) {
    const [{ results: list }, t, existing] = await Promise.all([
      env.DB.prepare("SELECT title FROM notes WHERE user_id = ? AND topic = ? COLLATE NOCASE AND body NOT LIKE ? ORDER BY title").bind(user.id, topic, MOC_MARK + "%").all(),
      env.DB.prepare("SELECT summary FROM topics WHERE user_id = ? AND name = ?").bind(user.id, topic).first(),
      env.DB.prepare("SELECT id, body FROM notes WHERE user_id = ? AND title = ? COLLATE NOCASE").bind(user.id, MOC_PREFIX + topic).first(),
    ]);
    if (existing && !isMoc(existing)) return existing.id;
    if (!list.length) {
      if (existing) await env.DB.prepare("DELETE FROM notes WHERE id = ?").bind(existing.id).run();
      return null;
    }
    const text = [MOC_MARK, `# ${topic}`, t?.summary || "", "", "## 노트", ...list.map((n) => `- [[${n.title}]]`), "", "#moc"].join("\n");
    const id = existing?.id || uid();
    await env.DB.batch([
      existing ? env.DB.prepare("UPDATE notes SET body = ?, topic = ?, updated_at = ? WHERE id = ?").bind(text, topic, now(), id)
        : env.DB.prepare("INSERT INTO notes (id, user_id, title, body, shared, topic, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?)").bind(id, user.id, MOC_PREFIX + topic, text, topic, now(), now()),
      ...indexStmts(env, id, text),
    ]);
    return id;
  }

  // keep = 이미 있는 주제의 요약은 그대로 (생성할 땐 기존 주제에 노트만 보태니까)
  async function saveTopics(env, user, topics, keep = false) {
    const stmts = topics.filter((t) => t.name).map((t) =>
      env.DB.prepare(`INSERT INTO topics (user_id, name, summary, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, name) DO ${keep ? "UPDATE SET updated_at = excluded.updated_at" : "UPDATE SET summary = excluded.summary, updated_at = excluded.updated_at"}`)
        .bind(user.id, t.name, String(t.summary || "").slice(0, 300), now()));
    if (stmts.length) await env.DB.batch(stmts);
  }

  const knownTopics = async (env, user) => (await env.DB.prepare("SELECT name FROM topics WHERE user_id = ? ORDER BY updated_at DESC LIMIT 30").bind(user.id).all()).results.map((t) => t.name);

  // ---------- 편집기 안 AI: 이 노트를 보면서 바로 묻기 (답은 마크다운, 노트에 끼워 넣기 좋게 짧게) ----------
  on("POST", "/ai/ask", async ({ req, env, user }) => {
    const b = await body(req);
    const images = cleanImages(b.images, fail);
    const question = String(b.question || "").trim().slice(0, 2000) || (images.length ? "이 이미지 내용을 노트에 넣기 좋게 정리해 줘." : "");
    if (!question) fail(400, "무엇을 물어볼지 적어 주세요.");
    let note = null;
    if (typeof b.note_id === "string" && b.note_id) note = await env.DB.prepare("SELECT title, body FROM notes WHERE id = ? AND user_id = ?").bind(b.note_id, user.id).first();
    const context = typeof b.context === "string" ? b.context.slice(0, 12000) : (note?.body || "").slice(0, 12000);
    const system = [
      "너는 세 명이 같이 쓰는 공부 노트 앱 안의 AI야. 사용자가 노트를 쓰다가 바로 물어봐. 답은 그 노트에 그대로 끼워 넣을 수 있게 마크다운으로, 군더더기 없이 써.",
      "규칙: 한국어. 제목 없이 본문만. 필요하면 짧은 목록·굵게. 코드가 필요하면 코드 블록. 길어야 300단어. 노트에 이미 있는 내용은 반복하지 말고 이어서 써.",
      note ? `지금 보는 노트 제목: ${note.title}` : "",
      context ? `노트 내용:\n${context}` : "",
    ].filter(Boolean).join("\n\n");
    try {
      const prefer = typeof b.model === "string" && b.model ? b.model : user.ai_model || null;
      // 늘 에이전트로: 필요하면 스스로 웹 검색 · 페이지 읽기 · 내 노트 찾기 (웹 토글이 켜져 있으면 먼저 한 번 검색하고 시작)
      const vis = await withImages(env, question, images);
      const r = await runAgent(env, user, { system, messages: [{ role: "user", content: vis.text }], tools: ["web_search", "read_page", "search_notes", "read_note"], prefer, maxSteps: 4, preSearch: b.web === true ? true : "auto", private: true });
      return json({ text: r.text, model: r.model, steps: [vis.step, ...r.steps].filter(Boolean) });
    } catch (e) { fail(e.status || 502, e.message || "AI 답을 받지 못했어요."); }
  });

  // ---------- 정리: 노트 하나 또는 내 노트 전부 ----------
  on("POST", "/ai/organize", async ({ req, env, user }) => {
    const b = await body(req);
    const { results: all } = await env.DB.prepare("SELECT id, title, body, topic FROM notes WHERE user_id = ? ORDER BY updated_at DESC LIMIT ?").bind(user.id, MAX_ORGANIZE * 2).all();
    const notes = all.filter((n) => !isMoc(n) && !n.title.startsWith(MOC_PREFIX));
    if (!notes.length) fail(400, "정리할 노트가 없어요. 노트를 먼저 써 주세요.");
    const one = b.note_id ? notes.find((n) => n.id === b.note_id) : null;
    if (b.note_id && !one) fail(404, "정리할 노트를 찾을 수 없어요.");
    const targets = one ? [one] : notes.slice(0, MAX_ORGANIZE);
    const titles = notes.map((n) => n.title);
    const [prev, vecs] = await Promise.all([knownTopics(env, user), embedNotes(env, user.id, notes)]);
    const similar = similarMap(notes, vecs, targets);

    const per = Math.max(200, Math.floor(PROMPT_BUDGET / targets.length));
    const prompt = [
      `## 볼트의 모든 노트 제목\n${titles.join("\n")}`,
      prev.length ? `## 이미 있는 주제 (가능하면 그대로 써)\n${prev.join(", ")}` : "",
      `## 정리할 노트 ${targets.length}개`,
      ...targets.map((n) => `### ${n.title}\n${similar.has(n.id) ? `(비슷한 노트 후보: ${similar.get(n.id).join(", ")})\n` : ""}${stripAi(n.body).slice(0, per) || "(빈 노트)"}`),
      "",
      "다음 JSON으로 답해:",
      `{"topics":[{"name":"주제","summary":"이 주제 노트들이 다루는 내용 한두 문장"}],"notes":[{"title":"정리할 노트 제목 그대로","topic":"topics 중 하나","tags":["태그1","태그2"],"links":["관련 노트 제목"]}]}`,
      `규칙: topics는 ${one ? "1개" : "2~8개"}, 정리할 노트마다 notes 항목 하나, tags 1~4개, links 0~5개(자기 자신 제외, 정말 관련 있을 때만).${similar.size ? " '비슷한 노트 후보'는 내용이 비슷하다고 계산된 노트야. 링크를 고를 때 먼저 살펴보되, 실제로 관련 있을 때만 넣어." : ""}`,
    ].filter(Boolean).join("\n\n");

    const { data, used } = await ask(env, SYSTEM, prompt, typeof b.model === "string" && b.model ? b.model : user.ai_model || null);
    const byTitle = new Map(notes.map((n) => [n.title.toLowerCase(), n]));
    const topics = (Array.isArray(data.topics) ? data.topics : []).map((t) => ({ name: cleanTopic(t?.name), summary: t?.summary })).filter((t) => t.name);
    const topicSet = new Map(topics.map((t) => [t.name.toLowerCase(), t.name]));
    await saveTopics(env, user, topics);

    const touched = new Set(), writes = [];
    let updated = 0;
    for (const item of Array.isArray(data.notes) ? data.notes : []) {
      const n = byTitle.get(String(item?.title || "").trim().toLowerCase());
      if (!n || !targets.includes(n)) continue;
      const topic = topicSet.get(cleanTopic(item.topic).toLowerCase()) || cleanTopic(item.topic) || topics[0]?.name || "기타";
      const tags = [...new Set((item.tags || []).map(cleanTag).filter(Boolean))].slice(0, 4);
      const links = [...new Set((item.links || []).map((l) => byTitle.get(String(l).trim().toLowerCase())?.title).filter((l) => l && l !== n.title))].slice(0, 5);
      const text = withAi(n.body, aiBlock(topic, tags, links));
      if (text.length > MAX_NOTE) continue;
      writes.push(...bodyStmts(env, n.id, text, topic, false));
      if (n.topic && n.topic !== topic) touched.add(n.topic);
      touched.add(topic);
      updated++;
    }
    if (!updated) fail(502, "AI가 정리 결과를 제대로 주지 않았어요. 다시 시도해 주세요.");
    await env.DB.batch(writes);

    // 전체 정리면 더 이상 안 쓰는 AI 목차는 지워요
    if (!one) {
      const live = new Set([...touched].map((t) => (MOC_PREFIX + t).toLowerCase()));
      const stale = all.filter((n) => isMoc(n) && !live.has(n.title.toLowerCase()));
      if (stale.length) await env.DB.batch(stale.map((n) => env.DB.prepare("DELETE FROM notes WHERE id = ?").bind(n.id)));
    }
    for (const t of touched) await rebuildMoc(env, user, t);
    return json({ updated, topics: [...touched], model: used, similar: similar.size });
  });

  // ---------- 생성: 주제 / 채팅 / 노트 → 서로 링크된 개념 노트 여러 개 + 목차 ----------
  on("POST", "/ai/generate", async ({ req, env, user }) => {
    const b = await body(req);
    let source = "", ask_for = "";
    let userTopic = "";
    const images = cleanImages(b.images, fail);
    const gsteps = [];
    if (b.chat_id) {
      const chat = await env.DB.prepare("SELECT id, title FROM chats WHERE id = ? AND user_id = ?").bind(b.chat_id, user.id).first();
      if (!chat) fail(404, "대화를 찾을 수 없어요.");
      const { results } = await env.DB.prepare("SELECT role, content FROM chat_messages WHERE chat_id = ? ORDER BY created_at, rowid").bind(chat.id).all();
      source = results.map((m) => `${m.role === "user" ? "질문" : "답"}: ${m.content}`).join("\n\n").slice(-PROMPT_BUDGET);
      if (!source.trim()) fail(400, "정리할 대화 내용이 없어요.");
      ask_for = `아래 AI 튜터와의 대화("${chat.title}")에서 배운 내용을 개념 노트로 정리해.`;
    } else if (b.note_id) {
      const n = await env.DB.prepare("SELECT title, body FROM notes WHERE id = ? AND user_id = ?").bind(b.note_id, user.id).first();
      if (!n) fail(404, "노트를 찾을 수 없어요.");
      source = `### ${n.title}\n${stripAi(n.body)}`.slice(0, PROMPT_BUDGET);
      ask_for = `아래 노트("${n.title}")의 내용을 개념 하나당 노트 하나로 쪼개서 정리해. 원래 노트 제목은 쓰지 마.`;
    } else {
      const topic = String(b.topic || "").trim().slice(0, 500);
      if (!topic && !images.length) fail(400, "무엇에 대한 노트를 만들지 적어 주세요.");
      // 사진(교재 · 필기 · 화면 캡처)만 붙이면 그 내용으로, 주제와 같이 붙이면 둘 다 보고 만들어요
      userTopic = topic && !/^https?:\/\//.test(topic) ? topic.replace(/https?:\/\/\S+/g, "").trim().slice(0, 40) : "";
      ask_for = topic ? `"${topic}"에 대해 공부용 개념 노트를 만들어.${userTopic ? ` topic 은 "${userTopic}" 그대로 써.` : ""}` : "첨부한 이미지의 내용을 공부용 개념 노트로 정리해.";
      // 링크가 있으면 읽고, 웹 토글이 켜졌거나 조사가 필요한 말이면 검색해서 최신 내용을 보태요 (출처는 body 끝에)
      const [vis, pre] = await Promise.all([
        withImages(env, topic, images).catch((e) => fail(e.status || 503, e.message)),
        topic ? autoResearch(topic, b.web === true ? true : "auto") : { note: "", steps: [] },
      ]);
      if (vis.step) gsteps.push(vis.step);
      gsteps.push(...pre.steps);
      source = [vis.note, pre.note ? pre.note.replace(/위 자료를 근거로[\s\S]*$/, "웹 자료는 참고만 하고, 쓴 출처는 body 끝에 '출처:' 로 적어.") : ""].filter(Boolean).join("\n\n");
    }

    const { results: mine } = await env.DB.prepare("SELECT id, title, body FROM notes WHERE user_id = ? ORDER BY updated_at DESC LIMIT 200").bind(user.id).all();
    const titles = mine.filter((n) => !isMoc(n)).map((n) => n.title);
    const prev = await knownTopics(env, user);
    const prompt = [
      ask_for,
      source ? `## 원본\n${source}` : "",
      titles.length ? `## 이미 있는 내 노트 제목 (관련 있으면 [[제목]]으로 연결)\n${titles.slice(0, 150).join("\n")}` : "",
      prev.length ? `## 이미 있는 주제 (맞으면 그대로 써)\n${prev.join(", ")}` : "",
      "다음 JSON으로 답해:",
      `{"topic":"주제","summary":"한두 문장","notes":[{"title":"개념 이름","body":"마크다운 본문","tags":["태그"]}]}`,
      "규칙: notes는 3~7개. 제목은 짧은 개념 이름(40자 이내, [ ] | # 금지). body는 200~900자 마크다운: 핵심 정의 → 예시 → 헷갈리는 점. body 안에서 다른 새 노트나 이미 있는 노트를 [[제목]]으로 자연스럽게 연결해. 사실이 아닌 내용을 지어내지 마.",
    ].filter(Boolean).join("\n\n");

    const { data, used } = await ask(env, SYSTEM, prompt, typeof b.model === "string" && b.model ? b.model : user.ai_model || null);
    // 사용자가 적은 주제가 있으면 그래프 그룹 이름도 그걸로 (AI 가 바꿔 부르지 않게)
    const topic = (userTopic && !prev.some((t) => t.toLowerCase() === cleanTopic(data.topic).toLowerCase()) ? cleanTopic(userTopic) : cleanTopic(data.topic)) || cleanTopic(userTopic) || prev[0] || "새 주제";
    await saveTopics(env, user, [{ name: topic, summary: data.summary }], prev.some((t) => t.toLowerCase() === topic.toLowerCase()));
    const byTitle = new Map(mine.map((n) => [n.title.toLowerCase(), n]));
    const gen = (Array.isArray(data.notes) ? data.notes : []).map((n) => ({ title: cleanTitle(n?.title), body: String(n?.body || "").slice(0, 20_000), tags: [...new Set((n?.tags || []).map(cleanTag).filter(Boolean))].slice(0, 4) }))
      .filter((n) => n.title && n.body.trim() && !n.title.startsWith(MOC_PREFIX.trim()));
    if (!gen.length) fail(502, "AI가 노트를 만들지 못했어요. 다시 시도해 주세요.");
    const genTitles = gen.map((n) => n.title);

    const out = [], writes = [];
    for (const g of gen) {
      const links = genTitles.filter((t) => t !== g.title).slice(0, 5);
      const block = aiBlock(topic, g.tags, links);
      const old = byTitle.get(g.title.toLowerCase());
      if (old) {
        const text = withAi(`${stripAi(old.body)}\n\n## AI 보충\n${g.body}`, block);
        if (text.length > MAX_NOTE) continue;
        writes.push(...bodyStmts(env, old.id, text, topic, true));
        out.push({ id: old.id, title: old.title, created: false });
      } else {
        const id = uid(), text = withAi(g.body, block);
        writes.push(env.DB.prepare("INSERT INTO notes (id, user_id, title, body, shared, topic, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?)")
          .bind(id, user.id, g.title, text, topic, now(), now()), ...indexStmts(env, id, text));
        byTitle.set(g.title.toLowerCase(), { id, title: g.title, body: text });
        out.push({ id, title: g.title, created: true });
      }
    }
    if (writes.length) await env.DB.batch(writes);
    const moc_id = await rebuildMoc(env, user, topic);
    return json({ topic, notes: out, moc_id, model: used, steps: gsteps }, 201);
  });

  // ---------- AI 페이지: 사용 목적을 적으면 Notion 풍 페이지를 만들고, 대화로 계속 고쳐요 ----------
  // body: { purpose, hub?: true, model? } → 새 페이지 | { note_id, instruction, model? } → 그 페이지 본문을 고쳐 써요
  const PAGE_SYSTEM = [
    "너는 Notion 페이지를 설계하는 편집자야. 사용자가 적은 '사용 목적'에 맞는 페이지를 한국어 마크다운으로 만들어.",
    "제목은 따로 저장되니 본문에 # 제목 줄을 쓰지 마. 본문은 한 줄 요약(> 인용)으로 시작하고, ## 섹션 3~6개, 섹션마다 짧은 문단 또는 목록. 표(| 머리 | 머리 |)는 비교·일정에만. 할 일은 - [ ] 체크박스.",
    "실제로 쓸 수 있게 빈 칸·자리표시자(예: `____`)를 두고, 지어낸 사실을 넣지 마. 이모지는 섹션 제목 앞에 하나까지만.",
    "다른 노트로 가는 링크는 [[제목]] 형식. 주어진 '이미 있는 노트 제목'만 링크해. 앱 화면(#/english 같은 주소)은 마크다운 링크 대신 '영어 페이지(#/english)' 처럼 글자로만 적어.",
  ].join("\n");
  async function studyFacts(env, user) {
    const [en, pp] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) AS days, COALESCE(SUM(minutes), 0) AS mins, COALESCE(SUM(newwords), 0) AS words FROM english_days WHERE user_id = ? AND minutes > 0").bind(user.id).first().catch(() => null),
      env.DB.prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT paper) AS papers FROM paper_checks WHERE user_id = ?").bind(user.id).first().catch(() => null),
    ]);
    return [
      en ? `영어: 공부한 날 ${en.days}일 · 총 ${Math.round(en.mins / 60)}시간 · 새 단어 ${en.words}개 (앱의 영어 페이지 #/english)` : "",
      pp ? `논문: 체크 ${pp.n}개 · 손댄 논문 ${pp.papers}편 / 16편 (앱의 논문 페이지 #/papers, 쉽게 읽기 #/papers/easy)` : "",
    ].filter(Boolean).join("\n");
  }
  on("POST", "/ai/page", async ({ req, env, user }) => {
    const b = await body(req);
    const model = typeof b.model === "string" && b.model ? b.model : user.ai_model || null;
    const { results: mine } = await env.DB.prepare("SELECT id, title FROM notes WHERE user_id = ? ORDER BY updated_at DESC LIMIT 150").bind(user.id).all();
    const titles = mine.map((n) => n.title);
    if (b.note_id) { // 고쳐 쓰기
      const n = await env.DB.prepare("SELECT id, title, body FROM notes WHERE id = ? AND user_id = ?").bind(b.note_id, user.id).first();
      if (!n) fail(404, "페이지를 찾을 수 없어요.");
      const instruction = String(b.instruction || "").trim().slice(0, 1000);
      if (!instruction) fail(400, "어떻게 고칠지 적어 주세요.");
      const prompt = [
        `아래 페이지("${n.title}")를 사용자의 요청대로 고쳐 써. 요청과 상관없는 부분은 그대로 두고, 전체 본문을 다시 돌려줘.`,
        `## 요청\n${instruction}`,
        `## 현재 본문\n${stripAi(n.body).slice(0, PROMPT_BUDGET)}`,
        titles.length ? `## 이미 있는 내 노트 제목\n${titles.join("\n")}` : "",
        `다음 JSON으로만 답해: {"title":"제목(바꿀 필요 없으면 그대로)","body":"마크다운 전체 본문","reply":"무엇을 어떻게 바꿨는지 한두 문장"}`,
      ].filter(Boolean).join("\n\n");
      const { data, used } = await ask(env, PAGE_SYSTEM, prompt, model);
      const text = String(data?.body || "").slice(0, MAX_NOTE), title = cleanTitle(data?.title) || n.title;
      if (!text.trim()) fail(502, "AI가 본문을 돌려주지 않았어요. 다시 시도해 주세요.");
      const keep = (n.body.match(AI_BLOCK_RE) || [""])[0];
      const full = keep ? `${text.trim()}\n\n${keep}` : text.trim();
      await env.DB.batch([env.DB.prepare("UPDATE notes SET title = ?, body = ?, updated_at = ? WHERE id = ?").bind(title, full, now(), n.id), ...indexStmts(env, n.id, full)]);
      return json({ note: { id: n.id, title }, reply: String(data?.reply || "고쳤어요."), model: used });
    }
    const purpose = String(b.purpose || "").trim().slice(0, 1000);
    if (!purpose) fail(400, "이 페이지를 어디에 쓸지 적어 주세요.");
    const facts = b.hub ? await studyFacts(env, user) : "";
    const prompt = [
      `사용 목적: ${purpose}`,
      b.hub ? `이 페이지는 '영어 공부'와 '논문 공부'를 한 곳에서 보는 허브야. 두 공부의 목표 · 이번 주 할 일 · 진행 현황 · 복습 · 메모 섹션을 두고, 현황 섹션에는 아래 수치를 표로 넣어. 영어 페이지(#/english) · 논문 페이지(#/papers) · 쉽게 읽기(#/papers/easy) 로 가는 길을 글자로 적어 두고, 관련 노트가 있으면 [[제목]]으로 연결해.\n## 지금 수치\n${facts}` : "",
      titles.length ? `## 이미 있는 내 노트 제목 (관련 있으면 [[제목]])\n${titles.join("\n")}` : "",
      `다음 JSON으로만 답해: {"title":"페이지 제목(30자 이내)","body":"마크다운 전체 본문(600~2500자)"}`,
    ].filter(Boolean).join("\n\n");
    const { data, used } = await ask(env, PAGE_SYSTEM, prompt, model);
    let title = cleanTitle(data?.title) || purpose.slice(0, 30); const text = String(data?.body || "").slice(0, MAX_NOTE);
    if (!text.trim()) fail(502, "AI가 페이지를 만들지 못했어요. 다시 시도해 주세요.");
    const taken = new Set(titles.map((t) => t.toLowerCase())); let k = 2, base = title;
    while (taken.has(title.toLowerCase())) title = `${base} ${k++}`;
    const id = uid();
    await env.DB.batch([env.DB.prepare("INSERT INTO notes (id, user_id, title, body, shared, topic, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?)").bind(id, user.id, title, text.trim(), b.hub ? "공부 허브" : "페이지", now(), now()), ...indexStmts(env, id, text)]);
    return json({ note: { id, title }, model: used }, 201);
  });

  // ---------- AI 비서: "9시 반에 영어 수업 등록해 줘" 같은 말을 계획으로 바로 ----------
  // body: { text, day(보고 있는 날), today, time, model?, web?, history?:[{role,content}] } → { text, model, steps, changed }
  on("POST", "/ai/command", async ({ req, env, user }) => {
    const b = await body(req);
    const images = cleanImages(b.images, fail);
    const text = String(b.text || "").trim().slice(0, 2000) || (images.length ? "이 이미지에 있는 일정·할 일을 넣어 줘." : "");
    if (!text) fail(400, "무엇을 할지 적어 주세요.");
    const isDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
    const today = isDate(b.today) ? b.today : kstToday();
    const day = isDate(b.day) ? b.day : today;
    const time = typeof b.time === "string" && /^\d{2}:\d{2}$/.test(b.time) ? b.time : "";
    const dow = (d) => "일월화수목금토"[new Date(d + "T00:00:00Z").getUTCDay()];
    const history = (Array.isArray(b.history) ? b.history : []).filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-8).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
    const system = [
      `너는 공부 앱 안의 비서야. 사용자는 ${user.display_name}. 말한 일을 도구로 **직접 실행**하고, 한국어로 한두 문장만 답해.`,
      `오늘: ${today}(${dow(today)}) ${time ? "지금 " + time : ""}. 사용자가 보고 있는 날: ${day}(${dow(day)}).`,
      "날짜 규칙: 날짜를 말하지 않으면 '보고 있는 날'. '내일'·'모레'·'다음 주 월요일' 은 오늘 기준으로 계산해서 YYYY-MM-DD 로.",
      "시간 규칙: 24시간 HH:MM 으로. '9시 반' 처럼 오전/오후가 없으면 — 그 날이 오늘이면 지금 시각 이후로 가장 가까운 쪽(지금 08:10 이면 09:30, 지금 13:00 이면 21:30). 다른 날이면 7~11시는 오전, 12시와 1~6시는 오후. 걸리는 시간을 말하지 않으면 60분.",
      `고치기·끝냄 표시는 먼저 day_plans 로 id 를 찾고 update_plan. 여러 개를 말하면 도구를 여러 번 써. 지우기는 하지 마 — 지워 달라고 하면 reply 에 "${NO_DELETE}" 라고만 써.`,
      "실행이 끝나면 무엇을 했는지 짧게 알려 줘 (예: '9월 29일 21:30~22:30 영어 수업을 넣었어요.'). 정말 모호할 때만 되물어.",
    ].join("\n");
    // 보고 있는 날 · 오늘 · 내일 계획을 id 와 함께 미리 보여 주고, AI 는 JSON 으로 "할 일 목록"만 내요 → 서버가 직접 실행 (말만 하고 안 하는 일이 없게)
    const addD = (d, n) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
    const dates = [...new Set([day, today, addD(today, 1)])];
    // "…짜 줘 / 추천해 줘" 는 여러 개를 바로 넣어요 (3~6개, 짧고 구체적으로)
    const lists = await Promise.all(dates.map((d) => runAgentTool(env, user, "day_plans", { date: d })));
    // 목표 페이지(주 · 월 · 년)에서 부르면 그 기간 목표도 id 와 함께 보여 주고, 기본은 그 기간 목표로 넣어요
    const pageScope = ["week", "month", "year"].includes(b.scope) ? b.scope : null;
    const pagePeriod = pageScope && typeof b.period === "string" && /^[WMY]:[\d\-W]+$/.test(b.period) ? b.period : null;
    const scopeKo = { week: "이번 주", month: "이번 달", year: "올해" }[pageScope] || "";
    let goals = [];
    if (pagePeriod) goals = (await env.DB.prepare("SELECT id, text, done, priority FROM plans WHERE user_id = ? AND period = ? ORDER BY sort").bind(user.id, pagePeriod).all()).results;
    // 사진(시간표 · 공지 · 시험 범위 캡처)은 글로 옮겨 붙이고, 링크는 읽고, 조사가 필요한 말이면 먼저 검색해 둬요
    let vis, pre;
    // read_page 가 열 수 있는 주소: 사용자가 이번 말 · 앞선 대화에 적은 주소 + 이번 web_search 결과 (agent.js toolSession)
    const session = toolSession(text, ...history.filter((m) => m.role === "user").map((m) => m.content));
    try { [vis, pre] = await Promise.all([withImages(env, text, images), autoResearch(text, b.web === true ? true : "auto", session)]); }
    catch (e) { fail(e.status || 503, e.message || "이미지를 읽지 못했어요."); }
    const steps = [vis.step, ...pre.steps].filter(Boolean).map((x) => ({ ...x, ok: true }));
    let found = [vis.note, pre.note ? pre.note.replace(/위 자료를 근거로[\s\S]*$/, "") : ""].filter(Boolean).join("\n\n");
    const makePrompt = () => [
      history.length ? "## 앞선 대화\n" + history.map((m) => `${m.role === "user" ? "사용자" : "비서"}: ${m.content}`).join("\n") : "",
      pagePeriod ? `## 지금 보고 있는 페이지: ${scopeKo} 목표 (${pagePeriod}) — 날짜 없이 말한 건 기본으로 이 기간 목표로 넣어 (add_plan 에 "scope":"${pageScope}", "date":"${day}"). 시간은 넣지 마.\n` + (goals.length ? goals.map((g) => `- id=${g.id} ${g.text}${g.priority ? ` · ${PRIO_N[g.priority]}순위` : ""}${g.done ? " ✓" : ""}`).join("\n") : "(아직 목표 없음)") : "## 지금 보고 있는 페이지: 하루 (체크리스트 · 계획표)",
      "## 이미 있는 하루 계획 (id 로 고쳐)",
      ...lists.map((l) => `### ${l.date}(${dow(l.date)})\n` + (l.plans.length ? l.plans.map((p) => `- id=${p.id} ${p.start ? p.start + (p.mins ? `(${p.mins}분)` : "") + " " : "(시간 없음) "}${p.text}${p.done ? " ✓" : ""}${p.missed ? " ✗못함" : ""}`).join("\n") : "(없음)")),
      `## 사용자 말\n${text}`,
      found ? `## 찾아본 자료 (이미지 · 링크 · 웹)\n${found.slice(0, 16000)}` : "",
      "다음 JSON 하나로만 답해:",
      '{"research":[{"name":"web_search","args":{"q":"검색어"}},{"name":"read_page","args":{"url":"https://…"}},{"name":"search_notes","args":{"q":"…"}}],"actions":[{"name":"add_plan","args":{"date":"YYYY-MM-DD","text":"할 일","start":"HH:MM","mins":60,"priority":"1~5","scope":"day|week|month|year"}},{"name":"update_plan","args":{"id":"…","start":"HH:MM","mins":90,"date":"YYYY-MM-DD","text":"…","done":true,"missed":false}}],"reply":"무엇을 했는지 한 문장","question":null}',
      "규칙: 실행할 게 있으면 actions 에 넣어 (여러 개 가능, 필요한 필드만). 시각이 있는 일정은 하루 계획표(start·mins), 시각 없는 '할 일'은 체크리스트(start 를 빼) — 둘은 따로예요. 우선순위(priority)는 사용자가 말할 때만, 1~5 숫자로: 1=가장 급함('급해/최우선/1순위'), 2=중요, 3=보통, 4=나중에, 5=여유. 시각 없는 할 일에 '2시간쯤/세 시간 걸려' 처럼 걸리는 시간을 말하면 start 없이 mins 만 넣어 (예상 시간). 시각과 걸리는 시간은 1분 단위로 사용자가 말한 그대로 써 (예: 3분이면 mins:3). 모호해서 실행할 수 없을 때만 actions 를 비우고 question 에 짧게 물어. 계획과 상관없는 말이면 actions 는 비우고 reply 에 짧게 답해. '짜 줘 · 추천해 줘 · 만들어 줘' 는 묻지 말고 3~6개를 짧고 구체적으로 바로 넣어 (기존 것과 겹치지 않게). '다 끝냈어 · 체크해 줘' 는 해당 id 들에 done:true, '못 했어 · 못함으로 표시해 줘' 는 missed:true (되돌리면 missed:false). 계획을 짜려면 바깥 정보(시험 일정 · 강의 목록 · 공식 문서 · 최신 소식)가 필요한데 '찾아본 자료'에 없으면 actions 는 비우고 research 에 도구를 1~3개 넣어 — 결과를 붙여서 다시 물어볼게. 자료가 충분하면 research 는 빈 배열. 계획이 아닌 질문이면 자료를 근거로 reply 에 답하고 출처 링크를 짧게 붙여.",
    ].filter(Boolean).join("\n\n");
    let data, used;
    const READ = new Set(["web_search", "read_page", "search_notes", "read_note"]);
    // 에이전트 바퀴: AI 가 research 를 내면 그 도구를 돌려 결과를 붙이고 다시 물어요 (최대 2번)
    for (let round = 0; ; round++) {
      try { ({ data, used } = await aiJson(env, system, makePrompt(), typeof b.model === "string" && b.model ? b.model : user.ai_model || null, { private: true })); } // 계획 · 노트 → Groq 만
      catch (e) { fail(e.status || 502, e.message || "AI 답을 받지 못했어요."); }
      const want = (Array.isArray(data?.research) ? data.research : []).filter((r) => r && READ.has(r.name)).slice(0, 3);
      const acting = Array.isArray(data?.actions) && data.actions.some((a) => a && WRITE_TOOLS.has(a.name));
      if (!want.length || acting || round >= 2) break;
      const got = await Promise.all(want.map(async (r) => { const args = r.args && typeof r.args === "object" ? r.args : {}; const res = await runAgentTool(env, user, r.name, args, { session }); steps.push({ name: r.name, args, summary: toolSummary(r.name, args, res), ok: !res.error }); return `### ${r.name} ${JSON.stringify(args)}\n${JSON.stringify(res).slice(0, 6000)}`; }));
      found = [found, ...got].filter(Boolean).join("\n\n");
    }
    const done = [];
    for (const act of (Array.isArray(data?.actions) ? data.actions : []).slice(0, 12)) {
      if (!act || !WRITE_TOOLS.has(act.name)) continue;
      const r = await runAgentTool(env, user, act.name, act.args && typeof act.args === "object" ? act.args : {}, { session });
      const step = { name: act.name, args: act.args, summary: toolSummary(act.name, act.args, r), ok: !r.error };
      steps.push(step); if (!r.error) done.push(step);
    }
    const hm = (st, m) => { if (!st) return ""; if (!m) return st; const [h, mi] = st.split(":").map(Number), t = h * 60 + mi + m; return `${st}~${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
    const md = (d) => d ? `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일` : "";
    const say = done.map((s0) => {
      const a0 = s0.args || {};
      if (s0.name === "add_plan" && ["week", "month", "year"].includes(a0.scope)) return `${{ week: "이번 주", month: "이번 달", year: "올해" }[a0.scope]} 목표 ‘${a0.text}’ 넣었어요.`;
      if (s0.name === "add_plan") return `${md(a0.date)} ${hm(a0.start, a0.start ? a0.mins || 60 : 0)} ‘${a0.text}’ 넣었어요.`.replace(/\s+/g, " ").trim();
      return `‘${s0.summary}’ 로 고쳤어요.`;
    });
    const fails = steps.filter((x) => !x.ok).map((x) => x.summary);
    const wrote = steps.some((x) => WRITE_TOOLS.has(x.name));
    const reply = [say.join(" "), fails.length ? `못 한 것: ${fails.join(", ")}` : "", !wrote ? (data?.question || data?.reply || "무엇을 할지 조금 더 알려 주세요.") : ""].filter(Boolean).join(" ");
    return json({ text: reply, model: used, steps, changed: done.length > 0, question: !wrote && data?.question ? data.question : null });
  });
  // ---------- 계획 AI: 대화로 계획을 짜고, 마지막에 ```plan JSON 으로 넣을 항목을 제안해요 ----------
  // body: { messages:[{role,content}], model?, web?, scope: 'day'|'week'|'month', periods:{day,week,month,year}, day, time }
  // 2026-12-04: 지난 기록에서 뽑은 내 패턴(patterns.js — 자주 하는 일 · 요일 습관 · 시간대별 완료율 · 밀리는 일 · 이번 요청과 비슷한 지난 일)을 근거로 짜요.
  //   서버가 패턴으로 오늘 · 내일 초안을 직접 만들어 주고, AI 는 그걸 요청에 맞게 고쳐요 (작은 모델로 내려가도 내 습관대로 나오게).
  //   조건 없는 첫 요청('평소대로 오늘/내일 계획 짜 줘')은 AI 를 부르지 않고 그 초안을 그대로 답해요 (model: "내 패턴") — 바로 나오고 Groq 한도를 안 써요.
  //   답: plan.items[].why (그 항목의 근거 — AI 가 아니라 기록에서 찾아 붙여요) · plan.day (오늘이 아닌 날 계획일 때) · basis { days, lines, usual } (화면에서 펼쳐 봐요 · usual = 평소 하루에 끝내는 양)
  on("POST", "/ai/plan", async ({ req, env, user }) => {
    const b = await body(req);
    const msgs = (Array.isArray(b.messages) ? b.messages : []).filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim()).slice(-16).map((m) => ({ role: m.role, content: m.content.slice(0, 6000) }));
    if (!msgs.length || msgs[msgs.length - 1].role !== "user") fail(400, "무엇을 계획할지 적어 주세요.");
    const images = cleanImages(b.images, fail);
    const scope = ["day", "week", "month"].includes(b.scope) ? b.scope : "week";
    const day = typeof b.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.day) ? b.day : kstToday(), time = typeof b.time === "string" && /^\d{2}:\d{2}$/.test(b.time) ? b.time : "";
    const tomorrowKey = "D:" + addDays(day, 1);
    const periods = b.periods && typeof b.periods === "object" ? Object.values(b.periods).filter((x) => typeof x === "string" && /^[DWMY]:[\d\-W]+$/.test(x)) : [];
    const seen = scope === "day" && periods.length ? [...new Set([...periods, tomorrowKey])] : periods; // 하루 계획은 내일 것도 같이 봐요 ('내일 계획 짜 줘')
    const { results: plans } = seen.length ? await env.DB.prepare(`SELECT scope, period, text, done, start, mins FROM plans WHERE user_id = ? AND period IN (${seen.map(() => "?").join(",")}) ORDER BY scope, period, start, created_at`).bind(user.id, ...seen).all() : { results: [] };
    const { results: recent } = await env.DB.prepare("SELECT day, SUM(CASE WHEN kind = 'focus' THEN mins ELSE 0 END) AS mins FROM logs WHERE user_id = ? GROUP BY day ORDER BY day DESC LIMIT 7").bind(user.id).all().catch(() => ({ results: [] }));
    const scopeKo = { day: "오늘", week: "이번 주", month: "이번 달" }[scope];
    const withDow = (d) => `${d}(${DOW_KO[dowOf(d)]})`, lastDay = addDays(day, 60);
    // 조건 없는 첫 요청: 오늘 · 내일은 하루 계획 탭에서, 이번 주 · 다음 주는 하루 · 주 계획 탭에서 → AI 없이 초안 그대로
    const ask = !images.length && msgs.filter((m) => m.role === "user").length === 1 ? isPlainAsk(msgs[msgs.length - 1].content) : null;
    const plain = ask && (/week$/.test(ask.day) ? scope !== "month" : scope === "day") ? ask : null;
    const wantsNext = plain?.day === "nextweek" || (scope === "week" && msgs.some((m) => m.role === "user" && /다음 ?주|담주/.test(m.content))); // 이 대화가 다음 주 이야기면 다음 주 초안 · 날짜로
    const pat = await planPatterns(env, user, { today: day, time, query: msgs[msgs.length - 1].content.slice(0, 300), scope, next: wantsNext }).catch((e) => { console.warn("plan patterns failed —", e?.message || e); return null; });
    const basis = pat ? { days: pat.days, lines: pat.lines, usual: scope !== "month" ? pat.usual : null } : null;
    const bare = (it) => it.map(({ text, start, mins, why }) => ({ text, start, mins, why }));
    let ready = null;
    if (plain && /week$/.test(plain.day)) { const w = plain.day === "week" ? pat?.week : pat?.nextWeek; if (w) ready = { text: w.say, plan: { scope: "day", title: w.title, days: w.days.map((d) => ({ day: d.day, items: bare(d.items) })) } }; }
    else if (plain) { const d = pat?.drafts.find((x) => x.day === (plain.day === "tomorrow" ? addDays(day, 1) : day)); if (d) ready = { text: d.say, plan: { scope, day: d.day === day ? null : d.day, items: bare(d.items) } }; }
    if (ready) {
      await env.DB.prepare("UPDATE ai_quota SET n = n - 1 WHERE user_id = ? AND day = ? AND n > 0").bind(user.id, kstToday()).run().catch(() => {}); // AI 를 안 불렀으니 오늘 AI 횟수에서 도로 빼요 (worker.js aiQuota 가 미리 하나 올려요)
      return json({ text: ready.text, model: "내 패턴", steps: [], plan: ready.plan, changed: false, basis });
    }
    const system = [
      `너는 공부 앱 안의 계획 코치야. 대화 상대는 ${user.display_name}. 지금은 ${withDow(day)} ${time}${scope === "day" ? `, 내일은 ${withDow(addDays(day, 1))}` : ""}. 항상 한국어, 짧고 구체적으로. 마크다운 목록·굵게 정도만 써.`,
      `목표: ${scopeKo} 계획을 함께 짜는 것. 시간·목표·시험일이 이미 있거나 사용자가 "바로 제안해" 라고 하면 질문하지 말고 합리적으로 가정해서(가정은 한 줄로 밝혀) 바로 계획을 제안해. 정말 모르겠을 때만 질문 1~2개.`,
      `계획을 제안할 때는 설명 뒤에 반드시 아래 코드 블록을 붙여 (항목 3~8개, text 는 40자 이내, day 계획일 때만 start('HH:MM')·mins 를 넣어${scope === "day" ? `. 오늘이 아닌 날의 계획이면 맨 위에 "day":"YYYY-MM-DD" 를 넣어 (${lastDay} 까지)` : ""}):`,
      "```plan\n{\"items\":[{\"text\":\"할 일\",\"start\":\"19:00\",\"mins\":50}]}\n```",
      plans.length ? `## 이미 있는 계획\n${plans.map((p) => `- [${p.done ? "x" : " "}] (${p.period === tomorrowKey ? "내일" : p.scope}) ${p.text}${p.start ? " " + p.start : ""}${p.mins ? " " + p.mins + "분" : ""}`).join("\n")}` : "## 이미 있는 계획\n(없음)",
      recent.length ? `## 최근 7일 집중 시간(분)\n${recent.map((r) => `${r.day}: ${r.mins || 0}`).join(", ")}` : "",
      pat ? `## 내 패턴 (지난 하루 계획에서 계산한 사실)\n${pat.text}` : "",
      scope === "day" && pat?.drafts.length ? `## 패턴으로 만든 초안\n${pat.drafts.map((d) => `${d.day === day ? `오늘 ${withDow(day)}${time ? ` — 지금 ${time} 뒤` : ""}` : `내일 ${withDow(d.day)}`}:\n${d.items.map((x) => `- ${x.start || "(시각 없이)"} ${x.text}${x.mins ? ` ${x.mins}분` : ""}${x.kind !== "habit" ? ` (${x.why})` : ""}`).join("\n")}`).join("\n")}\n\n초안 쓰는 법: 오늘 · 내일 계획은 이 초안에서 시작해서 plan 코드 블록으로 제안해. 사용자가 바꾸라고 한 것(쓸 수 있는 시간 · 목표 · 더하거나 뺄 일)만 바꾸고, 나머지 줄은 이름 · 시각 · 길이를 그대로 옮겨 적어. 새 일은 사용자가 말했거나 '비슷한 지난 일'에 있을 때만 더해. 초안은 제안일 뿐이야 — 사용자가 등록을 시키기 전에는 add_plan 을 쓰지 마.`
        : pat ? "패턴 쓰는 법: 자주 하는 일은 보통 하던 시각과 길이로 제안하고, 완료율이 낮은 시간대에는 가벼운 일만 둬. 밀리고 있는 일을 먼저 챙겨. 사용자가 다르게 말하면 그 말이 먼저야. 패턴에 없는 숫자를 지어내지 마." : "",
      scope === "week" && (wantsNext ? pat?.nextWeek : pat?.week) ? `## 패턴으로 만든 ${(wantsNext ? pat.nextWeek : pat.week).title} 초안 (요일별)\n${(wantsNext ? pat.nextWeek : pat.week).days.map((d) => `${withDow(d.day)}:\n${d.items.map((x) => `- ${x.start || "(시각 없이)"} ${x.text}${x.mins ? ` ${x.mins}분` : ""}${x.kind !== "habit" ? ` (${x.why})` : ""}`).join("\n")}`).join("\n")}\n\n주 계획 쓰는 법: 사용자가 요일별 시간표를 원하면 이 초안에서 시작해서 바꾸라고 한 것만 바꾸고, 날짜별로 이렇게 제안해 (주 단위 할 일만 정리할 때는 원래처럼 items 만):\n\`\`\`plan\n{"days":[{"day":"YYYY-MM-DD","items":[{"text":"할 일","start":"19:00","mins":50}]}]}\n\`\`\`` : "",
      "이미 있는 계획과 겹치는 항목은 제안하지 마. 기록에 없는 걸 있는 것처럼 말하지 마.",
      `사용자가 "넣어 줘/등록해 줘/옮겨 줘" 처럼 바로 실행을 시키면 제안 카드 대신 add_plan·update_plan 도구로 직접 해 (오늘 날짜는 ${day}, 시간은 24시간 HH:MM). 그때는 plan 코드 블록을 붙이지 마. 지워 달라고 하면 "${NO_DELETE}" 라고 답해.`,
    ].filter(Boolean).join("\n\n");
    try {
      const vis = await withImages(env, msgs[msgs.length - 1].content, images);
      if (vis.note) msgs[msgs.length - 1] = { role: "user", content: vis.text };
      const r0 = await runAgent(env, user, { system, messages: msgs, tools: ["web_search", "read_page", "search_notes", "read_note", "day_plans", "add_plan", "update_plan"], prefer: typeof b.model === "string" && b.model ? b.model : user.ai_model || null, maxSteps: 4, periods, preSearch: b.web === true ? true : "auto", private: true });
      const r = { ...r0, steps: [vis.step, ...r0.steps].filter(Boolean) };
      let plan = null;
      const m = /```plan\s*([\s\S]*?)```/.exec(r.text);
      const clean = (list) => (Array.isArray(list) ? list : []).map((x) => ({ text: String(x?.text || "").trim().slice(0, 120), start: /^\d{2}:\d{2}$/.test(x?.start || "") ? x.start : null, mins: Number.isFinite(+x?.mins) && +x.mins > 0 ? Math.min(600, Math.round(+x.mins)) : null })).filter((x) => x.text);
      // 요일별 시간표 (주 계획): { days: [{ day, items }] } → 날마다 하루 계획으로 · 주 계획 탭에서는 이번 주 일요일까지 ('다음 주'라고 하면 다음 주 일요일까지) · 근거는 그날 패턴에서
      if (m) { try { const j = JSON.parse(m[1]); if (Array.isArray(j.days) && scope !== "month") { const wkEnd = addDays(day, 6 - ((dowOf(day) + 6) % 7)), upTo = scope === "week" ? (wantsNext ? addDays(wkEnd, 7) : wkEnd) : lastDay; const days = j.days.filter((d) => typeof d?.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.day) && d.day >= day && d.day <= upTo).slice(0, 14).map((d) => { const whyOf = pat ? pat.why(d.day) : null; return { day: d.day, items: clean(d.items).map((x) => ({ ...x, why: whyOf?.(x.text, x.start) || null })) }; }).filter((d) => d.items.length); if (days.length) plan = { scope: "day", title: days.every((d) => d.day <= addDays(day, 6 - ((dowOf(day) + 6) % 7))) ? "이번 주" : "주간", days }; } } catch {} }
      if (m && !plan) { try { const j = JSON.parse(m[1]); const items = (Array.isArray(j.items) ? j.items : []).map((x) => ({ text: String(x?.text || "").trim().slice(0, 120), start: /^\d{2}:\d{2}$/.test(x?.start || "") ? x.start : null, mins: Number.isFinite(+x?.mins) && +x.mins > 0 ? Math.min(600, Math.round(+x.mins)) : null })).filter((x) => x.text); const jd = scope === "day" && typeof j.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(j.day) && j.day !== day ? j.day : null, other = jd && jd > day && jd <= lastDay ? jd : null; const whyOf = scope === "day" && pat ? pat.why(other || day) : null; if (items.length && (!jd || other)) plan = { scope, day: other, items: items.map((x) => ({ ...x, why: whyOf?.(x.text, x.start) || null })) }; } catch {} }
      return json({ image_note: vis.note || undefined, text: r.text.replace(/```plan[\s\S]*?```/g, "").trim(), model: r.model, steps: r.steps, plan, changed: r.steps.some((s) => WRITE_TOOLS.has(s.name)), basis });
    } catch (e) { fail(e.status || 502, e.message || "AI 답을 받지 못했어요."); }
  });
}

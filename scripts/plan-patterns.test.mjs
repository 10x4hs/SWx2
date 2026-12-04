// node --test scripts/plan-patterns.test.mjs — 계획 패턴(src/lib/plan-patterns.js): 지난 하루 계획에서 '내가 보통 어떻게 하는지' 뽑기 (서버 없이 도는 단위 검사)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { actParts, collectActs, aliasMap, mergeHistory, buildProfile, profileText, draftDay, draftText, draftSay, draftWeek, draftSayWeek, goalNeeds, weekDays, isoWeekKey, isPlainAsk, explain, quantize, center, toB64, fromB64, cosine, nearest, lexNearest, queryCore, MERGE_COS, SIM_MIN } from "../src/lib/plan-patterns.js";
import { mockEmbed } from "../src/lib/aimock.js";

// 기준: 2026-12-04 (금). 지난 4주 (11/06 ~ 12/03) 기록을 만들어요.
const TODAY = "2026-12-04";
const pad = (n) => String(n).padStart(2, "0");
const addDays = (day, n) => { const d = new Date(day + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const dow = (day) => new Date(day + "T00:00:00Z").getUTCDay(); // 0 = 일
const row = (day, text, start, mins, done = 1, extra = {}) => ({ day, text, start, mins, done, missed: 0, ...extra });

function history() {
  const rows = [];
  for (let i = 28; i >= 1; i--) {
    const day = addDays(TODAY, -i), w = dow(day);
    rows.push(row(day, `수학 문제집 ${29 - i}단원`, "15:00", 90, i % 7 === 0 || i % 7 === 3 ? 0 : 1)); // 날마다 · 5/7 끝냄
    rows.push(row(day, "아침 러닝 5km", "07:00", 30, 1));
    if (w === 2) rows.push(row(day, "영어 회화", "19:00", 60, 1)); // 화요일마다
    rows.push(row(day, "게임 줄이기 일기", "23:00", 30, 0)); // 밤 계획은 늘 못 함
    if (i <= 3) rows.push(row(day, "논문 읽기", null, null, 0)); // 최근 3일 내리 밀림 (시각 없는 할 일)
  }
  rows.push(row(TODAY, "오늘 넣어 둔 일", "10:00", 60, 0)); // 오늘 · 앞날은 지난 기록이 아니에요
  rows.push(row(addDays(TODAY, 1), "내일 약속", "12:00", 60, 0));
  return rows;
}

test("actParts: 숫자 · 단위 · 기호를 뺀 이름으로 묶어요", () => {
  assert.equal(actParts("수학 문제집 3단원").key, "수학 문제집");
  assert.equal(actParts("영어 단어 Day 12").key, "영어 단어");
  assert.equal(actParts("아침 러닝 5km").key, "아침 러닝");
  assert.equal(actParts("CIM 2-3 복습").key, "cim 복습");
  assert.equal(actParts("CIM 2-3 복습").label, "CIM 복습"); // 보여 줄 이름은 원래 대소문자 그대로
  assert.equal(actParts("  점심  ").key, "점심");
  assert.equal(actParts("p.30~45 읽기").key, "읽기");
  assert.equal(actParts("🏃 러닝!!").key, "러닝");
  assert.equal(actParts("수학(오답)").key, "수학 오답");
  assert.equal(actParts("3 pages 읽기").key, "pages 읽기"); // 단위 글자가 낱말 앞머리를 먹지 않게
  assert.equal(actParts("30분").key, "30분"); // 다 지워지면 원래 글 그대로
  assert.equal(actParts("").key, "");
  // 이름의 일부인 숫자는 지우지 않아요 (2026-12-04 리뷰: "3D 모델링" 이 "D 모델링" 으로 깨졌어요)
  assert.equal(actParts("3D 모델링").key, "3d 모델링");
  assert.equal(actParts("B2B 영업 미팅").key, "b2b 영업 미팅");
  assert.equal(actParts("CS50 강의").key, "cs50 강의");
  assert.equal(actParts("mp3 정리").key, "mp3 정리");
  assert.notEqual(actParts("수학1 복습").key, actParts("수학2 복습").key, "수학1 · 수학2 는 다른 과목");
  assert.equal(actParts("수학1 3단원").key, "수학1");
  assert.equal(actParts("영어 단어 12").key, "영어 단어"); // 띄어 쓴 회차 숫자는 빼요
  assert.equal(actParts("5월 모의고사").key, "5월 모의고사");
});

test("이름표: 늘 같은 이름이면 쓰던 그대로, 회차만 바뀌면 공통 이름으로 (초안에 넣는 이름)", () => {
  const rows = [];
  for (let i = 12; i >= 1; i--) rows.push(row(addDays(TODAY, -i), "3D 모델링", "10:00", 60, 1), row(addDays(TODAY, -i), `수학 문제집 ${i}단원`, "15:00", 90, 1), row(addDays(TODAY, -i), "아침 러닝 5km", "07:00", 30, 1));
  const p = buildProfile(rows, { today: TODAY, targets: [TODAY], all: true });
  assert.deepEqual(p.acts.map((a) => a.label).sort(), ["3D 모델링", "수학 문제집", "아침 러닝 5km"]);
  assert.deepEqual(draftDay(p, { day: TODAY }).map((x) => x.label), ["아침 러닝 5km", "3D 모델링", "수학 문제집"]);
});

test("자정 직전에 하던 일은 00:00 이 아니라 23:50 으로", () => {
  const rows = [];
  for (let i = 8; i >= 1; i--) rows.push(row(addDays(TODAY, -i), "야간 정리", "23:55", 5, 1), row(addDays(TODAY, -i), "아침 러닝", "07:00", 30, 1));
  const p = buildProfile(rows, { today: TODAY, targets: [TODAY], all: true });
  assert.equal(p.acts.find((a) => a.key === "야간 정리").start, "23:50");
  assert.equal(draftDay(p, { day: TODAY }).find((x) => x.key === "야간 정리").start, "23:50");
});

test("mergeHistory: 자정 사본(하루 기록)에만 남은 줄 = 다음 날로 가져간 일 → 그날 못 끝낸 것으로 세요", () => {
  const d1 = addDays(TODAY, -1), d2 = addDays(TODAY, -2), d3 = addDays(TODAY, -3);
  // 지금 계획표: 보고서는 날마다 '오늘로 가져오기' 로 옮겨져 오늘에 있고, 지난 날에는 끝낸 것만 남았어요
  const live = [row(d3, "러닝", "07:00", 30, 1), row(d2, "러닝", "07:00", 30, 1), row(d1, "러닝", "07:00", 30, 1), row(TODAY, "보고서", null, null, 0)];
  const snaps = [
    { day: d3, plans: [{ text: "러닝", done: true, start: "07:00", mins: 30 }, { text: "보고서", done: false, start: null, mins: null }] },
    { day: d2, plans: [{ text: "러닝", done: false, start: "07:00", mins: 30 }, { text: "보고서", done: false, start: null, mins: null }] }, // 러닝은 다음 날 아침에 뒤늦게 체크했어요
    { day: d1, plans: [{ text: "러닝", done: true, start: "07:00", mins: 30 }, { text: "보고서", done: false, start: null, mins: null }] },
    { day: TODAY, plans: [{ text: "오늘 사본은 안 써요", done: false }] }, { day: d1, plans: null },
  ];
  const all = mergeHistory(live, snaps, TODAY);
  const on = (d) => all.filter((r) => r.day === d).map((r) => `${r.text}:${r.done ? 1 : 0}`).sort();
  assert.deepEqual(on(d2), ["러닝:1", "보고서:0"], "지금 계획표의 줄이 사본보다 새 값 (뒤늦은 체크)");
  assert.deepEqual(on(d1), ["러닝:1", "보고서:0"]);
  assert.deepEqual(on(TODAY), ["보고서:0"]);
  assert.equal(all.length, 7);
  const p = buildProfile(all, { today: TODAY, targets: [TODAY], all: true });
  assert.equal(p.carry.find((c) => c.key === "보고서")?.days, 3, "가져오기를 써도 밀린 일이 잡혀요");
  assert.deepEqual(mergeHistory(live, [], TODAY), live);
});

test("collectActs: 이름별 횟수 · 가장 많이 쓴 표기 (최근 것 먼저)", () => {
  const acts = collectActs(history(), { today: TODAY });
  const math = acts.find((a) => a.key === "수학 문제집");
  assert.equal(math.n, 28);
  assert.equal(math.label, "수학 문제집");
  assert.ok(!acts.some((a) => a.key === "오늘 넣어 둔 일" || a.key === "내일 약속"), "오늘 · 앞날은 빼요");
  assert.ok(acts.findIndex((a) => a.key === "수학 문제집") < acts.findIndex((a) => a.key === "영어 회화"), "자주 한 일이 먼저");
});

test("buildProfile: 자주 하는 일 · 보통 시각과 길이 · 완료율", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY] });
  assert.equal(p.span.days, 28);
  assert.equal(p.span.from, addDays(TODAY, -28));
  const math = p.acts.find((a) => a.key === "수학 문제집");
  assert.equal(math.start, "15:00"); assert.equal(math.mins, 90); assert.equal(math.n, 28); assert.equal(math.done, 20);
  const run = p.acts.find((a) => a.key === "아침 러닝");
  assert.equal(run.start, "07:00"); assert.equal(run.rate, 1);
  assert.ok(p.acts.length <= 12);
  assert.ok(p.acts.every((a) => a.n >= 2), "한 번뿐인 일은 습관이 아니에요");
});

test("buildProfile: 그 요일마다 하던 일 (화요일 → 영어 회화)", () => {
  const tue = addDays(TODAY, 4); // 12/08 화
  assert.equal(dow(tue), 2);
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY, tue] });
  const [fri, w] = p.weekdays;
  const eng = w.items.find((a) => a.key === "영어 회화");
  assert.ok(eng, "화요일 패턴에 영어 회화");
  assert.equal(eng.start, "19:00"); assert.equal(eng.mins, 60); assert.equal(eng.n, 4); assert.equal(w.of, 4);
  assert.equal(w.dow, 2); assert.equal(w.day, tue); assert.equal(w.first, "07:00");
  assert.deepEqual(w.items.map((a) => a.start), ["07:00", "15:00", "19:00", "23:00"], "시각 순서로");
  // 금요일(오늘)을 짤 때는 영어 회화가 요일 패턴에 없어요
  assert.ok(!fri.items.some((a) => a.key === "영어 회화"));
  assert.ok(fri.items.some((a) => a.key === "수학 문제집"), "날마다 하는 일은 어느 요일에도");
});

test("buildProfile: 시간대별 완료율 · 하루 양 · 하루 리듬", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY] });
  const by = Object.fromEntries(p.blocks.map((b) => [b.name, b]));
  assert.equal(by["아침"].rate, 1);
  assert.equal(by["밤"].rate, 0);
  assert.ok(by["낮"].rate > 0.6 && by["낮"].rate < 0.8);
  assert.ok(!by["새벽"], "기록이 거의 없는 시간대는 말하지 않아요");
  assert.ok(p.load.count >= 3 && p.load.count <= 4.5);
  assert.ok(p.load.planned > p.load.done && p.load.done > 0);
  assert.equal(p.load.fit, 120, "알맞은 하루 양 = 끝내는 양(103분)보다 조금 더, 30분 단위");
  assert.equal(p.rhythm.first, "07:00");
  assert.equal(p.rhythm.last, "23:30");
});

test("buildProfile: 밀리고 있는 일 · 최근 7일", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY] });
  const paper = p.carry.find((c) => c.key === "논문 읽기");
  assert.ok(paper, "최근 7일에 여러 날 못 한 일");
  assert.equal(paper.days, 3);
  assert.ok(!p.carry.some((c) => c.key === "수학 문제집"), "끝낸 날이 있는 일은 밀린 일이 아니에요");
  // 밤 23시 일기는 늘 못 끝내요 (밤 완료 0% · 아침 100%) → 아침으로 옮기라고 알려 줘요
  assert.deepEqual(p.shift.map((x) => [x.key, x.start, x.from, x.to]), [["게임 줄이기 일기", "23:00", "밤", "아침"]]);
  assert.ok(!p.shift.some((x) => x.key === "수학 문제집"), "잘 끝내는 일은 그대로");
  assert.equal(p.week.length, 7);
  assert.equal(p.week[6].day, addDays(TODAY, -1));
  assert.equal(p.week[6].n, 4); assert.equal(p.week[6].done, 2);
});

test("buildProfile: 오늘 이미 끝낸 일은 밀린 일이 아니에요 (내일 초안에 다시 안 올라와요)", () => {
  const rows = [...history().filter((r) => r.day < TODAY), row(TODAY, "논문 읽기", null, null, 1)];
  const p = buildProfile(rows, { today: TODAY, targets: [TODAY, addDays(TODAY, 1)], all: true });
  assert.ok(!p.carry.some((c) => c.key === "논문 읽기"));
  assert.ok(p.carry.some((c) => c.key === "게임 줄이기 일기"), "아직 못 끝낸 건 그대로");
  assert.ok(!draftDay(p, { day: addDays(TODAY, 1) }).some((x) => x.key === "논문 읽기"));
  assert.ok(!/밀리고 있는 일:[^\n]*논문 읽기/.test(profileText(p)));
});

test("buildProfile: 기록이 없으면 빈 패턴 (오류 없이)", () => {
  const p = buildProfile([], { today: TODAY, targets: [TODAY] });
  assert.equal(p.span.days, 0); assert.deepEqual(p.acts, []); assert.deepEqual(p.week.map((d) => d.n), [0, 0, 0, 0, 0, 0, 0]);
  assert.equal(profileText(p), "");
  // 이틀치 기록으로는 패턴이라 하지 않아요
  const two = buildProfile([row(addDays(TODAY, -1), "수학", "10:00", 60), row(addDays(TODAY, -2), "수학", "10:00", 60)], { today: TODAY });
  assert.equal(two.span.days, 2); assert.equal(profileText(two), "");
});

test("aliasMap + buildProfile: 뜻이 같은 다른 표기를 한 습관으로 묶어요", () => {
  const rows = [];
  for (let i = 10; i >= 1; i--) rows.push(row(addDays(TODAY, -i), i % 2 ? "영어 단어 외우기" : "영단어 암기", "21:00", 30, 1));
  const acts = collectActs(rows, { today: TODAY });
  assert.equal(acts.length, 2);
  // 가짜 벡터: 두 표기는 거의 같은 방향, 다른 일은 다른 방향
  const v = { "영어 단어 외우기": [1, 0.05, 0], "영단어 암기": [0.98, 0.1, 0] };
  const canon = [], alias = aliasMap(acts.map((a) => ({ key: a.key, vec: quantize(v[a.key]) })), 0.9, canon);
  assert.equal(alias.get("영단어 암기"), "영어 단어 외우기"); // 더 자주 · 최근에 쓴 표기가 대표
  assert.deepEqual(canon.map((c) => c.key), ["영어 단어 외우기"]);
  const p = buildProfile(rows, { today: TODAY, targets: [TODAY], alias });
  assert.equal(p.acts.length, 1); assert.equal(p.acts[0].n, 10); assert.equal(p.acts[0].key, "영어 단어 외우기");
  // 문턱보다 덜 비슷하면 안 묶어요
  const far = aliasMap(acts.map((a) => ({ key: a.key, vec: quantize(a.key === "영단어 암기" ? [0, 1, 0] : [1, 0, 0]) })), 0.9);
  assert.equal(far.size, 0);
  // 이미 있는 대표와 비교해서 새 이름만 붙여요 (요청마다 조금씩)
  const more = aliasMap([{ key: "영단어", vec: quantize([0.99, 0.08, 0]) }, { key: "운동", vec: quantize([0, 0, 1]) }], 0.9, canon);
  assert.equal(more.get("영단어"), "영어 단어 외우기"); assert.ok(!more.has("운동")); assert.equal(canon.length, 2);
});

test("quantize · base64 · cosine: 1바이트로 줄여도 비슷한 정도가 거의 그대로", () => {
  const rnd = (seed) => { let x = seed; return Array.from({ length: 1024 }, () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 2147483648 - 1; }); };
  const a = rnd(1), r2 = rnd(2), b = a.map((x, i) => x + 0.5 * r2[i]), c = rnd(3);
  const dot = (x, y) => x.reduce((t, v, i) => t + v * y[i], 0), cosF = (x, y) => dot(x, y) / Math.sqrt(dot(x, x) * dot(y, y));
  const qa = quantize(a), qb = quantize(b), qc = quantize(c);
  assert.equal(qa.length, 1024);
  assert.ok(Math.abs(cosine(qa, qb) - cosF(a, b)) < 0.02);
  assert.ok(Math.abs(cosine(qa, qc) - cosF(a, c)) < 0.02);
  const s64 = toB64(qa);
  assert.equal(s64.length, 1368); // D1 에 글로 저장 (1024바이트 → base64)
  assert.deepEqual(Array.from(fromB64(s64)), Array.from(qa));
  assert.equal(fromB64(null), null); assert.equal(fromB64("%%%"), null);
});

test("nearest: 비슷한 순서로 k개 · 문턱 아래는 빼요", () => {
  const items = [{ key: "a", vec: quantize([1, 0, 0]) }, { key: "b", vec: quantize([0.9, 0.3, 0]) }, { key: "c", vec: quantize([0, 1, 0]) }, { key: "d", vec: null }];
  const hit = nearest(quantize([1, 0.1, 0]), items, 2, 0.5);
  assert.deepEqual(hit.map((h) => h.item.key), ["a", "b"]);
  assert.ok(hit[0].sim >= hit[1].sim);
  assert.deepEqual(nearest(quantize([0, 0, 1]), items, 3, 0.5), []);
});

test("가짜 임베딩(AI_MOCK)으로도 비슷한 지난 일을 찾아요", () => {
  const items = ["수학 문제집", "영어 회화", "아침 러닝"].map((key) => ({ key, vec: quantize(mockEmbed(key)) }));
  const hit = nearest(quantize(mockEmbed("수학 문제집 풀기")), items, 1, 0.3);
  assert.equal(hit[0]?.item.key, "수학 문제집");
});

test("profileText: 프롬프트에 넣을 요약 — 핵심 줄이 있고 길이를 지켜요", () => {
  const tue = addDays(TODAY, 4);
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY, tue] });
  const similar = [{ item: p.acts.find((a) => a.key === "수학 문제집"), sim: 0.8 }];
  const t = profileText(p, { similar });
  assert.match(t, /지난 28일/);
  assert.match(t, /화요일마다[^\n]*영어 회화[^\n]*19:00/);
  assert.match(t, /수학 문제집[^\n]*15:00[^\n]*1시간 30분/);
  assert.match(t, /아침 100%/); assert.match(t, /밤 0%/);
  assert.match(t, /논문 읽기/);
  assert.match(t, /이번 요청과 비슷한/);
  assert.match(t, /알맞은 하루 양 약 2시간/);
  assert.match(t, /시각을 옮기면 좋은 일:[^\n]*게임 줄이기 일기 \(보통 23:00 · 완료 0% → 완료율이 높은 아침에\)/);
  assert.match(t, /게임 줄이기 일기 23:00 30분 \(4번 중 4번, 끝낸 건 0번\)/, "요일 줄에도 못 끝내는 일은 끝낸 횟수를 붙여요");
  assert.ok(!/자주 하는 일:[^\n]*아침 러닝/.test(t), "요일 줄에 나온 일은 자주 하는 일에 다시 안 적어요");
  assert.match(profileText(p, { scope: "week" }), /자주 하는 일:[^\n]*아침 러닝/, "주 · 달 계획에는 요일 줄이 없으니 자주 하는 일에 나와요");
  assert.ok(!/undefined|NaN|null/.test(t), t);
  assert.ok(t.length <= 1800, `길이 ${t.length}`);
  assert.equal((t.match(/수학 문제집 —/g) || []).length, 1, "비슷한 일에 나온 건 자주 하는 일에서 빼요");
  assert.ok(profileText(p, { max: 600 }).length <= 600);
  assert.ok(!/요일마다/.test(profileText(p, { scope: "week" })), "주 · 달 계획에는 요일 줄을 안 넣어요");
});

test("queryCore: 요청에서 군말을 뺀 주제 — 주제가 없으면 빈 글", () => {
  assert.equal(queryCore("오늘 수학 공부 계획 짜줘"), "수학 공부");
  assert.equal(queryCore("영어 공부 3시간 하고 싶어"), "영어 공부");
  assert.equal(queryCore("운동 루틴 넣어줘"), "운동");
  assert.equal(queryCore("책 좀 읽고 싶어"), "책 읽고");
  assert.equal(queryCore("오늘 계획을 시간표로 짜 줘"), "");
  assert.equal(queryCore("평소 내 패턴대로 오늘 시간표 짜 줘"), "");
  assert.equal(queryCore(null), "");
});

test("lexNearest: 벡터가 없을 때는 주제 낱말이 든 이름으로", () => {
  const items = [{ key: "수학 문제집" }, { key: "영어 회화" }, { key: "수학 오답" }];
  assert.deepEqual(lexNearest("수학 공부", items).map((h) => h.item.key), ["수학 문제집", "수학 오답"]);
  assert.deepEqual(lexNearest("", items), []);
  assert.deepEqual(lexNearest("a", items), [], "한 글자 낱말은 안 써요");
});

// 진짜 bge-m3 벡터 (scripts/plan-vecs.fixture.json) 로 문턱이 제 역할을 하는지 — 평균 벡터 · 문턱 · 군말 목록을 바꾸면 여기서 드러나요
test("진짜 임베딩: 같은 뜻만 묶고 (MERGE_COS), 요청과 비슷한 지난 일을 찾아요 (SIM_MIN)", () => {
  const fx = JSON.parse(fs.readFileSync(new URL("./plan-vecs.fixture.json", import.meta.url), "utf8"));
  const C = (t) => { const v = center(fromB64(fx.vecs[t])); assert.ok(v, `fixture 에 "${t}" 벡터가 있어야 해요 (군말 목록을 바꿨으면 fixture 를 다시 만들어요)`); return v; };
  const sim = (a, b) => cosine(C(a), C(b));
  for (const [a, b] of [["책 읽기", "책읽기"], ["청소", "청소하기"]]) assert.ok(sim(a, b) >= MERGE_COS, `${a} ↔ ${b} ${sim(a, b).toFixed(2)} 는 묶여야 해요`);
  for (const [a, b] of [["코딩 연습", "코딩 테스트"], ["아침 러닝", "저녁 러닝"], ["독서", "독서실"], ["수학 문제집", "수학 모의고사"]]) assert.ok(sim(a, b) < MERGE_COS, `${a} ↔ ${b} ${sim(a, b).toFixed(2)} 는 다른 일이에요`);
  const items = fx.titles.map((key) => ({ key, vec: C(key) }));
  const find = (ask) => nearest(C(queryCore(ask)), items, 5, SIM_MIN).map((h) => h.item.key);
  assert.deepEqual(find("책 좀 읽고 싶어").slice(0, 3), ["책 읽기", "책읽기", "독서"]);
  assert.ok(!find("책 좀 읽고 싶어").some((k) => /러닝|코딩|수학|점심/.test(k)));
  assert.deepEqual(find("운동 루틴 넣어줘"), ["근력 운동"]);
  assert.deepEqual(find("오늘 수학 공부 계획 짜줘").sort(), ["수학 모의고사", "수학 문제집"]);
  assert.deepEqual(find("cim 시험이 다음 주야"), ["cim 복습"]);
  // 묶기: 자주 쓴 표기가 대표가 되고, 다른 일은 따로 남아요
  const canon = [], alias = aliasMap(["책 읽기", "책읽기", "독서", "독서실", "청소", "청소하기", "코딩 연습", "코딩 테스트"].map((key) => ({ key, vec: C(key) })), MERGE_COS, canon);
  assert.deepEqual([...alias], [["책읽기", "책 읽기"], ["청소하기", "청소"]]);
  assert.equal(canon.length, 6);
});

test("center: 공통 방향을 빼면 서로 다른 일이 덜 비슷해져요 · 길이가 다르면 null", () => {
  const fx = JSON.parse(fs.readFileSync(new URL("./plan-vecs.fixture.json", import.meta.url), "utf8"));
  const raw = (t) => fromB64(fx.vecs[t]);
  assert.ok(cosine(raw("점심"), raw("코딩 테스트")) > 0.35, "빼기 전에는 상관없는 일도 꽤 비슷하게 나와요");
  assert.ok(Math.abs(cosine(center(raw("점심")), center(raw("코딩 테스트")))) < 0.15);
  assert.equal(center([1, 2, 3]), null); assert.equal(center(null), null);
});

// ---------- 초안: 패턴으로 그날 시간표를 서버가 직접 만들어요 (AI 는 이 초안을 요청에 맞게 고치기만) ----------
const line = (d) => d.map((x) => `${x.start || "--:--"} ${x.label} ${x.mins}`);

test("draftDay: 그 요일에 하던 일을 하던 시각에 · 못 끝내는 밤 일은 아침으로 · 밀린 일도 아침에", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY], all: true });
  const d = draftDay(p, { day: TODAY });
  assert.deepEqual(line(d), ["07:00 아침 러닝 5km 30", "07:30 게임 줄이기 일기 30", "08:00 논문 읽기 30", "15:00 수학 문제집 90"]);
  const by = Object.fromEntries(d.map((x) => [x.key, x]));
  assert.equal(by["아침 러닝"].why, "금요일마다 · 4번 중 4번");
  assert.equal(by["게임 줄이기 일기"].why, "밤엔 0%만 끝내서 아침에");
  assert.equal(by["논문 읽기"].why, "최근 7일 중 3일 밀림");
});

test("draftDay: 오늘은 지금 뒤만 · 아침이 지났으면 그다음으로 잘 끝내는 시간대에", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY], all: true });
  assert.deepEqual(line(draftDay(p, { day: TODAY, nowMin: 8 * 60 + 25 })), ["08:30 게임 줄이기 일기 30", "09:00 논문 읽기 30", "15:00 수학 문제집 90"], "지난 07:00 러닝은 빼고, 10분 단위로 올려요");
  const noon = draftDay(p, { day: TODAY, nowMin: 13 * 60 });
  assert.deepEqual(line(noon), ["13:00 게임 줄이기 일기 30", "13:30 논문 읽기 30", "15:00 수학 문제집 90"], "아침이 지나면 낮(완료 71%)에");
  assert.equal(noon[0].why, "밤엔 0%만 끝내서 낮에", "근거는 실제로 놓인 시간대로");
  assert.deepEqual(line(draftDay(p, { day: TODAY, nowMin: 23 * 60 + 40 })), [], "하루가 끝나 가면 빈 초안");
});

test("draftDay: 이미 있는 계획은 빼고, 그 시간은 피해서 놓아요", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY], all: true });
  const taken = [{ key: "수학 문제집", start: 15 * 60, mins: 90 }, { key: "회의", start: 7 * 60 + 30, mins: 60 }];
  assert.deepEqual(line(draftDay(p, { day: TODAY, taken })), ["07:00 아침 러닝 5km 30", "08:30 게임 줄이기 일기 30", "09:00 논문 읽기 30"]);
  // 하던 시각에 다른 계획이 있으면 바로 뒤 빈 시각으로
  assert.deepEqual(line(draftDay(p, { day: TODAY, taken: [{ key: "병원", start: 14 * 60 + 30, mins: 60 }] })).at(-1), "15:30 수학 문제집 90");
});

test("draftDay: 늦게 시작하는 요일에는 밀린 일도 그 요일이 열리는 시각 뒤에", () => {
  const rows = [];
  for (let i = 28; i >= 1; i--) {
    const day = addDays(TODAY, -i), w = dow(day);
    if (w === 6) rows.push(row(day, "수학 모의고사", "10:00", 120, 1), row(day, "헬스", "14:00", 60, 1)); // 토요일은 10시에 시작
    else rows.push(row(day, "아침 러닝", "07:00", 30, 1), row(day, "수학 문제집", "15:00", 90, 1));
    if (i <= 3) rows.push(row(day, "보고서 쓰기", null, null, 0)); // 밀린 일
  }
  const sat = addDays(TODAY, 1);
  const p = buildProfile(rows, { today: TODAY, targets: [TODAY, sat], all: true });
  assert.equal(p.weekdays[1].first, "10:00");
  assert.deepEqual(line(draftDay(p, { day: sat })), ["10:00 수학 모의고사 120", "12:00 보고서 쓰기 30", "14:00 헬스 60"], "07:00 이 아니라 모의고사 뒤 12:00 에");
  assert.equal(line(draftDay(p, { day: TODAY }))[1], "07:30 보고서 쓰기 30", "평일은 7시에 여니까 러닝 바로 뒤");
});

test("draftDay: 시각 없이 체크리스트로만 쓰는 사람도 밀린 일이 초안에 들어가요 (시각 없이)", () => {
  const rows = [];
  for (let i = 10; i >= 1; i--) { rows.push(row(addDays(TODAY, -i), "영어 단어", null, null, 1)); if (i <= 3) rows.push(row(addDays(TODAY, -i), "보고서", null, null, 0)); }
  const p = buildProfile(rows, { today: TODAY, targets: [TODAY], all: true });
  assert.deepEqual(p.blocks, []);
  const d = draftDay(p, { day: TODAY, nowMin: 20 * 60 });
  assert.deepEqual(d.map((x) => [x.label, x.start, x.kind]), [["영어 단어", null, "habit"], ["보고서", null, "carry"]]);
  assert.equal(d[1].why, "최근 7일 중 3일 밀림");
  assert.equal(d[0].why, "거의 날마다 · 10일 중 10일", "금요일 기록이 한 번뿐이라 '거의 날마다' 로 봐요");
  assert.match(profileText(p), /금요일마다 \(12\/4\): 영어 단어 \(거의 날마다\)/);
});

test("draftDay: 잘 끝내는 시간대가 하나도 없으면 옮기지 않고 하던 시각 그대로", () => {
  const rows = [];
  for (let i = 14; i >= 1; i--) rows.push(row(addDays(TODAY, -i), "아침 스트레칭", "08:00", 20, i % 2 === 1 && i <= 11 ? 1 : 0), row(addDays(TODAY, -i), "밤 독서", "23:00", 30, 0)); // 아침 43%, 밤 0% → 절반 넘게 끝내는 곳이 없어요
  const p = buildProfile(rows, { today: TODAY, targets: [TODAY], all: true });
  assert.ok(p.blocks.length === 2 && p.blocks.every((b) => b.rate < 0.5));
  assert.deepEqual(p.shift.map((x) => x.key), ["밤 독서"], "옮기면 좋은 일이긴 해요");
  const night = draftDay(p, { day: TODAY }).find((x) => x.key === "밤 독서");
  assert.equal(night?.start, "23:00"); assert.equal(night.why, "최근 7일 중 7일 밀림");
  assert.ok(!draftDay(p, { day: TODAY, nowMin: 23 * 60 + 30 }).some((x) => x.key === "밤 독서"), "지난 시각이면 빼요");
});

test("draftDay: 패턴이 없는 날 · 기록이 적을 때는 빈 초안", () => {
  assert.deepEqual(draftDay(buildProfile([], { today: TODAY, targets: [TODAY], all: true }), { day: TODAY }), []);
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY], all: true });
  assert.deepEqual(draftDay(p, { day: addDays(TODAY, 9) }), [], "요일 패턴을 안 본 날");
});

test("draftText: 프롬프트에 넣을 초안 줄", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY], all: true });
  const t = draftText(draftDay(p, { day: TODAY }));
  assert.equal(t.split("\n")[0], "- 07:00 아침 러닝 5km 30분");
  assert.match(t, /- 07:30 게임 줄이기 일기 30분 \(밤엔 0%만 끝내서 아침에\)/);
  assert.equal(draftText([]), "");
});

test("explain: 제안 항목마다 근거를 기록에서 찾아 붙여요 (AI 가 지어내지 않게)", () => {
  const tue = addDays(TODAY, 4);
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY, tue], all: true });
  const why = explain(p, { day: TODAY });
  assert.equal(why("아침 러닝 5km"), "금요일마다 · 4번 중 4번");
  assert.equal(why("논문 읽기"), "최근 7일 중 3일 밀림");
  assert.equal(why("게임 줄이기 일기", "07:30"), "밤엔 0%만 끝내서 아침에");
  assert.equal(why("게임 줄이기 일기", "14:00"), "밤엔 0%만 끝내서 낮에");
  assert.equal(why("게임 줄이기 일기", "23:00"), "이 시각엔 0%만 끝냈어요", "AI 가 못 끝내던 시각에 그대로 두면 사실만");
  assert.equal(why("게임 줄이기 일기"), "밤엔 0%만 끝냈어요");
  assert.equal(why("영어 회화"), "자주 하는 일 · 4번 · 보통 19:00", "금요일 습관은 아니지만 자주 하는 일");
  assert.equal(why("러닝"), "금요일마다 · 4번 중 4번", "이름이 조금 달라도 (들어 있는 말로)");
  assert.equal(why("처음 해 보는 일"), null);
  assert.equal(why(""), null);
  assert.equal(explain(p, { day: tue })("영어 회화"), "화요일마다 · 4번 중 4번");
  // 이번 요청과 비슷해서 찾은 지난 일
  const once = { key: "수학 모의고사", label: "수학 모의고사", n: 1, start: "10:00", mins: 120, rate: 1 };
  assert.equal(explain(p, { day: TODAY, similar: [{ item: once, sim: 0.5 }] })("수학 모의고사"), "지난번엔 10:00 · 2시간");
});

test("draftSay: 초안을 그대로 답할 때의 설명 — 무엇을 근거로 했는지 사실만", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY, addDays(TODAY, 1)], all: true });
  const t = draftSay(p, draftDay(p, { day: TODAY }), { day: TODAY, today: TODAY });
  assert.match(t, /^지난 28일 기록으로 평소 금요일 흐름대로 오늘 시간표를 짰어요\./);
  assert.match(t, /밤에는 0%만 끝내던 게임 줄이기 일기는 아침으로 옮겼어요\./);
  assert.match(t, /최근 7일 중 3일 못 끝낸 논문 읽기를 먼저 넣었어요\./);
  assert.match(t, /합계 3시간 — 평소 끝내는 양\(1시간 43분\)보다 많아요\./);
  assert.ok(!/undefined|NaN|null/.test(t), t);
  const tm = draftSay(p, draftDay(p, { day: addDays(TODAY, 1) }), { day: addDays(TODAY, 1), today: TODAY });
  assert.match(tm, /평소 토요일 흐름대로 내일 시간표를/);
  assert.equal(draftSay(p, [], { day: TODAY, today: TODAY }), "");
});

test("isPlainAsk: 조건 없이 '평소대로 짜 줘' 인지 — 맞으면 AI 없이 초안을 그대로 답해요", () => {
  for (const q of ["평소 내 패턴대로 오늘 시간표 짜 줘", "오늘 계획을 시간표로 짜 줘", "내일 계획 짜줘", "오늘 계획 세워 줘!", "바로 제안해"]) assert.ok(isPlainAsk(q), q);
  for (const q of ["오늘 저녁 3시간 있는데 뭐부터 할까?", "오늘 수학 공부 계획 짜줘", "오늘 계획 넣어 줘", "9시에 영어 수업 등록해 줘", "",
    "모레 계획 짜 줘", "내일모레 계획 짜 줘", "글피 계획 짜줘", "금요일 계획 짜 줘", "주말 계획 세워 줘", "다음 날 계획 짜줘"]) assert.ok(!isPlainAsk(q), q); // 오늘 · 내일이 아닌 날은 초안이 없어요 → AI 로
  assert.equal(isPlainAsk("내일 계획 짜줘").day, "tomorrow");
  assert.equal(isPlainAsk("평소대로 오늘 시간표 짜 줘").day, "today");
});

// ---------- 실제 집중 시간으로 길이 보정 (2026-12-04) ----------
const withFocus = (rows, key, f) => rows.map((r) => (actParts(r.text).key === key ? { ...r, focus: f(r) } : r));

test("길이 보정: 타이머로 잰 실제 집중이 계획과 20% 넘게 다르면 초안 길이를 실제에 맞춰요", () => {
  const rows = withFocus(history(), "수학 문제집", () => 60); // 90분 잡고 실제로는 60분 집중
  const p = buildProfile(rows, { today: TODAY, targets: [TODAY], all: true });
  const math = p.all.find((a) => a.key === "수학 문제집");
  assert.equal(math.mins, 90); assert.equal(math.real, 60);
  const it = draftDay(p, { day: TODAY }).find((x) => x.key === "수학 문제집");
  assert.equal(it.mins, 60); assert.equal(it.was, 90);
  assert.equal(it.why, "금요일마다 · 4번 중 4번 · 실제론 1시간");
  assert.match(profileText(p, { scope: "week" }), /수학 문제집 — 보통 15:00 · 1시간 30분 · 실제 집중 1시간/);
  assert.match(draftSay(p, draftDay(p, { day: TODAY }), { day: TODAY, today: TODAY }), /타이머로 잰 실제 집중에 맞춰 수학 문제집 1시간으로 잡았어요\./);
});

test("길이 보정: 실제 기록이 3번 미만이거나 차이가 작으면 그대로", () => {
  let p = buildProfile(withFocus(history(), "수학 문제집", (r) => (r.day >= addDays(TODAY, -2) ? 30 : null)), { today: TODAY, targets: [TODAY], all: true });
  assert.equal(p.all.find((a) => a.key === "수학 문제집").real, null, "2번뿐");
  assert.equal(draftDay(p, { day: TODAY }).find((x) => x.key === "수학 문제집").mins, 90);
  p = buildProfile(withFocus(history(), "수학 문제집", () => 80), { today: TODAY, targets: [TODAY], all: true });
  const it = draftDay(p, { day: TODAY }).find((x) => x.key === "수학 문제집");
  assert.equal(it.mins, 90, "80분은 90분의 11% 차이 — 그대로"); assert.equal(it.was, undefined);
  // 계획보다 오래 했으면 늘려요 (두 배까지)
  p = buildProfile(withFocus(history(), "아침 러닝", () => 80), { today: TODAY, targets: [TODAY], all: true });
  assert.equal(draftDay(p, { day: TODAY }).find((x) => x.key === "아침 러닝").mins, 60);
});

// ---------- 목표 → 초안 (2026-12-04) ----------
const goals = [
  { id: "g1", scope: "week", text: "논문 2편 읽기" },      // 관련된 일: 논문 읽기 (최근 3일 못 끝냄 · 이번 주 0번)
  { id: "g2", scope: "week", text: "아침 러닝 매일" },      // 이번 주에 이미 했어요
  { id: "g3", scope: "month", text: "포트폴리오 사이트 만들기" }, // 한 번도 한 적 없는 일
];
const links = new Map([["g1", ["논문 읽기"]], ["g2", ["아침 러닝"]], ["g3", []]]);

test("goalNeeds: 이번 주(이번 달은 최근 7일)에 관련된 일을 한 번도 안 한 목표만", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY], all: true });
  const need = goalNeeds(p, goals, { rows: history(), today: TODAY, links });
  assert.deepEqual(need.map((n) => [n.goal, n.label]), [["g1", "논문 읽기"], ["g3", "포트폴리오 사이트 만들기"]]);
  assert.equal(need[0].why, "이번 주 목표 「논문 2편 읽기」 · 아직 0번");
  assert.equal(need[1].why, "이번 달 목표 「포트폴리오 사이트 만들기」 · 최근 7일 0번");
  assert.equal(need[1].mins, 60, "처음 하는 일은 1시간");
  assert.equal(need[0].kind, "goal");
});

test("goalNeeds: 이미 오늘 · 앞날에 잡아 둔 목표는 또 넣지 않아요", () => {
  const rows = [...history(), row(TODAY, "논문 읽기", "20:00", 60, 0)];
  const p = buildProfile(rows, { today: TODAY, targets: [TODAY], all: true });
  assert.ok(!goalNeeds(p, goals, { rows, today: TODAY, links }).some((n) => n.goal === "g1"));
  // 목표 글 자체와 같은 이름의 계획이 있어도 잡아 둔 것으로 봐요 (links 가 비어 있어도)
  const rows2 = [...history(), row(addDays(TODAY, 1), "포트폴리오 사이트 만들기", null, null, 0)];
  assert.ok(!goalNeeds(p, goals, { rows: rows2, today: TODAY, links }).some((n) => n.goal === "g3"));
});

test("draftDay: 목표 항목은 잘 끝내는 시간대의 빈 시각에 · 근거는 목표", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY], all: true });
  const need = goalNeeds(p, goals, { rows: history(), today: TODAY, links });
  const d = draftDay(p, { day: TODAY, extra: need.slice(1) });
  const g = d.find((x) => x.kind === "goal");
  assert.equal(g?.label, "포트폴리오 사이트 만들기"); assert.ok(g.start < "12:00", g.start); assert.equal(g.mins, 60);
  assert.match(g.why, /이번 달 목표/);
  assert.match(draftSay(p, d, { day: TODAY, today: TODAY }), /아직 손 안 댄 이번 달 목표 「포트폴리오 사이트 만들기」에 맞춰 포트폴리오 사이트 만들기를 넣었어요\./);
  // 밀린 일과 같은 일이면 한 번만 (밀린 '논문 읽기' = 목표 g1 의 일)
  const d2 = draftDay(p, { day: TODAY, extra: need.slice(0, 1) });
  assert.equal(d2.filter((x) => x.key === "논문 읽기").length, 1);
  assert.equal(d2.find((x) => x.key === "논문 읽기").why, "이번 주 목표 「논문 2편 읽기」 · 아직 0번", "목표 근거가 먼저");
});

// ---------- 주간 초안 (2026-12-04) ----------
test("weekDays · isoWeekKey: 이번 주 남은 날 · 다음 주 월~일 · 월요일 시작 주 번호", () => {
  assert.deepEqual(weekDays(TODAY), ["2026-12-04", "2026-12-05", "2026-12-06"]); // 금 → 일
  assert.deepEqual(weekDays(TODAY, true), ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
  assert.deepEqual(weekDays("2026-12-07"), ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
  assert.equal(isoWeekKey("2026-12-04"), "W:2026-W49");
  assert.equal(isoWeekKey("2027-01-01"), "W:2026-W53");
  assert.equal(isoWeekKey("2026-01-01"), "W:2026-W01");
});

test("draftWeek: 날마다 그 요일 습관 · 밀린 일은 첫날만 · 목표는 하루에 하나씩 나눠서", () => {
  const days = weekDays(TODAY, true), p = buildProfile(history(), { today: TODAY, targets: days, all: true });
  const need = goalNeeds(p, goals, { rows: history(), today: TODAY, links });
  const w = draftWeek(p, { days, today: TODAY, goals: need, takenOf: () => [] });
  assert.equal(w.length, 7);
  const tue = w.find((d) => d.day === "2026-12-08");
  assert.ok(tue.items.some((x) => x.key === "영어 회화" && x.start === "19:00"), "화요일엔 영어 회화");
  assert.ok(!w.find((d) => d.day === "2026-12-09").items.some((x) => x.key === "영어 회화"), "수요일엔 없어요");
  const carryDays = w.filter((d) => d.items.some((x) => x.key === "논문 읽기")).map((d) => d.day);
  assert.deepEqual(carryDays, ["2026-12-07"], "밀린 일(요일 습관이 아닌 것)은 첫날에만");
  const goalDays = w.flatMap((d) => d.items.filter((x) => x.goal).map((x) => [d.day, x.goal]));
  assert.deepEqual(goalDays, [["2026-12-07", "g1"], ["2026-12-08", "g3"]]);
  assert.ok(w.every((d) => d.items.some((x) => x.key === "수학 문제집")), "날마다 하는 일은 날마다");
});

test("draftWeek: 오늘은 지금 뒤만 · 그날 이미 있는 계획은 빼요", () => {
  const days = weekDays(TODAY), p = buildProfile(history(), { today: TODAY, targets: days, all: true });
  const taken = { "2026-12-05": [{ key: "수학 문제집", start: 15 * 60, mins: 90 }] };
  const w = draftWeek(p, { days, today: TODAY, nowMin: 16 * 60, goals: [], takenOf: (d) => taken[d] || [] });
  assert.ok(!w[0].items.some((x) => x.start && x.start < "16:00"), "오늘은 16시 뒤만");
  assert.ok(!w.find((d) => d.day === "2026-12-05").items.some((x) => x.key === "수학 문제집"));
});

test("draftSayWeek: 이번 주 초안 설명", () => {
  const days = weekDays(TODAY), p = buildProfile(history(), { today: TODAY, targets: days, all: true });
  const need = goalNeeds(p, goals, { rows: history(), today: TODAY, links });
  const w = draftWeek(p, { days, today: TODAY, goals: need, takenOf: () => [] });
  const t = draftSayWeek(p, w, { today: TODAY, next: false, goals: need, days });
  assert.match(t, /^지난 28일 기록으로 이번 주 남은 3일\(12\/4~12\/6\) 시간표를 요일마다 하던 대로 짰어요\./);
  assert.match(t, /아직 손 안 댄 목표 「논문 2편 읽기」 · 「포트폴리오 사이트 만들기」도 넣었어요\./);
  assert.match(t, /하루 평균 \d/);
  assert.equal(draftSayWeek(p, [], { today: TODAY }), "");
});

test("isPlainAsk: 이번 주 · 다음 주 계획도 조건 없으면 초안 그대로", () => {
  assert.deepEqual(isPlainAsk("이번 주 계획 짜 줘"), { day: "week" });
  assert.deepEqual(isPlainAsk("주간 시간표 짜줘"), { day: "week" });
  assert.deepEqual(isPlainAsk("다음 주 계획 세워 줘"), { day: "nextweek" });
  for (const q of ["이번 주 수학 계획 짜 줘", "다음 주 시험 대비 계획 짜 줘", "이번 달 계획 짜 줘", "다음 날 계획 짜 줘", "이번 주 주말 계획 짜 줘"]) assert.ok(!isPlainAsk(q), q);
});

test("explain: 목표 항목의 근거", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY], all: true });
  const need = goalNeeds(p, goals, { rows: history(), today: TODAY, links });
  const why = explain(p, { day: TODAY, goals: need });
  assert.equal(why("포트폴리오 사이트 만들기"), "이번 달 목표 「포트폴리오 사이트 만들기」 · 최근 7일 0번");
  assert.equal(why("논문 읽기"), "이번 주 목표 「논문 2편 읽기」 · 아직 0번");
});

// ---------- 2026-12-04 리뷰 고친 것 ----------
test("goalNeeds 는 원래 길이를 주고, 실제 시간 보정은 draftDay 가 한 번만 (두 배 상한 · was 가 맞게)", () => {
  const rows = withFocus(history(), "아침 러닝", () => 100); // 30분 잡고 실제 100분
  const p = buildProfile(rows, { today: TODAY, targets: [TODAY, addDays(TODAY, 1)], all: true });
  const need = goalNeeds(p, [{ id: "r", scope: "week", text: "아침 러닝 더 하기" }], { rows: rows.filter((r) => !(r.text.startsWith("아침 러닝") && r.day >= addDays(TODAY, -4))), today: TODAY, links: new Map([["r", ["아침 러닝"]]]) });
  assert.equal(need[0].mins, 30, "보정 전 길이");
  const it = draftDay(p, { day: addDays(TODAY, 1), extra: need }).find((x) => x.goal === "r");
  assert.equal(it.mins, 60); assert.equal(it.was, 30);
});

test("draftDay: 목표와 같은 습관이 지난 시각이라 빠지면 목표는 남은 좋은 시간에 따로 놓아요", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY], all: true });
  const need = [{ key: "아침 러닝", label: "아침 러닝 5km", mins: 30, kind: "goal", goal: "run", text: "러닝", scope: "week", why: "이번 주 목표 「러닝」 · 아직 0번" }];
  const d = draftDay(p, { day: TODAY, nowMin: 13 * 60, extra: need });
  const g = d.find((x) => x.goal === "run");
  assert.ok(g && g.start >= "13:00", JSON.stringify(d.map((x) => `${x.start} ${x.key}`)));
  assert.equal(g.why, "이번 주 목표 「러닝」 · 아직 0번");
});

test("draftWeek: 오늘 넣을 시간이 없으면 밀린 일은 다음 날로 넘어가요", () => {
  const days = weekDays(TODAY), p = buildProfile(history(), { today: TODAY, targets: days, all: true });
  const w = draftWeek(p, { days, today: TODAY, nowMin: 23 * 60 + 30, goals: [], takenOf: () => [] });
  const where = w.filter((d) => d.items.some((x) => x.key === "논문 읽기")).map((d) => d.day);
  assert.deepEqual(where, ["2026-12-05"]);
});

test("draftSayWeek: 요청한 날 수 · 범위로 말해요 (빈 날이 있어도)", () => {
  const days = weekDays("2026-11-30"), p = buildProfile(history(), { today: "2026-11-30", targets: days, all: true });
  const w = draftWeek(p, { days, today: "2026-11-30", goals: [], takenOf: (d) => (d === "2026-12-05" ? [] : []) }).filter((d) => d.day !== "2026-12-05");
  assert.match(draftSayWeek(p, w, { today: "2026-11-30", days }), /이번 주\(11\/30~12\/6\) 시간표/);
});

test("goalNeeds: weekLabel 로 '다음 주 목표' 라고 말해요", () => {
  const p = buildProfile(history(), { today: TODAY, targets: [TODAY], all: true });
  const need = goalNeeds(p, [{ id: "n", scope: "week", text: "포트폴리오 다듬기" }], { rows: history(), today: "2026-12-07", weekLabel: "다음 주" });
  assert.equal(need[0].why, "다음 주 목표 「포트폴리오 다듬기」 · 아직 0번");
});

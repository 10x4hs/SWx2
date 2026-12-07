// node --test scripts/phone-dock.test.mjs — 폰 Dock 나누기 (public/js/phone-dock.js)
import test from "node:test";
import assert from "node:assert/strict";
import { splitPhoneDock, PHONE_SLOTS, PHONE_Q } from "../public/js/phone-dock.js";

const K = ["nav:home", "nav:calendar", "nav:study", "nav:news", "nav:room", "nav:diary", "nav:biz", "page:p1"];

test("폰 Dock 은 내 순서 앞 5개와 더보기로 나눠요", () => {
  assert.equal(PHONE_SLOTS, 5);
  assert.equal(PHONE_Q, "(max-width: 860px)");
  const r = splitPhoneDock(K, "nav:calendar");
  assert.deepEqual(r.shelf, K.slice(0, 5));
  assert.deepEqual(r.over, ["nav:diary", "nav:biz", "page:p1"]);
  assert.equal(r.overCurrent, false);
});

test("앱이 5개 이하면 더보기가 없어요", () => {
  assert.deepEqual(splitPhoneDock(K.slice(0, 4)), { shelf: K.slice(0, 4), over: [], overCurrent: false });
  assert.deepEqual(splitPhoneDock(K.slice(0, 5)).over, []);
  assert.deepEqual(splitPhoneDock([]), { shelf: [], over: [], overCurrent: false });
  assert.deepEqual(splitPhoneDock(null), { shelf: [], over: [], overCurrent: false });
  assert.deepEqual(splitPhoneDock(["a", "", null, "b"]).shelf, ["a", "b"], "빈 칸은 건너뛰어요");
});

test("지금 앱이 더보기 쪽이면 더보기 버튼에 불이 들어와요", () => {
  assert.equal(splitPhoneDock(K, "nav:diary").overCurrent, true);
  assert.equal(splitPhoneDock(K, "nav:room").overCurrent, false, "5번째는 선반");
  assert.equal(splitPhoneDock(K, null).overCurrent, false);
  assert.equal(splitPhoneDock(K, "nav:none").overCurrent, false);
  assert.deepEqual(splitPhoneDock(K, null, 3).over.length, 5, "칸 수를 바꿀 수 있어요");
});

// 속성: 나누면 순서 그대로 · 빠지는 칸 없음 · 선반은 앞 n칸 (시드 고정 무작위 300번)
test("속성: 선반 + 더보기 = 원래 순서, 선반은 앞 n칸", () => {
  let seed = 20261207;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let i = 0; i < 300; i++) {
    const keys = Array.from({ length: Math.floor(rnd() * 14) }, (_, j) => `k${j}`), n = 1 + Math.floor(rnd() * 7);
    const cur = rnd() < 0.8 && keys.length ? keys[Math.floor(rnd() * keys.length)] : null;
    const r = splitPhoneDock(keys, cur, n);
    assert.deepEqual([...r.shelf, ...r.over], keys);
    assert.equal(r.shelf.length, Math.min(n, keys.length));
    assert.equal(r.overCurrent, cur != null && keys.indexOf(cur) >= n);
  }
});

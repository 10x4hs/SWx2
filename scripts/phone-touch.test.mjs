// node --test scripts/phone-touch.test.mjs — 폰 손맛 판단 (public/js/phone-touch.js)
import test from "node:test";
import assert from "node:assert/strict";
import { rollDir, swipeOut, SWIPE_PX, SWIPE_V } from "../public/js/phone-touch.js";

test("끝낸 수가 늘면 숫자가 위로, 줄면 아래로 굴러요", () => {
  assert.equal(rollDir(2, 3), "up");
  assert.equal(rollDir("2", "3"), "up", "data 속성 글자도");
  assert.equal(rollDir(3, 2), "down");
  assert.equal(rollDir(3, 3), null);
  assert.equal(rollDir(undefined, 3), null, "처음엔 굴리지 않아요");
  assert.equal(rollDir(null, 3), null);
  assert.equal(rollDir("", 3), null);
  assert.equal(rollDir("x", 3), null);
  assert.equal(rollDir(1, "y"), null);
  assert.equal(rollDir(0, 1), "up", "0 도 이전 값이에요");
});

test("토스트는 충분히 밀거나 빠르게 튕기면 닫혀요", () => {
  assert.equal(SWIPE_PX, 80); assert.equal(SWIPE_V, 0.5);
  assert.equal(swipeOut(81, 1000), true);
  assert.equal(swipeOut(-81, 1000), true, "왼쪽으로도");
  assert.equal(swipeOut(80, 1000), false, "딱 80 은 아직");
  assert.equal(swipeOut(40, 60), true, "빠르게 튕기면 (0.67px/ms)");
  assert.equal(swipeOut(40, 80), false, "0.5px/ms 는 아직");
  assert.equal(swipeOut(25, 10), true, "짧아도 아주 빠르면");
  assert.equal(swipeOut(24, 10), false, "24px 이하 떨림은 무시");
  assert.equal(swipeOut(60, 0), false, "시간 0 은 속도로 치지 않아요");
  assert.equal(swipeOut(undefined, 10), false);
});

test("속성: 밀기 판단은 방향과 상관없어요 (시드 고정 300번)", () => {
  let s = 7; const r = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let i = 0; i < 300; i++) {
    const dx = Math.round(r() * 300), ms = Math.round(r() * 800);
    assert.equal(swipeOut(dx, ms), swipeOut(-dx, ms));
    const a = Math.round(r() * 50), b = a + 1 + Math.round(r() * 50);
    assert.equal(rollDir(a, b), "up"); assert.equal(rollDir(b, a), "down"); assert.equal(rollDir(a, a), null);
  }
});

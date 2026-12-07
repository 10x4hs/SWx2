// 폰 손맛 (2026-12-07, bencho.dev 의 '손에 반응하는' 결을 참고 — 코드는 가져오지 않았어요)
//   rollDir: 숫자가 바뀔 때 굴러갈 방향 (day.js 요약 카드) · swipeOut: 토스트를 밀어서 닫을지 (util.js toast)
export const SWIPE_PX = 80, SWIPE_V = 0.5; // 80px 넘게 밀거나, 0.5px/ms 보다 빠르게 튕기면

/** prev → next: 늘면 "up", 줄면 "down", 같거나 처음(prev 없음)이면 null */
export function rollDir(prev, next) {
  if (prev == null || prev === "" || !Number.isFinite(Number(prev)) || !Number.isFinite(Number(next))) return null;
  return +next > +prev ? "up" : +next < +prev ? "down" : null;
}
/** dx: 옆으로 민 거리(px) · ms: 걸린 시간 → 닫을까 */
export function swipeOut(dx, ms) {
  const d = Math.abs(Number(dx) || 0);
  return d > SWIPE_PX || (d > 24 && ms > 0 && d / ms > SWIPE_V);
}

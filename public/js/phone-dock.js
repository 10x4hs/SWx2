// 폰 Dock (≤860px, 2026-12-07 v5 시안): 내 Dock 순서의 앞 5칸만 아래 선반에, 나머지는 '더보기' 격자로.
//   칸 = Dock 의 맨 위 항목 하나(앱 · 페이지 · 폴더). DOM 에서는 빼지 않고 CSS(.ph-over)로만 숨겨요 — 끌기 · 순서 저장 · 배지가 그대로 돌게.
export const PHONE_SLOTS = 5;
export const PHONE_Q = "(max-width: 860px)";

/** keys: Dock 칸 이름(data-dock) 순서 · cur: 지금 화면이 들어 있는 칸 이름(없으면 null) → { shelf, over, overCurrent } */
export function splitPhoneDock(keys, cur = null, n = PHONE_SLOTS) {
  const list = Array.isArray(keys) ? keys.filter(Boolean) : [];
  const shelf = list.slice(0, n), over = list.slice(n);
  return { shelf, over, overCurrent: cur != null && over.includes(cur) };
}

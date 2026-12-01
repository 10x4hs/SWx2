// SWx2 — Dock 에 보일 앱 (사람마다, 2026-12-01): 안 쓰는 앱은 Dock 에서 빼요. 없어지지 않고 '더보기' 타일 뒤로 가요 (dock-more.js).
//   저장: prefs.js 의 dock_hidden = 뺀 앱의 nav 키 목록 (계정이라 기기끼리 같아요)
//   한 번도 고른 적 없으면(값 없음) CIM · Obsidian 을 뺀 채로 시작해요 · 빈 목록 = 다 보이기
//   Home · Plan 은 늘 Dock 에 있어요 (뺄 수 없어요) · 잠긴 앱은 원래대로 '더보기'의 잠긴 줄 (사용 신청)
//   순서 · 폴더(users.dock_order · dock_folders)는 건드리지 않아요 — 뺀 앱은 그리기 전에만 걸러서, 다시 두면 원래 자리 · 폴더로 돌아와요
// 고르는 곳: 설정 → 화면 → 'Dock 에 보일 앱' · 더보기 창의 'Dock 에 다시 두기'
import { getPref, setPref } from "./prefs.js";

export const OFF_DEFAULT = ["cim", "brain"];
export const KEEP = new Set(["home", "calendar"]);

const offList = () => { const v = getPref("dock_hidden"); return Array.isArray(v) ? v.filter((k) => typeof k === "string") : OFF_DEFAULT; };
export const isOffDock = (key) => !KEEP.has(key) && offList().includes(key);
// 바꾸면 prefs.js 가 "trio:prefs" 를 알려요 → Dock(dock.js) · 설정 화면이 바로 다시 그려요
export function setOffDock(key, off) {
  if (KEEP.has(key) || isOffDock(key) === off) return;
  const rest = offList().filter((k) => k !== key);
  setPref("dock_hidden", off ? [...rest, key] : rest);
}

// 계획 ↔ 공부 앱 (2026-12-01): 오늘 공부 블록(plans.ref = '<앱>:<그날>')을 공부 앱이 저장할 때 끝냄으로 바꿔요.
// plans.js 와 따로 둔 까닭: mba.js · english.js 가 불러오는데, plans.js 는 hub.js(cloudflare:workers)를 끌고 와서 Node 검사(figs)에서 못 읽어요.
import { now } from "../http.js";

export const STUDY_APPS = ["english", "mba", "dev"];

// 그날 그 앱 블록이 아직 안 끝났고, 공부한 분이 블록 길이 이상이면 끝냄으로
export async function studyTick(env, userId, app, day, minutes) {
  if (!STUDY_APPS.includes(app) || !(minutes > 0)) return 0;
  const t = now();
  const r = await env.DB.prepare("UPDATE plans SET done = 1, done_at = ?, missed = 0, updated_at = ? WHERE user_id = ? AND ref = ? AND done = 0 AND (mins IS NULL OR mins <= ?)")
    .bind(t, t, userId, app + ":" + day, minutes).run();
  return r.meta?.changes || 0;
}

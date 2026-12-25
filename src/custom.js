// Dock 아이콘 우클릭 → Customize: 화면마다 내 CSS · HTML 을 덮어씌우고, Rename & icon 으로 이름 · 아이콘도 바꿔요. 본인만, 원본 파일은 그대로.
// 예전의 내 JS 칸은 없앴어요 (script-src 규칙: 'unsafe-eval' 없이). 저장돼 있던 js 는 지우지 않고 표에만 남겨요 —
//   새 js 는 받지 않고(보내도 무시 — 옛 탭은 아직 보내요), 화면에도 보내지 않고, 저장 · 이름 바꾸기 · 되돌리기에서도 그대로 둬요.
import { fail, json, body, now } from "./http.js";

const SLOT_RE = /^(nav:[a-z-]{1,20}|ui:[a-z-]{1,20}|page:[A-Za-z0-9-]{1,64})$/;
const MAX = 200_000; // 칸마다

export function registerCustom(on) {
  // js 만 남은 줄(되돌린 칸)은 꾸민 게 없는 것과 같아서 빼요
  on("GET", "/custom", async ({ env, user }) => {
    const { results } = await env.DB.prepare("SELECT slot, css, html, label, icon, updated_at FROM view_custom WHERE user_id = ? AND (css <> '' OR html <> '' OR label IS NOT NULL OR icon IS NOT NULL)").bind(user.id).all();
    return json({ custom: results });
  });

  // 꾸민 것 지우기: 남겨 둘 js 가 있으면 그 칸만 두고 비워요, 없으면 줄째 지워요
  const clear = (env, user, slot) => env.DB.batch([
    env.DB.prepare("DELETE FROM view_custom WHERE user_id = ? AND slot = ? AND js = ''").bind(user.id, slot),
    env.DB.prepare("UPDATE view_custom SET css = '', html = '', label = NULL, icon = NULL, updated_at = ? WHERE user_id = ? AND slot = ?").bind(now(), user.id, slot),
  ]);

  on("PUT", "/custom/:slot", async ({ req, env, user, params }) => {
    const slot = decodeURIComponent(params.slot);
    if (!SLOT_RE.test(slot)) fail(400, "Unknown slot.");
    const b = await body(req);
    const f = (k) => { const v = typeof b[k] === "string" ? b[k] : ""; if (v.length > MAX) fail(400, `${k.toUpperCase()} is too long.`); return v; };
    const css = f("css"), html = f("html");
    const label = String(b.label || "").trim().slice(0, 40) || null;
    const icon = /^(app:[a-z-]{1,20}|emoji:.{1,16}|url:https:\/\/\S{1,480})$/u.test(String(b.icon || "")) ? String(b.icon) : null;
    if (!css.trim() && !html.trim() && !label && !icon) {
      await clear(env, user, slot);
      return json({ custom: null });
    }
    const at = now();
    await env.DB.prepare(
      "INSERT INTO view_custom (user_id, slot, css, html, label, icon, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, slot) DO UPDATE SET css = excluded.css, html = excluded.html, label = excluded.label, icon = excluded.icon, updated_at = excluded.updated_at"
    ).bind(user.id, slot, css, html, label, icon, at).run();
    return json({ custom: { slot, css, html, label, icon, updated_at: at } });
  });

  on("DELETE", "/custom/:slot", async ({ env, user, params }) => {
    await clear(env, user, decodeURIComponent(params.slot));
    return json({ ok: true });
  });
}

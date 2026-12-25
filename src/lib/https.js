// http 로 온 요청 막기 + HSTS. workers.dev 는 우리 zone 이 아니라서 대시보드의 'Always Use HTTPS' 를 못 써요 → 여기서 해요.
//   첫 화면(GET · HEAD "/" · "/index.html") → 같은 주소의 https 로 영구 이동
//   그 밖의 Worker 주소(/api · /mcp · /oauth · /.well-known · /pf · /px · 웹소켓) → 넘기지 않고 거절.
//     넘겨 주면 토큰을 http 로 보내는 잘못된 설정이 조용히 계속 돌아가요 — 바로 실패해야 알아채요
//   내 컴퓨터 · 사설 IP(폰으로 보는 개발 서버)는 http 그대로
import { json } from "../http.js";

// 값은 public/_headers 와 같아야 해요 (scripts/https.test.mjs 가 맞춰 봐요). includeSubDomains · preload 는 안 붙여요
export const HSTS = "max-age=31536000";
const FIRST_SCREEN = new Set(["/", "/index.html"]); // wrangler.jsonc 의 assets.run_worker_first 에도 있어야 해요
const LOCAL = /^(localhost|\[::1\]|0\.0\.0\.0|127(\.\d+){3}|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2})$/;

// http 요청이면 대신 줄 응답, 그대로 지나가도 되면 null. 로그인 · DB · 크론보다 먼저 불러요
export function httpsGate(req, url) {
  if (url.protocol !== "http:" || LOCAL.test(url.hostname)) return null;
  const ws = /websocket/i.test(req.headers.get("upgrade") || ""); // 웹소켓은 첫 화면 주소로 와도 넘기지 않아요
  if (!ws && FIRST_SCREEN.has(url.pathname) && (req.method === "GET" || req.method === "HEAD")) {
    const to = new URL(url); to.protocol = "https:";
    return new Response(null, { status: 301, headers: { location: to.toString() } });
  }
  return json({ error: "https 로만 쓸 수 있어요. 주소를 https:// 로 바꿔 주세요. (HTTPS required)", code: "https_required" }, 403);
}

// https 로 나가는 Worker 응답에 HSTS. 정적 파일은 public/_headers 가 이미 붙여서 그대로 지나가요.
// 101(웹소켓)은 새로 만들면 연결이 끊길 수 있어서 손대지 않아요 — 이 주소의 HSTS 는 첫 화면이 이미 알려 줬어요
export function withHsts(res, url) {
  if (url.protocol !== "https:" || res.status === 101 || res.headers.has("strict-transport-security")) return res;
  const out = new Response(res.body, res); // 바깥에서 받아 온 응답은 헤더를 못 고쳐서 새로 만들어요
  out.headers.set("strict-transport-security", HSTS);
  return out;
}

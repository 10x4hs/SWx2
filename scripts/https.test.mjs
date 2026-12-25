// https 강제 · HSTS (src/lib/https.js) — 워커 입구(fetch)를 그대로 불러 봐요. 실제 wrangler dev 에서의 헤더는 smoke 의 https 구역
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { httpsGate, withHsts, HSTS } from "../src/lib/https.js";

// wrangler 가 묶어 줄 때만 되는 import 두 가지를 node 에 맞춰요: cloudflare:workers(hub.js)는 빈 껍데기로, 속성 없는 .json 은 type: json 으로
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith("cloudflare:")) return { url: "data:text/javascript,export class DurableObject {}", shortCircuit: true };
    return spec.endsWith(".json") ? { ...next(spec, ctx), importAttributes: { type: "json" } } : next(spec, ctx);
  },
});
const { default: worker } = await import("../src/worker.js");

const HOST = "swx2.example.workers.dev";
// 건드리면 터지는 env · ctx: http 요청은 로그인 · DB · 크론에 닿기 전에 끝나야 해요
const bomb = (name) => new Proxy({}, { get(_, k) { throw new Error(`${name}.${String(k)} 를 건드렸어요`); } });
const call = (url, init) => worker.fetch(new Request(url, init), bomb("env"), bomb("ctx"));

test("http 첫 화면은 같은 주소의 https 로 영구 이동 (길 · 쿼리 그대로)", async () => {
  for (const method of ["GET", "HEAD"]) for (const p of ["/", "/index.html", "/?af=1&t=%ED%95%9C%20%EA%B8%80", "/index.html?a=b&a=c"]) {
    const r = await call(`http://${HOST}${p}`, { method });
    assert.equal(r.status, 301, method + " " + p);
    assert.equal(r.headers.get("location"), `https://${HOST}${p}`);
    assert.equal(r.headers.get("strict-transport-security"), null); // http 응답에는 붙이지 않아요 (RFC 6797 7.2)
  }
});

test("http 로 온 나머지 Worker 주소는 넘기지 않고 JSON 으로 거절 — 로그인 · DB · 크론 전에", async () => {
  const auth = { authorization: "Bearer " + "x".repeat(40), cookie: "trio=x", "x-trio": "1" };
  const cases = [["GET", "/api/me"], ["POST", "/api/auth/login"], ["GET", "/api/v1"], ["GET", "/api/v1/plans/today"], ["OPTIONS", "/api/v1/plans/today"], ["POST", "/mcp"], ["GET", "/oauth/authorize?x=1"], ["POST", "/oauth/token"],
    ["GET", "/.well-known/oauth-authorization-server"], ["GET", "/pf/a/index.html"], ["GET", "/px/t/aaaa"], ["GET", "/api/room/ws"], ["GET", "/", "ws"], ["GET", "/index.html?a=1", "ws"], ["POST", "/"]];
  for (const [method, p, ws] of cases) {
    const r = await call(`http://${HOST}${p}`, { method, headers: { ...auth, ...(ws || p.endsWith("/ws") ? { upgrade: "WebSocket" } : {}) } });
    assert.equal(r.status, 403, method + " " + p);
    assert.equal(r.headers.get("location"), null);
    assert.match(r.headers.get("content-type"), /^application\/json/);
    const j = await r.json();
    assert.equal(j.code, "https_required"); assert.match(j.error, /https/);
  }
});

test("https 와 내 컴퓨터 · 사설 IP 의 http 는 그대로 지나가요", () => {
  const gate = (u) => { const url = new URL(u); return httpsGate(new Request(url), url); };
  for (const h of ["localhost:8787", "127.0.0.1:8828", "[::1]:8787", "0.0.0.0:8787", "10.0.0.5:8787", "172.16.0.2:8787", "172.31.255.1:8787", "192.168.0.12:8787"]) for (const p of ["/", "/api/me", "/mcp"]) assert.equal(gate(`http://${h}${p}`), null, h + p);
  for (const p of ["/", "/api/me"]) assert.equal(gate(`https://${HOST}${p}`), null);
  // 사설 IP 처럼 생겼지만 아닌 것
  for (const h of ["172.15.0.1", "172.32.0.1", "192.169.0.1", "11.0.0.1", "localhost.evil.com", "10.0.0.5.evil.com", "127.0.0.1.nip.io"]) assert.notEqual(gate(`http://${h}/`), null, h);
});

test("HSTS: https Worker 응답에 한 번 — 헤더를 못 고치는 응답 · 이미 붙은 응답 · 101", async () => {
  const S = new URL(`https://${HOST}/api/me`), H = "strict-transport-security";
  const frozen = Response.redirect("https://a.example/", 302); assert.throws(() => frozen.headers.set("a", "b"));
  const a = withHsts(frozen, S); assert.equal(a.headers.get(H), HSTS); assert.equal(a.status, 302); assert.equal(a.headers.get("location"), "https://a.example/");
  const b = withHsts(new Response("몸통", { status: 418, headers: { "content-security-policy": "sandbox", etag: '"1"' } }), S);
  assert.deepEqual([b.status, b.headers.get("content-security-policy"), b.headers.get("etag"), b.headers.get(H), await b.text()], [418, "sandbox", '"1"', HSTS, "몸통"]);
  const has = new Response("", { headers: { [H]: HSTS } }); assert.equal(withHsts(has, S), has); assert.equal(has.headers.get(H), HSTS);
  const ws = { status: 101, headers: new Headers(), webSocket: {} }; assert.equal(withHsts(ws, S), ws);
  const plain = new Response("x"); assert.equal(withHsts(plain, new URL("http://localhost:8787/api/me")), plain); assert.equal(plain.headers.get(H), null);
});

test("https 첫 화면은 ASSETS 가 준 응답 그대로 (304 · ETag · 헤더)", async () => {
  const from = new Response(null, { status: 304, headers: { etag: '"e"', "strict-transport-security": HSTS } });
  const r = await worker.fetch(new Request(`https://${HOST}/`, { headers: { "if-none-match": '"e"' } }), { ASSETS: { fetch: async (q) => { assert.equal(q.headers.get("if-none-match"), '"e"'); return from; } } }, bomb("ctx"));
  assert.equal(r, from);
});

test("설정: _headers 의 HSTS 값이 같고, 첫 화면만 Worker 를 더 거쳐요", () => {
  const headers = readFileSync(new URL("../public/_headers", import.meta.url), "utf8");
  assert.deepEqual([...headers.matchAll(/^\s+Strict-Transport-Security:\s*(.+)$/gim)].map((m) => m[1].trim()), [HSTS]);
  const list = /"run_worker_first":\s*(\[[^\]]*\])/.exec(readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
  assert.deepEqual(JSON.parse(list[1]).sort(), ["/", "/.well-known/*", "/api/*", "/index.html", "/mcp", "/oauth/*", "/pf/*", "/px/*"].sort());
});

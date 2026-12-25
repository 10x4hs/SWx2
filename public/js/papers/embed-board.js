// /papers/embed — 옵시디언 노트 안 <iframe> 용 논문 현황판 (인라인 스크립트는 script-src 가 막아서 파일로)
const app = document.getElementById("app");
const hp = new URLSearchParams(location.hash.slice(1));
const token = hp.get("t") || "";
const NOTE = !token && hp.get("mode") === "note"; // 앱 노트 안: 로그인 그대로, 링크는 앱 화면에서 열기
if (NOTE) document.documentElement.classList.add("note");
const TGT = NOTE ? 'target="_top"' : 'target="_blank" rel="noopener"';
if (hp.get("theme")) document.documentElement.dataset.theme = hp.get("theme");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ini = (n) => (String(n || "").trim()[0] || "?").toUpperCase();
const STEPS = [["read", "읽기"], ["quiz", "퀴즈"], ["explain", "3분 설명"]];
const stVar = (c) => (c === "sand" ? "var(--t-sand)" : `var(--c-${c})`);
const diff = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
let idx = null, prog = null, busy = false;

async function api(method, path, body) {
  const url = NOTE ? (path === "/check" ? "/api/papers/check" : "/api/papers/progress") : "/api/papers/t/" + encodeURIComponent(token) + path;
  const r = await fetch(url, { method, credentials: "same-origin", headers: { "content-type": "application/json", "x-trio": "1" }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || "불러오지 못했어요."); e.status = r.status; throw e; }
  return d;
}
const n = (m, id) => STEPS.filter(([k]) => m?.checks?.[id]?.[k]).length;
const color = (i) => `var(--m${i % 3})`;

function paint() {
  const today = prog.today, me = prog.members.find((m) => m.user_id === prog.me), ended = prog.ended;
  const left = diff(today, idx.until);
  const big = ended ? "스프린트 끝" : today < idx.start ? `D-${diff(today, idx.start)}` : left === 0 ? "마지막 날" : `D-${left}`;
  const dueIds = idx.days.filter((d) => d.day < today).flatMap((d) => d.papers);
  const team = prog.members.map((m, i) => {
    const done = idx.papers.reduce((s, p) => s + n(m, p.id), 0), pct = Math.round((done / prog.total) * 100);
    const behind = Math.max(0, dueIds.length * 3 - dueIds.reduce((s, id) => s + n(m, id), 0));
    const papers = idx.papers.filter((p) => n(m, p.id) === 3).length;
    return `<div class="mem" style="--c:${color(i)}"><span class="av">${esc(ini(m.name))}</span>
      <span><span style="display:flex;justify-content:space-between;gap:8px;font-size:13px"><b>${esc(m.name)}${m.user_id === prog.me ? ' <span class="faint">(나)</span>' : ""}</b>${behind && !ended ? `<span class="behind">밀린 칸 ${behind}</span>` : ""}</span>
      <span class="bar"><i style="width:${pct}%"></i></span></span>
      <span class="pct num">${pct}% <small>${papers}/16편</small></span></div>`;
  }).join("");
  const days = idx.days.map((d) => `<div class="day ${d.day === today ? "today" : ""}"><b>${esc(d.label)}</b><span class="faint">${esc(d.theme)}</span></div>` + d.papers.map((id) => {
    const p = idx.papers.find((x) => x.id === id), st = idx.stages.find((s) => s.n === p.stage), k = n(me, id);
    return `<div class="row ${k === 3 ? "done" : ""} ${d.day < today && k < 3 ? "late" : ""}" style="--st:${stVar(st.color)}">
      <span class="t"><i></i><a href="/#/papers/${id}" ${TGT}><b>${esc(p.title)}</b></a><span class="faint">${esc(st.short)} · ${p.year}</span></span>
      <span class="steps ${ended ? "ro" : ""}">${STEPS.map(([s, l]) => { const on = !!me?.checks?.[id]?.[s]; return `<label class="${on ? "on" : ""}"><input type="checkbox" data-p="${id}" data-s="${s}" ${on ? "checked" : ""} ${ended ? "disabled" : ""}>${l}</label>`; }).join("")}</span>
      <span class="who">${prog.members.map((m, i) => { const q = n(m, id); return `<span class="av sm ${q === 3 ? "full" : q ? "part" : "none"}" style="--c:${color(i)}" title="${esc(m.name)} ${q}/3">${esc(ini(m.name))}</span>`; }).join("")}</span>
    </div>`;
  }).join("")).join("");
  app.innerHTML = `
    <header><div><div class="eyebrow">논문 스프린트 · 10.1 – 10.5 · ${esc(me?.name || "")}</div><h1 class="num">${big}</h1>
      <p class="sub">${ended ? "끝났어요. 이 노트는 지워도 돼요." : esc(idx.goal)}</p></div>
      <a class="open" href="/#/papers" ${TGT}>${NOTE ? "공부하러 가기 ›" : "앱에서 공부하기 ↗"}</a></header>
    <section class="card"><h2>우리 셋 <span class="faint num">${prog.total}칸 = 16편 × 3단계</span></h2>${team}</section>
    <section>${days}</section>
    <div class="foot"><span>${ended ? "결과만 볼 수 있어요" : "체크하면 셋에게 바로 보여요 · 30초마다 새로 고침"}</span><span class="num" id="at"></span></div>`;
  document.getElementById("at").textContent = "갱신 " + new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
}

app.addEventListener("change", async (e) => {
  const cb = e.target.closest("input[data-p]");
  if (!cb || busy) return;
  busy = true;
  const lab = cb.parentElement; lab.classList.toggle("on", cb.checked);
  try { prog = await api("PUT", "/check", { paper: cb.dataset.p, step: cb.dataset.s, done: cb.checked }); paint(); }
  catch (err) { cb.checked = !cb.checked; lab.classList.toggle("on", cb.checked); alert(err.message); }
  finally { busy = false; }
});

async function load() {
  try {
    if (!token && !NOTE) throw Object.assign(new Error("노트의 주소가 잘렸어요. 앱에서 '옵시디언에 넣기'로 다시 받아 주세요."), { status: 404 });
    [idx, prog] = await Promise.all([idx || fetch("/papers/index.json", { cache: "no-cache" }).then((r) => r.json()), api("GET", "")]);
    if (!busy) paint();
  } catch (e) {
    app.innerHTML = `<div class="msg"><b>${e.status === 404 ? "이 판은 열 수 없어요" : e.status === 401 ? "로그인이 필요해요" : "연결이 안 돼요"}</b>${esc(e.message)}</div>`;
  }
}
// 노트 안에 끼워졌으면 내 높이를 알려서 안쪽 스크롤이 없게
if (window.parent !== window) new ResizeObserver(() => parent.postMessage({ type: "papers-embed-height", h: document.documentElement.scrollHeight }, location.origin)).observe(document.body);
load();
setInterval(() => { if (!document.hidden && !busy) load(); }, 30000);

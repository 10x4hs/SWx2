// 화면 꾸미기를 첫 화면 전에 맞춰요 (깜빡임 없이) — js/theme.js 와 같은 규칙. 기본은 다크 (레퍼런스 영상 4개 중 3개가 어두운 무대).
// index.html <head> 가 보통 스크립트로 불러요 (type=module · async · defer 를 붙이면 안 돼요 — 첫 화면이 그려지기 전에 끝나야 해요).
// index.html 안에 있던 걸 뺐어요: script-src 'self' 는 인라인 스크립트를 막아요 (public/_headers · docs/guide/security.md)
(function () {
  var pf = document.createElement("link"); pf.rel = "stylesheet"; pf.href = "https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.css"; document.head.appendChild(pf);
  var d = document.documentElement, p = {}, mq = function (q) { try { return matchMedia(q).matches; } catch (e) { return false; } };
  try { p = JSON.parse(localStorage.getItem("trio-ui") || "null") || { theme: localStorage.getItem("trio-theme") }; } catch (e) {}
  d.dataset.theme = p.theme === "auto" ? (mq("(prefers-color-scheme: light)") ? "light" : "dark") : p.theme === "light" ? "light" : "dark";
  if (/^(ash|sand|sage|aurora|smoke|tide|bloom|ember|grove|dusk|hills|bay|dune|peach|lagoon|nebula|prism|flow|lava|drift)$/.test(p.wall)) d.dataset.wall = p.wall;
  if (/^(multi|blue|indigo|purple|pink|red|orange|yellow|green|teal|graphite)$/.test(p.accent)) d.dataset.accent = p.accent;
  if (p.glass === "clear") d.dataset.glass = "clear";
  if (p.solid === true || mq("(prefers-reduced-transparency: reduce)")) d.dataset.solid = "1";
  if (/^(soft|medium|strong)$/.test(p.fx)) d.dataset.fx = p.fx;
  if (/^(s|l|xl)$/.test(p.size)) d.dataset.size = p.size;
  if (/^(round|square)$/.test(p.radius)) d.dataset.radius = p.radius;
  var gf = { round: "Gowun+Dodum", serif: "Noto+Serif+KR:wght@400;600;700", hand: "Gaegu:wght@400;700", mono: "JetBrains+Mono:wght@400;600" };
  if (/^(pretendard|system|round|serif|hand|mono)$/.test(p.font)) {
    d.dataset.font = p.font;
    if (gf[p.font]) { var l = document.createElement("link"); l.rel = "stylesheet"; l.id = "thm-font-" + p.font; l.href = "https://fonts.googleapis.com/css2?family=" + gf[p.font] + "&display=swap"; document.head.appendChild(l); }
  }
})();

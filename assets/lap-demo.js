/* Demo: o problema de Dirichlet numa grade.  Depende de lap-core.js.
 * Esquerda: o domínio, colorido pelo valor atual.  Direita: a distância à solução, varredura a varredura. */
(function () {
  "use strict";
  var K = window.LapCore, root = document.getElementById("demo-lap");
  if (!K || !root) return;

  var $ = function (id) { return document.getElementById(id); };
  var selDom = $("lap-dom"), selDado = $("lap-dado"), rK = $("lap-k"), oK = $("lap-kv"),
      btn = $("lap-play"), read = $("lap-readout"), cG = $("lap-grade"), cC = $("lap-conv");

  var M = 15, KMAX = 600, k = 0, playing = false, raf = 0, lastTs = 0;
  var cache = { chave: null };

  function fmt(n, d) { return n.toFixed(d == null ? 2 : d).replace(".", ",").replace("-", "−"); }
  function fmtE(x) { return x <= 0 ? "0" : (x >= 0.01 ? x.toFixed(4) : x.toExponential(1)).replace(".", ",").replace("-", "−"); }
  function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  function colors() { return { ink: css("--ink"), soft: css("--ink-soft"), rule: css("--rule"), carac: css("--carac"), choque: css("--choque"), paper: css("--paper") }; }
  function setup(canvas) {
    var dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    var ctx = canvas.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  }
  function parse(h) { h = h.replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, f) {
    var A = parse(a), B = parse(b); if (A.some(isNaN) || B.some(isNaN)) return b;
    return "rgb(" + A.map(function (x, i) { return Math.round(x + (B[i] - x) * f); }).join(",") + ")";
  }
  /* escala divergente ancorada no zero: negativo = carac, zero = paper, positivo = choque */
  function cor(v, amp, col) {
    var t = amp > 0 ? v / amp : 0;
    if (t >= 0) return mix(col.paper, col.choque, Math.pow(Math.min(1, t), 0.8));
    return mix(col.paper, col.carac, Math.pow(Math.min(1, -t), 0.8));
  }

  function model() {
    var chave = selDom.value + "|" + selDado.value;
    if (cache.chave === chave) return cache;
    var dom = K.dominio(M, selDom.value), g = K.dadoFronteira(dom, selDado.value);
    var u = K.resolveDirichlet(dom.n, dom.edges, dom.fronteira, g), viz = K.vizinhos(dom.n, dom.edges);
    var v = g.map(function (x, i) { return dom.fronteira[i] ? x : 0 ; }), hist = [v.slice()], dist = [], i;
    var dmax = function (a) { var d = 0; for (var j = 0; j < a.length; j++) d = Math.max(d, Math.abs(a[j] - u[j])); return d; };
    dist.push(dmax(v));
    for (i = 1; i <= KMAX; i++) { v = K.jacobi(viz, dom.fronteira, v); hist.push(v.slice()); dist.push(dmax(v)); }
    var lo = Infinity, hi = -Infinity;
    for (i = 0; i < dom.n; i++) if (dom.fronteira[i]) { lo = Math.min(lo, g[i]); hi = Math.max(hi, g[i]); }
    cache = { chave: chave, dom: dom, g: g, u: u, viz: viz, hist: hist, dist: dist, lo: lo, hi: hi };
    return cache;
  }

  function drawGrade(C, v, col) {
    var P = setup(cG), ctx = P.ctx, dom = C.dom, m = dom.m;
    var lado = Math.min(P.w, P.h) - 14, x0 = (P.w - lado) / 2, y0 = (P.h - lado) / 2, s = lado / m;
    var amp = Math.max(Math.abs(C.lo), Math.abs(C.hi));
    ctx.fillStyle = mix(col.paper, col.rule, 0.5);           // o que está fora do domínio
    ctx.fillRect(x0, y0, lado, lado);
    dom.cel.forEach(function (cr, i) {
      var x = x0 + cr[0] * s, y = y0 + cr[1] * s;
      ctx.fillStyle = cor(v[i], amp, col);
      ctx.fillRect(x, y, s + 0.6, s + 0.6);
    });
    // contorno das células de fronteira
    ctx.lineWidth = 1.4;
    dom.cel.forEach(function (cr, i) {
      if (!dom.fronteira[i]) return;
      ctx.strokeStyle = dom.ilha[i] ? col.ink : col.soft;
      ctx.strokeRect(x0 + cr[0] * s + 0.7, y0 + cr[1] * s + 0.7, s - 1.4, s - 1.4);
    });
    ctx.strokeStyle = col.rule; ctx.lineWidth = 1;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, lado, lado);
  }

  function drawConv(C, col) {
    var P = setup(cC), ctx = P.ctx, l = 50, r = 12, t = 14, b = 30, w = P.w - l - r, h = P.h - t - b;
    var EMIN = -17, EMAX = 1;                                  // expoentes de 10 no eixo y
    var X = function (kk) { return l + kk / KMAX * w; };
    var Y = function (d) { var e = Math.log10(Math.max(d, 1e-300)); return t + (EMAX - Math.min(EMAX, Math.max(EMIN, e))) / (EMAX - EMIN) * h; };
    ctx.font = "12px sans-serif"; ctx.lineWidth = 1;
    ctx.strokeStyle = col.rule; ctx.fillStyle = col.soft; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (var e = EMAX; e >= EMIN; e -= 3) {
      var py = Math.round(Y(Math.pow(10, e))) + 0.5;
      ctx.beginPath(); ctx.moveTo(l, py); ctx.lineTo(l + w, py); ctx.stroke();
      ctx.fillText(e === 0 ? "1" : "10" + String(e).replace("-", "⁻").replace(/\d/g, function (c) { return "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c]; }), l - 6, py);
    }
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (var kk = 0; kk <= KMAX; kk += 150) { var px = Math.round(X(kk)) + 0.5; ctx.beginPath(); ctx.moveTo(px, t); ctx.lineTo(px, t + h); ctx.stroke(); ctx.fillText(String(kk), px, t + h + 6); }
    ctx.fillStyle = col.ink; ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.fillText("varreduras", P.w - r, P.h - 2);
    ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText("distância à solução", l + 6, 0);
    ctx.save(); ctx.beginPath(); ctx.rect(l, t, w, h); ctx.clip();
    ctx.strokeStyle = col.carac; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.beginPath();
    for (var j = 0; j <= KMAX; j++) { var x = X(j), y = Y(C.dist[j]); if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke();
    ctx.restore();
    var xk = X(k), yk = Y(C.dist[k]);
    ctx.strokeStyle = col.ink; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(xk, t); ctx.lineTo(xk, t + h); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = col.choque; ctx.beginPath(); ctx.arc(xk, yk, 4, 0, 6.2832); ctx.fill();
  }

  function draw() {
    var C = model(), col = colors(), v = C.hist[k], dom = C.dom, i;
    oK.textContent = String(k);
    drawGrade(C, v, col); drawConv(C, col);
    var mn = Infinity, mx = -Infinity;
    for (i = 0; i < dom.n; i++) if (!dom.fronteira[i]) { mn = Math.min(mn, v[i]); mx = Math.max(mx, v[i]); }
    read.innerHTML =
      "<span>varreduras: <b>" + k + "</b></span>" +
      "<span>distância à solução: <b>" + fmtE(C.dist[k]) + "</b></span>" +
      "<span>resíduo máximo de Lu: <b>" + fmtE(K.residuo(dom.n, dom.edges, dom.fronteira, v)) + "</b></span>" +
      "<span>interior: de <b>" + fmt(mn, 3) + "</b> a <b>" + fmt(mx, 3) + "</b> (fronteira: " + fmt(C.lo, 2) + " a " + fmt(C.hi, 2) + ")</span>" +
      "<span>energia: <b>" + fmt(K.energia(dom.edges, v), 3) + "</b> (mínimo: " + fmt(K.energia(dom.edges, C.u), 3) + ")</span>";
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; draw(); }); }

  selDom.addEventListener("change", function () { k = 0; rK.value = 0; schedule(); });
  selDado.addEventListener("change", function () { k = 0; rK.value = 0; schedule(); });
  rK.addEventListener("input", function () { k = Math.round(parseFloat(rK.value)); schedule(); });
  btn.addEventListener("click", function () {
    playing = !playing; btn.textContent = playing ? "⏸ Pausar" : "▶ Relaxar";
    if (playing) { if (k >= KMAX) { k = 0; rK.value = 0; } lastTs = 0; requestAnimationFrame(tick); }
  });
  function tick(ts) {
    if (!playing) return;
    if (lastTs) { k = Math.min(KMAX, k + Math.max(1, Math.round((ts - lastTs) / 1000 * 90))); rK.value = k; }
    lastTs = ts; draw();
    if (k >= KMAX) { playing = false; btn.textContent = "▶ Relaxar"; return; }
    requestAnimationFrame(tick);
  }
  window.addEventListener("resize", schedule);
  if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(root);
  document.addEventListener("themechange", schedule);

  rK.min = 0; rK.max = KMAX; rK.step = 1; rK.value = 0;
  schedule();
})();

/* Demo de "Um polígono é um vetor de C^n".  Depende de poli-core.js.
 * Esquerda: o polígono (vértices arrastáveis) e a soma parcial dos primeiros modos.
 * Direita: os n pedaços ẑ_k f_k, cada um um polígono regular percorrido k vezes. */
(function () {
  "use strict";
  var P = window.PoliCore, root = document.getElementById("demo-poli");
  if (!P || !root) return;
  var $ = function (id) { return document.getElementById(id); };
  var sel = $("pl-preset"), rM = $("pl-m"), oM = $("pl-mv"), bRnd = $("pl-rand"), bRst = $("pl-reset"),
      chkEsc = $("pl-escala"), read = $("pl-readout"), cZ = $("pl-z-canvas"), cK = $("pl-k-canvas");
  var z = null, n = 0, raf = 0, mapZ = null, arrastando = -1;

  function fmt(v, d) { return v.toFixed(d == null ? 2 : d).replace(".", ",").replace("-", "−"); }
  function css(k) { return getComputedStyle(document.documentElement).getPropertyValue(k).trim(); }
  function colors() {
    return { ink: css("--ink"), soft: css("--ink-soft"), rule: css("--rule"),
             carac: css("--carac"), choque: css("--choque"), ok: css("--ok"), paper: css("--paper") };
  }
  function alpha(hex, a) {
    hex = (hex || "").replace("#", ""); if (hex.length === 3) hex = hex.replace(/./g, "$&$&");
    var p = [0, 2, 4].map(function (i) { return parseInt(hex.substr(i, 2), 16); });
    return p.some(isNaN) ? hex : "rgba(" + p.join(",") + "," + a + ")";
  }
  function setup(canvas) {
    var dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    var ctx = canvas.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  }
  function caminho(ctx, pts, M) {
    ctx.beginPath();
    for (var j = 0; j < pts.length; j++) {
      var p = M(pts[j]);
      if (j) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
    }
    ctx.closePath();
  }

  function carrega(key) {
    var pr = P.PRESETS[key];
    n = pr.n; z = pr.z.map(function (p) { return { x: p.x, y: p.y }; });
    rM.max = String(n); if (+rM.value > n) rM.value = String(n);
  }
  function sorteia() {
    var j, a, r;
    for (j = 0; j < n; j++) {
      a = 2 * Math.PI * j / n + (Math.random() - 0.5) * 1.1;
      r = 0.35 + Math.random() * 0.75;
      z[j] = { x: r * Math.cos(a), y: r * Math.sin(a) };
    }
  }

  /* ---------- painel do polígono ---------- */
  function drawZ(zh, m, col) {
    var S = setup(cZ), ctx = S.ctx, pad = 18;
    var esc = Math.min(S.w - 2 * pad, S.h - 2 * pad) / 2.9;
    var M = function (p) { return { x: S.w / 2 + p.x * esc, y: S.h / 2 - p.y * esc }; };
    mapZ = { M: M, inv: function (sx, sy) { return { x: (sx - S.w / 2) / esc, y: (S.h / 2 - sy) / esc }; } };

    ctx.strokeStyle = alpha(col.rule, 0.9); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, S.h / 2); ctx.lineTo(S.w - pad, S.h / 2);
    ctx.moveTo(S.w / 2, pad); ctx.lineTo(S.w / 2, S.h - pad); ctx.stroke();

    /* o polígono */
    caminho(ctx, z, M);
    ctx.strokeStyle = alpha(col.soft, 0.85); ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);

    /* a soma parcial */
    var pp = P.parcial(zh, m, n);
    caminho(ctx, pp, M);
    ctx.fillStyle = alpha(col.carac, 0.13); ctx.fill();
    ctx.strokeStyle = col.carac; ctx.lineWidth = 2.6; ctx.stroke();
    var j, p;
    for (j = 0; j < n; j++) { p = M(pp[j]); ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, 2 * Math.PI); ctx.fillStyle = col.carac; ctx.fill(); }

    /* vértices arrastáveis */
    for (j = 0; j < n; j++) {
      p = M(z[j]);
      ctx.beginPath(); ctx.arc(p.x, p.y, j === arrastando ? 7 : 5.2, 0, 2 * Math.PI);
      ctx.fillStyle = col.paper; ctx.fill();
      ctx.strokeStyle = col.ink; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = col.soft; ctx.font = "11px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(j), p.x, p.y);
    }
    ctx.fillStyle = col.soft; ctx.font = "12px sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("arraste os vértices", 8, 6);
  }

  /* ---------- painel dos modos ---------- */
  function drawK(zh, m, col) {
    var S = setup(cK), ctx = S.ctx;
    var cols = n <= 4 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols);
    var cw = S.w / cols, ch = S.h / rows, pad = 13;
    var ord = P.ordem(n), usados = {}, t;
    for (t = 0; t < m && t < ord.length; t++) usados[ord[t]] = true;

    var comum = chkEsc.checked, raio = Math.min(cw - 2 * pad, ch - 2 * pad) / 2;
    var rmax = 0, k;
    for (k = 1; k < n; k++) rmax = Math.max(rmax, P.mod(zh[k]) / Math.sqrt(n));
    if (rmax < 1e-9) rmax = 1;

    for (k = 0; k < n; k++) {
      var cx = (k % cols) * cw + cw / 2, cy = Math.floor(k / cols) * ch + ch / 2 + 2;
      var on = !!usados[k], cor = on ? (k === 0 ? col.ok : col.carac) : alpha(col.soft, 0.32);
      var mk = P.modo(zh, k, n), r = P.mod(zh[k]) / Math.sqrt(n);
      /* escala comum: tamanhos relativos verdadeiros.  Própria: cada modo preenche a célula. */
      var esc = comum ? raio / rmax : (r > 1e-9 ? raio / r : 0);
      var M = (function (cx, cy, esc) { return function (p) { return { x: cx + p.x * esc, y: cy - p.y * esc }; }; })(cx, cy, esc);

      if (r * esc > 2.5) {
        ctx.strokeStyle = alpha(col.rule, on ? 0.9 : 0.45); ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
        ctx.beginPath(); ctx.arc(cx, cy, r * esc, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
      }
      if (k === 0 || r * esc < 2.5) {           /* o modo 0 é um ponto: cinco vértices empilhados */
        ctx.beginPath(); ctx.arc(cx, cy, k === 0 ? 4.4 : 3.2, 0, 2 * Math.PI); ctx.fillStyle = cor; ctx.fill();
      } else {
        caminho(ctx, mk, M);
        ctx.strokeStyle = cor; ctx.lineWidth = on ? 2.2 : 1.3; ctx.stroke();
      }
      ctx.fillStyle = on ? col.ink : alpha(col.soft, 0.55);
      ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillText("k = " + k, cx, Math.floor(k / cols) * ch + 2);
      ctx.font = "11px sans-serif"; ctx.fillStyle = alpha(on ? col.ink : col.soft, 0.75);
      ctx.fillText("|ẑ| = " + fmt(P.mod(zh[k])), cx, Math.floor(k / cols) * ch + ch - 15);
    }
  }

  function draw() {
    var col = colors(), zh = P.dft(z), m = parseInt(rM.value, 10);
    oM.textContent = String(m);
    drawZ(zh, m, col); drawK(zh, m, col);
    var ord = P.ordem(n), lista = [], k;
    for (k = 0; k < n; k++) lista.push("|ẑ<sub>" + k + "</sub>| = <b>" + fmt(P.mod(zh[k])) + "</b>");
    read.innerHTML = "<span>ordem de entrada: <b>" + ord.join(", ") + "</b></span><span>" + lista.join("</span><span>") + "</span>";
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; draw(); }); }

  /* ---------- arrastar ---------- */
  function pos(ev) {
    var r = cZ.getBoundingClientRect();
    return { sx: ev.clientX - r.left, sy: ev.clientY - r.top };
  }
  cZ.addEventListener("pointerdown", function (ev) {
    if (!mapZ) return;
    var q = pos(ev), melhor = -1, dmin = 16, j, p, d;
    for (j = 0; j < n; j++) {
      p = mapZ.M(z[j]); d = Math.hypot(p.x - q.sx, p.y - q.sy);
      if (d < dmin) { dmin = d; melhor = j; }
    }
    if (melhor >= 0) { arrastando = melhor; cZ.setPointerCapture(ev.pointerId); ev.preventDefault(); schedule(); }
  });
  cZ.addEventListener("pointermove", function (ev) {
    if (arrastando < 0 || !mapZ) return;
    var q = pos(ev), w = mapZ.inv(q.sx, q.sy);
    z[arrastando] = { x: Math.max(-1.4, Math.min(1.4, w.x)), y: Math.max(-1.4, Math.min(1.4, w.y)) };
    ev.preventDefault(); schedule();
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (e) {
    cZ.addEventListener(e, function () { if (arrastando >= 0) { arrastando = -1; schedule(); } });
  });
  cZ.style.touchAction = "none";

  sel.addEventListener("change", function () { carrega(sel.value); rM.value = rM.max; schedule(); });
  rM.addEventListener("input", schedule);
  chkEsc.addEventListener("change", schedule);
  bRnd.addEventListener("click", function () { sorteia(); schedule(); });
  bRst.addEventListener("click", function () { carrega(sel.value); rM.value = rM.max; schedule(); });
  window.addEventListener("resize", schedule);
  if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(root);
  document.addEventListener("themechange", schedule);

  carrega(sel.value); rM.value = rM.max; schedule();
})();

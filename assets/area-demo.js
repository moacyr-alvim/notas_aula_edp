/* Demo de "O produto interno de dois polígonos".  Depende de poli-core.js e area-core.js.
 * Esquerda: o polígono (vértices arrastáveis), pintado conforme o sinal da área.
 * Direita: o que cada modo contribui para a área, |ẑ_k|² A(f_k), e a soma, que é a área. */
(function () {
  "use strict";
  var P = window.PoliCore, A = window.AreaCore, root = document.getElementById("demo-area");
  if (!P || !A || !root) return;
  var $ = function (id) { return document.getElementById(id); };
  var sel = $("ar-preset"), bRnd = $("ar-rand"), bRst = $("ar-reset"),
      read = $("ar-readout"), cZ = $("ar-z-canvas"), cB = $("ar-b-canvas");
  var z = null, n = 0, raf = 0, mapZ = null, arrastando = -1;

  function fmt(v, d) { return v.toFixed(d == null ? 3 : d).replace(".", ",").replace("-", "−"); }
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

  function carrega(key) {
    var pr = A.PRESETS[key];
    n = pr.n; z = pr.z.map(function (p) { return { x: p.x, y: p.y }; });
  }
  function sorteia() {
    var j, a, r;
    for (j = 0; j < n; j++) {
      a = 2 * Math.PI * j / n + (Math.random() - 0.5) * 1.2;
      r = 0.35 + Math.random() * 0.75;
      z[j] = { x: r * Math.cos(a), y: r * Math.sin(a) };
    }
  }

  /* ---------- o polígono ---------- */
  function drawZ(col) {
    var S = setup(cZ), ctx = S.ctx, pad = 18;
    var esc = Math.min(S.w - 2 * pad, S.h - 2 * pad) / 2.9;
    var M = function (p) { return { x: S.w / 2 + p.x * esc, y: S.h / 2 - p.y * esc }; };
    mapZ = { M: M, inv: function (sx, sy) { return { x: (sx - S.w / 2) / esc, y: (S.h / 2 - sy) / esc }; } };

    ctx.strokeStyle = alpha(col.rule, 0.9); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, S.h / 2); ctx.lineTo(S.w - pad, S.h / 2);
    ctx.moveTo(S.w / 2, pad); ctx.lineTo(S.w / 2, S.h - pad); ctx.stroke();

    var ar = A.area(z), j, p;
    ctx.beginPath();
    for (j = 0; j < n; j++) { p = M(z[j]); if (j) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
    ctx.closePath();
    ctx.fillStyle = alpha(ar >= 0 ? col.carac : col.choque, 0.16);
    ctx.fill("evenodd");
    ctx.strokeStyle = ar >= 0 ? col.carac : col.choque; ctx.lineWidth = 2.4; ctx.stroke();

    /* a seta no primeiro lado mostra o sentido do percurso */
    var a0 = M(z[0]), a1 = M(z[1 % n]), ang = Math.atan2(a1.y - a0.y, a1.x - a0.x);
    var mx = (a0.x + a1.x) / 2, my = (a0.y + a1.y) / 2;
    ctx.save(); ctx.translate(mx, my); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, 4.5); ctx.lineTo(-4, -4.5); ctx.closePath();
    ctx.fillStyle = ar >= 0 ? col.carac : col.choque; ctx.fill(); ctx.restore();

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
    ctx.textAlign = "right";
    ctx.fillStyle = Math.abs(ar) < 5e-4 ? col.soft : (ar > 0 ? col.carac : col.choque);
    ctx.fillText("área " + fmt(ar) + (Math.abs(ar) < 5e-4 ? "" : (ar > 0 ? "  (anti-horário)" : "  (horário)")), S.w - 8, 6);
  }

  /* ---------- o que cada modo contribui ---------- */
  function drawB(zh, col) {
    var S = setup(cB), ctx = S.ctx, l = 34, r = 14, tp = 22, b = 34;
    var w = S.w - l - r, h = S.h - tp - b;
    var cont = A.areaModos(zh, n), total = cont.reduce(function (s, v) { return s + v; }, 0);
    var amp = Math.max.apply(null, cont.map(Math.abs).concat([Math.abs(total), 1e-6])) * 1.18;
    var y0 = tp + h / 2;
    var Y = function (v) { return y0 - v / amp * (h / 2); };
    var nb = n + 1, passo = w / nb, bw = passo * 0.58;

    ctx.strokeStyle = alpha(col.rule, 0.9); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(l, Math.round(y0) + 0.5); ctx.lineTo(l + w, Math.round(y0) + 0.5); ctx.stroke();
    ctx.fillStyle = col.soft; ctx.font = "12px sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.fillText("0", l - 6, y0);
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("contribuição de cada modo para a área", l, 3);

    var k, x0, v, hb;
    for (k = 0; k < n; k++) {
      v = cont[k]; x0 = l + k * passo + (passo - bw) / 2; hb = Math.abs(Y(v) - y0);
      ctx.fillStyle = Math.abs(v) < 1e-9 ? alpha(col.soft, 0.35) : (v > 0 ? col.carac : col.choque);
      ctx.fillRect(x0, Math.min(Y(v), y0), bw, Math.max(1.5, hb));
      ctx.fillStyle = col.soft; ctx.font = "11px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillText(String(k), x0 + bw / 2, tp + h + 5);
    }
    /* a soma, separada por um traço vertical */
    x0 = l + n * passo + (passo - bw) / 2;
    ctx.strokeStyle = alpha(col.rule, 1); ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(l + n * passo, tp); ctx.lineTo(l + n * passo, tp + h); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = col.ok;
    ctx.fillRect(x0, Math.min(Y(total), y0), bw, Math.max(1.5, Math.abs(Y(total) - y0)));
    ctx.fillStyle = col.ink; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.fillText("soma", x0 + bw / 2, tp + h + 5);
    ctx.fillStyle = col.soft; ctx.font = "11px sans-serif"; ctx.textBaseline = "top";
    ctx.fillText("k", l + w / 2, tp + h + 19);
  }

  function draw() {
    var col = colors(), zh = P.dft(z), iso = A.isoper(z);
    drawZ(col); drawB(zh, col);
    read.innerHTML =
      "<span>área = <b>" + fmt(iso.area) + "</b></span>" +
      "<span>perímetro L = <b>" + fmt(iso.perimetro) + "</b></span>" +
      "<span>Σ|lado|² = <b>" + fmt(A.ladosQuad(z)) + "</b></span>" +
      "<span>‖z‖² = <b>" + fmt(A.norma2(z)) + "</b></span>" +
      "<span>quociente isoperimétrico = <b>" + fmt(iso.razao, 4) + "</b> (≤ 1)</span>";
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; draw(); }); }

  /* ---------- arrastar ---------- */
  function pos(ev) { var r = cZ.getBoundingClientRect(); return { sx: ev.clientX - r.left, sy: ev.clientY - r.top }; }
  cZ.addEventListener("pointerdown", function (ev) {
    if (!mapZ) return;
    var q = pos(ev), melhor = -1, dmin = 16, j, p, d;
    for (j = 0; j < n; j++) { p = mapZ.M(z[j]); d = Math.hypot(p.x - q.sx, p.y - q.sy); if (d < dmin) { dmin = d; melhor = j; } }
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

  sel.addEventListener("change", function () { carrega(sel.value); schedule(); });
  bRnd.addEventListener("click", function () { sorteia(); schedule(); });
  bRst.addEventListener("click", function () { carrega(sel.value); schedule(); });
  window.addEventListener("resize", schedule);
  if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(root);
  document.addEventListener("themechange", schedule);

  carrega(sel.value); schedule();
})();

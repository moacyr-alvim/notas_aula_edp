/* Demo do teorema de Petr.  Depende de poli-core.js e petr-core.js.
 * Esquerda: o polígono, os triângulos isósceles do passo atual e os ápices.
 * Direita: os módulos |ẑ_m|, que vão a zero um a um, um por passo. */
(function () {
  "use strict";
  var P = window.PoliCore, K = window.PetrCore, root = document.getElementById("demo-petr");
  if (!P || !K || !root) return;
  var $ = function (id) { return document.getElementById(id); };
  var selN = $("pt-n"), selO = $("pt-ordem"), rS = $("pt-passo"), oS = $("pt-passov"),
      chkZ = $("pt-zoom"), bRnd = $("pt-rand"), read = $("pt-readout"),
      cZ = $("pt-z-canvas"), cB = $("pt-b-canvas");
  var z = null, n = 0, ordem = [], raf = 0, mapZ = null, arrastando = -1;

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
  function caminho(ctx, pts, M) {
    ctx.beginPath();
    for (var j = 0; j < pts.length; j++) { var p = M(pts[j]); if (j) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
    ctx.closePath();
  }

  function sorteia() {
    z = []; var j, a, r;
    for (j = 0; j < n; j++) {
      a = 2 * Math.PI * j / n + (Math.random() - 0.5) * 1.0;
      r = 0.40 + Math.random() * 0.70;
      z.push({ x: r * Math.cos(a), y: r * Math.sin(a) });
    }
  }
  function defineOrdem() {
    if (selO.value === "dec") ordem = K.ordemDecrescente(n);
    else if (selO.value === "sort") ordem = K.ordemSorteada(n);
    else ordem = K.ordemCrescente(n);
  }
  function trocaN() {
    n = parseInt(selN.value, 10);
    rS.max = String(Math.max(1, n - 2)); rS.value = rS.max;
    sorteia(); defineOrdem();
  }

  function drawZ(seq, passo, col) {
    var S = setup(cZ), ctx = S.ctx, pad = 20, j, p, i;
    /* escala: ou ajustada ao passo atual (para ver a forma), ou comum a toda a
       sequência (para ver o quanto o polígono encolhe de passo a passo) */
    var R = 1e-3, quais = chkZ.checked ? [seq[passo]] : seq;
    for (i = 0; i < quais.length; i++) for (j = 0; j < n; j++) R = Math.max(R, Math.hypot(quais[i][j].x, quais[i][j].y));
    var esc = Math.min(S.w - 2 * pad, S.h - 2 * pad) / 2 / (R * 1.12);
    ctx.save(); ctx.beginPath(); ctx.rect(2, 20, S.w - 4, S.h - 22); ctx.clip();
    var M = function (q) { return { x: S.w / 2 + q.x * esc, y: S.h / 2 - q.y * esc }; };
    mapZ = { M: M, inv: function (sx, sy) { return { x: (sx - S.w / 2) / esc, y: (S.h / 2 - sy) / esc }; } };

    ctx.strokeStyle = alpha(col.rule, 0.8); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, S.h / 2); ctx.lineTo(S.w - pad, S.h / 2);
    ctx.moveTo(S.w / 2, pad); ctx.lineTo(S.w / 2, S.h - pad); ctx.stroke();

    /* passos anteriores, esmaecidos */
    for (i = 0; i < passo; i++) {
      caminho(ctx, seq[i], M);
      ctx.strokeStyle = alpha(col.soft, i === 0 ? 0.55 : 0.28);
      ctx.lineWidth = 1.3; ctx.setLineDash(i === 0 ? [5, 4] : []); ctx.stroke(); ctx.setLineDash([]);
    }

    var atual = seq[passo], prox = passo < ordem.length ? ordem[passo] : null;

    /* os triângulos isósceles do próximo passo */
    if (prox !== null) {
      var ap = seq[passo + 1];
      for (j = 0; j < n; j++) {
        var a = atual[(j - 1 + n) % n], b = atual[j], v = ap[j];
        ctx.beginPath();
        var pa = M(a), pb = M(b), pv = M(v);
        ctx.moveTo(pa.x, pa.y); ctx.lineTo(pv.x, pv.y); ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = alpha(col.ok, 0.75); ctx.lineWidth = 1.1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(pv.x, pv.y, 3, 0, 2 * Math.PI); ctx.fillStyle = col.ok; ctx.fill();
      }
    }

    /* o polígono atual */
    caminho(ctx, atual, M);
    ctx.fillStyle = alpha(col.carac, 0.10); ctx.fill("evenodd");
    ctx.strokeStyle = col.carac; ctx.lineWidth = 2.6; ctx.stroke();
    for (j = 0; j < n; j++) {
      p = M(atual[j]);
      ctx.beginPath(); ctx.arc(p.x, p.y, (passo === 0 && j === arrastando) ? 7 : 4.6, 0, 2 * Math.PI);
      ctx.fillStyle = col.paper; ctx.fill(); ctx.strokeStyle = col.carac; ctx.lineWidth = 1.8; ctx.stroke();
    }
    /* centroide: não se move em passo nenhum */
    var c = P.centroide(atual); p = M(c);
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.6, 0, 2 * Math.PI); ctx.fillStyle = col.choque; ctx.fill();
    ctx.restore();

    ctx.font = "12px sans-serif"; ctx.textBaseline = "top";
    ctx.fillStyle = col.soft; ctx.textAlign = "left";
    ctx.fillText(passo === 0 ? "arraste os vértices" : "A" + passo, 8, 6);
    ctx.textAlign = "right";
    ctx.fillStyle = prox !== null ? col.ok : col.carac;
    ctx.fillText(prox !== null ? "próximo: k = " + prox + "  (ápice " + Math.round(360 * prox / n) + "°)"
                               : "regular ✓", S.w - 8, 6);
  }

  function drawB(seq, passo, col) {
    var S = setup(cB), ctx = S.ctx, l = 34, r = 14, tp = 22, b = 34;
    var w = S.w - l - r, h = S.h - tp - b;
    var zh = P.dft(seq[passo]), mods = [], m;
    for (m = 0; m < n; m++) mods.push(Math.hypot(zh[m].x, zh[m].y));
    var zh0 = P.dft(seq[0]), amp = 0;
    for (m = 0; m < n; m++) amp = Math.max(amp, Math.hypot(zh0[m].x, zh0[m].y), mods[m]);
    amp = amp * 1.15 || 1;
    var Y = function (v) { return tp + h - v / amp * h; };
    var passoStep = w / n, bw = passoStep * 0.55;
    var mortos = {}, i;
    for (i = 0; i < passo; i++) mortos[ordem[i]] = true;
    var prox = passo < ordem.length ? ordem[passo] : null;

    ctx.strokeStyle = alpha(col.rule, 0.9); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(l, Math.round(tp + h) + 0.5); ctx.lineTo(l + w, Math.round(tp + h) + 0.5); ctx.stroke();
    ctx.fillStyle = col.soft; ctx.font = "12px sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("|ẑ_m| do polígono atual", l, 3);

    for (m = 0; m < n; m++) {
      var x0 = l + m * passoStep + (passoStep - bw) / 2, hb = tp + h - Y(mods[m]);
      /* contorno do valor original, para ver o que morreu */
      ctx.strokeStyle = alpha(col.soft, 0.4); ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
      var h0 = tp + h - Y(Math.hypot(zh0[m].x, zh0[m].y));
      ctx.strokeRect(x0 + 0.5, Y(Math.hypot(zh0[m].x, zh0[m].y)) + 0.5, bw, Math.max(1, h0));
      ctx.setLineDash([]);
      ctx.fillStyle = m === prox ? col.ok : (mortos[m] ? alpha(col.soft, 0.3) : (m === 0 || m === n - 1 ? col.carac : alpha(col.carac, 0.55)));
      ctx.fillRect(x0, Y(mods[m]), bw, Math.max(hb > 0.8 ? hb : 0, 0));
      ctx.fillStyle = (m === 0 || m === n - 1) ? col.ink : col.soft;
      ctx.font = (m === 0 || m === n - 1 ? "bold " : "") + "11px sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillText(String(m), x0 + bw / 2, tp + h + 5);
    }
    ctx.fillStyle = col.soft; ctx.font = "11px sans-serif";
    ctx.fillText("m", l + w / 2, tp + h + 19);
  }

  function draw() {
    var col = colors(), seq = K.sequencia(z, ordem), passo = Math.min(parseInt(rS.value, 10), ordem.length);
    oS.textContent = String(passo);
    drawZ(seq, passo, col); drawB(seq, passo, col);
    var atual = seq[passo], zh = P.dft(atual), c = P.centroide(atual);
    var rr = atual.map(function (p) { return Math.hypot(p.x - c.x, p.y - c.y); });
    read.innerHTML =
      "<span>ordem dos passos: <b>" + ordem.join(" → ") + "</b></span>" +
      "<span>passos dados: <b>" + passo + " de " + ordem.length + "</b></span>" +
      "<span>raios: de <b>" + fmt(Math.min.apply(null, rr)) + "</b> a <b>" + fmt(Math.max.apply(null, rr)) + "</b></span>" +
      "<span>resíduo (o que falta ser regular): <b>" + fmt(K.residuo(zh, n), 6) + "</b></span>";
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; draw(); }); }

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
    z[arrastando] = { x: Math.max(-1.5, Math.min(1.5, w.x)), y: Math.max(-1.5, Math.min(1.5, w.y)) };
    ev.preventDefault(); schedule();
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (e) {
    cZ.addEventListener(e, function () { if (arrastando >= 0) { arrastando = -1; schedule(); } });
  });
  cZ.style.touchAction = "none";

  selN.addEventListener("change", function () { trocaN(); schedule(); });
  selO.addEventListener("change", function () { defineOrdem(); schedule(); });
  rS.addEventListener("input", schedule);
  chkZ.addEventListener("change", schedule);
  bRnd.addEventListener("click", function () { sorteia(); schedule(); });
  window.addEventListener("resize", schedule);
  if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(root);
  document.addEventListener("themechange", schedule);

  trocaN(); schedule();
})();

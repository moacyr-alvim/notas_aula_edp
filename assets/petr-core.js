/* Núcleo do teorema de Petr–Douglas–Neumann.  Sem DOM: roda no navegador e no Node.
 *
 * Sobre cada lado [z_{j-1}, z_j] erga o triângulo isósceles de ângulo de ápice θ = 2πk/n
 * e tome o polígono dos ápices.  Com c = cotg(θ/2), o ápice é
 *
 *   w_j = (z_{j-1}+z_j)/2 + (i/2) c (z_j − z_{j-1}) = α z_{j-1} + β z_j,
 *   α = (1 − ic)/2,   β = (1 + ic)/2,   α + β = 1.
 *
 * Isto é, W = α S + β I: um polinômio no shift, logo circulante, logo diagonal na base
 * de Fourier.  Como β/α = −ω^{-k}, o autovalor sobre f_m fatora:
 *
 *   λ_m = α ω^{-m} + β = α (ω^{-m} − ω^{-k}),
 *
 * que se anula exatamente em m = k.  A operação de ângulo 2πk/n aniquila o modo k e
 * nenhum outro, e λ_0 = 1 sempre (o centroide não se move).
 *
 * Aplicando k = 1, …, n−2 (em qualquer ordem, pois circulantes comutam) sobram só os
 * modos 0 e n−1: centroide mais um n-ágono regular.
 *
 * Vértices são objetos {x, y}.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PetrCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var TAU = 2 * Math.PI;

  /* α e β da operação de índice k */
  function pesos(k, n) {
    var c = 1 / Math.tan(Math.PI * k / n);
    return { ax: 0.5, ay: -c / 2, bx: 0.5, by: c / 2 };   /* α = ax+i·ay, β = bx+i·by */
  }

  /* um passo: ergue os triângulos de ângulo 2πk/n e devolve os ápices */
  function passo(z, k) {
    var n = z.length, p = pesos(k, n), out = [], j, a, b;
    for (j = 0; j < n; j++) {
      a = z[(j - 1 + n) % n]; b = z[j];
      out.push({
        x: p.ax * a.x - p.ay * a.y + p.bx * b.x - p.by * b.y,
        y: p.ax * a.y + p.ay * a.x + p.bx * b.y + p.by * b.x
      });
    }
    return out;
  }

  /* o ápice do triângulo erguido sobre [a, b], para desenhar o passo */
  function apice(a, b, k, n) {
    var c = 1 / Math.tan(Math.PI * k / n);
    return { x: (a.x + b.x) / 2 - c * (b.y - a.y) / 2,
             y: (a.y + b.y) / 2 + c * (b.x - a.x) / 2 };
  }

  /* autovalor da operação k sobre o modo m:  α(ω^{-m} − ω^{-k}) */
  function autovalor(k, m, n) {
    var p = pesos(k, n), dm = -TAU * m / n, dk = -TAU * k / n;
    var dx = Math.cos(dm) - Math.cos(dk), dy = Math.sin(dm) - Math.sin(dk);
    return { x: p.ax * dx - p.ay * dy, y: p.ax * dy + p.ay * dx };
  }

  /* a sequência completa: A_0, A_1, …, A_{n-2}, aplicando os k na ordem dada */
  function sequencia(z, ordem) {
    var out = [z.map(function (p) { return { x: p.x, y: p.y }; })], i;
    for (i = 0; i < ordem.length; i++) out.push(passo(out[out.length - 1], ordem[i]));
    return out;
  }

  /* ordens possíveis de k = 1 … n−2 */
  function ordemCrescente(n) { var o = [], k; for (k = 1; k <= n - 2; k++) o.push(k); return o; }
  function ordemDecrescente(n) { return ordemCrescente(n).reverse(); }
  function ordemSorteada(n) {
    var o = ordemCrescente(n), i, j, t;
    for (i = o.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = o[i]; o[i] = o[j]; o[j] = t; }
    return o;
  }

  /* quão regular é z: maior |ẑ_m| fora de m = 0 e m = n−1, relativo a |ẑ_{n-1}| */
  function residuo(zh, n) {
    var m, r = 0, ref = Math.hypot(zh[n - 1].x, zh[n - 1].y);
    for (m = 1; m < n - 1; m++) r = Math.max(r, Math.hypot(zh[m].x, zh[m].y));
    return ref > 1e-12 ? r / ref : r;
  }

  return { pesos: pesos, passo: passo, apice: apice, autovalor: autovalor, sequencia: sequencia,
           ordemCrescente: ordemCrescente, ordemDecrescente: ordemDecrescente,
           ordemSorteada: ordemSorteada, residuo: residuo };
});

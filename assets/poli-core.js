/* Núcleo da página "Um polígono é um vetor de C^n".  Sem DOM: roda no navegador e no Node (testes).
 *
 * Um polígono de n vértices é o vetor z ∈ C^n com z_j = x_j + i y_j.
 * Base de Fourier (a mesma da página da DFT):  f_k(j) = ω^{jk}/√n,  ω = e^{2πi/n}.
 * Coordenadas:  ẑ_k = ⟨f_k, z⟩ = (1/√n) Σ_j ω^{-jk} z_j,   e   z = Σ_k ẑ_k f_k.
 *
 * O k-ésimo pedaço, ẑ_k f_k, é um n-ágono REGULAR de circunraio |ẑ_k|/√n percorrido
 * k vezes e girado de arg(ẑ_k).  Somar os pedaços devolve o polígono.
 *
 * Os vértices são objetos {x, y}.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PoliCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var TAU = 2 * Math.PI;

  /* ẑ_k = (1/√n) Σ_j ω^{-jk} z_j   (n é pequeno; a soma direta basta) */
  function dft(z) {
    var n = z.length, s = Math.sqrt(n), out = [], k, j, re, im, a, c, sn;
    for (k = 0; k < n; k++) {
      re = 0; im = 0;
      for (j = 0; j < n; j++) {
        a = -TAU * j * k / n; c = Math.cos(a); sn = Math.sin(a);
        re += z[j].x * c - z[j].y * sn;
        im += z[j].x * sn + z[j].y * c;
      }
      out.push({ x: re / s, y: im / s });
    }
    return out;
  }

  /* os n vértices do pedaço ẑ_k f_k */
  function modo(zh, k, n) {
    var s = Math.sqrt(n), out = [], j, a, c, sn;
    for (j = 0; j < n; j++) {
      a = TAU * j * k / n; c = Math.cos(a); sn = Math.sin(a);
      out.push({ x: (zh[k].x * c - zh[k].y * sn) / s, y: (zh[k].x * sn + zh[k].y * c) / s });
    }
    return out;
  }

  /* ordem de montagem: 0, 1, n−1, 2, n−2, …  (os pares k e n−k entram juntos).
     Com 1 termo sai o centroide; com 3, um polígono inscrito numa elipse. */
  function ordem(n) {
    var out = [0], k;
    for (k = 1; k <= n - k; k++) { out.push(k); if (n - k !== k) out.push(n - k); }
    return out;
  }

  /* soma dos m primeiros pedaços, na ordem acima */
  function parcial(zh, m, n) {
    var ord = ordem(n), out = [], j, t, mk;
    for (j = 0; j < n; j++) out.push({ x: 0, y: 0 });
    for (t = 0; t < m && t < ord.length; t++) {
      mk = modo(zh, ord[t], n);
      for (j = 0; j < n; j++) { out[j].x += mk[j].x; out[j].y += mk[j].y; }
    }
    return out;
  }

  function centroide(z) {
    var n = z.length, sx = 0, sy = 0, j;
    for (j = 0; j < n; j++) { sx += z[j].x; sy += z[j].y; }
    return { x: sx / n, y: sy / n };
  }

  /* área orientada (fórmula do cadarço) */
  function area(z) {
    var n = z.length, s = 0, j, k;
    for (j = 0; j < n; j++) { k = (j + 1) % n; s += z[j].x * z[k].y - z[j].y * z[k].x; }
    return s / 2;
  }

  function mod(c) { return Math.hypot(c.x, c.y); }

  /* polígonos de partida */
  function regular(n, R, giro) {
    var out = [], j, a;
    for (j = 0; j < n; j++) { a = TAU * j / n + (giro || 0); out.push({ x: R * Math.cos(a), y: R * Math.sin(a) }); }
    return out;
  }
  var PRESETS = {
    torto: { label: "Pentágono torto", n: 5,
      z: [{ x: 1.00, y: 0.15 }, { x: 0.20, y: 0.95 }, { x: -0.85, y: 0.55 },
          { x: -0.55, y: -0.80 }, { x: 0.65, y: -0.70 }] },
    bandeira: { label: "Quadrilátero qualquer", n: 4,
      z: [{ x: 1.05, y: -0.35 }, { x: 0.45, y: 0.90 }, { x: -0.95, y: 0.40 }, { x: -0.35, y: -0.75 }] },
    estrela: { label: "Estrela de 6 pontas", n: 6,
      z: [{ x: 1.00, y: 0.00 }, { x: 0.26, y: 0.45 }, { x: -0.50, y: 0.87 },
          { x: -0.52, y: 0.00 }, { x: -0.50, y: -0.87 }, { x: 0.26, y: -0.45 }] },
    quase: { label: "Hexágono quase regular", n: 6,
      z: regular(6, 0.9, 0.2).map(function (p, j) {
        var d = [0.10, -0.14, 0.06, 0.12, -0.08, 0.04][j];
        return { x: p.x * (1 + d), y: p.y * (1 + d) + (j === 2 ? 0.18 : 0) };
      }) },
    reg5: { label: "Pentágono regular", n: 5, z: regular(5, 0.9, Math.PI / 2) }
  };

  return { dft: dft, modo: modo, ordem: ordem, parcial: parcial, centroide: centroide,
           area: area, mod: mod, regular: regular, PRESETS: PRESETS };
});

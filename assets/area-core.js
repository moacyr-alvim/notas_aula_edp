/* Núcleo de "O produto interno de dois polígonos".  Sem DOM: roda no navegador e no Node.
 *
 * Com z, w ∈ C^n e ⟨z,w⟩ = Σ_j conj(z_j) w_j:
 *   Re⟨z,w⟩ = Σ_j z_j · w_j         (produto escalar em R^{2n})
 *   Im⟨z,w⟩ = Σ_j z_j × w_j         (soma dos produtos vetoriais)
 *
 * Com T o deslocamento (Tz)_j = z_{j+1}, esse único número complexo guarda as duas
 * quantidades geométricas do polígono:
 *   área:   A(z) = ½ Im⟨z, Tz⟩ = ½ Σ_j (x_j y_{j+1} − x_{j+1} y_j)      (cadarço)
 *   lados:  Σ_j |z_{j+1} − z_j|² = 2‖z‖² − 2 Re⟨z, Tz⟩
 *
 * Em Fourier, ⟨z,Tz⟩ = Σ_k |ẑ_k|² ω^k, de onde
 *   A(z) = Σ_k |ẑ_k|² A(f_k),   com A(f_k) = ½ sen(2πk/n),
 * e daí a desigualdade isoperimétrica discreta  A ≤ L²/(4n tg(π/n)).
 *
 * Vértices são objetos {x, y}.  As funções que falam de modos recebem ẑ (de PoliCore.dft).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AreaCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var TAU = 2 * Math.PI;

  /* ⟨a,b⟩ = Σ_j conj(a_j) b_j */
  function ip(a, b) {
    var re = 0, im = 0, j;
    for (j = 0; j < a.length; j++) {
      re += a[j].x * b[j].x + a[j].y * b[j].y;
      im += a[j].x * b[j].y - a[j].y * b[j].x;
    }
    return { re: re, im: im };
  }
  function desloca(z) {
    var n = z.length, out = [], j;
    for (j = 0; j < n; j++) out.push(z[(j + 1) % n]);
    return out;
  }

  /* área orientada, pela fórmula do cadarço */
  function area(z) {
    var n = z.length, s = 0, j, k;
    for (j = 0; j < n; j++) { k = (j + 1) % n; s += z[j].x * z[k].y - z[j].y * z[k].x; }
    return s / 2;
  }
  function perimetro(z) {
    var n = z.length, s = 0, j, k;
    for (j = 0; j < n; j++) { k = (j + 1) % n; s += Math.hypot(z[k].x - z[j].x, z[k].y - z[j].y); }
    return s;
  }
  function ladosQuad(z) {
    var n = z.length, s = 0, j, k;
    for (j = 0; j < n; j++) { k = (j + 1) % n; s += Math.pow(z[k].x - z[j].x, 2) + Math.pow(z[k].y - z[j].y, 2); }
    return s;
  }
  function norma2(z) {
    var s = 0, j;
    for (j = 0; j < z.length; j++) s += z[j].x * z[j].x + z[j].y * z[j].y;
    return s;
  }

  /* área do modo unitário f_k:  ½ sen(2πk/n) */
  function areaModoUnit(k, n) { return 0.5 * Math.sin(TAU * k / n); }

  /* o que cada modo contribui para a área: |ẑ_k|² A(f_k).  A soma é a área total. */
  function areaModos(zh, n) {
    var out = [], k, m2;
    for (k = 0; k < n; k++) {
      m2 = zh[k].x * zh[k].x + zh[k].y * zh[k].y;
      out.push(m2 * areaModoUnit(k, n));
    }
    return out;
  }
  /* o que cada modo contribui para Σ|lado|²:  |ẑ_k|² · 4 sen²(πk/n) */
  function ladosModos(zh, n) {
    var out = [], k, m2, s;
    for (k = 0; k < n; k++) {
      m2 = zh[k].x * zh[k].x + zh[k].y * zh[k].y;
      s = Math.sin(Math.PI * k / n);
      out.push(m2 * 4 * s * s);
    }
    return out;
  }

  /* isoperimétrica: A ≤ L²/(4n tg(π/n)), com igualdade só no regular convexo */
  function isoper(z) {
    var n = z.length, A = area(z), L = perimetro(z);
    var cota = L * L / (4 * n * Math.tan(Math.PI / n));
    return { area: A, perimetro: L, cota: cota, razao: cota > 0 ? Math.abs(A) / cota : 0 };
  }

  /* polígonos de partida próprios desta página */
  function regular(n, R, giro) {
    var out = [], j, a;
    for (j = 0; j < n; j++) { a = TAU * j / n + (giro || 0); out.push({ x: R * Math.cos(a), y: R * Math.sin(a) }); }
    return out;
  }
  var PRESETS = {
    torto: { label: "Pentágono torto", n: 5,
      z: [{ x: 1.00, y: 0.15 }, { x: 0.20, y: 0.95 }, { x: -0.85, y: 0.55 },
          { x: -0.55, y: -0.80 }, { x: 0.65, y: -0.70 }] },
    reg5: { label: "Pentágono regular", n: 5, z: regular(5, 0.95, Math.PI / 2) },
    pentagrama: { label: "Pentagrama", n: 5,
      z: (function () { var o = [], j, a; for (j = 0; j < 5; j++) { a = TAU * 2 * j / 5 + Math.PI / 2; o.push({ x: 0.95 * Math.cos(a), y: 0.95 * Math.sin(a) }); } return o; })() },
    /* laço: só os modos 1 e 4, com |ẑ_1| = |ẑ_4|.  Como A(f_4) = −A(f_1), a área é
       exatamente zero — o pedaço horário cancela o anti-horário. */
    laco: { label: "Laço de área zero", n: 6,
      z: [{ x: 1.005398, y: 0.485663 }, { x: 0.537897, y: -0.039660 }, { x: -0.923295, y: 0.627869 },
          { x: -0.234602, y: 0.485663 }, { x: -0.082103, y: -1.113532 }, { x: -0.303295, y: -0.446002 }] },
    ampulheta: { label: "Ampulheta (quadrilátero cruzado)", n: 4,
      z: [{ x: -0.85, y: 0.70 }, { x: 0.85, y: 0.70 }, { x: -0.85, y: -0.70 }, { x: 0.85, y: -0.70 }] },
    quase: { label: "Hexágono quase regular", n: 6,
      z: regular(6, 0.9, 0.2).map(function (p, j) {
        var d = [0.10, -0.14, 0.06, 0.12, -0.08, 0.04][j];
        return { x: p.x * (1 + d), y: p.y * (1 + d) + (j === 2 ? 0.18 : 0) };
      }) }
  };

  return { ip: ip, desloca: desloca, area: area, perimetro: perimetro, ladosQuad: ladosQuad,
           norma2: norma2, areaModoUnit: areaModoUnit, areaModos: areaModos, ladosModos: ladosModos,
           isoper: isoper, regular: regular, PRESETS: PRESETS };
});

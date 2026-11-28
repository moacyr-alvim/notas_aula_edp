/* Núcleo da página "Laplace num grafo": o problema de Dirichlet discreto.
 *
 *   interior S, fronteira ∂S.  Procura-se u com  (Lu)_i = 0  para i em S  e  u_j = g_j  para j em ∂S.
 *   Equivalentemente, u_i é a média ponderada dos vizinhos em todo vértice interior.
 *
 * Sem DOM: roda no navegador e no Node (testes).
 *   arestas: [i, j] ou [i, j, w];  índices a partir de 0.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LapCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function zeros(n, m) { var A = [], i; for (i = 0; i < n; i++) A.push(new Array(m == null ? n : m).fill(0)); return A; }

  /* L = Bᵀ C B = D − A (ponderado) */
  function laplaciano(n, edges) {
    var L = zeros(n);
    edges.forEach(function (e) {
      var i = e[0], j = e[1], w = e.length > 2 ? e[2] : 1;
      L[i][i] += w; L[j][j] += w; L[i][j] -= w; L[j][i] -= w;
    });
    return L;
  }

  /* lista de adjacência: viz[i] = [[j, w], ...] */
  function vizinhos(n, edges) {
    var V = [], i; for (i = 0; i < n; i++) V.push([]);
    edges.forEach(function (e) {
      var w = e.length > 2 ? e[2] : 1;
      V[e[0]].push([e[1], w]); V[e[1]].push([e[0], w]);
    });
    return V;
  }

  /* eliminação de Gauss com pivotamento parcial; A é consumida */
  function resolveLinear(A, b) {
    var n = b.length, x = new Array(n).fill(0), i, j, k, p, t;
    for (k = 0; k < n; k++) {
      p = k; for (i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
      if (Math.abs(A[p][k]) < 1e-14) return null;              // singular
      if (p !== k) { t = A[p]; A[p] = A[k]; A[k] = t; t = b[p]; b[p] = b[k]; b[k] = t; }
      for (i = k + 1; i < n; i++) {
        var f = A[i][k] / A[k][k];
        if (f === 0) continue;
        for (j = k; j < n; j++) A[i][j] -= f * A[k][j];
        b[i] -= f * b[k];
      }
    }
    for (i = n - 1; i >= 0; i--) {
      var s = b[i];
      for (j = i + 1; j < n; j++) s -= A[i][j] * x[j];
      x[i] = s / A[i][i];
    }
    return x;
  }

  /* Resolve o problema de Dirichlet.  fronteira: array de booleanos; g: valores (só lidos na fronteira).
   * Devolve u completo, ou null se o sistema interior for singular (componente interna sem fronteira). */
  function resolveDirichlet(n, edges, fronteira, g) {
    var L = laplaciano(n, edges), idx = [], pos = new Array(n).fill(-1), i, j;
    for (i = 0; i < n; i++) if (!fronteira[i]) { pos[i] = idx.length; idx.push(i); }
    var m = idx.length, A = zeros(m), b = new Array(m).fill(0);
    for (var a = 0; a < m; a++) {
      i = idx[a];
      for (j = 0; j < n; j++) {
        if (L[i][j] === 0) continue;
        if (fronteira[j]) b[a] -= L[i][j] * g[j];              // vai para o lado direito
        else A[a][pos[j]] = L[i][j];
      }
    }
    var x = m ? resolveLinear(A, b) : [];
    if (x === null) return null;
    var u = new Array(n);
    for (i = 0; i < n; i++) u[i] = fronteira[i] ? g[i] : x[pos[i]];
    return u;
  }

  /* Uma varredura de Jacobi: todo vértice interior vira a média ponderada dos vizinhos. */
  function jacobi(viz, fronteira, u) {
    var n = u.length, v = u.slice(), i, k;
    for (i = 0; i < n; i++) {
      if (fronteira[i]) continue;
      var s = 0, d = 0;
      for (k = 0; k < viz[i].length; k++) { s += viz[i][k][1] * u[viz[i][k][0]]; d += viz[i][k][1]; }
      if (d > 0) v[i] = s / d;
    }
    return v;
  }

  /* maior |(Lu)_i| sobre os vértices interiores — mede o quanto falta para ser harmônica */
  function residuo(n, edges, fronteira, u) {
    var viz = vizinhos(n, edges), r = 0, i, k;
    for (i = 0; i < n; i++) {
      if (fronteira[i]) continue;
      var s = 0;
      for (k = 0; k < viz[i].length; k++) s += viz[i][k][1] * (u[i] - u[viz[i][k][0]]);
      r = Math.max(r, Math.abs(s));
    }
    return r;
  }

  /* energia de Dirichlet  E(u) = ½ Σ_arestas w (u_i − u_j)² = ½ uᵀLu */
  function energia(edges, u) {
    var E = 0;
    edges.forEach(function (e) {
      var w = e.length > 2 ? e[2] : 1, d = u[e[0]] - u[e[1]];
      E += w * d * d;
    });
    return E / 2;
  }

  /* função de Green do caminho com n vértices interiores (1..n) e fronteira em 0 e n+1:
   * inversa do bloco interior de L.  Fórmula fechada: G(x,y) = x(n+1−y)/(n+1) para x ≤ y. */
  function greenCaminho(n) {
    var G = zeros(n), x, y;
    for (x = 1; x <= n; x++) for (y = 1; y <= n; y++) G[x - 1][y - 1] = Math.min(x, y) * (n + 1 - Math.max(x, y)) / (n + 1);
    return G;
  }

  /* ---------- domínios de grade para a demo ----------
   * m×m células.  presente[k] diz se a célula existe; fronteira[k] diz se o valor ali é imposto.
   * Uma célula presente é de fronteira quando algum dos 4 vizinhos ortogonais está ausente
   * (ou quando pertence à ilha).  pos[k] = [x, y] em [0,1]². */
  function dominio(m, tipo) {
    var presente = new Array(m * m).fill(true), ilha = new Array(m * m).fill(false), c, r, k;
    var corte = Math.ceil(m / 2);                              // para a região em L
    for (r = 0; r < m; r++) for (c = 0; c < m; c++) {
      k = r * m + c;
      if (tipo === "L" && c >= corte && r >= corte) presente[k] = false;
      if (tipo === "ilha") {
        var a = Math.floor(m / 2) - 1, b = Math.floor(m / 2) + 1;
        if (c >= a && c <= b && r >= a && r <= b) ilha[k] = true;
      }
    }
    var dentro = function (cc, rr) { return cc >= 0 && rr >= 0 && cc < m && rr < m && presente[rr * m + cc]; };
    var fronteira = new Array(m * m).fill(false);
    for (r = 0; r < m; r++) for (c = 0; c < m; c++) {
      k = r * m + c; if (!presente[k]) continue;
      fronteira[k] = ilha[k] || !dentro(c - 1, r) || !dentro(c + 1, r) || !dentro(c, r - 1) || !dentro(c, r + 1);
    }
    // índices compactos só das células presentes
    var id = new Array(m * m).fill(-1), pos = [], cel = [], n = 0;
    for (r = 0; r < m; r++) for (c = 0; c < m; c++) {
      k = r * m + c; if (!presente[k]) continue;
      id[k] = n++; pos.push([(c + 0.5) / m, (r + 0.5) / m]); cel.push([c, r]);
    }
    var edges = [];
    for (r = 0; r < m; r++) for (c = 0; c < m; c++) {
      k = r * m + c; if (!presente[k]) continue;
      if (dentro(c + 1, r)) edges.push([id[k], id[r * m + c + 1]]);
      if (dentro(c, r + 1)) edges.push([id[k], id[(r + 1) * m + c]]);
    }
    var fr = [], il = [];
    for (k = 0; k < m * m; k++) if (presente[k]) { fr.push(fronteira[k]); il.push(ilha[k]); }
    return { m: m, n: n, tipo: tipo, pos: pos, cel: cel, edges: edges, fronteira: fr, ilha: il };
  }

  /* Valores impostos na fronteira.  A ilha, quando existe, fica sempre em −1. */
  function dadoFronteira(dom, tipo) {
    var g = new Array(dom.n).fill(0), m = dom.m, i;
    for (i = 0; i < dom.n; i++) {
      if (!dom.fronteira[i]) continue;
      if (dom.ilha[i]) { g[i] = -1; continue; }
      var c = dom.cel[i][0], r = dom.cel[i][1], x = (c + 0.5) / m, y = 1 - (r + 0.5) / m;
      if (tipo === "parede") g[i] = r === 0 ? 1 : 0;
      else if (tipo === "opostas") g[i] = (r === 0) ? 1 : (r === m - 1) ? 0 : y;
      else if (tipo === "degrau") g[i] = (r === 0 && c < m / 2) ? 1 : 0;
      else if (tipo === "quadrantes") g[i] = ((x > 0.5) === (y > 0.5)) ? 1 : -1;
      else g[i] = 0;
    }
    return g;
  }

  return {
    laplaciano: laplaciano, vizinhos: vizinhos, resolveLinear: resolveLinear,
    resolveDirichlet: resolveDirichlet, jacobi: jacobi, residuo: residuo, energia: energia,
    greenCaminho: greenCaminho, dominio: dominio, dadoFronteira: dadoFronteira
  };
});

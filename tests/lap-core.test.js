// Testes do núcleo do problema de Dirichlet discreto.  Rodar:  node tests/lap-core.test.js
const K = require("../assets/lap-core.js");
let fails = 0;
const check = (n, ok, i) => { console.log(ok ? "ok   " : "FALHA", n, i === undefined ? "" : i); if (!ok) fails++; };
const near = (a, b, t) => Math.abs(a - b) <= t;

/* grade quadrada (N+1)×(N+1) com passo h = 1/N, coordenadas x = c·h, y = r·h.
   A borda do quadrado é a fronteira. */
function grade(N) {
  const m = N + 1, id = (c, r) => r * m + c, n = m * m, edges = [], fronteira = [], xy = [];
  for (let r = 0; r <= N; r++) for (let c = 0; c <= N; c++) {
    fronteira[id(c, r)] = (c === 0 || r === 0 || c === N || r === N);
    xy[id(c, r)] = [c / N, r / N];
    if (c < N) edges.push([id(c, r), id(c + 1, r)]);
    if (r < N) edges.push([id(c, r), id(c, r + 1)]);
  }
  return { n, m, N, h: 1 / N, edges, fronteira, xy, id };
}
const amostra = (G, f) => G.xy.map(([x, y]) => f(x, y));
const erroMax = (G, u, f) => {
  let e = 0;
  for (let i = 0; i < G.n; i++) if (!G.fronteira[i]) e = Math.max(e, Math.abs(u[i] - f(G.xy[i][0], G.xy[i][1])));
  return e;
};

// ---------------------------------------------- harmônicas exatas do esquema de 5 pontos
{
  const G = grade(12);
  for (const [nome, f] of [["1 + 2x − 3y", (x, y) => 1 + 2 * x - 3 * y],
                           ["x² − y²", (x, y) => x * x - y * y],
                           ["xy", (x, y) => x * y],
                           ["x³ − 3xy²", (x, y) => x ** 3 - 3 * x * y * y]]) {
    const u = K.resolveDirichlet(G.n, G.edges, G.fronteira, amostra(G, f));
    check("5 pontos é exato para " + nome, erroMax(G, u, f) < 1e-10, "erro=" + erroMax(G, u, f).toExponential(1));
  }
}

// ---------------------------------------------- a solução é harmônica: média dos vizinhos
{
  const G = grade(10), g = amostra(G, (x, y) => Math.sin(5 * x) * Math.exp(y));
  const u = K.resolveDirichlet(G.n, G.edges, G.fronteira, g), viz = K.vizinhos(G.n, G.edges);
  let pior = 0;
  for (let i = 0; i < G.n; i++) {
    if (G.fronteira[i]) continue;
    const med = viz[i].reduce((s, [j]) => s + u[j], 0) / viz[i].length;
    pior = Math.max(pior, Math.abs(u[i] - med));
  }
  check("todo vértice interior é a média dos vizinhos", pior < 1e-11, "pior=" + pior.toExponential(1));
  check("resíduo máximo de Lu no interior é zero", K.residuo(G.n, G.edges, G.fronteira, u) < 1e-11);
  check("a solução coincide com o dado na fronteira", G.fronteira.every((f, i) => !f || u[i] === g[i]));
}

// ---------------------------------------------- princípio do máximo
{
  const G = grade(11), g = amostra(G, (x, y) => Math.cos(7 * x) + Math.sin(4 * y));
  const u = K.resolveDirichlet(G.n, G.edges, G.fronteira, g);
  let gmin = Infinity, gmax = -Infinity, umin = Infinity, umax = -Infinity;
  for (let i = 0; i < G.n; i++) {
    if (G.fronteira[i]) { gmin = Math.min(gmin, g[i]); gmax = Math.max(gmax, g[i]); }
    else { umin = Math.min(umin, u[i]); umax = Math.max(umax, u[i]); }
  }
  check("interior dentro da faixa da fronteira", umin >= gmin - 1e-12 && umax <= gmax + 1e-12,
        `[${umin.toFixed(4)}, ${umax.toFixed(4)}] ⊂ [${gmin.toFixed(4)}, ${gmax.toFixed(4)}]`);
  check("máximo ESTRITO na fronteira (dado não constante)", umax < gmax - 1e-6 && umin > gmin + 1e-6);
}

// ---------------------------------------------- os dois laplacianos têm as mesmas harmônicas
{
  // grafo irregular, com graus bem diferentes, e pesos
  const n = 9, edges = [[0, 1], [1, 2, 2.5], [2, 3], [3, 4, 0.4], [4, 5], [5, 6], [6, 7, 3], [7, 8],
                        [1, 5, 0.7], [2, 6, 1.3], [0, 4, 0.2], [3, 7, 1.1]];
  const fronteira = [true, false, false, false, false, false, false, false, true];
  const g = new Array(n).fill(0); g[0] = 2; g[8] = -1;
  const u = K.resolveDirichlet(n, edges, fronteira, g);
  // sistema normalizado: D⁻¹L, montado como "u_i = média ponderada dos vizinhos"
  const L = K.laplaciano(n, edges), idx = [], pos = new Array(n).fill(-1);
  for (let i = 0; i < n; i++) if (!fronteira[i]) { pos[i] = idx.length; idx.push(i); }
  const A = idx.map(() => new Array(idx.length).fill(0)), b = new Array(idx.length).fill(0);
  idx.forEach((i, a) => {
    const d = L[i][i];
    for (let j = 0; j < n; j++) {
      if (L[i][j] === 0) continue;
      if (fronteira[j]) b[a] -= (L[i][j] / d) * g[j]; else A[a][pos[j]] = L[i][j] / d;
    }
  });
  const v = K.resolveLinear(A, b);
  let dif = 0; idx.forEach((i, a) => { dif = Math.max(dif, Math.abs(u[i] - v[a])); });
  check("L e D⁻¹L dão a MESMA função harmônica", dif < 1e-10, "dif=" + dif.toExponential(1));
}

// ---------------------------------------------- Jacobi converge para a solução, e a energia cai
{
  const G = grade(9), g = amostra(G, (x, y) => (y > 0.99 ? 1 : 0));
  const u = K.resolveDirichlet(G.n, G.edges, G.fronteira, g), viz = K.vizinhos(G.n, G.edges);
  let v = g.map((x, i) => (G.fronteira[i] ? x : 0)), Eant = Infinity, caiu = true;
  const dist = (a) => Math.max(...a.map((x, i) => Math.abs(x - u[i])));
  const d0 = dist(v);
  for (let s = 0; s < 4000; s++) {
    v = K.jacobi(viz, G.fronteira, v);
    const E = K.energia(G.edges, v);
    if (E > Eant + 1e-14) caiu = false;
    Eant = E;
  }
  check("Jacobi converge para a solução do sistema", dist(v) < 1e-9, "distância=" + dist(v).toExponential(1) + " (começou em " + d0.toFixed(3) + ")");
  check("a energia de Dirichlet nunca sobe ao longo das varreduras", caiu);
  check("a solução minimiza a energia entre as varreduras", K.energia(G.edges, u) <= Eant + 1e-12);
}

// ---------------------------------------------- energia = ½ uᵀLu
{
  const n = 6, edges = [[0, 1, 1.7], [1, 2], [2, 3, 0.3], [3, 4], [4, 5, 2.2], [0, 3]];
  const L = K.laplaciano(n, edges), u = [1, -2, 0.5, 3, -1, 0.25];
  let q = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) q += u[i] * L[i][j] * u[j];
  check("E(u) = ½ uᵀLu", near(K.energia(edges, u), q / 2, 1e-12));
  check("E ≥ 0 e E = 0 só em constante", K.energia(edges, [2, 2, 2, 2, 2, 2]) === 0 && K.energia(edges, u) > 0);
}

// ---------------------------------------------- função de Green do caminho
{
  const n = 9, edges = []; for (let i = 0; i < n + 1; i++) edges.push([i, i + 1]);  // vértices 0..n+1
  const fronteira = new Array(n + 2).fill(false); fronteira[0] = true; fronteira[n + 1] = true;
  // coluna y da inversa do bloco interior = solução de Lu = e_y com fronteira nula
  const L = K.laplaciano(n + 2, edges), G = K.greenCaminho(n);
  let err = 0;
  for (let y = 1; y <= n; y++) {
    const A = [], b = new Array(n).fill(0); b[y - 1] = 1;
    for (let i = 1; i <= n; i++) { const row = []; for (let j = 1; j <= n; j++) row.push(L[i][j]); A.push(row); }
    const col = K.resolveLinear(A, b);
    for (let x = 1; x <= n; x++) err = Math.max(err, Math.abs(col[x - 1] - G[x - 1][y - 1]));
  }
  check("G(x,y) = x(n+1−y)/(n+1) é a inversa do bloco interior", err < 1e-11, "erro=" + err.toExponential(1));
  // e, com o passo h = 1/(n+1), é EXATAMENTE a Green contínua de −u'' em [0,1]
  const h = 1 / (n + 1);
  let ec = 0;
  for (let x = 1; x <= n; x++) for (let y = 1; y <= n; y++) {
    const s = Math.min(x, y) * h, t = Math.max(x, y) * h;
    ec = Math.max(ec, Math.abs(h * G[x - 1][y - 1] - s * (1 - t)));
  }
  check("h·G discreta = Green contínua s(1−t) amostrada, sem erro nenhum", ec < 1e-15, "erro=" + ec.toExponential(1));
}

// ---------------------------------------------- convergência O(h²) para uma harmônica de verdade
{
  const f = (x, y) => Math.exp(x) * Math.sin(y);     // harmônica no contínuo, NÃO no grid
  const es = [10, 20, 40].map((N) => {
    const G = grade(N), u = K.resolveDirichlet(G.n, G.edges, G.fronteira, amostra(G, f));
    return erroMax(G, u, f);
  });
  const r1 = es[0] / es[1], r2 = es[1] / es[2];
  check("erro de e^x sen y cai como h² (razão ≈ 4 ao dobrar N)", near(r1, 4, 0.35) && near(r2, 4, 0.35),
        "erros=" + es.map((e) => e.toExponential(2)).join(", ") + "  razões=" + r1.toFixed(2) + ", " + r2.toFixed(2));
}

// ---------------------------------------------- interior sem fronteira: sistema singular
{
  const n = 4, edges = [[0, 1], [1, 2], [2, 3], [3, 0]];
  check("anel sem fronteira nenhuma: singular (devolve null)",
        K.resolveDirichlet(n, edges, [false, false, false, false], [0, 0, 0, 0]) === null);
  check("um único vértice de fronteira já basta: só constantes",
        (() => {
          const u = K.resolveDirichlet(n, edges, [true, false, false, false], [5, 0, 0, 0]);
          return u !== null && u.every((x) => near(x, 5, 1e-10));
        })());
}

// ---------------------------------------------- domínios da demo
{
  const q = K.dominio(15, "quadrado");
  check("quadrado 15×15: 225 células, 56 de fronteira, 169 interiores",
        q.n === 225 && q.fronteira.filter(Boolean).length === 56 && q.fronteira.filter((f) => !f).length === 169);
  check("quadrado: 2·15·14 = 420 arestas", q.edges.length === 420);

  const il = K.dominio(15, "ilha");
  check("ilha: 9 células a mais na fronteira", il.fronteira.filter(Boolean).length === 56 + 9);
  check("ilha: todas as células da ilha são de fronteira", il.ilha.every((h, i) => !h || il.fronteira[i]));

  const Lf = K.dominio(15, "L");
  check("região em L: o quadrante 7×7 removido (225 − 49 = 176 células)", Lf.n === 176, "n=" + Lf.n);
  check("L: 55 de fronteira, 121 interiores", Lf.fronteira.filter(Boolean).length === 55 && Lf.n - 55 === 121,
        Lf.fronteira.filter(Boolean).length + " de fronteira");
  {
    // as paredes reentrantes: coluna c=7 com r ≥ 8, e linha r=7 com c ≥ 8
    const ehFront = (c, r) => { const i = Lf.cel.findIndex((p) => p[0] === c && p[1] === r); return i >= 0 && Lf.fronteira[i]; };
    check("L: a parede reentrante vertical é fronteira", [8, 10, 13].every((r) => ehFront(7, r)));
    check("L: a parede reentrante horizontal é fronteira", [8, 10, 13].every((c) => ehFront(c, 7)));
    check("L: o canto que sobra ao lado dela ainda é interior", !ehFront(6, 10) && !ehFront(10, 6));
  }

  for (const t of ["quadrado", "ilha", "L"]) {
    const d = K.dominio(15, t), g = K.dadoFronteira(d, "parede");
    const u = K.resolveDirichlet(d.n, d.edges, d.fronteira, g);
    check("domínio '" + t + "' tem solução e respeita o máximo", u !== null &&
      u.every((v) => v <= Math.max(...g.filter((_, i) => d.fronteira[i])) + 1e-12 &&
                     v >= Math.min(...g.filter((_, i) => d.fronteira[i])) - 1e-12));
    check("domínio '" + t + "': resíduo zero", K.residuo(d.n, d.edges, d.fronteira, u) < 1e-10);
  }
  const d = K.dominio(15, "ilha"), g = K.dadoFronteira(d, "parede");
  check("a ilha vale −1", d.ilha.every((h, i) => !h || g[i] === -1));
}

console.log(fails ? `\n${fails} FALHA(S)` : "\ntudo certo");
process.exit(fails ? 1 : 0);

"""Laplace num grafo: o problema de Dirichlet discreto.

Tres experimentos:
  1. montar e resolver o sistema numa grade e conferir os tres fatos da caixinha:
     todo vertice interior e a media dos vizinhos, o interior fica dentro da faixa
     da fronteira, e a solucao e unica;
  2. o esquema de 5 pontos e EXATO para x^2 - y^2 e erra O(h^2) para e^x sen y --
     a diferenca entre "harmonica no grid" e "harmonica no continuo";
  3. no caminho, a funcao de Green discreta, multiplicada pelo passo, e EXATAMENTE
     a funcao de Green continua de -u'' amostrada nos pontos do grid.
"""
import numpy as np
import matplotlib.pyplot as plt


# ---------------------------------------------- a grade como grafo
def grade(N):
    """Grade (N+1)x(N+1) com passo h = 1/N.  Devolve coordenadas, arestas e quem e fronteira."""
    m = N + 1
    cc, rr = np.meshgrid(np.arange(m), np.arange(m), indexing="xy")
    x, y = cc.ravel() / N, rr.ravel() / N
    idx = lambda c, r: r * m + c
    arestas = []
    for r in range(m):
        for c in range(m):
            if c < N:
                arestas.append((idx(c, r), idx(c + 1, r)))
            if r < N:
                arestas.append((idx(c, r), idx(c, r + 1)))
    front = (cc.ravel() == 0) | (rr.ravel() == 0) | (cc.ravel() == N) | (rr.ravel() == N)
    return x, y, np.array(arestas), front


def laplaciano(n, arestas):
    """L = D - A, o mesmo da caixinha de difusao em grafos."""
    L = np.zeros((n, n))
    for i, j in arestas:
        L[i, i] += 1.0
        L[j, j] += 1.0
        L[i, j] -= 1.0
        L[j, i] -= 1.0
    return L


def dirichlet(L, front, g):
    """Resolve  (Lu)_i = 0 no interior,  u_j = g_j na fronteira."""
    dentro = np.flatnonzero(~front)
    borda = np.flatnonzero(front)
    A = L[np.ix_(dentro, dentro)]
    ########### complete: o dado de fronteira. O vertice interior i enxerga o
    ########### vizinho j da borda atraves de L[i, j], que nao e zero. Esse termo
    ########### nao cabe na matriz A (j nao e incognita): para onde ele vai, e com
    ########### que sinal?  ##########
    b = np.zeros(len(dentro))
    u = g.copy()
    u[dentro] = np.linalg.solve(A, b)
    return u


# ---------------------------------------------- 1. os tres fatos, numa grade
N = 24
x, y, arestas, front = grade(N)
n = len(x)
L = laplaciano(n, arestas)

# dado de fronteira: a metade esquerda da parede de cima esta quente, o resto frio
g = np.zeros(n)
g[front & (y == 0) & (x < 0.5)] = 1.0

u = dirichlet(L, front, g)

# (a) media dos vizinhos: o residuo de Lu no interior
res = np.abs(L @ u)[~front].max()
# (b) principio do maximo
faixa_borda = (g[front].min(), g[front].max())
faixa_dentro = (u[~front].min(), u[~front].max())
# (c) unicidade: perturbar o chute inicial nao muda nada (o sistema e invertivel)
A = L[np.ix_(np.flatnonzero(~front), np.flatnonzero(~front))]
menor_autovalor = np.linalg.eigvalsh(A).min()

print("1. os tres fatos, na grade de", N, "x", N)
print("   residuo maximo de Lu no interior : %.2e" % res)
print("   faixa na fronteira               : [%.3f, %.3f]" % faixa_borda)
print("   faixa no interior                : [%.3f, %.3f]" % faixa_dentro)
print("   menor autovalor do bloco interior: %.5f  (positivo => unica)" % menor_autovalor)

# o mesmo com o laplaciano normalizado D^-1 L: a solucao tem de ser a MESMA
Ln = L / np.diag(L)[:, None]                  # D^-1 L: cada linha dividida pelo grau
un = dirichlet(Ln, front, g)
print("   |u(L) - u(D^-1 L)|               : %.2e  (os dois laplacianos concordam)" % np.abs(u - un).max())


# ---------------------------------------------- 2. exato no grid x aproximado no continuo
def erro_para(f, N):
    x, y, arestas, front = grade(N)
    L = laplaciano(len(x), arestas)
    g = f(x, y)
    u = dirichlet(L, front, g)
    return np.abs(u - g)[~front].max()


Ns = [8, 12, 16, 24, 32]
err_quad = [erro_para(lambda x, y: x ** 2 - y ** 2, k) for k in Ns]
err_cub = [erro_para(lambda x, y: x ** 3 - 3 * x * y ** 2, k) for k in Ns]
err_exp = [erro_para(lambda x, y: np.exp(x) * np.sin(y), k) for k in Ns]

print("\n2. harmonica no grid x harmonica no continuo")
print("   x^2 - y^2 : erro maximo %.2e  (o esquema de 5 pontos acerta na mosca)" % max(err_quad))
print("   x^3 - 3xy^2: erro maximo %.2e  (idem: grau 3 nao tem quarta derivada)" % max(err_cub))
for k, e in zip(Ns, err_exp):
    print("   e^x sen y : N = %3d   h = %.4f   erro = %.3e" % (k, 1 / k, e))
razoes = [err_exp[i] / err_exp[i + 1] for i in range(len(Ns) - 1)]
print("   razoes de erro ao refinar:", " ".join("%.2f" % r for r in razoes), " (h^2 daria (N'/N)^2)")


# ---------------------------------------------- 3. a funcao de Green do caminho
nc = 9                                    # vertices interiores 1..nc, fronteira em 0 e nc+1
Lc = laplaciano(nc + 2, np.array([(i, i + 1) for i in range(nc + 1)]))
Gd = np.linalg.inv(Lc[1:nc + 1, 1:nc + 1])          # funcao de Green discreta
h = 1 / (nc + 1)
s = np.arange(1, nc + 1) * h
Gc = np.minimum.outer(s, s) * (1 - np.maximum.outer(s, s))   # Green continua de -u'' em [0,1]
print("\n3. a funcao de Green do caminho")
print("   formula fechada x(n+1-y)/(n+1)   : erro %.2e"
      % np.abs(Gd - np.minimum.outer(np.arange(1, nc + 1), np.arange(1, nc + 1))
               * (nc + 1 - np.maximum.outer(np.arange(1, nc + 1), np.arange(1, nc + 1))) / (nc + 1)).max())
print("   h * G_discreta  x  G_continua    : erro %.2e  (igualdade exata, nao aproximacao)"
      % np.abs(h * Gd - Gc).max())


# ---------------------------------------------- figuras
fig, ax = plt.subplots(1, 3, figsize=(13.5, 3.8))

m = N + 1
im = ax[0].imshow(u.reshape(m, m), origin="upper", cmap="RdBu_r", vmin=-1, vmax=1,
                  extent=[0, 1, 1, 0])
ax[0].set_title("a solução: meia parede quente")
ax[0].set_xlabel("$x$")
ax[0].set_ylabel("$y$")
fig.colorbar(im, ax=ax[0], shrink=0.85)

hs = np.array([1 / k for k in Ns])
ax[1].loglog(hs, err_exp, "o-", color="C0", label="$e^x\\,\\mathrm{sen}\\,y$")
ax[1].loglog(hs, err_exp[-1] * (hs / hs[-1]) ** 2, "--", color="0.6", label="$h^2$")
ax[1].loglog(hs, np.maximum(err_quad, 1e-17), "s-", color="C3", label="$x^2-y^2$ (exata)")
ax[1].set_title("erro: exato no grid, $h^2$ no contínuo")
ax[1].set_xlabel("$h$")
ax[1].set_ylabel("erro máximo no interior")
ax[1].legend(fontsize=8)

col = nc // 2
ax[2].plot(np.linspace(0, 1, 200), np.minimum(np.linspace(0, 1, 200), s[col])
           * (1 - np.maximum(np.linspace(0, 1, 200), s[col])), "-", color="0.6",
           label="Green contínua $s(1-t)$")
ax[2].plot(s, h * Gd[:, col], "o", color="C3", label="$h\\cdot G$ discreta")
ax[2].set_title("o caminho: discreto = contínuo")
ax[2].set_xlabel("$x$")
ax[2].legend(fontsize=8)

fig.tight_layout()
plt.show()

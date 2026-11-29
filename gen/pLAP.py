# -*- coding: utf-8 -*-
"""Gera paginas/laplace-grafo.html."""
from tpl import page


# ---------------------------------------------------------------- figura: interior e fronteira
def figura_grade():
    m, s, x0, y0, r = 5, 56, 70, 30, 9
    px = lambda c: x0 + c * s
    py = lambda rr: y0 + rr * s
    out = ['<svg viewBox="0 0 470 312" role="img" aria-labelledby="figlapt" '
           'style="width:100%;height:auto;max-width:470px;display:block;margin:0 auto">',
           '  <title id="figlapt">Grade de 5 por 5: o anel de fora é a fronteira, os nove vértices de dentro '
           'são o interior, e o vértice do meio é a média dos seus quatro vizinhos</title>']
    # arestas
    for rr in range(m):
        for c in range(m):
            if c < m - 1:
                out.append(f'  <line x1="{px(c)}" y1="{py(rr)}" x2="{px(c+1)}" y2="{py(rr)}" '
                           'style="stroke:var(--rule)" stroke-width="1.4"/>')
            if rr < m - 1:
                out.append(f'  <line x1="{px(c)}" y1="{py(rr)}" x2="{px(c)}" y2="{py(rr+1)}" '
                           'style="stroke:var(--rule)" stroke-width="1.4"/>')
    # as quatro arestas que entram na média, destacadas
    for dc, dr in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        out.append(f'  <line x1="{px(2)}" y1="{py(2)}" x2="{px(2+dc)}" y2="{py(2+dr)}" '
                   'style="stroke:var(--choque)" stroke-width="3"/>')
    # vértices
    for rr in range(m):
        for c in range(m):
            borda = c in (0, m - 1) or rr in (0, m - 1)
            if borda:
                out.append(f'  <circle cx="{px(c)}" cy="{py(rr)}" r="{r}" style="fill:var(--carac)" '
                           'fill-opacity=".85" stroke="none"/>')
            else:
                dest = (c, rr) == (2, 2) or (abs(c - 2) + abs(rr - 2)) == 1
                out.append(f'  <circle cx="{px(c)}" cy="{py(rr)}" r="{r}" style="fill:var(--paper);'
                           f'stroke:{"var(--choque)" if dest else "var(--ink-soft)"}" '
                           f'stroke-width="{2.6 if dest else 1.6}"/>')
    out += ['  <g font-family="sans-serif" font-size="13" style="fill:var(--ink-soft)">',
            f'    <text x="{px(2)}" y="{py(4)+36}" text-anchor="middle" style="fill:var(--carac)">'
            'fronteira: o valor é imposto</text>',
            f'    <text x="{px(4)+22}" y="{py(2)-3}" style="fill:var(--choque)">a média</text>',
            f'    <text x="{px(4)+22}" y="{py(2)+14}" style="fill:var(--choque)">dos 4</text>',
            '  </g>', '</svg>']
    return "\n".join(out)


BODY = r"""
      <h2 id="parar" data-toc="O que sobra quando tudo para">O que sobra quando tudo para</h2>

      <p>Volte aos tanques de água da <a href="difusao-grafos.html">caixinha da difusão</a>. Tanques ligados por
      canos, a água descendo do mais cheio para o mais vazio, e a equação $\dot u=-c\,Lu$ dando conta de tudo.
      Deixe o sistema correr: a <a href="autovalores-redes.html">conta dos autovalores</a> diz que todo mundo
      acaba no mesmo nível, a média. É uma resposta verdadeira e sem graça — um número só.</p>

      <p>Agora mude uma coisa. Pegue dois tanques e <b>force</b> os níveis deles: um ligado a uma torneira que
      nunca fecha, outro a um ralo que nunca entope. Esses dois não obedecem mais à equação; o nível deles é
      decidido de fora. Solte o sistema de novo e espere.</p>

      <p>O que acontece é mais interessante. A água <em>não</em> para de correr — ela corre para sempre, da
      torneira para o ralo, atravessando a rede inteira. Mas os níveis param de mudar. Depois de um tempo,
      cada tanque encontra um nível em que o que entra é exatamente o que sai, e fica ali. O que sobra é um
      <b>perfil congelado</b>, nem uniforme nem arbitrário, e é ele o assunto desta caixinha.</p>

      <p>Congelado quer dizer $\dot u=0$. Nos tanques livres, portanto,</p>

      $$(Lu)_i=0 .$$

      <p>Repare no que sumiu: <b>o tempo</b>. Não há $t$ na equação, não há dado inicial, não há característica
      para seguir. A <a href="classificacao.html">caixinha da classificação</a> tinha avisado que as elípticas
      não rendem como a onda, e aqui está o motivo em forma concreta: não há de onde a informação vir, a não ser
      da borda. Uma equação sem tempo é uma equação que só pode ser alimentada pelo contorno.</p>

      <h2 id="dirichlet" data-toc="Interior e fronteira">Interior e fronteira</h2>

      <p>Para escrever isso direito, falta um ingrediente. Condição de contorno já apareceu neste livro — a
      corda presa nas pontas da <a href="separacao-variaveis.html">separação de variáveis</a>, as paredes do
      <a href="poco-infinito.html">poço infinito</a> —, mas sempre no contínuo. Os grafos, até aqui, eram
      fechados: todo vértice obedecia à equação, e pronto. Daqui em diante eles vêm em dois tipos.</p>

      <ul>
        <li>O <b>interior</b> $S$: vértices livres, que obedecem à equação. São as incógnitas.</li>
        <li>A <b>fronteira</b> $\partial S$: vértices cujo valor é imposto de fora. São os dados.</li>
      </ul>

      <p>"Fronteira" aqui não quer dizer "na beirada do desenho" — quer dizer "onde alguém de fora manda". A
      torneira e o ralo são a fronteira, estejam onde estiverem no grafo. Com essa partição, o problema é:</p>

      <aside class="box atencao">
        <p class="tag">O problema de Dirichlet num grafo</p>
        <p>Dados um grafo, uma partição $V=S\cup\partial S$ e valores $g_j$ para $j\in\partial S$, encontrar
        $u$ tal que</p>
        $$\begin{cases}(Lu)_i=0, & i\in S,\\[2pt] u_j=g_j, & j\in\partial S.\end{cases}$$
        <p>Uma função que satisfaz a primeira linha chama-se <b>harmônica</b> em $S$.</p>
      </aside>

      <p>Antes de qualquer conta, vale notar por que a fronteira não é enfeite. Se $\partial S$ for vazia e o
      grafo for conexo, as únicas soluções são as constantes — e a prova cabe aqui:
      $u^\top Lu=\sum_{(i,j)\in E}c_{ij}(u_i-u_j)^2$, que é zero só quando $u$ não varia em nenhuma aresta. Sem borda, a equação de Laplace
      não tem conteúdo nenhum. <b>Todo o conteúdo mora na fronteira</b>, e é por isso que este é, por natureza,
      um problema de contorno.</p>

      <h2 id="media" data-toc="Harmônica é ser a média">Harmônica é ser a média dos vizinhos</h2>

      <p>Abra o que $(Lu)_i=0$ quer dizer. Da <a href="difusao-grafos.html">caixinha da difusão</a>,
      $(Lu)_i=\sum_{j\sim i}c_{ij}\,(u_i-u_j)$, de modo que a equação é</p>

      $$\sum_{j\sim i}c_{ij}\,(u_i-u_j)=0
        \qquad\Longleftrightarrow\qquad
        \boxed{\;u_i=\frac{\sum_{j\sim i}c_{ij}\,u_j}{\sum_{j\sim i}c_{ij}}\;}$$

      <p>Em palavras: <b>cada vértice interior vale a média ponderada dos seus vizinhos.</b> Sem peso nenhum, é
      a média simples mesmo: some os vizinhos e divida pelo grau.</p>

      FIGURA

      <p>Vale parar um segundo aqui, porque esta é a frase que justifica o plano desta trilha. No contínuo, a
      <b>propriedade do valor médio</b> — o valor no centro é a média sobre a esfera — é um <em>teorema</em>, e
      não dos baratos: precisa de divergente, de Green e de uma conta com médias esféricas. Num grafo, ela é a
      <em>definição</em>. Não há o que provar: é a equação lida em voz alta.</p>

      <p>Então a ordem lógica se inverte, e para melhor. Você vai ver primeiro o fato — harmônica é média — e só
      depois descobrir que, no contínuo, esse fato tem de ser conquistado. Quando chegar lá, já vai saber o que
      está sendo provado e por que valia a pena.</p>

      <aside class="box">
        <p class="tag">Qual laplaciano? Agora tanto faz</p>
        <p>A <a href="gerador-infinitesimal.html">caixinha anterior</a> fez questão de separar dois laplacianos:
        o combinatório $L$, dos tanques, e o normalizado $D^{-1}L$, do andarilho que sorteia uma porta. Eram dois
        relógios diferentes, e a diferença era real.</p>
        <p>Para a equação de Laplace, ela <b>evapora</b>. Como $D$ é invertível (nenhum vértice é isolado),</p>
        $$Lu=0\quad\Longleftrightarrow\quad D^{-1}Lu=0,$$
        <p>e os dois operadores têm exatamente as mesmas funções harmônicas. Aliás, a forma "média dos vizinhos"
        lá em cima <em>é</em> $D^{-1}Lu=0$ escrita por extenso.</p>
        <p>Faz sentido: a escolha do laplaciano é uma escolha de <em>relógio</em>, e no regime estacionário não
        há relógio nenhum. A distinção só volta a importar quando aparece um termo de fonte — mas aí a equação
        já é de Poisson, $Lu=f$, e não de Laplace. O exercício 4 explora isso.</p>
      </aside>

      <h2 id="unicidade" data-toc="Unicidade, em uma linha">Unicidade, em uma linha</h2>

      <p>Será que o problema de Dirichlet tem uma só solução? Tem, e a prova já estava escrita na
      <a href="principio-maximo.html">caixinha do princípio do máximo</a>. Repetindo o argumento no caso
      estacionário, que é ainda mais simples:</p>

      <p>Sejam $u$ e $v$ duas soluções com o mesmo dado $g$, e seja $w=u-v$. Então $w$ é harmônica em $S$ e vale
      zero em toda a fronteira. Seja $i$ um vértice onde $w$ atinge o seu máximo. Se $i$ estiver na fronteira,
      o máximo é zero e acabou. Se estiver no interior,</p>

      $$0=(Lw)_i=\sum_{j\sim i}c_{ij}\,(w_i-w_j),$$

      <p>e <em>toda</em> parcela dessa soma é $\ge0$, porque $w_i$ é o máximo e $c_{ij}>0$. Uma soma de parcelas
      não negativas que dá zero tem todas as parcelas nulas: <b>todo vizinho de $i$ empata com $i$</b>. Repita o
      argumento nos vizinhos, e nos vizinhos deles. Como o grafo é conexo, o empate caminha até tocar a
      fronteira, onde o valor é zero. Logo $\max w=0$. O mesmo com o mínimo dá $\min w=0$, e portanto
      $w\equiv0$.</p>

      <aside class="box">
        <p class="tag">De quebra, o princípio do máximo forte</p>
        <p>O argumento acima provou mais do que precisava. Ele mostra que, se uma função harmônica atinge o seu
        máximo num vértice <em>interior</em>, então ela é constante em toda a componente conexa. Não existe pico
        no meio: o máximo e o mínimo moram sempre na borda, e <b>estritamente</b>, a menos que tudo seja
        constante.</p>
        <p>No contínuo esse enunciado tem nome (princípio do máximo forte) e custa um lema do Hopf. No grafo, o
        que faz o serviço é a frase "toda parcela de uma soma nula de não negativos é nula", seguida de uma
        caminhada pelo grafo. É a mesma ideia, sem o aparato.</p>
      </aside>

      <h2 id="existencia" data-toc="Existência: é álgebra linear">Existência: é álgebra linear, e mais nada</h2>

      <p>Falta saber se existe solução. Aqui o grafo entrega o que o contínuo cobra caro. Numere primeiro os
      vértices de $S$ e depois os de $\partial S$, e parta o laplaciano em blocos:</p>

      $$L=\begin{pmatrix}L_{SS} & L_{S\partial}\\ L_{\partial S} & L_{\partial\partial}\end{pmatrix}.$$

      <p>A condição $(Lu)_i=0$ para $i\in S$ é a primeira linha de blocos, $L_{SS}\,u_S+L_{S\partial}\,g=0$, isto
      é</p>

      $$\boxed{\;L_{SS}\,u_S=-L_{S\partial}\,g\;}$$

      <p>— um sistema linear quadrado, com uma incógnita por vértice interior. O dado de fronteira não é uma
      condição à parte: ele é o <b>lado direito</b>. (Guarde isso; é exatamente a lacuna do código mais
      adiante.)</p>

      <p>E o sistema é inversível. A conta é curta. Tome $w$ definida no interior, e estenda por zero à
      fronteira, chamando a extensão de $\tilde w$. Como $\tilde w$ zera na fronteira,</p>

      $$w^\top L_{SS}\,w=\tilde w^\top L\,\tilde w=\sum_{(i,j)\in E}c_{ij}\,(\tilde w_i-\tilde w_j)^2\ \ge\ 0 .$$

      <p>Se der zero, $\tilde w$ não varia em nenhuma aresta, logo é constante em cada componente conexa; e cada
      componente contém algum vértice de fronteira, onde $\tilde w=0$. Logo $\tilde w\equiv0$, ou seja, $w=0$.
      Então $L_{SS}$ é <b>definida positiva</b>, portanto inversível, e</p>

      $$u_S=-L_{SS}^{-1}L_{S\partial}\,g .$$

      <p>Pronto: existência, unicidade e uma fórmula, em meia página de álgebra linear de primeiro período. Vale
      medir o tamanho do que acabou de acontecer. No contínuo, a existência de solução do problema de Dirichlet é
      a parte <em>difícil</em> da teoria: método de Perron, ou método variacional, ou equações integrais — um
      capítulo inteiro, e historicamente um buraco que levou décadas para ser tapado. Num grafo, é "a matriz é
      definida positiva".</p>

      <aside class="box">
        <p class="tag">Repare no que a prova deixou escapar</p>
        <p>Para provar que $L_{SS}$ é inversível, o que apareceu não foi a matriz: foi a quantidade</p>
        $$E(u)=\tfrac12\sum_{(i,j)\in E}c_{ij}\,(u_i-u_j)^2=\tfrac12\,u^\top Lu,$$
        <p>uma soma de quadrados sobre as arestas. Ela mede o quanto $u$ varia, aresta por aresta — é a
        <b>energia de Dirichlet</b>. A prova só precisou do fato de ela ser positiva, mas ela guarda muito mais:
        a solução do problema de Dirichlet é exatamente a função que <em>minimiza</em> $E$ entre todas as que
        têm o dado de fronteira certo. Esse é o assunto da próxima caixinha, e a demo abaixo já deixa ver a
        energia descendo.</p>
      </aside>

      <h2 id="demo" data-toc="Relaxe e veja">Relaxe e veja</h2>

      <p>Resolver o sistema é uma coisa; ver a solução se formar é outra. A demo faz o seguinte: começa com zero
      no interior (e o dado certo na fronteira, que nunca muda) e repete a receita mais burra possível —
      <b>cada vértice interior vira a média dos seus vizinhos, todos ao mesmo tempo</b>. Isso é uma varredura.
      Depois outra, e outra.</p>

      <p>Não há nada de esperto nisso: é a equação usada como ordem, em vez de como condição. E funciona. À
      esquerda, o domínio pintado pelo valor atual; à direita, a distância entre o que está na tela e a solução
      verdadeira, em escala logarítmica, varredura a varredura.</p>

      <div class="demo" id="demo-lap">
        <div class="controls">
          <label>Domínio
            <select id="lap-dom" aria-label="Domínio">
              <option value="quadrado">quadrado</option>
              <option value="ilha">quadrado com ilha fria</option>
              <option value="L">região em L</option>
            </select>
          </label>
          <label>Na fronteira
            <select id="lap-dado" aria-label="Dado de fronteira">
              <option value="parede">uma parede quente</option>
              <option value="degrau">meia parede quente</option>
              <option value="opostas">duas paredes opostas</option>
              <option value="quadrantes">quadrantes alternados</option>
            </select>
          </label>
          <label>Varreduras
            <input type="range" id="lap-k" min="0" max="600" step="1" value="0" aria-label="Varreduras">
            <output id="lap-kv">0</output>
          </label>
          <button id="lap-play" type="button">▶ Relaxar</button>
        </div>
        <div class="panels two">
          <canvas id="lap-grade" role="img" aria-label="O domínio pintado pelo valor atual em cada célula"></canvas>
          <canvas id="lap-conv" role="img" aria-label="A distância até a solução, varredura a varredura, em escala logarítmica"></canvas>
        </div>
        <div class="readout" id="lap-readout" aria-live="polite"></div>
        <div class="legend">
          <span><i style="border-color:var(--choque)"></i>quente</span>
          <span><i style="border-color:var(--carac)"></i>frio</span>
          <span><i style="border-color:var(--ink-soft)"></i>contorno fino: célula de fronteira</span>
        </div>
      </div>

      <p>Quatro coisas para tentar:</p>
      <ol>
        <li><b>Aperte "Relaxar" e olhe a leitura do interior.</b> A faixa do interior nunca sai da faixa da
        fronteira — nem na primeira varredura, nem nunca. É o princípio do máximo acontecendo passo a passo,
        pelo motivo mais bobo do mundo: a média de uns números está entre o menor e o maior deles.</li>
        <li><b>Escolha "meia parede quente".</b> O dado dá um salto de tamanho $1$ no meio da parede de cima.
        Uma fileira para dentro, o maior degrau entre células vizinhas já caiu para $0{,}35$; duas fileiras, para
        $0{,}17$; cinco, para $0{,}07$. A descontinuidade não sobrevive à média. Funções harmônicas são lisas por
        dentro por mais grosseiro que seja o dado na borda — e isso vai reaparecer no contínuo com o nome de
        regularidade interior.</li>
        <li><b>Troque para a ilha fria.</b> A ilha vale $-1$, a parede vale $0$ ou $1$, e a solução se organiza
        em volta da ilha. Repare que a ilha é fronteira sem estar na beirada do desenho: para a equação, o que
        define fronteira é ter o valor imposto, não a geografia.</li>
        <li><b>Compare a velocidade nos três domínios.</b> A curva da direita é quase uma reta na escala
        logarítmica: convergência geométrica, cada varredura multiplicando o erro por um fator fixo. E o fator
        depende do domínio. No quadrado, $600$ varreduras deixam o erro em $10^{-7}$; na região em L ele chega a
        $10^{-13}$; com a ilha fria no meio, ao arredondamento da máquina, por volta da varredura $450$. O que
        manda é a <em>distância até a fronteira</em>: a informação da borda viaja uma aresta por varredura, e
        quem está no centro de um domínio grande espera muito. Pôr uma ilha no meio é encurtar essa viagem pela
        metade. Relaxar é honesto, mas é lento, e é por isso que o código do Python resolve o sistema em vez de
        relaxar.</li>
      </ol>

      <h2 id="continuo" data-toc="A ponte para o contínuo">A ponte para o contínuo</h2>

      <p>Agora o passo que o livro já deu duas vezes, do grafo para a reta. Tome a grade quadrada de passo $h$,
      com cada ponto ligado aos quatro vizinhos. A condição "média dos quatro" é</p>

      $$u_{i}=\frac{u_{\text{esq}}+u_{\text{dir}}+u_{\text{cima}}+u_{\text{baixo}}}{4}
        \qquad\Longleftrightarrow\qquad
        \frac{u_{\text{esq}}+u_{\text{dir}}+u_{\text{cima}}+u_{\text{baixo}}-4u_i}{h^{2}}=0,$$

      <p>e o quociente da direita é o velho conhecido: a segunda diferença em $x$ mais a segunda diferença em
      $y$, isto é, o <b>laplaciano de cinco pontos</b>. Por Taylor, ele vale</p>

      $$\Delta u+\frac{h^{2}}{12}\big(u_{xxxx}+u_{yyyy}\big)+O(h^{4}).$$

      <p>Ou seja: a equação de Laplace no grafo-grade <em>é</em> a discretização padrão de $\Delta u=0$. O grafo
      não era um brinquedo que parecia com o contínuo — era o método numérico, o tempo todo.</p>

      <aside class="box atencao">
        <p class="tag">Um sinal que o livro vinha escondendo</p>
        <p>Compare com cuidado. O numerador ali em cima é
        $u_{\text{esq}}+u_{\text{dir}}+u_{\text{cima}}+u_{\text{baixo}}-4u_i$, que é $-(Lu)_i$, e não $(Lu)_i$:
        o laplaciano do grafo tem o <b>sinal trocado</b> em relação ao do contínuo,</p>
        $$(Lu)_i=-h^{2}\Big(\Delta u+\tfrac{h^{2}}{12}\big(u_{xxxx}+u_{yyyy}\big)+O(h^{4})\Big).$$
        <p>Como aqui tudo está igualado a zero, o sinal não muda conclusão nenhuma — e foi por isso que ele
        passou despercebido. Mas ele não é acidente, e o livro vinha usando essa troca desde o começo sem
        anunciar: a equação do calor é $u_t=-c\,Lu$ no grafo e $u_t=c\,\Delta u$ na reta; a caixinha do
        <a href="calor-grafo-anel.html">grafo em anel</a> já tinha escrito
        $-(Lu)_j=u_{j+1}-2u_j+u_{j-1}$.</p>
        <p>A razão é a que você prefere. Algébrica: $L=B^\top B$ é semidefinida <em>positiva</em>, enquanto
        $\Delta$ é semidefinido negativo, e por isso o calor precisa do menos para decair em vez de explodir.
        Geométrica: $(Lu)_i$ mede o quanto $u_i$ <em>excede</em> a média dos vizinhos, e $\Delta u$ mede o
        quanto ela fica <em>abaixo</em>. São a mesma informação com o termômetro virado.</p>
      </aside>

      <aside class="box">
        <p class="tag">Duas surpresas na conta do erro</p>
        <p><b>Primeira:</b> para algumas funções harmônicas o esquema de cinco pontos não erra <em>nada</em>.
        Se $u$ é um polinômio harmônico de grau até três — $1$, $x$, $y$, $xy$, $x^2-y^2$, $x^3-3xy^2$ —, as
        quartas derivadas são todas nulas, e não só o termo $h^2/12$ some: some o resto inteiro. O valor discreto
        é o valor exato, em todos os pontos da grade. O Python abaixo confere $x^2-y^2$ e $x^3-3xy^2$ a
        $10^{-15}$, em cinco grades diferentes.</p>
        <p><b>Segunda:</b> para uma harmônica genérica, como $e^{x}\sin y$, o erro é de ordem $h^2$ e não melhor.
        Dá para ver por quê: se $\Delta u=0$ então $u_{yy}=-u_{xx}$, logo
        $u_{xxxx}+u_{yyyy}=-2u_{xxyy}$, que em geral não é zero. A medição está no Python, e as razões de erro
        batem com $h^2$ na terceira casa.</p>
      </aside>

      <p>E o valor médio? No contínuo ele é mais forte do que no grafo, e é aí que mora a diferença de verdade
      entre os dois mundos. Na grade, $u$ é a média sobre quatro vizinhos. No plano, uma função harmônica é a
      média sobre o círculo de raio $r$ <b>para todo $r$</b>, e simultaneamente a média sobre o disco. São
      infinitas condições onde o grafo tinha uma só, e é essa rigidez extra que compra tudo o que o contínuo tem
      de espetacular: harmônica é automaticamente analítica, vale a desigualdade de Harnack, vale o teorema de
      Liouville, singularidades isoladas somem sozinhas. O grafo dá o esqueleto certo; o contínuo acrescenta uma
      rigidez que o discreto, com seus quatro vizinhos, não tem como ter.</p>

      <h2 id="python" data-toc="Rode você mesmo">Rode você mesmo</h2>

      <p>Três experimentos. O primeiro monta o sistema numa grade e confere os três fatos: resíduo zero no
      interior, interior dentro da faixa da fronteira, e bloco interior com autovalores positivos — que é a
      unicidade em forma de número. O segundo mede o erro contra duas harmônicas, uma que o esquema acerta na
      mosca e outra que ele erra em $h^2$. O terceiro é a função de Green do caminho, e é a melhor parte.</p>

      <p>A lacuna é o lado direito do sistema. Com ela em branco, o dado de fronteira simplesmente não entra na
      conta, e a solução interior sai identicamente nula — um resultado tão errado que é bonito.</p>

      <div class="pycell" data-title="Dirichlet numa grade: os três fatos, o erro, e a função de Green do caminho"
           data-starter="../py/laplace_grafo_lacunas.py"
           data-solution="../py/laplace_grafo_solucao.py"></div>

      <p>Os números: na grade $24\times24$ o resíduo é $8{,}9\times10^{-16}$, o interior fica em
      $[0{,}001;\,0{,}855]$ dentro da fronteira $[0;\,1]$, o menor autovalor do bloco interior é $0{,}0342$, e as
      soluções com $L$ e com $D^{-1}L$ coincidem <em>bit a bit</em>. O erro para $x^2-y^2$ é
      $8{,}3\times10^{-16}$ em qualquer grade; para $e^x\sin y$ ele cai de $1{,}6\times10^{-4}$ a
      $1{,}0\times10^{-5}$ quando $N$ vai de $8$ a $32$, com razões $2{,}23$, $1{,}77$, $2{,}24$, $1{,}78$ contra
      as previsões $2{,}25$, $1{,}78$, $2{,}25$, $1{,}78$ de $h^2$. Com a lacuna em branco, o interior fica todo
      em zero, o resíduo vira $1$ e as razões de erro caem para perto de $1$ — o refinamento deixa de ajudar,
      porque não há o que refinar.</p>

      <aside class="box atencao">
        <p class="tag">A pepita: no caminho, o discreto é o contínuo</p>
        <p>O terceiro experimento inverte o bloco interior do laplaciano de um caminho com $n$ vértices livres e
        as duas pontas presas. A matriz que sai tem fórmula fechada,</p>
        $$G(x,y)=\frac{x\,(n+1-y)}{n+1}\qquad(x\le y),$$
        <p>e o espanto é este: multiplicada pelo passo $h=1/(n+1)$, ela é <b>exatamente</b> a função de Green
        contínua $G(s,t)=s(1-t)$ de $-u''=\delta$ em $[0,1]$, amostrada nos pontos da grade. Exatamente, não
        aproximadamente: o código mede a diferença em $10^{-16}$.</p>
        <p>Depois do susto, a razão é simples e vale guardar. A função de Green é <em>linear por pedaços</em>,
        com um só bico, em $s=t$. E a segunda diferença é exata em funções lineares. Então o discreto não tem o
        que errar: ele acerta nos pedaços retos e acerta no bico. É o oposto do que a trilha numérica, com a
        <a href="cfl.html">condição CFL</a> e o <a href="upwind.html">upwind</a>, acostumou você a esperar.</p>
        <p>Essa fórmula é o Teorema 3 de um artigo de Fan Chung e Shing-Tung Yau,
        <em>Discrete Green's Functions</em> (2000), que é o ponto onde esta caixinha encosta na pesquisa de
        verdade. Yau ganhou a medalha Fields em 1982, e passou boa parte dos anos 1990, com a Fan Chung,
        transplantando para grafos a análise geométrica que ele fazia em variedades: desigualdade de Harnack,
        núcleo do calor, e depois até curvatura de Ricci em grafos. O que você acabou de resolver à mão é a porta
        de entrada dessa área.</p>
      </aside>

      <h2 id="adiante" data-toc="Para onde isto vai">Para onde isto vai</h2>

      <p>Esta caixinha resolveu o problema de Dirichlet de um jeito só: montando e invertendo uma matriz. Existem
      outros dois, e eles não são truques alternativos — são a mesma solução vista de outro ângulo, e cada
      ângulo enxerga uma coisa que os demais escondem.</p>

      <ul>
        <li><b>Minimizar.</b> A solução é a função que minimiza a energia de Dirichlet $E(u)$ com o dado de
        fronteira fixado. Isso liga Laplace à <a href="euler-lagrange.html">trilha variacional</a>, e é de onde
        vem a palavra "princípio de Dirichlet".</li>
        <li><b>Sortear.</b> Solte um andarilho no vértice $i$ e deixe ele caminhar até tocar a fronteira. A média
        do valor $g$ no ponto onde ele sair é exatamente $u_i$. Isso liga Laplace à
        <a href="passeio-aleatorio.html">trilha estocástica</a> e à
        <a href="feynman-kac.html">fórmula de Feynman–Kac</a>, que já tinha uma tabela de problemas de
        saída.</li>
      </ul>

      <p>A próxima caixinha põe os três lado a lado — resolver, minimizar e sortear — e mostra que são a mesma
      conta. De quebra aparece a quarta leitura, a dos engenheiros: a rede de resistores, em que $u$ é voltagem,
      a equação é a lei de Kirchhoff e a energia é a potência dissipada.</p>

      <h2 id="exercicios">Exercícios</h2>

      <aside class="box exercicio">
        <p class="tag">1. Harmônica num caminho</p>
        <p>Caminho com vértices $0,1,\dots,n+1$, todos os pesos iguais a $1$, fronteira em $0$ e $n+1$ com
        $u_0=a$ e $u_{n+1}=b$. (a) Escreva a condição de média e mostre que ela equivale a dizer que a segunda
        diferença $u_{i+1}-2u_i+u_{i-1}$ é nula. (b) Conclua que $u$ é uma progressão aritmética e ache a
        fórmula. (c) Para $n=2$, $a=0$, $b=9$: resolva na mão o sistema $2\times2$ e confira. (d) Por que esse
        resultado explica, sozinho, a pepita da função de Green?</p>
      </aside>
      <details>
        <summary>Solução</summary>
        <div class="body">
          <p>(a) A média dos dois vizinhos é $u_i=(u_{i-1}+u_{i+1})/2$, e multiplicar por $2$ e passar tudo para
          um lado dá $u_{i+1}-2u_i+u_{i-1}=0$.</p>
          <p>(b) Segunda diferença nula é progressão aritmética: a diferença $u_{i+1}-u_i$ não muda com $i$.
          Com as duas pontas presas, $u_i=a+(b-a)\dfrac{i}{n+1}$ — a interpolação linear, e nada mais.</p>
          <p>(c) O sistema é $2u_1=u_2$ e $2u_2=u_1+9$, de onde $u_1=3$ e $u_2=6$. A progressão $0,3,6,9$.</p>
          <p>(d) Porque "harmônica no caminho = linear" diz que a segunda diferença e a segunda derivada
          concordam exatamente em funções lineares. A função de Green é linear por pedaços, então não sobra erro
          nenhum para o discreto cometer. Em dimensão dois o mesmo argumento só alcança polinômios de grau até
          três, e por isso lá o erro reaparece.</p>
        </div>
      </details>

      <aside class="box exercicio">
        <p class="tag">2. O quadrado $4\times4$, pela simetria</p>
        <p>Grade $4\times4$: os $12$ vértices da borda são fronteira e os $4$ do meio são interior. A parede de
        cima vale $1$ e as outras três valem $0$. (a) Use a simetria esquerda–direita para reduzir o problema a
        duas incógnitas, $p$ (os dois de cima) e $q$ (os dois de baixo). (b) Escreva as duas equações de média e
        resolva. (c) Confira o princípio do máximo e diga onde está o máximo do interior. (d) Some os quatro
        valores e compare com a média do dado na fronteira; eles coincidem? Deveriam?</p>
      </aside>
      <details>
        <summary>Solução</summary>
        <div class="body">
          <p>(a)(b) Cada vértice interior tem quatro vizinhos. Um de cima: dois vizinhos na borda (um deles na
          parede quente, valendo $1$, e um na lateral, valendo $0$), um vizinho interior ao lado (valor $p$) e um
          vizinho interior abaixo (valor $q$). Logo</p>
          $$4p=1+0+p+q,\qquad 4q=0+0+q+p,$$
          <p>isto é $3p=1+q$ e $3q=p$. Substituindo, $9q=1+q$, então $q=1/8$ e $p=3/8$.</p>
          <p>(c) Tudo entre $0$ e $1$, e estritamente dentro: o máximo do interior é $3/8$, nos dois vértices
          encostados na parede quente, como manda a intuição. O máximo de verdade, $1$, está na borda.</p>
          <p>(d) A média do interior é $(3/8+3/8+1/8+1/8)/4=1/4$. A média do dado nos $12$ vértices da borda é
          $4/12=1/3$. Não coincidem, e não há razão para coincidir: a média do interior não é a média da
          fronteira. (O que é verdade, e é assunto da próxima caixinha, é que $u_i$ é a média de $g$ ponderada
          pela probabilidade de o andarilho <em>sair</em> em cada vértice da borda — e essa ponderação não é
          uniforme.)</p>
        </div>
      </details>

      <aside class="box exercicio">
        <p class="tag">3. Sem fronteira, só constantes — de duas maneiras</p>
        <p>Grafo finito e conexo, sem fronteira nenhuma, e $u$ com $Lu=0$ em todo vértice. Mostre que $u$ é
        constante (a) pelo princípio do máximo e (b) pela energia, multiplicando $Lu=0$ por $u^\top$. (c) Qual
        das duas provas sobrevive se o grafo for infinito? (d) E se o grafo for desconexo, com fronteira só numa
        das componentes?</p>
      </aside>
      <details>
        <summary>Solução</summary>
        <div class="body">
          <p>(a) Tome $i$ onde $u$ é máximo. A soma $\sum_j c_{ij}(u_i-u_j)=0$ tem todas as parcelas $\ge0$, logo
          todas nulas, logo todo vizinho empata. Por conexidade o empate alcança o grafo inteiro.</p>
          <p>(b) $0=u^\top Lu=\sum_{(i,j)\in E}c_{ij}(u_i-u_j)^2$, e uma soma de quadrados só zera quando cada
          parcela zera, ou seja, $u$ não varia em aresta nenhuma.</p>
          <p>(c) Nenhuma das duas, como estão. A prova (a) usa que o máximo <em>é atingido</em>, o que num grafo
          infinito pode falhar; a prova (b) usa que a soma é finita. E o enunciado também falha: no grafo
          $\mathbb Z$, a função $u_i=i$ é harmônica e não é constante. Dizer quando as harmônicas limitadas são
          só as constantes num grafo infinito é uma pergunta de pesquisa — é o teorema de Liouville discreto, e
          a resposta depende da geometria do grafo.</p>
          <p>(d) Aí só a componente que toca a fronteira fica determinada. Na outra, $L_{SS}$ é singular e o
          problema tem infinitas soluções, todas diferindo por uma constante naquela componente. É exatamente a
          hipótese que a prova de existência usou, e que o código devolve como "sistema singular".</p>
        </div>
      </details>

      <aside class="box exercicio">
        <p class="tag">4. Onde a escolha do laplaciano volta a importar</p>
        <p>A caixa lá em cima argumentou que $Lu=0$ e $D^{-1}Lu=0$ têm as mesmas soluções. (a) Dê o argumento em
        uma linha. (b) Agora considere a equação de <b>Poisson</b>, $Lu=f$ no interior, com $f$ dado e não nulo.
        Mostre que $Lu=f$ e $D^{-1}Lu=f$ são problemas <em>diferentes</em>, e diga qual é a relação entre as duas
        soluções. (c) No caminho de três vértices com as pontas presas em zero e $f=(0,1,0)$, resolva os dois e
        compare. (d) Qual dos dois você usaria para modelar uma fonte de calor que injeta tantos watts por
        segundo num vértice, independentemente de quantos canos chegam lá?</p>
      </aside>
      <details>
        <summary>Solução</summary>
        <div class="body">
          <p>(a) $D$ é diagonal com entradas positivas, logo inversível, e $Lu=0\iff D^{-1}(Lu)=0$.</p>
          <p>(b) $D^{-1}Lu=f$ é o mesmo que $Lu=Df$, que é a equação de Poisson com <em>outro</em> termo de
          fonte: a fonte fica multiplicada pelo grau de cada vértice. As soluções coincidem só quando $f$ é nula
          onde os graus diferem — em particular, no caso homogêneo $f=0$, sempre.</p>
          <p>(c) Só há um vértice interior, o do meio, com $u_1=u_3=0$. A equação combinatória é
          $2u_2-u_1-u_3=1$, logo $u_2=1/2$. A normalizada é a mesma linha dividida pelo grau,
          $u_2-\frac{u_1+u_3}{2}=1$, logo $u_2=1$. O fator $2$ entre as duas respostas é exatamente o grau do
          vértice do meio, como o item (b) previa.</p>
          <p>(d) A combinatória, $Lu=f$. Nela $f_i$ é um balanço de fluxo no vértice — watts por segundo, e
          pronto. Na normalizada, a fonte efetiva é $D f$, isto é, um vértice com mais canos receberia
          proporcionalmente mais calor da mesma fonte, o que não descreve nenhuma torneira que exista. É o mesmo
          critério "a física escolhe a aresta" da caixinha do gerador, aparecendo de novo.</p>
        </div>
      </details>

      <aside class="box exercicio">
        <p class="tag">5. Por que cinco pontos acerta em cheio alguns polinômios</p>
        <p>(a) Expandindo em Taylor, mostre que
        $\dfrac{u(x+h)-2u(x)+u(x-h)}{h^2}=u''(x)+\dfrac{h^2}{12}u^{(4)}(x)+O(h^4)$. (b) Deduza a fórmula do erro
        do esquema de cinco pontos citada no texto. (c) Conclua que, se $u$ é um polinômio de grau até três, o
        esquema é exato — e não só até $O(h^4)$, mas sem erro nenhum. (d) Se $u$ é harmônica, mostre que
        $u_{xxxx}+u_{yyyy}=-2u_{xxyy}$, e use isso para explicar por que $e^{x}\sin y$ erra enquanto $x^2-y^2$
        acerta.</p>
      </aside>
      <details>
        <summary>Solução</summary>
        <div class="body">
          <p>(a) Somando as séries de $u(x+h)$ e $u(x-h)$, os termos ímpares cancelam e sobra
          $2u+h^2u''+\frac{h^4}{12}u^{(4)}+O(h^6)$. Subtraindo $2u$ e dividindo por $h^2$ sai o anunciado.</p>
          <p>(b) Somando a mesma conta em $x$ e em $y$: o esquema vale
          $\Delta u+\frac{h^2}{12}(u_{xxxx}+u_{yyyy})+O(h^4)$.</p>
          <p>(c) Num polinômio de grau $\le3$, toda derivada de ordem $4$ ou mais é identicamente nula. Logo a
          série de Taylor de $u(x\pm h)$ <em>termina</em>, e a segunda diferença dá $u''$ na bucha, para qualquer
          $h$. Não é uma aproximação boa: é igualdade.</p>
          <p>(d) De $\Delta u=0$ vem $u_{yy}=-u_{xx}$. Derivando duas vezes em $x$,
          $u_{xxyy}=-u_{xxxx}$; derivando duas vezes em $y$, $u_{yyyy}=-u_{xxyy}$. Somando,
          $u_{xxxx}+u_{yyyy}=-2u_{xxyy}$. Para $x^2-y^2$ isso é zero porque não há derivada quarta nenhuma. Para
          $e^x\sin y$, $u_{xxyy}=-e^x\sin y$, logo o termo de erro vale $\frac{h^2}{6}e^x\sin y$ — não nulo, e de
          ordem $h^2$, que é a taxa medida no Python.</p>
        </div>
      </details>

      <aside class="box exercicio">
        <p class="tag">6. A relaxação é mesmo a média, e converge</p>
        <p>A demo repete $u^{(k+1)}_i=$ média dos vizinhos de $u^{(k)}$, no interior. (a) Escreva essa iteração
        em forma matricial, $u^{(k+1)}_S=M\,u^{(k)}_S+b$, identificando $M$ e $b$. (b) Mostre que o ponto fixo
        dessa iteração é exatamente a solução do problema de Dirichlet. (c) Mostre que a iteração nunca aumenta a
        amplitude: $\max_S u^{(k+1)}\le\max(\max_S u^{(k)},\max_{\partial S} g)$. (d) Por que essa estimativa
        sozinha ainda não prova a convergência, e o que a conexidade com a fronteira acrescenta?</p>
      </aside>
      <details>
        <summary>Solução</summary>
        <div class="body">
          <p>(a) $M=D_S^{-1}A_{SS}$, com $A_{SS}$ a adjacência ponderada dentro de $S$ e $D_S$ a diagonal dos
          graus; e $b=D_S^{-1}A_{S\partial}\,g$, a contribuição dos vizinhos de fronteira. Note que
          $I-M=D_S^{-1}L_{SS}$.</p>
          <p>(b) Ponto fixo é $u=Mu+b$, ou seja $(I-M)u=b$, ou seja $D_S^{-1}L_{SS}u=D_S^{-1}(-L_{S\partial}g)$.
          Multiplicando por $D_S$, é o sistema da seção da existência. Único, porque $L_{SS}$ é inversível.</p>
          <p>(c) Cada $u^{(k+1)}_i$ é uma média ponderada de valores de $u^{(k)}$ no interior e de $g$ na
          fronteira, com pesos não negativos somando $1$. Uma média nunca passa do maior dos números
          promediados.</p>
          <p>(d) A estimativa dá $\|M\|_\infty\le1$, que permite empate e não exclui, por exemplo, uma oscilação
          que nunca decai. O que mata o empate é a fronteira: toda linha de $M$ cujo vértice encosta em
          $\partial S$ soma <em>menos</em> que $1$, porque parte do peso escapou para $b$. Como o grafo é conexo,
          alguma potência de $M$ tem todas as linhas somando menos que $1$, e aí $\|M^p\|_\infty&lt;1$ para algum
          $p$: o raio espectral é menor que $1$ e a convergência é geométrica. É a reta que a demo desenha na
          escala logarítmica.</p>
        </div>
      </details>
"""

page(
    fname="laplace-grafo.html",
    title="Laplace num grafo",
    h1="Laplace num grafo",
    lede="Deixe o calor correr para sempre, mas segure alguns vértices num valor fixo. O que sobra é a equação "
         "de Laplace — e num grafo ela diz uma coisa só: cada valor é a média dos vizinhos. Existência, "
         "unicidade e fórmula saem em meia página de álgebra linear.",
    meta='Ajuda ler antes: <a href="difusao-grafos.html">A EDP da difusão em grafos</a> e '
         '<a href="principio-maximo.html">O princípio do máximo</a>. Leitura de uns 25 minutos.',
    body=BODY.replace("FIGURA", '<figure class="fig">\n' + figura_grade() +
                      '\n<figcaption>Uma grade de 5 por 5 vista como grafo. Os vértices cheios do anel de fora são a '
                      'fronteira: o valor deles é dado, e eles não têm equação. Os nove vazados de dentro são '
                      'as incógnitas, e cada um tem de ser a média dos seus quatro vizinhos — destacado aqui '
                      'no vértice do meio.</figcaption>\n</figure>'),
    prev=[("A EDP da difusão em grafos", "difusao-grafos.html"),
          ("O princípio do máximo", "principio-maximo.html"),
          ("Hiperbólica, parabólica, elíptica", "classificacao.html"),
          ("O gerador infinitesimal", "gerador-infinitesimal.html")],
    nxt=[("Resolver, minimizar, sortear", None),
         ("Passeio aleatório e browniano", "passeio-aleatorio.html"),
         ("Euler–Lagrange e Legendre", "euler-lagrange.html")],
    scripts='\n  <script src="../assets/lap-core.js"></script>\n'
            '  <script src="../assets/lap-demo.js"></script>\n'
            '  <script src="../assets/pyrunner.js"></script>\n',
)

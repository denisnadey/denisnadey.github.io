---
title: "Por dentro do motor de animação: timing SMIL, easing e path morphing"
nav: Motor de animação
description: "Como o full_svg_flutter resolve inícios SMIL e cadeias de syncbase, calcula keySplines, aplica o modo paced, empilha animações aditivas e faz morphing de paths."
---

Todo frame animado no full_svg_flutter nasce de uma pergunta: dado um instante `t`, qual é o valor de cada atributo animado? Esta página explica como o motor responde a ela, dos tempos de início às curvas de easing, ao path morphing e ao movimento ao longo de um path. Ela descreve a versão 1.6.1.

## Timing SMIL {#smil-timing}

Uma animação SMIL começa no instante do seu `begin` e roda pela sua duração ativa. Um `begin` pode ser um offset como `2s`, uma referência a outra animação como `intro.end+0.5s`, `fade.begin` ou `loop.repeat(2)`, um evento como `click`, ou então `indefinite`, que espera por um script ou por um evento.

As referências transformam as animações de um documento em um grafo de dependências. O `SvgTimeline` resolve esse grafo antes do primeiro frame: detecta ciclos, faz até dez passadas e fica com o instante mais cedo quando vários begins concorrem. Um valor de syncbase como `a.end+1s` equivale ao início de `a`, mais a duração dele multiplicada pelo número de repetições, mais o offset.

Begins por evento funcionam de outro jeito. Uma animação que espera por `click` começa sem tempo resolvido; quando um toque atinge o elemento dela, o begin passa a ser o tempo atual mais o offset. Mesmo com `autoPlay: false`, o relógio continua rodando para essas animações, para que elas possam reagir.

A duração ativa é o `dur` multiplicado pelo `repeatCount`, limitada pelo `repeatDur` e por um offset de `end`. Quando ela termina, `fill="freeze"` mantém o último valor, inclusive com repetições fracionárias como `repeatCount="2.5"`, enquanto o padrão, `remove`, limpa o slot animado para que o valor original volte a aparecer.

```figure-timeline
Três animações em uma linha do tempo: #fade roda por dois segundos e congela, #slide começa meio segundo depois do fim de #fade e se repete duas vezes, e #pulse espera um clique. A linha vertical é o relógio que faz seek em todas elas.
```

## Interpolação e calcMode {#calc-mode}

Entre dois valores, o `calcMode` decide como o tempo se converte em progresso:

- `linear` dá a cada intervalo de `values` a mesma fatia de tempo, ou a fatia definida por `keyTimes`.
- `discrete` salta de valor em valor, sem interpolar.
- `paced` calcula os `keyTimes` a partir das distâncias entre os valores, então a mudança acontece em velocidade constante. O motor mede distâncias para números, comprimentos, cores, paths e transformações.
- `spline` aplica easing a cada intervalo com uma curva de Bézier cúbica vinda de `keySplines`, como o `cubic-bezier()` do CSS.

```figure-calc-modes
Os mesmos valores sob quatro calcModes. O navegador anima cada ponto com o calcMode indicado no painel, usando exatamente os atributos mostrados, então dá para ver o linear mudar de velocidade entre os intervalos, o paced manter a velocidade constante, o spline acelerar e desacelerar e o discrete saltar.
```

Uma spline é definida por `x(s)` e `y(s)`, mas a animação conhece `x`, que é o tempo, e precisa de `y`. O motor primeiro resolve `x(s) = t` para encontrar `s` pelo método de Newton, com no máximo oito iterações e tolerância de um milionésimo, e depois avalia `y(s)`. A ideia, simplificada:

```dart
double bezier(double s, double p1, double p2) =>
    3 * (1 - s) * (1 - s) * s * p1 + 3 * (1 - s) * s * s * p2 + s * s * s;

double slope(double s, double p1, double p2) =>
    3 * (1 - s) * (1 - s) * p1 + 6 * (1 - s) * s * (p2 - p1) + 3 * s * s * (1 - p2);

double ease(double t, double x1, double y1, double x2, double y2) {
  var s = t;
  for (var i = 0; i < 8; i++) {
    final error = bezier(s, x1, x2) - t;
    if (error.abs() < 1e-6) break;
    final d = slope(s, x1, x2);
    if (d.abs() < 1e-6) break;
    s -= error / d;
  }
  return bezier(s, y1, y2);
}
```

## O que pode ser interpolado {#interpolators}

- **Números e comprimentos** mantêm as unidades. Desde a 1.5.1, uma porcentagem continua sendo porcentagem na interpolação, na composição aditiva e no timing paced.
- **Cores** são interpoladas canal a canal em sRGB de 8 bits, com o alfa incluído.
- **Listas de transformações** são interpoladas função por função quando as duas listas têm o mesmo formato, e por decomposição de matriz quando não têm.
- **Listas de números** com tamanhos diferentes não podem ser interpoladas, então trocam de valor na metade do caminho, como nos navegadores.
- **Paths** têm regras próprias, descritas abaixo.

## Animação aditiva e cumulativa {#composition}

Várias animações podem ter o mesmo atributo como alvo. O motor calcula cada uma em três passos: o valor bruto para o tempo atual, depois `accumulate="sum"`, que soma o valor final uma vez para cada repetição concluída, e depois `additive="sum"`, que soma o resultado ao valor de baixo em vez de substituí-lo. As animações de um mesmo atributo são aplicadas na ordem do documento, primeiro o SMIL e depois o CSS, então uma animação que substitui zera a pilha e cada uma que soma acrescenta algo a ela. O `<animateMotion>` usa o mesmo mecanismo: ele soma uma translação e uma rotação ao transform do elemento.

## Path morphing {#path-morphing}

O morphing anima o atributo `d` de uma forma para outra. Dois paths podem ser interpolados quando têm o mesmo número de segmentos e o mesmo comando em cada posição, a mesma regra que o path blender do Chrome aplica. O motor então converte os dois em segmentos de Bézier cúbica absolutos, dividindo os arcos em pedaços de no máximo 90 graus, e interpola cada ponto de controle.

Quando a estrutura não bate, a interpolação suave é impossível, e a animação troca de um path para o outro na metade do caminho. A regra vale para o arquivo, não para o motor, então a correção é no asset: exporte as duas formas da mesma ferramenta, com o mesmo número de pontos, ou converta todos os segmentos em curvas cúbicas.

```figure-morph
À esquerda: um triângulo e um círculo desenhados com doze segmentos cúbicos cada; a âncora i vai até a âncora i. No meio: o resultado, interpolado pelo seu navegador com a mesma regra. À direita: um triângulo feito de linhas e um círculo feito de arcos não são compatíveis, então a forma troca na metade do caminho em vez de se transformar.
```

## Motion paths {#motion-paths}

O `<animateMotion>` move um elemento ao longo de um path definido pelo atributo `path`, por uma referência `<mpath>`, por uma lista de `values` ou por `from`, `to` e `by`. O motor mede o path com o `PathMetrics` do Flutter, então as posições são espaçadas pelo comprimento de arco real, e não pelo parâmetro da curva, e lê a posição e a tangente em `length × progress`.

`rotate="auto"` gira o elemento na direção da tangente, `auto-reverse` acrescenta 180 graus, e um número fixa o ângulo. `keyPoints` e `keyTimes`, juntos, definem em que ponto do path o elemento está em cada momento, o que permite que um objeto desacelere em uma curva sem mudar o path. O resultado é escrito no transform do elemento como uma translação e uma rotação.

## CSS keyframes viram SMIL {#css-to-smil}

As animações CSS não ganham um segundo motor. O `CssToSmilConverter` as traduz para o modelo SMIL:

| CSS | No modelo SMIL |
|---|---|
| Uma regra `@keyframes` | Uma animação por propriedade animada, com `values` e `keyTimes` |
| `cubic-bezier()` e palavras-chave como `ease-in-out` | `keySplines`, por keyframe quando os keyframes têm timing próprio |
| `steps(n, start)` e `steps(n, end)` | Timing em degraus |
| `animation-iteration-count` | `repeatCount`, inclusive `infinite` |
| `animation-delay`, inclusive com valores negativos | `begin` |
| `animation-direction` | Direção de reprodução por iteração |
| `animation-fill-mode` | `freeze`, `backwards`, `both` ou `remove` |
| `animation-play-state: paused` | A animação para de ser atualizada |

Números, cores e transformações são interpolados de forma suave; as outras propriedades mudam de forma discreta. Transformações 3D são compostas como uma matriz 4×4 completa, com `perspective` e a origem da transformação, e depois reduzidas a uma matriz 2D para o canvas do Flutter.

## Por que todo frame é reproduzível {#determinism}

Como cada valor é uma função de `t` e nada se acumula de um frame para outro, o mesmo instante sempre produz a mesma imagem. É isso que deixa o controller simples: fazer seek para trás, reproduzir ao contrário e mudar a velocidade são só maneiras diferentes de escolher `t`. Isso também mantém os golden tests estáveis e permite que o inspetor do DevTools pause qualquer renderizador em um frame exato.

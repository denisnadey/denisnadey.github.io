---
title: "Filtros, máscaras e texto SVG no Flutter: full_svg_flutter por dentro"
nav: Filtros, máscaras e texto
description: "Como o full_svg_flutter renderiza grafos de filtros SVG, máscaras de luminância, clip paths e texto em um path, e qual parte disso roda na GPU ou em Dart."
---

Filtros, máscaras e texto são onde os renderizadores SVG mais simples costumam parar. Eles exigem camadas fora da tela, cálculo pixel a pixel e tipografia de verdade. Esta página explica como o full_svg_flutter lida com cada um deles dentro do canvas do Flutter, na versão 1.6.1.

## Filtros {#filters}

Um filtro SVG é um pequeno grafo. Cada primitiva lê uma ou duas entradas, nomeadas por `in` e `in2`, e escreve um `result` com nome. Um `in` ausente significa a saída da primitiva anterior, e a primeira primitiva lê `SourceGraphic`, o próprio elemento.

O motor compila esse grafo em uma lista ordenada de passadas de pintura, e cada uma delas é um filtro de imagem, um filtro de cor, um blend mode ou um deslocamento. Depois, redesenha o elemento uma vez por passada, recortado pela região do filtro, que por padrão vai 10% além da bounding box do elemento em cada lado. Um ciclo de referências produz um resultado transparente em vez de um loop infinito.

```figure-filter-graph
Uma sombra projetada montada com cinco primitivas, ligadas pelos nomes dos seus results, e a saída dela renderizada ao vivo pelo seu navegador a partir do mesmo markup. O raio do blur e o deslocamento são animados com SMIL.
```

## Onde os pixels são calculados {#gpu-and-cpu}

A maioria das primitivas corresponde diretamente a filtros do próprio Flutter, que rodam na GPU. Algumas precisam de cálculos que o Flutter não oferece, e essas rodam em Dart, sobre os bytes RGBA brutos.

| Primitiva | Como roda |
|---|---|
| `feGaussianBlur` | `ImageFilter.blur` do Flutter, com o desvio limitado a 50 |
| `feMorphology` | Os filtros de dilatação e erosão do Flutter |
| `feColorMatrix`, `feComponentTransfer` linear | Um `ColorFilter.matrix` |
| `feFlood`, `feOffset`, `feDropShadow` | Preenchimentos de cor sólida, deslocamentos e cópias com blur |
| `feBlend`, `feComposite` | Blend modes do canvas, com `arithmetic` calculado à parte |
| `feTurbulence` | Ruído Perlin gerado em Dart a cada pintura |
| `feDiffuseLighting`, `feSpecularLighting`, `feDisplacementMap`, `feConvolveMatrix` | Cálculo de pixels em Dart, feito uma vez depois que a imagem é decodificada |

Duas consequências importam na prática. A turbulência é recalculada a cada pintura, então animá-la em uma área grande é a coisa mais cara que um SVG pode pedir. E os filtros trabalham com valores sRGB, enquanto os navegadores usam linearRGB por padrão em `color-interpolation-filters`, então gradientes suaves gerados por blur e iluminação podem sair um pouco diferentes do Chrome.

```figure-filter-gallery
As dezessete primitivas de filtro aplicadas ao mesmo pequeno desenho. O seu navegador renderiza estes blocos a partir de markup de filtro SVG do mesmo tipo que o full_svg_flutter interpreta, então é isto que cada primitiva deve fazer.
```

## Máscaras e clipping {#masks-and-clipping}

Um clip path é geometria pura. O motor combina as formas de um `<clipPath>` em um único path e o aplica com uma só chamada `clipPath` com anti-aliasing; clip paths aninhados se intersectam. Com `clipPathUnits="objectBoundingBox"`, a caixa é a geometria do elemento sem o traçado, que é a mesma que os navegadores usam.

Uma máscara é uma imagem. O motor abre uma camada para o conteúdo, pinta o conteúdo, abre uma segunda camada cuja pintura usa o blend mode `dstIn`, pinta a máscara nela e restaura as duas. Para uma máscara de luminância, que é o padrão, a segunda camada também leva uma matriz de cor que converte brilho em alfa com os coeficientes definidos pela especificação do SVG:

```dart
// The last row writes alpha from luminance: 0.2126 R + 0.7152 G + 0.0722 B.
const luminanceToAlpha = <double>[
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
];
```

Uma máscara alfa, `mask-type="alpha"`, dispensa a matriz e usa diretamente o alfa da máscara. Máscaras aninhadas se intersectam.

```figure-mask
Máscara de luminância: onde a máscara é branca, o conteúdo fica; onde é preta, o conteúdo some; e o cinza deixa passar parte dele. O ponto claro da máscara é animado, então a janela visível se move.
```

A opacidade de grupo segue o mesmo raciocínio sobre camadas. Um grupo com opacidade abaixo de 1 precisa de uma camada própria, porque os filhos têm de ser compostos juntos antes de ganhar transparência, mas uma forma isolada não precisa: a opacidade dela é incorporada ao alfa da cor com que ela é pintada, o que sai bem mais barato.

## Texto {#text}

O layout do texto é feito com o `ParagraphBuilder` do Flutter, então ele usa a pilha de fontes da plataforma, recursos e variações OpenType, decorações e sombras. Cada trecho de texto passa pelo layout uma vez e vai para o cache. Quando um `<text>` ou um `<tspan>` traz listas de `x`, `y`, `dx`, `dy` ou `rotate` por caractere, o motor passa a usar um pequeno parágrafo por glifo, para que cada caractere possa ser posicionado individualmente.

Em um `<textPath>`, cada glifo é posicionado pelo comprimento de arco ao longo do path, a partir de `startOffset`, e girado na direção da tangente no seu centro. Texto da direita para a esquerda e texto misto passam pelo tratamento bidi do próprio motor, que entende `direction`, `unicode-bidi`, isolamento e `<bdo>`.

```figure-text-path
Glifos posicionados pelo comprimento de arco ao longo de uma curva. Cada caractere fica na sua própria distância ao longo do path e gira com a tangente; animar o startOffset desliza a linha inteira pela curva.
```

Fontes declaradas com `@font-face` são decodificadas pelo pacote woff2, que converte WOFF e WOFF2 nos dados TTF ou OTF que o `FontLoader` do Flutter aceita. Fontes embutidas como URLs `data:` funcionam sem configuração, e um callback `fontLoader` no `AnimatedSvgPicture` pode fornecer as demais. Na web, fontes WOFF e WOFF2 comprimidas não são decodificadas, e o texto recorre à próxima família da lista.

## Marcadores e pintura de contexto {#markers}

Os marcadores desenham pontas de seta e pontos nos vértices de um path, respeitando `orient`, `markerUnits`, `refX` e `refY`. Desde a 1.6.0, eles também entendem os valores de pintura `context-fill` e `context-stroke` do SVG 2: dentro de um marcador, esses valores assumem a pintura da forma que usa o marcador, então uma única ponta de seta combina com todas as linhas que ela termina.

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
<path d="M10 80H190" stroke="#1649ff" stroke-width="3" marker-end="url(#arrow)"/>
```

Dentro do conteúdo de um elemento `<use>`, as mesmas palavras-chave assumem a pintura do próprio `<use>`.

## Onde o resultado pode diferir de um navegador {#differences}

- Os cálculos dos filtros usam valores sRGB em vez de linearRGB, então gradientes com blur e iluminação podem parecer um pouco diferentes.
- Transformações CSS 3D são reduzidas a uma matriz 2D, então não há escorço de perspectiva de verdade.
- Texto que mistura escrita da esquerda para a direita e da direita para a esquerda em um mesmo elemento `<text>` pode quebrar as linhas de outro jeito.
- O `<foreignObject>` passa pelo parsing e ocupa espaço, mas o conteúdo HTML dele não é renderizado.

Se você encontrar outra diferença, o caminho mais rápido para a correção é uma [issue com o SVG anexado](https://github.com/denisnadey/flutter_full_svg_support/issues).

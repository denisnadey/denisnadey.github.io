---
title: "Como o full_svg_flutter funciona: um motor SVG dentro do Flutter"
nav: Como funciona
description: "Dos bytes aos pixels: como o full_svg_flutter faz o parsing do SVG em um DOM, compila SMIL e CSS em uma linha do tempo e pinta cada frame no canvas do Flutter."
---

O full_svg_flutter não é um conversor nem um wrapper em volta de um navegador. É um motor de renderização escrito em Dart, com cerca de 70.000 linhas em 209 arquivos dentro de `lib/`, verificado por 288 arquivos de teste, e faz para o SVG mais ou menos o que o módulo de SVG de um navegador faz: parsing, estilo, animação e pintura. Esta página acompanha um arquivo ao longo desse pipeline. Tudo aqui descreve a versão 1.6.1.

## Visão geral do pipeline {#pipeline}

O trabalho se divide em duas metades. Tudo o que depende só do documento acontece uma vez, quando o arquivo é carregado. Tudo o que depende do tempo acontece a cada frame.

```figure-pipeline
A metade que roda uma única vez, no parsing, transforma bytes em um DOM, uma lista de animações e uma linha do tempo resolvida. A metade de cada frame é um loop: o relógio produz um instante, a linha do tempo o converte em valores de atributos e o painter os desenha no canvas do Flutter. Os scripts são uma entrada lateral que escreve atributos no mesmo DOM.
```

## 1. A escolha do renderizador {#routing}

O `FSvgPicture` carrega o texto do asset bundle, da rede, de um arquivo ou da memória e o entrega ao `AnimationDetector`. O detector é barato de propósito: algumas expressões regulares sobre o texto bruto, que procuram `<animate`, `<animateTransform`, `<animateMotion`, `<set`, `<animateColor`, `@keyframes` e propriedades `animation` ou `transition`. Um falso positivo quase não custa nada, porque o caminho animado simplesmente não encontra animações para rodar.

Se nada for encontrado, o arquivo vai para o `SvgPicture`, o widget compatível com o flutter_svg. Desde a versão 1.2.0, esse widget não usa mais o vector_graphics: ele renderiza por este mesmo motor, com a reprodução desligada, dentro de um `RepaintBoundary`, então é pintado uma vez e reaproveitado. É por isso que um ícone estático recebe exatamente o mesmo suporte a filtros, máscaras e texto que uma cena animada.

## 2. O parsing para um DOM vivo {#dom}

O parsing do texto é feito com o `package:xml`, e o `SvgParser` transforma a árvore XML em um `SvgDocument`: uma árvore de objetos `SvgNode` com tag, id, classes, pai e filhos, além do texto de acessibilidade de `<title>` e `<desc>`.

A parte interessante é como os atributos são armazenados. Cada um é um `AnimatableSvgAttribute` com dois slots: o valor base, vindo do arquivo, e um valor animado opcional. Ler um atributo retorna o valor animado, se houver um. Por isso a animação nunca reescreve o documento de origem. Ela preenche o slot animado, e limpar esse slot, que é o que `fill="remove"` faz, restaura o original na hora.

Cores e números passam pelo parsing quando o arquivo é carregado. Geometria como `d`, `points` e `transform` continua sendo uma string até ser pintada, porque a animação pode substituí-la a cada frame de qualquer forma.

Os blocos `<style>` passam por um pequeno parser de CSS escrito à mão. Ele remove comentários, casa as chaves, separa as declarações e avalia os blocos `@media` uma única vez, durante o parsing. Tipos de mídia como `screen` são reconhecidos, assim como `prefers-reduced-motion`, que é avaliado a partir das configurações de acessibilidade da plataforma. As demais at-rules são ignoradas.

## 3. Estilos: a cascata {#cascade}

A cascata decide qual declaração vence quando várias fontes definem a mesma propriedade. O `CssCascadeResolver` as ordena do mesmo jeito que um navegador:

| Origem | Exemplo | Prioridade |
|---|---|---|
| Atributo de apresentação | `fill="red"` | A mais baixa, especificidade zero |
| Regra de folha de estilo | `.icon { fill: blue }` | Pela especificidade, depois pela ordem no código |
| Estilo inline | `style="fill: green"` | Acima de qualquer regra de folha de estilo |
| Declaração com !important | `fill: black !important` | Acima de todo o resto |

Os resultados dos seletores ficam em cache por combinação de tag, id, classes e pseudo-estado, então um ícone repetido não refaz o matching de seletores. A herança segue as regras do SVG: `fill`, `stroke` e as propriedades de fonte são herdadas, enquanto `opacity`, `filter`, `mask`, `clip-path` e `overflow` não são.

As propriedades customizadas são resolvidas pelos ancestrais, pelas regras de folha de estilo e pelo contexto de um elemento `<use>`, com fallbacks aninhados. O `calc()` tem precedência de operadores de verdade, suporta `min()`, `max()` e `clamp()` e entende todas as unidades comuns, de `px` e `em` a `vw` e `vmin`.

## 4. Um só modelo de animação para SMIL e CSS {#animation-model}

O `SmilParser` lê os elementos SMIL. O `CssToSmilConverter` traduz as animações CSS para a mesma forma: cada propriedade animada por uma regra `@keyframes` vira uma `SmilAnimation`, e funções de timing, delays, contagens de iteração, direções e fill modes são mapeados para os equivalentes em SMIL. As duas listas são unidas, então o resto do motor enxerga exatamente um tipo de animação.

Em seguida, o `SvgTimeline` resolve quando cada coisa começa. Ele segue referências de syncbase como `a.end+1s` por um grafo de dependências, detecta ciclos, registra as animações disparadas por eventos e calcula a duração total da linha do tempo. O guia [Por dentro do motor de animação](guide:animation-engine) detalha essas regras.

## 5. Um único relógio, frame a frame {#clock}

Uma imagem animada tem um único `AnimationController`, o relógio do Flutter guiado pelo vsync, cuja duração é o comprimento da linha do tempo. A cada tick, o tempo decorrido é calculado a partir do valor do controller e passado para `timeline.seek(t)`. Cada animação ativa calcula o próprio valor para aquele instante exato e o escreve no slot animado do seu atributo. Então o widget é reconstruído, e um novo painter desenha o frame.

Isso faz o motor ser baseado em seek, e não em deltas: um frame é uma função pura de `t`. Pausar interrompe o controller, fazer seek o move, mudar a velocidade altera a duração dele e inverter a direção o faz rodar de trás para frente, mas nada disso exige código especial nas animações em si. O inspetor do DevTools comanda o mesmo relógio, e é por isso que fazer seek pelo DevTools não cria uma segunda linha do tempo.

## 6. Pintura {#painting}

O `AnimatedSvgPainter` é um `CustomPainter`. Cada chamada de `paint()` atualiza os valores que dependem da viewport, prepara os caches, monta o resolvedor da cascata, aplica a matriz do viewBox e do `preserveAspectRatio` e percorre a árvore. Para cada nó, a ordem é fixa:

```flow
display e visibility
salvar o canvas e aplicar o transform
viewports aninhadas
clip path
camada da máscara
passadas de filtro
o conteúdo do próprio nó
os filhos e, por fim, o restore
```

Camadas são caras, então o painter só abre uma com `saveLayer` quando um grupo precisa: opacidade abaixo de 1, `isolation`, um blend mode ou um filtro. Já a opacidade de uma forma isolada é incorporada ao alfa da cor com que ela é pintada, o que não custa nada a mais. Os clip paths são combinados em uma única chamada `clipPath` com anti-aliasing.

O painter guarda em cache o que é caro de reconstruir: até 128 shaders de gradiente, 64 imagens de pattern e 512 parágrafos de texto com layout já calculado. Os caches são reaproveitados enquanto o tempo está parado e limpos quando ele muda, porque um gradiente ou um trecho de texto animado pode ficar diferente no próximo frame.

## 7. Entradas laterais: imagens, fontes e scripts {#side-inputs}

Três coisas chegam de forma assíncrona e disparam uma nova pintura quando ficam prontas. Imagens referenciadas por `<image>` e `feImage` são carregadas de assets, da rede, de data URIs ou de arquivos. Fontes declaradas com `@font-face` são decodificadas pelo pacote [woff2](page:docs#woff2) e registradas no `FontLoader` do Flutter. E os scripts rodam em um runtime QuickJS, que escreve atributos no mesmo DOM que o painter lê; o guia [SVGator e JavaScript](guide:svgator-and-javascript) explica essa ponte.

Filtros que precisam de cálculo pixel a pixel sobre uma imagem, como iluminação e deslocamento, são calculados uma única vez a partir dos pixels brutos, depois que a imagem é decodificada, e não a cada frame.

## 8. Hooks de depuração {#debugging}

Em builds de debug, cada renderizador se registra em um pequeno registry que guarda referências fracas, e o pacote expõe service extensions em `ext.full_svg_flutter`. A extensão FullSVG do DevTools as usa para listar renderizadores, navegar pelo DOM, controlar o relógio e destacar nós. O registro fica dentro de um `assert`, então os builds de release o eliminam na compilação. O [guia do inspetor no DevTools](guide:devtools-inspector) mostra tudo isso em uso.

## Quanto isso custa {#performance}

O repositório tem um teste de estresse registrado: uma cena com 3.074 elementos e 1.667 animações simultâneas, reproduzida por 60 segundos no macOS em modo release, lado a lado com o Chrome reproduzindo o mesmo arquivo. O motor fez em média 36,2 frames por segundo, contra 30,1 do Chrome, com tempo de frame no percentil 99 de 38,5 ms contra 50,1 ms, embora o seu frame mais lento tenha demorado mais: 107 ms contra 58 ms. A execução foi registrada em abril de 2026, com a versão 1.0.2, em uma máquina não informada, então trate o resultado como uma indicação, e não como benchmark da release atual.

Assets comuns, como ícones, ilustrações e loaders, são ordens de grandeza mais leves que essa cena. As regras práticas são simples: deixe os arquivos estáticos seguirem o caminho estático, restrinja filtros animados pixel a pixel, como a turbulência, a áreas pequenas e teste no aparelho mais lento que você suporta.

## Onde ler o código {#source}

| Etapa | Arquivos em `lib/` |
|---|---|
| Roteamento | `svg.dart`, `src/animation/animation_detector.dart` |
| Parsing | `src/animation/svg_parser.dart`, `src/animation/svg_dom.dart` |
| Cascata | `src/animation/css_cascade.dart`, `src/animation/css_selectors.dart` |
| CSS para SMIL | `src/animation/css_to_smil_converter.dart` |
| Linha do tempo | `src/animation/smil/smil_timeline.dart` |
| Relógio | `src/animation/animated_svg_picture_lifecycle.dart` |
| Pintura | `src/animation/animated_svg_painter.dart`, `src/animation/animated_svg_painter_tree.dart` |
| Filtros | `src/animation/svg_filters_registry_pipeline.dart` |
| JavaScript | `src/animation/svg_js_bridge.dart` |

O código-fonte está no [GitHub](https://github.com/denisnadey/flutter_full_svg_support), sob a licença MIT.

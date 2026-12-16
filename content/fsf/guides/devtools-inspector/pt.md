---
title: "Inspetor FullSVG: depure SVG animado no Flutter DevTools"
nav: Inspetor no DevTools
description: "Inspecione renderizadores SVG ao vivo no Flutter DevTools com a extensão FullSVG: árvore DOM, valores animados, reprodução, destaque e estatísticas."
---

Quando um SVG animado aparece certo no navegador, mas errado no seu app, você precisa ver o que o renderizador realmente fez. Desde a versão 1.5.0, o full_svg_flutter vem com uma extensão oficial para o Flutter DevTools, a FullSVG, que se conecta a um app rodando em modo debug e inspeciona os renderizadores reais que estão na tela: o mesmo documento, a mesma linha do tempo e o mesmo painter que desenham os seus frames.

```figure-devtools
Um esquema do inspetor FullSVG: os renderizadores ao vivo à esquerda, o DOM carregado sob demanda no meio, os atributos brutos e animados do nó selecionado à direita e os controles de reprodução na parte de baixo.
```

## Como abrir {#open}

1. Rode o app em modo debug.
2. Abra o Flutter DevTools pela sua IDE ou pela saída do `flutter run`.
3. Habilite as extensões do DevTools quando for solicitado.
4. Selecione a extensão full_svg_flutter; o painel dela se chama FullSVG.

Não há nada para configurar. Pelo menos um `FSvgPicture`, `SvgPicture` ou `AnimatedSvgPicture` precisa estar montado para que o pacote registre as service extensions dele. O inspetor se reconecta depois de um hot restart.

## Instâncias {#instances}

O painel da esquerda lista cada renderizador em execução separadamente, mesmo quando o mesmo asset está montado duas vezes, com a origem, o estado da animação e o número de nós do DOM. Ids de instância como `svg-1` duram tanto quanto o renderizador e nunca vêm do `hashCode`. O registry guarda referências fracas e também remove os renderizadores quando eles passam pelo dispose, então o DevTools nunca mantém viva uma rota já fechada.

## O DOM {#dom}

O painel do meio mostra o DOM do SVG ao vivo. Os nós filhos só são carregados quando você expande uma linha, então um documento grande continua responsivo. Ao selecionar um nó, você vê a tag, o id, as classes, os valores brutos e resolvidos dos atributos, quais atributos estão sendo animados naquele instante e as animações SMIL e CSS que têm esse nó como alvo. Valores longos, como os dados de um path, continuam selecionáveis.

## Reprodução {#playback}

Em um renderizador animado, a barra de ferramentas comanda o próprio relógio dele: reproduzir, pausar, reiniciar, fazer seek para qualquer instante e velocidades de 0,25× a 2×. O inspetor não cria uma segunda linha do tempo. Se a imagem foi montada com `autoPlay: false`, o ticker dela só começa quando você aperta play no DevTools.

## Destaque {#highlight}

Selecionar um nó desenha um contorno em volta dele no app em execução, usando a geometria real de renderização e sem mexer nos atributos. O contorno é uma passada de pintura de debug, então pode aparecer em um screenshot tirado enquanto ele está ativo.

## Estatísticas {#stats}

A seção de estatísticas mostra valores exatos e baratos de ler: nós do DOM, animações, animações ativas, primitivas de filtro, máscaras, gradientes, clip paths, se o documento tem JavaScript, o tempo atual e a duração. De propósito, ela não mostra tempos de parsing nem de pintura, porque o renderizador não os mede.

## Limitações e builds de release {#limits}

- As service extensions precisam do isolate principal rodando, e não pausado em um breakpoint.
- O inspetor informa se um documento tem JavaScript, mas nunca avalia código pelo DevTools.
- CSS computado com a procedência na cascata, a seleção de instâncias `<use>` individuais e os tempos de frame ainda não estão disponíveis.
- O registro fica dentro de um `assert`, então os builds de release e de profile o eliminam na compilação: eles não registram renderizadores nem coletam dados para o inspetor.

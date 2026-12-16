---
title: "full_svg_flutter vs. flutter_svg, Lottie, Rive e WebView"
nav: Comparar abordagens
description: "Como escolher entre full_svg_flutter, flutter_svg, Lottie, Rive e uma WebView para gráficos vetoriais e animação no Flutter, com os trade-offs de cada um."
---

O Flutter tem várias boas respostas para “como eu mostro esta animação vetorial?”, e cada uma é boa em coisas diferentes. Esta página as compara com honestidade, para que você escolha a que combina com o asset que você tem, e não a primeira de que ouviu falar.

## A resposta curta {#short-answer}

| Você tem | Use |
|---|---|
| Ícones e ilustrações SVG estáticos | flutter_svg, ou o `SvgPicture` do full_svg_flutter para filtros, máscaras e texto mais completos |
| Arquivos SVG animados com SMIL, CSS ou script | full_svg_flutter |
| Exportações do SVGator | full_svg_flutter, em qualquer um dos modos de exportação |
| Animações feitas no After Effects | Lottie |
| Personagens interativos com máquinas de estado, feitos no Rive | Rive |
| Conteúdo HTML, ou SVG que precisa do DOM completo do navegador | Uma WebView |

## flutter_svg {#flutter-svg}

O pacote de SVG mais usado do ecossistema, e muito bom para arte estática. Ele compila o SVG em comandos de desenho do vector_graphics e consegue pré-compilar assets em tempo de build. Não reproduz animações SMIL nem CSS, e o suporte a filtros e texto é parcial, o que basta para ícones e limita as ilustrações.

## Lottie {#lottie}

O Lottie reproduz o JSON do Bodymovin exportado do After Effects, então é a escolha natural quando os motion designers trabalham no After Effects. Não é um formato SVG: usar um SVG existente significa convertê-lo, e o arquivo convertido vira uma segunda fonte da verdade, que precisa ser mantida em sincronia com o original.

## Rive {#rive}

O Rive tem editor, formato de arquivo e runtime próprios, com máquinas de estado e uma interatividade que o SVG nem tenta oferecer. Ele brilha quando a animação é pensada para o Rive desde o início. Assim como no Lottie, usar um SVG existente significa convertê-lo, e não reproduzi-lo.

## WebView {#webview}

Uma WebView renderiza SVG com um motor de navegador de verdade, então a fidelidade é perfeita. O custo é tudo o que vem junto: uma platform view, memória extra, inicialização mais lenta, composição limitada com widgets Flutter, nenhum controle de reprodução no nível do Flutter e um sistema de renderização separado para testar e proteger. É a ferramenta certa para HTML e uma opção pesada para um loader.

## GIF, WebP e vídeo {#raster}

Rasterizar uma animação sempre funciona, mas o resultado não acompanha a densidade da tela, costuma ser bem maior que o SVG, não aceita tema e, com exceção do vídeo, não permite fazer seek nem desacelerar.

## full_svg_flutter {#full-svg-flutter}

O full_svg_flutter é para o caso em que o asset já é um SVG e deve continuar sendo. Ele reproduz SMIL, CSS keyframes, path morphing, motion paths, filtros, máscaras, texto rico e o player JavaScript do SVGator dentro do próprio canvas do Flutter, com um controller para reproduzir, pausar, fazer seek e mudar a velocidade e a direção, e mantém a API do flutter_svg para arquivos estáticos.

Ele não é um navegador. Os scripts enxergam uma ponte para o DOM do SVG, e não uma plataforma web completa, o conteúdo de `<foreignObject>` não é renderizado, os cálculos de filtro rodam em sRGB, e não em linearRGB, e os scripts não rodam na web. O guia [Por dentro do motor](guide:how-it-works) mostra de onde vêm esses limites.

## Eles podem conviver? {#together}

Sim. Um app típico pode usar o Rive para um mascote interativo, o Lottie para animações que vêm do After Effects e o full_svg_flutter para tudo o que chega como SVG, inclusive os ícones estáticos. A única sobreposição a evitar é importar o flutter_svg e o full_svg_flutter no mesmo arquivo, já que os dois exportam `SvgPicture`.

---
title: "SVG animado no Flutter: SMIL, CSS keyframes e controle de reprodução"
nav: Animação e reprodução
description: "Reproduza SVG animado com SMIL e CSS no Flutter usando o FSvgPicture; pause, faça seek, mude a velocidade, inverta e troque de view com o AnimatedSvgController."
---

O Flutter pinta bem paths vetoriais, mas um SVG animado é mais do que paths: ele carrega a própria linha do tempo. O full_svg_flutter reproduz essa linha do tempo do jeito que ela foi escrita, seja com elementos SMIL, CSS `@keyframes` ou um script. Este guia mostra como reproduzir arquivos animados e controlá-los a partir do Dart.

## Reproduza um arquivo animado {#play}

Use o mesmo widget dos arquivos estáticos. O `FSvgPicture` encontra a animação e a inicia:

```dart
FSvgPicture.asset(
  'assets/animations/spinner.svg',
  width: 64,
  height: 64,
  autoPlay: true,
  playbackRate: 1.0,
  initialTime: Duration.zero,
)
```

| Argumento | O que faz |
|---|---|
| `autoPlay` | Inicia a animação assim que o arquivo fica pronto; `true` por padrão |
| `playbackRate` | Multiplicador de velocidade: `0.5` é metade da velocidade, `2.0` é o dobro |
| `initialTime` | Inicia a linha do tempo em uma posição específica |
| `backgroundColor` | Pinta um fundo atrás do conteúdo animado |

## Animação SMIL {#smil}

SMIL é o modelo de animação embutido no próprio SVG. Elementos como `<animate>` ficam dentro da forma que alteram, e os atributos de timing deles descrevem quando e como:

```xml
<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
  <circle cx="20" cy="60" r="10" fill="#1649ff">
    <animate id="out" attributeName="cx" values="20;100"
             dur="1s" fill="freeze" calcMode="spline"
             keyTimes="0;1" keySplines="0.4 0 0.2 1"/>
    <animate attributeName="r" values="10;18;10"
             dur="0.6s" begin="out.end+0.2s"/>
  </circle>
</svg>
```

O full_svg_flutter implementa `<animate>`, `<animateTransform>`, `<animateMotion>` com `<mpath>`, `<set>` e `<animateColor>`, junto com o modelo de timing em volta deles: início por offset, por syncbase e por evento, `dur`, `repeatCount`, `repeatDur`, offsets de `end`, `fill="freeze"`, `keyTimes`, `keySplines`, `keyPoints`, todos os valores de `calcMode` e animação aditiva e cumulativa. O guia [Por dentro do motor de animação](guide:animation-engine) explica como cada parte é calculada.

## Animação CSS {#css-animation}

Muitas ferramentas exportam CSS em vez de SMIL. As regras do elemento `<style>` do documento também rodam:

```xml
<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
  <style>
    .spin { transform-origin: 60px 60px;
            animation: spin calc(var(--speed, 1) * 2s) linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); }
                      to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .spin { animation: none; } }
  </style>
  <rect class="spin" x="35" y="35" width="50" height="50" rx="8" fill="#c7f064"/>
</svg>
```

Recursos suportados: `@keyframes` com funções de timing por keyframe e `steps()`; todas as propriedades `animation-*`, incluindo `animation-direction`, `animation-fill-mode` e `animation-play-state`; transformações 2D e transformações 3D reduzidas a uma matriz 2D; `var()` e `calc()` dentro de valores de animação; e regras dentro de `@media`. O motor converte tudo isso para o mesmo modelo de animação do SMIL, então CSS e SMIL no mesmo arquivo compartilham um único relógio. Desde a versão 1.6.0, `prefers-reduced-motion` segue a configuração da plataforma, como Reduzir Movimento no iOS ou Remover animações no Android, então arquivos que respeitam essa preferência, como os avatares do DiceBear, ficam parados para quem pediu menos movimento.

## Controle de reprodução {#playback-control}

Para botões, sliders ou para arrastar pela linha do tempo, use o `AnimatedSvgPicture` com um `AnimatedSvgController`. O controller é um `ChangeNotifier`, então faça o dispose dele junto com o `State`:

```dart
class LoaderDemo extends StatefulWidget {
  const LoaderDemo({super.key});

  @override
  State<LoaderDemo> createState() => _LoaderDemoState();
}

class _LoaderDemoState extends State<LoaderDemo> {
  final controller = AnimatedSvgController();

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedSvgPicture.asset(
      'assets/animations/loader.svg',
      controller: controller,
      autoPlay: false,
    );
  }
}
```

| Chamada | Efeito |
|---|---|
| `pause()`, `resume()`, `togglePlayPause()` | Pausa e retoma o relógio |
| `seek(Duration)` | Pula para uma posição na linha do tempo |
| `restart()` | Volta para o zero e retoma |
| `setPlaybackRate(double)` | Muda a velocidade, por exemplo `0.25` para câmera lenta |
| `reverse()`, `forward()`, `toggleDirection()` | Muda a direção do tempo |
| `switchToView(String?)` | Mostra uma `<view>` do SVG; `null` volta ao viewBox raiz |

O controller expõe o próprio estado em `isPaused`, `playbackRate`, `isReversed`, `availableViews` e `currentTimeMs` e notifica os listeners quando esse estado muda, então um botão de play pode se reconstruir sozinho:

```dart
controller.addListener(() => setState(() {}));
```

```figure-showreel
Experimente aqui o mesmo modelo de controller. O navegador reproduz um único arquivo SVG, e cada botão move um relógio compartilhado; as animações SMIL e CSS fazem seek para o tempo desse relógio, assim como o AnimatedSvgController comanda o renderizador. A linha abaixo dos botões mostra a chamada Dart equivalente.
```

## Views do SVG {#views}

Um SVG pode definir viewports nomeadas com `<view id="detail" viewBox="…">`. O controller lista essas views e alterna entre elas, o que é útil para uma ilustração com vários enquadramentos:

```dart
print(controller.availableViews); // [intro, detail, outro]
controller.switchToView('detail');
controller.switchToView(null);    // back to the root viewBox
```

## Movimento reduzido {#reduced-motion}

Animações CSS envolvidas em `@media (prefers-reduced-motion: no-preference)` já seguem a configuração do sistema. Em arquivos SMIL, verifique a configuração você mesmo e comece com a animação pausada:

```dart
FSvgPicture.asset(
  'assets/animations/hero.svg',
  autoPlay: !MediaQuery.disableAnimationsOf(context),
)
```

## Interação e links {#interaction}

SVGs animados podem reagir ao usuário. O hit testing segue a geometria real das formas, dos traçados, do texto e das instâncias de `<use>` e respeita `pointer-events`; `:hover` e `:active` do CSS valem para elementos que têm `id`; e o SMIL pode iniciar uma animação a partir de um evento, como em `begin="click"`. Os links dentro do documento chegam ao seu código pelo `onLinkTap`:

```dart
AnimatedSvgPicture.asset(
  'assets/map.svg',
  onLinkTap: (link) => debugPrint('Tapped ${link.href}'),
)
```

## Quando uma animação parece errada {#debugging}

Primeiro, abra o mesmo arquivo em um navegador e compare. Se houver diferença, o [inspetor FullSVG no DevTools](guide:devtools-inspector) mostra o DOM ao vivo, os valores animados dos atributos e a linha do tempo do renderizador que está na tela, e permite pausá-lo e fazer seek. Se a diferença estiver no motor, [abra uma issue](https://github.com/denisnadey/flutter_full_svg_support/issues) com o SVG anexado.

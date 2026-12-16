---
title: "SVG animati in Flutter: SMIL, keyframe CSS e controllo del playback"
nav: Animazione e riproduzione
description: "Riproduci in Flutter SVG animati con SMIL e CSS tramite FSvgPicture, poi metti in pausa, fai seek, cambia velocità, direzione e view con AnimatedSvgController."
---

Flutter disegna bene i path vettoriali, ma un SVG animato è più di un insieme di path: porta con sé una propria timeline. full_svg_flutter riproduce quella timeline così come è scritta, che il file usi elementi SMIL, `@keyframes` CSS o uno script. Questa guida spiega come riprodurre i file animati e come controllarli da Dart.

## Riprodurre un file animato {#play}

Usa lo stesso widget dei file statici. `FSvgPicture` trova l'animazione e la avvia:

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

| Argomento | Cosa fa |
|---|---|
| `autoPlay` | Avvia l'animazione appena il file è pronto; `true` di default |
| `playbackRate` | Moltiplicatore di velocità: `0.5` è metà velocità, `2.0` il doppio |
| `initialTime` | Fa partire la timeline da una posizione precisa |
| `backgroundColor` | Disegna uno sfondo dietro il contenuto animato |

## Animazioni SMIL {#smil}

SMIL è il modello di animazione integrato nel formato SVG stesso. Elementi come `<animate>` stanno dentro la forma che modificano, e i loro attributi di timing descrivono quando e come:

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

full_svg_flutter implementa `<animate>`, `<animateTransform>`, `<animateMotion>` con `<mpath>`, `<set>` e `<animateColor>`, insieme al modello di timing che li accompagna: begin con offset, su syncbase e su evento, `dur`, `repeatCount`, `repeatDur`, offset di `end`, `fill="freeze"`, `keyTimes`, `keySplines`, `keyPoints`, ogni `calcMode` e le animazioni additive e cumulative. [Dentro il motore di animazione](guide:animation-engine) spiega come viene calcolata ogni parte.

## Animazioni CSS {#css-animation}

Molti strumenti esportano CSS invece di SMIL. Anche le regole nell'elemento `<style>` del documento vengono eseguite:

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

Sono supportati: `@keyframes` con timing function per singolo keyframe e `steps()`, ogni proprietà `animation-*`, compresi `animation-direction`, `animation-fill-mode` e `animation-play-state`, le trasformazioni 2D e quelle 3D appiattite in una matrice 2D, `var()` e `calc()` nei valori delle animazioni e le regole dentro `@media`. Il motore converte tutto nello stesso modello di animazione di SMIL, quindi CSS e SMIL nello stesso file condividono un unico clock. Dalla versione 1.6.0 `prefers-reduced-motion` segue l'impostazione di sistema, come «Riduci movimento» su iOS o «Rimuovi animazioni» su Android, così i file che la rispettano, come gli avatar di DiceBear, restano fermi per chi ha chiesto meno movimento.

## Controllo della riproduzione {#playback-control}

Per pulsanti, slider o scrubbing, usa `AnimatedSvgPicture` con un `AnimatedSvgController`. Il controller è un `ChangeNotifier`, quindi va rilasciato insieme al suo `State`:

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

| Chiamata | Effetto |
|---|---|
| `pause()`, `resume()`, `togglePlayPause()` | Ferma e fa ripartire il clock |
| `seek(Duration)` | Salta a una posizione della timeline |
| `restart()` | Torna a zero e riprende |
| `setPlaybackRate(double)` | Cambia la velocità, per esempio `0.25` per il rallentatore |
| `reverse()`, `forward()`, `toggleDirection()` | Cambia la direzione del tempo |
| `switchToView(String?)` | Mostra una `<view>` SVG; `null` torna al viewBox radice |

Il controller espone il suo stato tramite `isPaused`, `playbackRate`, `isReversed`, `availableViews` e `currentTimeMs`, e notifica i listener quando lo stato cambia, così un pulsante play può ricostruirsi da solo:

```dart
controller.addListener(() => setState(() {}));
```

```figure-showreel
Prova qui lo stesso modello di controller. Il browser riproduce un solo file SVG, e ogni pulsante muove un unico clock condiviso, su cui vengono posizionate le animazioni SMIL e CSS, proprio come AnimatedSvgController pilota il renderer. La riga sotto i pulsanti mostra la chiamata Dart corrispondente.
```

## View SVG {#views}

Un SVG può definire viewport con nome tramite `<view id="detail" viewBox="…">`. Il controller le elenca e passa dall'una all'altra, il che torna utile per un'unica illustrazione con più inquadrature:

```dart
print(controller.availableViews); // [intro, detail, outro]
controller.switchToView('detail');
controller.switchToView(null);    // back to the root viewBox
```

## Movimento ridotto {#reduced-motion}

Le animazioni CSS racchiuse in `@media (prefers-reduced-motion: no-preference)` seguono già l'impostazione di sistema. Per i file SMIL controlla tu l'impostazione e fai partire il widget in pausa:

```dart
FSvgPicture.asset(
  'assets/animations/hero.svg',
  autoPlay: !MediaQuery.disableAnimationsOf(context),
)
```

## Interazione e link {#interaction}

Gli SVG animati possono reagire all'utente. L'hit testing segue la geometria reale di forme, tratti, testo e istanze `<use>` e rispetta `pointer-events`; `:hover` e `:active` del CSS si applicano agli elementi che hanno un `id`; e SMIL può avviare un'animazione su un evento, come in `begin="click"`. I link nel documento arrivano al tuo codice tramite `onLinkTap`:

```dart
AnimatedSvgPicture.asset(
  'assets/map.svg',
  onLinkTap: (link) => debugPrint('Tapped ${link.href}'),
)
```

## Quando un'animazione sembra sbagliata {#debugging}

Per prima cosa apri lo stesso file in un browser e confronta. Se ci sono differenze, l'[inspector FullSVG per DevTools](guide:devtools-inspector) mostra il DOM live, i valori animati degli attributi e la timeline del renderer sullo schermo, e ti permette di metterlo in pausa e di spostarti lungo la timeline. Se la differenza è nel motore, [apri una issue](https://github.com/denisnadey/flutter_full_svg_support/issues) allegando l'SVG.

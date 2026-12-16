---
title: "Animiertes SVG in Flutter: SMIL, CSS-Keyframes und Playback-Steuerung"
nav: Animation und Playback
description: "SVG mit SMIL- und CSS-Animationen per FSvgPicture in Flutter abspielen, dann mit AnimatedSvgController pausieren, springen, Tempo, Richtung und View wechseln."
---

Flutter zeichnet Vektorpfade gut, aber ein animiertes SVG besteht aus mehr als nur Pfaden: Es bringt seine eigene Timeline mit. full_svg_flutter spielt diese Timeline so ab, wie sie geschrieben ist, ob die Datei nun SMIL-Elemente, `@keyframes` in CSS oder ein Skript verwendet. Diese Anleitung zeigt, wie Sie animierte Dateien abspielen und aus Dart heraus steuern.

## Eine animierte Datei abspielen {#play}

Verwenden Sie dasselbe Widget wie für statische Dateien. `FSvgPicture` erkennt die Animation und startet sie:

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

| Argument | Wirkung |
|---|---|
| `autoPlay` | Startet die Animation, sobald die Datei bereit ist; standardmäßig `true` |
| `playbackRate` | Geschwindigkeitsfaktor: `0.5` ist halbe, `2.0` doppelte Geschwindigkeit |
| `initialTime` | Startet die Timeline an einer bestimmten Position |
| `backgroundColor` | Zeichnet einen Hintergrund hinter den animierten Inhalt |

## SMIL-Animation {#smil}

SMIL ist das Animationsmodell, das in SVG selbst eingebaut ist. Elemente wie `<animate>` stehen innerhalb der Form, die sie verändern, und ihre Timing-Attribute beschreiben, wann und wie:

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

full_svg_flutter implementiert `<animate>`, `<animateTransform>`, `<animateMotion>` mit `<mpath>`, `<set>` und `<animateColor>` samt dem zugehörigen Timing-Modell: Startzeiten per Offset, Syncbase oder Event, `dur`, `repeatCount`, `repeatDur`, Offsets in `end`, `fill="freeze"`, `keyTimes`, `keySplines`, `keyPoints`, jeden `calcMode` sowie additive und kumulative Animation. Wie die einzelnen Teile berechnet werden, zeigt der [Blick in die Animations-Engine](guide:animation-engine).

## CSS-Animation {#css-animation}

Viele Tools exportieren CSS statt SMIL. Auch die Regeln im `<style>`-Element des Dokuments werden ausgeführt:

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

Unterstützt werden `@keyframes` mit Timing-Funktionen pro Keyframe und `steps()`, alle `animation-*`-Eigenschaften einschließlich `animation-direction`, `animation-fill-mode` und `animation-play-state`, 2D-Transformationen sowie 3D-Transformationen, die auf eine 2D-Matrix abgeflacht werden, `var()` und `calc()` in Animationswerten und Regeln innerhalb von `@media`. Die Engine überführt all das in dasselbe Animationsmodell wie SMIL, sodass CSS und SMIL in einer Datei eine gemeinsame Uhr nutzen. Seit Version 1.6.0 folgt `prefers-reduced-motion` der Einstellung der Plattform, etwa „Bewegung reduzieren“ auf iOS oder „Animationen entfernen“ auf Android. Dateien, die diese Einstellung respektieren, wie die Avatare von DiceBear, bleiben so für alle still, die weniger Bewegung wünschen.

## Playback-Steuerung {#playback-control}

Für Buttons, Slider oder Scrubbing verwenden Sie `AnimatedSvgPicture` mit einem `AnimatedSvgController`. Der Controller ist ein `ChangeNotifier`, geben Sie ihn also zusammen mit seinem `State` wieder frei:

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

| Aufruf | Wirkung |
|---|---|
| `pause()`, `resume()`, `togglePlayPause()` | Hält die Uhr an und lässt sie weiterlaufen |
| `seek(Duration)` | Springt an eine Position in der Timeline |
| `restart()` | Springt auf null und spielt weiter |
| `setPlaybackRate(double)` | Ändert die Geschwindigkeit, zum Beispiel `0.25` für Zeitlupe |
| `reverse()`, `forward()`, `toggleDirection()` | Ändert die Laufrichtung der Zeit |
| `switchToView(String?)` | Zeigt ein `<view>`-Element des SVG an; `null` kehrt zur viewBox des Root-Elements zurück |

Der Controller stellt seinen Zustand über `isPaused`, `playbackRate`, `isReversed`, `availableViews` und `currentTimeMs` bereit und benachrichtigt seine Listener, wenn sich dieser Zustand ändert. So kann sich etwa ein Play-Button selbst neu aufbauen:

```dart
controller.addListener(() => setState(() {}));
```

```figure-showreel
Probieren Sie dasselbe Controller-Modell hier aus. Der Browser spielt eine einzige SVG-Datei ab, und jeder Button bewegt eine gemeinsame Uhr, auf deren Zeitpunkt die SMIL- und CSS-Animationen gesetzt werden, genau so, wie AnimatedSvgController den Renderer steuert. Die Zeile unter den Buttons zeigt den passenden Dart-Aufruf.
```

## SVG-Views {#views}

Ein SVG kann mit `<view id="detail" viewBox="…">` benannte Viewports definieren. Der Controller listet sie auf und wechselt zwischen ihnen. Das ist praktisch, wenn eine Illustration mehrere Bildausschnitte hat:

```dart
print(controller.availableViews); // [intro, detail, outro]
controller.switchToView('detail');
controller.switchToView(null);    // back to the root viewBox
```

## Reduzierte Bewegung {#reduced-motion}

CSS-Animationen, die in `@media (prefers-reduced-motion: no-preference)` stehen, folgen der Systemeinstellung bereits. Bei SMIL-Dateien fragen Sie die Einstellung selbst ab und starten im pausierten Zustand:

```dart
FSvgPicture.asset(
  'assets/animations/hero.svg',
  autoPlay: !MediaQuery.disableAnimationsOf(context),
)
```

## Interaktion und Links {#interaction}

Animierte SVGs können auf Nutzer reagieren. Das Hit-Testing folgt der echten Geometrie von Formen, Konturen, Text und `<use>`-Instanzen und berücksichtigt `pointer-events`; `:hover` und `:active` aus CSS gelten für Elemente mit einer `id`; und SMIL kann eine Animation durch ein Event starten, etwa mit `begin="click"`. Links im Dokument erreichen Ihren Code über `onLinkTap`:

```dart
AnimatedSvgPicture.asset(
  'assets/map.svg',
  onLinkTap: (link) => debugPrint('Tapped ${link.href}'),
)
```

## Wenn eine Animation falsch aussieht {#debugging}

Öffnen Sie dieselbe Datei zuerst im Browser und vergleichen Sie. Gibt es Unterschiede, zeigt der [FullSVG-Inspector für DevTools](guide:devtools-inspector) das Live-DOM, die animierten Attributwerte und die Timeline des Renderers, der gerade auf dem Bildschirm ist, und Sie können ihn dort pausieren und an jede Stelle springen lassen. Liegt der Unterschied in der Engine, [eröffnen Sie ein Issue](https://github.com/denisnadey/flutter_full_svg_support/issues) und hängen Sie das SVG an.

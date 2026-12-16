---
title: "Blick in die Animations-Engine: SMIL-Timing, Easing und Path Morphing"
nav: Animations-Engine
description: "Wie full_svg_flutter SMIL-Startzeiten und Syncbase-Ketten auflöst, keySplines löst, Werte gleichmäßig taktet, additive Animationen stapelt und Pfade morpht."
---

Jeder animierte Frame in full_svg_flutter geht auf eine einzige Frage zurück: Welchen Wert hat jedes animierte Attribut zum Zeitpunkt `t`? Diese Seite erklärt, wie die Engine diese Frage beantwortet, von Startzeiten über Easing-Kurven bis zu Path Morphing und Bewegung entlang eines Pfads. Sie beschreibt Version 1.6.1.

## SMIL-Timing {#smil-timing}

Eine SMIL-Animation beginnt zu ihrem `begin`-Zeitpunkt und läuft über ihre aktive Dauer. Ein `begin` kann ein Offset wie `2s` sein, ein Verweis auf eine andere Animation wie `intro.end+0.5s`, `fade.begin` oder `loop.repeat(2)`, ein Event wie `click` oder `indefinite`, das auf ein Skript oder ein Event wartet.

Durch solche Verweise werden die Animationen eines Dokuments zu einem Abhängigkeitsgraphen. `SvgTimeline` löst ihn vor dem ersten Frame auf: Dabei werden Zyklen erkannt, es gibt bis zu zehn Durchläufe, und konkurrieren mehrere Startzeiten, gilt die früheste. Ein Syncbase-Wert wie `a.end+1s` ergibt sich so: Startzeitpunkt von `a` plus Dauer mal Anzahl der Wiederholungen, plus Offset.

Startzeiten über Events funktionieren anders. Eine Animation, die auf `click` wartet, ist zunächst unaufgelöst; trifft ein Tap ihr Element, wird ihr Startzeitpunkt auf die aktuelle Zeit plus Offset gesetzt. Selbst mit `autoPlay: false` läuft die Uhr für solche Animationen weiter, damit sie reagieren können.

Die aktive Dauer ist `dur` multipliziert mit `repeatCount`, begrenzt durch `repeatDur` und durch einen Offset in `end`. Endet sie, hält `fill="freeze"` den letzten Wert, auch bei gebrochenen Wiederholungen wie `repeatCount="2.5"`, während der Standardwert `remove` den animierten Slot leert, sodass wieder der Originalwert zu sehen ist.

```figure-timeline
Drei Animationen auf einer Timeline: #fade läuft zwei Sekunden und friert dann ein, #slide startet eine halbe Sekunde nach dem Ende von #fade und läuft zweimal durch, und #pulse wartet auf einen Klick. Die senkrechte Linie ist die Uhr, die alle drei auf denselben Zeitpunkt setzt.
```

## Interpolation und calcMode {#calc-mode}

Zwischen zwei Werten entscheidet `calcMode`, wie Zeit auf Fortschritt abgebildet wird:

- `linear` gibt jedem Intervall von `values` denselben Anteil an der Zeit oder den Anteil, den `keyTimes` festlegt.
- `discrete` springt ohne Interpolation von Wert zu Wert.
- `paced` berechnet `keyTimes` aus den Abständen zwischen den Werten, sodass sich der Wert mit konstanter Geschwindigkeit ändert. Die Engine misst Abstände für Zahlen, Längen, Farben, Pfade und Transformationen.
- `spline` versieht jedes Intervall mit einem Easing über eine kubische Bézierkurve aus `keySplines`, wie `cubic-bezier()` in CSS.

```figure-calc-modes
Dieselben Werte mit vier verschiedenen calcModes. Der Browser animiert jeden Punkt mit dem calcMode, den sein Feld nennt, und zwar mit genau den gezeigten Attributen. So sehen Sie, wie linear zwischen den Intervallen das Tempo wechselt, paced konstant bleibt, spline sanft beschleunigt und abbremst und discrete springt.
```

Ein Spline ist über `x(s)` und `y(s)` definiert, die Animation kennt aber `x`, also die Zeit, und braucht `y`. Die Engine löst deshalb zuerst `x(s) = t` mit dem Newton-Verfahren nach `s` auf, mit höchstens acht Iterationen bis zu einer Toleranz von einem Millionstel, und wertet dann `y(s)` aus. Vereinfacht sieht die Idee so aus:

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

## Was sich interpolieren lässt {#interpolators}

- **Zahlen und Längen** behalten ihre Einheiten. Seit 1.5.1 bleibt ein Prozentwert ein Prozentwert, bei der Interpolation ebenso wie bei additiver Komposition und beim Paced-Timing.
- **Farben** werden pro Kanal in 8-Bit-sRGB interpoliert, einschließlich Alpha.
- **Transform-Listen** werden Funktion für Funktion interpoliert, wenn beide Listen dieselbe Struktur haben, andernfalls über eine Matrixzerlegung.
- **Zahlenlisten** unterschiedlicher Länge lassen sich nicht interpolieren; sie wechseln deshalb wie in Browsern bei der Hälfte.
- **Pfade** folgen eigenen Regeln, die weiter unten beschrieben sind.

## Additive und kumulative Animation {#composition}

Mehrere Animationen können dasselbe Attribut ansteuern. Die Engine berechnet jede in drei Schritten: zuerst den Rohwert für die aktuelle Zeit, dann `accumulate="sum"`, das den Endwert einmal pro abgeschlossener Wiederholung addiert, und schließlich `additive="sum"`, das das Ergebnis auf den darunterliegenden Wert addiert, statt ihn zu ersetzen. Animationen auf einem Attribut werden in Dokumentreihenfolge angewendet, erst SMIL, danach CSS. Eine ersetzende Animation setzt den Stapel also zurück, und jede summierende addiert etwas hinzu. `<animateMotion>` nutzt denselben Mechanismus: Es addiert eine Verschiebung und eine Drehung zur Transformation des Elements.

## Path Morphing {#path-morphing}

Morphing animiert das Attribut `d` von einer Form zur anderen. Zwei Pfade lassen sich interpolieren, wenn sie gleich viele Segmente und an jeder Position denselben Befehl haben, also nach derselben Regel, die auch der Path Blender von Chrome anwendet. Die Engine wandelt dann beide in absolute kubische Bézier-Segmente um, teilt Bögen in Stücke von höchstens 90 Grad und interpoliert jeden Kontrollpunkt.

Passt die Struktur nicht, ist eine fließende Interpolation unmöglich, und die Animation springt bei der Hälfte von einem Pfad zum anderen. Die Regel betrifft die Datei, nicht die Engine, deshalb gehört die Korrektur ins Asset: Exportieren Sie beide Formen aus demselben Tool mit derselben Anzahl von Punkten, oder wandeln Sie jedes Segment in eine kubische Kurve um.

```figure-morph
Links: ein Dreieck und ein Kreis aus je zwölf kubischen Segmenten; Ankerpunkt i wandert zu Ankerpunkt i. Mitte: das Ergebnis, von Ihrem Browser nach derselben Regel interpoliert. Rechts: Ein Dreieck aus Linien und ein Kreis aus Bögen passen nicht zusammen, deshalb springt die Form bei der Hälfte um, statt zu morphen.
```

## Motion Paths {#motion-paths}

`<animateMotion>` bewegt ein Element entlang eines Pfads, der über sein Attribut `path`, eine `<mpath>`-Referenz, eine Liste in `values` oder über `from`, `to` und `by` angegeben wird. Die Engine vermisst den Pfad mit `PathMetrics` aus Flutter, sodass die Positionen nach echter Bogenlänge statt nach Kurvenparameter verteilt sind, und liest Position und Tangente bei `length × progress` ab.

`rotate="auto"` dreht das Element in Richtung der Tangente, `auto-reverse` addiert 180 Grad, und eine Zahl legt den Winkel fest. `keyPoints` und `keyTimes` bestimmen gemeinsam, wo auf dem Pfad sich das Element zu bestimmten Zeitpunkten befindet. So kann ein Objekt in einer Kurve langsamer werden, ohne dass sich der Pfad ändert. Das Ergebnis wird als Verschiebung und Drehung in die Transformation des Elements geschrieben.

## Aus CSS-Keyframes wird SMIL {#css-to-smil}

CSS-Animationen bekommen keine zweite Engine. `CssToSmilConverter` übersetzt sie in das SMIL-Modell:

| CSS | Im SMIL-Modell |
|---|---|
| Eine `@keyframes`-Regel | Eine Animation pro animierter Eigenschaft, mit `values` und `keyTimes` |
| `cubic-bezier()` und Schlüsselwörter wie `ease-in-out` | `keySplines`, pro Keyframe, wenn Keyframes eigene festlegen |
| `steps(n, start)` und `steps(n, end)` | Stufenweises Timing |
| `animation-iteration-count` | `repeatCount`, einschließlich `infinite` |
| `animation-delay`, auch mit negativen Werten | `begin` |
| `animation-direction` | Abspielrichtung pro Iteration |
| `animation-fill-mode` | `freeze`, `backwards`, `both` oder `remove` |
| `animation-play-state: paused` | Die Animation wird nicht mehr aktualisiert |

Zahlen, Farben und Transformationen werden fließend interpoliert; andere Eigenschaften wechseln diskret. 3D-Transformationen werden als vollständige 4×4-Matrix mit `perspective` und dem Transformationsursprung zusammengesetzt und dann für Flutters Canvas auf eine 2D-Matrix abgeflacht.

## Warum jeder Frame reproduzierbar ist {#determinism}

Weil jeder Wert eine Funktion von `t` ist und sich zwischen Frames nichts aufsummiert, erzeugt dieselbe Zeit immer dasselbe Bild. Genau das macht den Controller einfach: Zurückspringen, rückwärts abspielen und die Geschwindigkeit ändern sind nur verschiedene Arten, `t` zu wählen. Außerdem bleiben Golden-Tests dadurch stabil, und der DevTools-Inspector kann jeden Renderer auf einem exakten Frame anhalten.

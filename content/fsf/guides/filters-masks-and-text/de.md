---
title: "SVG-Filter, Masken und Text in Flutter: ein Blick in full_svg_flutter"
nav: Filter, Masken und Text
description: "Wie full_svg_flutter SVG-Filtergraphen, Luminanzmasken, Clip-Pfade und Text auf Pfaden rendert und welcher Teil davon auf der GPU oder in Dart läuft."
---

Bei Filtern, Masken und Text steigen einfache SVG-Renderer meist aus. Sie brauchen Offscreen-Layer, pixelweise Berechnungen und echte Typografie. Diese Seite erklärt, wie full_svg_flutter all das auf Flutters Canvas umsetzt, Stand Version 1.6.1.

## Filter {#filters}

Ein SVG-Filter ist ein kleiner Graph. Jedes Primitiv liest einen oder zwei Eingänge, benannt über `in` und `in2`, und schreibt ein benanntes `result`. Fehlt `in`, ist die Ausgabe des vorherigen Primitivs gemeint, und das erste Primitiv liest `SourceGraphic`, also das Element selbst.

Die Engine kompiliert diesen Graphen in eine geordnete Liste von Zeichendurchgängen, von denen jeder ein Bildfilter, ein Farbfilter, ein Blend-Mode oder ein Versatz ist. Dann zeichnet sie das Element einmal pro Durchgang neu, beschnitten auf den Filterbereich, der standardmäßig auf jeder Seite 10 % über die Bounding-Box des Elements hinausreicht. Ein zyklischer Verweis liefert ein transparentes Ergebnis statt einer Endlosschleife.

```figure-filter-graph
Ein Schlagschatten aus fünf Primitiven, die über ihre result-Namen verbunden sind, daneben seine Ausgabe, die Ihr Browser live aus demselben Markup rendert. Blur-Radius und Versatz sind mit SMIL animiert.
```

## Wo die Pixel berechnet werden {#gpu-and-cpu}

Die meisten Primitive lassen sich direkt auf Flutters eigene Filter abbilden, die auf der GPU laufen. Einige brauchen Mathematik, die Flutter nicht bietet; sie laufen in Dart auf rohen RGBA-Bytes.

| Primitiv | Ausführung |
|---|---|
| `feGaussianBlur` | `ImageFilter.blur` von Flutter, Standardabweichung auf 50 begrenzt |
| `feMorphology` | Die Dilatations- und Erosionsfilter von Flutter |
| `feColorMatrix`, lineares `feComponentTransfer` | Ein `ColorFilter.matrix` |
| `feFlood`, `feOffset`, `feDropShadow` | Flächenfüllungen, Versätze und weichgezeichnete Kopien |
| `feBlend`, `feComposite` | Blend-Modes des Canvas, `arithmetic` wird separat berechnet |
| `feTurbulence` | Perlin-Rauschen, bei jedem Zeichnen in Dart erzeugt |
| `feDiffuseLighting`, `feSpecularLighting`, `feDisplacementMap`, `feConvolveMatrix` | Pixelberechnung in Dart, einmal nach dem Dekodieren des Bilds |

Zwei Folgen sind in der Praxis wichtig. Turbulenz wird bei jedem Zeichnen neu berechnet; sie über eine große Fläche zu animieren ist daher das Teuerste, was ein SVG verlangen kann. Und Filter arbeiten auf sRGB-Werten, während Browser für `color-interpolation-filters` standardmäßig linearRGB verwenden. Weiche Verläufe aus Blur und Beleuchtung können deshalb leicht anders aussehen als in Chrome.

```figure-filter-gallery
Alle siebzehn Filterprimitive, angewendet auf dieselbe kleine Zeichnung. Ihr Browser rendert diese Kacheln aus SVG-Filter-Markup, wie es auch full_svg_flutter parst. So soll also jedes Primitiv wirken.
```

## Masken und Clipping {#masks-and-clipping}

Ein Clip-Pfad ist reine Geometrie. Die Engine fasst die Formen eines `<clipPath>` zu einem Pfad zusammen und wendet ihn mit einem einzigen `clipPath`-Aufruf mit Antialiasing an; verschachtelte Clip-Pfade werden miteinander geschnitten. Mit `clipPathUnits="objectBoundingBox"` ist die Box die Geometrie des Elements ohne Kontur, und genau die verwenden auch Browser.

Eine Maske ist ein Bild. Die Engine öffnet einen Layer für den Inhalt, zeichnet den Inhalt, öffnet einen zweiten Layer, dessen Paint den Blend-Mode `dstIn` verwendet, zeichnet die Maske hinein und stellt beide wieder her. Bei einer Luminanzmaske, dem Standardfall, trägt der zweite Layer zusätzlich eine Farbmatrix, die Helligkeit mit den Koeffizienten aus der SVG-Spezifikation in Alpha umrechnet:

```dart
// The last row writes alpha from luminance: 0.2126 R + 0.7152 G + 0.0722 B.
const luminanceToAlpha = <double>[
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
];
```

Eine Alphamaske, `mask-type="alpha"`, überspringt die Matrix und verwendet direkt den Alphakanal der Maske. Verschachtelte Masken werden miteinander geschnitten.

```figure-mask
Luminanzmaskierung: Wo die Maske weiß ist, bleibt der Inhalt erhalten, wo sie schwarz ist, verschwindet er, und Grau lässt einen Teil davon durch. Der helle Fleck in der Maske ist animiert, deshalb wandert das sichtbare Fenster.
```

Die Deckkraft von Gruppen folgt derselben Überlegung zu Layern. Eine Gruppe mit einer Deckkraft unter 1 braucht einen eigenen Layer, weil ihre Kindelemente erst zusammengesetzt werden müssen, bevor ihre Deckkraft reduziert wird. Eine einzelne Form braucht keinen: Ihre Deckkraft wird in den Alphawert ihres Paint-Objekts eingerechnet, was deutlich günstiger ist.

## Text {#text}

Text wird mit dem `ParagraphBuilder` von Flutter gesetzt und nutzt damit den Schrift-Stack der Plattform, OpenType-Features und -Variationen, Textdekorationen und Schatten. Jeder Textabschnitt wird einmal gesetzt und gecacht. Gibt ein `<text>` oder `<tspan>` pro Zeichen Listen für `x`, `y`, `dx`, `dy` oder `rotate` an, wechselt die Engine zu einem kleinen Absatz pro Glyphe, damit sich jedes Zeichen einzeln platzieren lässt.

Auf einem `<textPath>` wird jede Glyphe nach Bogenlänge entlang des Pfads positioniert, beginnend bei `startOffset`, und an der Tangente in ihrer Mitte ausgerichtet. Text von rechts nach links und gemischter Text laufen durch die eigene Bidi-Verarbeitung der Engine, die `direction`, `unicode-bidi`, Isolation und `<bdo>` versteht.

```figure-text-path
Glyphen, nach Bogenlänge entlang einer Kurve platziert. Jedes Zeichen sitzt in seinem eigenen Abstand entlang des Pfads und dreht sich mit der Tangente; wird startOffset animiert, gleitet die ganze Zeile die Kurve entlang.
```

Mit `@font-face` deklarierte Schriften dekodiert das Paket woff2: Es wandelt WOFF und WOFF2 in die TTF- oder OTF-Daten um, die Flutters `FontLoader` akzeptiert. Als `data:`-URLs eingebettete Schriften funktionieren ohne weiteres Zutun, und ein `fontLoader`-Callback an `AnimatedSvgPicture` kann die übrigen liefern. Im Web werden komprimierte WOFF- und WOFF2-Schriften nicht dekodiert, und der Text fällt auf die nächste Schriftfamilie zurück.

## Marker und Context Paint {#markers}

Marker zeichnen Pfeilspitzen und Punkte an den Eckpunkten eines Pfads und berücksichtigen dabei `orient`, `markerUnits`, `refX` und `refY`. Seit 1.6.0 verstehen sie außerdem die Paint-Werte `context-fill` und `context-stroke` aus SVG 2: Innerhalb eines Markers übernehmen sie Füllung bzw. Kontur der Form, die den Marker verwendet. So passt eine einzige Pfeilspitze zu jeder Linie, die sie abschließt.

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
<path d="M10 80H190" stroke="#1649ff" stroke-width="3" marker-end="url(#arrow)"/>
```

Im Inhalt eines `<use>`-Elements übernehmen dieselben Schlüsselwörter Füllung bzw. Kontur des `<use>` selbst.

## Wo Ergebnisse vom Browser abweichen können {#differences}

- Filterberechnungen laufen auf sRGB- statt auf linearRGB-Werten, deshalb können weichgezeichnete und beleuchtete Verläufe leicht anders aussehen.
- 3D-Transformationen aus CSS werden auf eine 2D-Matrix abgeflacht, eine echte perspektivische Verkürzung gibt es also nicht.
- Gemischter Text mit Schreibrichtung von links nach rechts und von rechts nach links in einem `<text>`-Element kann anders umbrechen.
- `<foreignObject>` wird geparst und nimmt Platz ein, sein HTML-Inhalt wird aber nicht gerendert.

Wenn Sie einen weiteren Unterschied finden, führt ein [Issue mit angehängtem SVG](https://github.com/denisnadey/flutter_full_svg_support/issues) am schnellsten zur Lösung.

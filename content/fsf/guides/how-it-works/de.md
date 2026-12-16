---
title: "So funktioniert full_svg_flutter: eine SVG-Engine in Flutter"
nav: So funktioniert es
description: "Von Bytes zu Pixeln: wie full_svg_flutter SVG in ein DOM parst, SMIL und CSS zu einer Timeline kompiliert und jeden Frame auf Flutters Canvas zeichnet."
---

full_svg_flutter ist weder ein Konverter noch ein Wrapper um einen Browser. Es ist eine in Dart geschriebene Rendering-Engine mit rund 70.000 Zeilen in 209 Dateien unter `lib/`, abgesichert durch 288 Testdateien, und sie leistet für SVG ungefähr das, was das SVG-Modul eines Browsers leistet: parsen, stylen, animieren und zeichnen. Diese Seite begleitet eine Datei durch diese Pipeline. Alles hier bezieht sich auf Version 1.6.1.

## Die Pipeline im Überblick {#pipeline}

Die Arbeit teilt sich in zwei Hälften. Alles, was nur vom Dokument abhängt, passiert einmal, beim Laden der Datei. Alles, was von der Zeit abhängt, passiert in jedem Frame.

```figure-pipeline
Die Hälfte, die nur einmal läuft, macht aus Bytes ein DOM, eine Animationsliste und eine aufgelöste Timeline. Die Hälfte pro Frame ist eine Schleife: Die Uhr liefert eine Zeit, die Timeline macht daraus Attributwerte, und der Painter zeichnet sie auf Flutters Canvas. Skripte sind eine zusätzliche Eingabe, die Attribute in dasselbe DOM schreibt.
```

## 1. Die Wahl des Renderers {#routing}

`FSvgPicture` lädt den Text aus dem Asset-Bundle, aus dem Netzwerk, aus einer Datei oder aus dem Speicher und übergibt ihn an `AnimationDetector`. Der Detektor ist bewusst günstig: ein paar reguläre Ausdrücke über dem Rohtext, die nach `<animate`, `<animateTransform`, `<animateMotion`, `<set`, `<animateColor`, `@keyframes` sowie den Eigenschaften `animation` oder `transition` suchen. Ein Fehlalarm kostet fast nichts, weil der animierte Pfad dann einfach keine Animationen zum Abspielen findet.

Passt nichts, geht die Datei an `SvgPicture`, das flutter_svg-kompatible Widget. Seit Version 1.2.0 verwendet dieses Widget kein vector_graphics mehr: Es rendert über genau diese Engine, mit abgeschaltetem Playback und innerhalb einer `RepaintBoundary`, wird also einmal gezeichnet und wiederverwendet. Deshalb bekommt ein statisches Icon genau dieselbe Unterstützung für Filter, Masken und Text wie eine animierte Szene.

## 2. Parsen in ein Live-DOM {#dom}

Der Text wird mit `package:xml` geparst, und `SvgParser` macht aus dem XML-Baum ein `SvgDocument`: einen Baum aus `SvgNode`-Objekten mit Tag, id, Klassen, Elternknoten und Kindknoten sowie dem Text für die Barrierefreiheit aus `<title>` und `<desc>`.

Spannend ist, wie Attribute gespeichert werden. Jedes ist ein `AnimatableSvgAttribute` mit zwei Slots: dem Basiswert aus der Datei und einem optionalen animierten Wert. Wer ein Attribut liest, bekommt den animierten Wert, sofern es einen gibt. Animation schreibt das Quelldokument deshalb nie um. Sie füllt den animierten Slot, und wird dieser Slot geleert, was `fill="remove"` tut, ist sofort wieder der Originalwert da.

Farben und Zahlen werden beim Laden der Datei geparst. Geometrie wie `d`, `points` und `transform` bleibt bis zum Zeichnen ein String, weil Animation sie ohnehin in jedem Frame ersetzen kann.

`<style>`-Blöcke durchlaufen einen kleinen, handgeschriebenen CSS-Parser. Er entfernt Kommentare, ordnet Klammern einander zu, zerlegt Deklarationen und wertet `@media`-Blöcke einmal aus, beim Parsen. Medientypen wie `screen` treffen zu, ebenso `prefers-reduced-motion`, das die Einstellungen zur Barrierefreiheit der Plattform ausliest. Andere At-Regeln werden übersprungen.

## 3. Styles: die Kaskade {#cascade}

Die Kaskade entscheidet, welche Deklaration gewinnt, wenn mehrere Quellen dieselbe Eigenschaft setzen. `CssCascadeResolver` gewichtet sie so, wie es ein Browser tut:

| Quelle | Beispiel | Rang |
|---|---|---|
| Präsentationsattribut | `fill="red"` | Am niedrigsten, Spezifität null |
| Stylesheet-Regel | `.icon { fill: blue }` | Nach Spezifität, dann nach Reihenfolge im Quelltext |
| Inline-Style | `style="fill: green"` | Über jeder Stylesheet-Regel |
| Deklaration mit !important | `fill: black !important` | Über allem anderen |

Selektor-Treffer werden pro Kombination aus Tag, id, Klassen und Pseudozustand gecacht, ein wiederholtes Icon durchläuft das Selektor-Matching also nicht erneut. Die Vererbung folgt den Regeln von SVG: `fill`, `stroke` und Schrifteigenschaften werden vererbt, `opacity`, `filter`, `mask`, `clip-path` und `overflow` dagegen nicht.

Custom Properties werden über Vorfahren, Stylesheet-Regeln und den Kontext eines `<use>`-Elements aufgelöst, mit verschachtelten Fallbacks. `calc()` beachtet die echte Operatorrangfolge, unterstützt `min()`, `max()` und `clamp()` und versteht alle gängigen Einheiten von `px` und `em` bis `vw` und `vmin`.

## 4. Ein Animationsmodell für SMIL und CSS {#animation-model}

`SmilParser` liest die SMIL-Elemente. `CssToSmilConverter` übersetzt CSS-Animationen in dieselbe Form: Jede Eigenschaft, die eine `@keyframes`-Regel animiert, wird zu einer `SmilAnimation`, und Timing-Funktionen, Verzögerungen, Iterationszahlen, Richtungen und Fill-Modes werden auf Entsprechungen in SMIL abgebildet. Die beiden Listen werden zusammengeführt, sodass der Rest der Engine genau eine Art von Animation sieht.

Anschließend löst `SvgTimeline` auf, wann was startet: Die Timeline folgt Syncbase-Referenzen wie `a.end+1s` durch einen Abhängigkeitsgraphen, erkennt Zyklen, registriert ereignisgesteuerte Animationen und berechnet ihre Gesamtlänge. Der [Blick in die Animations-Engine](guide:animation-engine) behandelt diese Regeln im Detail.

## 5. Eine Uhr, jeder Frame {#clock}

Ein animiertes Bild besitzt genau einen `AnimationController`, die an vsync gekoppelte Uhr von Flutter, und dessen Dauer entspricht der Länge der Timeline. Bei jedem Tick wird aus dem Wert des Controllers die verstrichene Zeit berechnet und an `timeline.seek(t)` übergeben. Jede aktive Animation berechnet ihren Wert für genau diesen Zeitpunkt und schreibt ihn in den animierten Slot ihres Attributs. Dann baut sich das Widget neu auf, und ein neuer Painter zeichnet den Frame.

Damit arbeitet die Engine seek-basiert statt delta-basiert: Ein Frame ist eine reine Funktion von `t`. Pause hält den Controller an, ein Sprung versetzt ihn, die Geschwindigkeit ändert seine Dauer, und der Rückwärtslauf lässt ihn rückwärts laufen, doch keine dieser Funktionen braucht Sondercode in den Animationen selbst. Der DevTools-Inspector steuert dieselbe Uhr, deshalb entsteht beim Springen aus DevTools keine zweite Timeline.

## 6. Zeichnen {#painting}

`AnimatedSvgPainter` ist ein `CustomPainter`. Jeder Aufruf von `paint()` aktualisiert Werte, die vom Viewport abhängen, bereitet die Caches vor, baut den Kaskaden-Resolver auf, wendet die Matrix aus viewBox und `preserveAspectRatio` an und durchläuft den Baum. Für jeden Knoten ist die Reihenfolge fest:

```flow
display und visibility
Canvas sichern, dann Transformation anwenden
verschachtelte Viewports
Clip-Pfad
Masken-Layer
Filterdurchgänge
der eigene Inhalt des Knotens
seine Kindknoten, dann Canvas wiederherstellen
```

Layer sind teuer, deshalb öffnet der Painter nur dann einen mit `saveLayer`, wenn eine Gruppe ihn braucht: bei einer Deckkraft unter 1, bei `isolation`, einem Blend-Mode oder einem Filter. Die Deckkraft einer einzelnen Form wird stattdessen in den Alphawert ihres Paint-Objekts eingerechnet, was nichts extra kostet. Clip-Pfade werden zu einem einzigen `clipPath`-Aufruf mit Antialiasing zusammengefasst.

Der Painter cacht, was teuer neu aufzubauen ist: bis zu 128 Verlaufs-Shader, 64 Musterbilder und 512 fertig gesetzte Textabsätze. Die Caches werden wiederverwendet, solange die Zeit stillsteht, und geleert, sobald sie weiterläuft, denn ein animierter Verlauf oder Textabschnitt kann im nächsten Frame anders aussehen.

## 7. Zusätzliche Eingaben: Bilder, Schriften und Skripte {#side-inputs}

Drei Dinge treffen asynchron ein und lösen ein Neuzeichnen aus, sobald sie bereit sind. Bilder, auf die `<image>` und `feImage` verweisen, werden aus Assets, aus dem Netzwerk, aus Data-URIs oder aus Dateien geladen. Schriften, die mit `@font-face` deklariert sind, werden vom Paket [woff2](page:docs#woff2) dekodiert und bei Flutters `FontLoader` registriert. Und Skripte laufen in einer QuickJS-Runtime, die Attribute in dasselbe DOM schreibt, das der Painter liest; diese Bridge erklärt die Anleitung [SVGator und JavaScript](guide:svgator-and-javascript).

Filter, die pixelweise Berechnungen auf einem Bild brauchen, etwa Beleuchtung und Displacement, werden einmal aus den Rohpixeln berechnet, nachdem das Bild dekodiert ist, und nicht in jedem Frame.

## 8. Debugging-Hooks {#debugging}

In Debug-Builds meldet sich jeder Renderer bei einer kleinen Registry an, die schwache Referenzen hält, und das Paket stellt Service Extensions unter `ext.full_svg_flutter` bereit. Die DevTools-Erweiterung FullSVG nutzt sie, um Renderer aufzulisten, durch das DOM zu navigieren, die Uhr zu steuern und Knoten hervorzuheben. Die Registrierung steht in einem `assert`, Release-Builds kompilieren sie also weg. Wie das in der Praxis aussieht, zeigt die [Anleitung zum DevTools-Inspector](guide:devtools-inspector).

## Was es kostet {#performance}

Das Repository enthält einen aufgezeichneten Stresstest: eine Szene mit 3.074 Elementen und 1.667 gleichzeitigen Animationen, 60 Sekunden lang im Release-Modus auf macOS abgespielt, parallel zu Chrome mit derselben Datei. Die Engine kam im Schnitt auf 36,2 Frames pro Sekunde gegenüber 30,1 bei Chrome, bei einer Frame-Zeit im 99. Perzentil von 38,5 ms gegenüber 50,1 ms; ihr einzelner langsamster Frame dauerte allerdings länger, 107 ms gegenüber 58 ms. Der Lauf wurde im April 2026 mit Version 1.0.2 auf einem nicht dokumentierten Rechner aufgezeichnet. Betrachten Sie ihn deshalb als Anhaltspunkt und nicht als Benchmark des aktuellen Releases.

Gewöhnliche Assets wie Icons, Illustrationen und Loader sind um Größenordnungen leichter als diese Szene. Die Faustregeln sind einfach: Lassen Sie statische Dateien den statischen Pfad nehmen, beschränken Sie animierte, pixelweise berechnete Filter wie Turbulenz auf kleine Flächen und testen Sie auf dem langsamsten Gerät, das Sie unterstützen.

## Wo Sie den Code finden {#source}

| Stufe | Dateien unter `lib/` |
|---|---|
| Routing | `svg.dart`, `src/animation/animation_detector.dart` |
| Parsen | `src/animation/svg_parser.dart`, `src/animation/svg_dom.dart` |
| Kaskade | `src/animation/css_cascade.dart`, `src/animation/css_selectors.dart` |
| CSS zu SMIL | `src/animation/css_to_smil_converter.dart` |
| Timeline | `src/animation/smil/smil_timeline.dart` |
| Uhr | `src/animation/animated_svg_picture_lifecycle.dart` |
| Zeichnen | `src/animation/animated_svg_painter.dart`, `src/animation/animated_svg_painter_tree.dart` |
| Filter | `src/animation/svg_filters_registry_pipeline.dart` |
| JavaScript | `src/animation/svg_js_bridge.dart` |

Der Quellcode liegt unter der MIT-Lizenz auf [GitHub](https://github.com/denisnadey/flutter_full_svg_support).

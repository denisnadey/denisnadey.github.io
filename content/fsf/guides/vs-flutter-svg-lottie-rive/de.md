---
title: "full_svg_flutter, flutter_svg, Lottie, Rive und WebView im Vergleich"
nav: Ansätze im Vergleich
description: "Wie Sie zwischen full_svg_flutter, flutter_svg, Lottie, Rive und WebView für Vektorgrafik und Animation in Flutter wählen, mit den Trade-offs jeder Option."
---

Flutter hat mehrere gute Antworten auf die Frage „Wie zeige ich diese Vektoranimation an?“, und jede ist in etwas anderem gut. Diese Seite vergleicht sie ehrlich, damit Sie die Lösung wählen, die zu Ihrem Asset passt, und nicht die, von der Sie zuerst gehört haben.

## Die kurze Antwort {#short-answer}

| Sie haben | Verwenden Sie |
|---|---|
| Statische SVG-Icons und Illustrationen | flutter_svg oder `SvgPicture` aus full_svg_flutter, wenn Sie mehr bei Filtern, Masken und Text brauchen |
| SVG-Dateien, die mit SMIL, CSS oder einem Skript animiert sind | full_svg_flutter |
| SVGator-Exporte | full_svg_flutter, in beiden Exportmodi |
| In After Effects erstellte Animationen | Lottie |
| Interaktive Figuren mit State Machines, erstellt in Rive | Rive |
| HTML-Inhalte oder SVG, das das vollständige Browser-DOM braucht | Ein WebView |

## flutter_svg {#flutter-svg}

Das meistgenutzte SVG-Paket im Ökosystem und ein sehr gutes für statische Grafiken. Es kompiliert SVG in Zeichenbefehle von vector_graphics und kann Assets zur Build-Zeit vorkompilieren. SMIL- oder CSS-Animationen spielt es nicht ab, und Filter und Text unterstützt es nur teilweise: Für Icons ist das kein Problem, für Illustrationen eine Einschränkung.

## Lottie {#lottie}

Lottie spielt Bodymovin-JSON ab, das aus After Effects exportiert wird, und ist damit die naheliegende Wahl, wenn Motion Designer in After Effects arbeiten. Es ist kein SVG-Format: Ein vorhandenes SVG zu nutzen heißt, es zu konvertieren, und die konvertierte Datei wird zu einer zweiten Quelle der Wahrheit, die mit dem Original synchron gehalten werden muss.

## Rive {#rive}

Rive hat einen eigenen Editor, ein eigenes Dateiformat und eine eigene Runtime, mit State Machines und Interaktivität, die SVG gar nicht erst anzubieten versucht. Rive glänzt, wenn eine Animation von Anfang an für Rive gestaltet wird. Wie bei Lottie heißt das, ein vorhandenes SVG zu konvertieren, statt es abzuspielen.

## WebView {#webview}

Ein WebView rendert SVG mit einer echten Browser-Engine, die Darstellungstreue ist also perfekt. Der Preis ist alles, was dazugehört: ein Platform View, zusätzlicher Speicher, ein langsamerer Start, eingeschränkte Komposition mit Flutter-Widgets, keine Playback-Steuerung auf Flutter-Ebene und ein separates Rendering-System, das getestet und abgesichert werden muss. Für HTML ist es das richtige Werkzeug, für einen Loader ein schweres.

## GIF, WebP und Video {#raster}

Eine Animation zu rastern funktioniert immer, aber das Ergebnis skaliert nicht mit der Pixeldichte des Bildschirms, ist meist deutlich größer als das SVG, lässt sich nicht an ein Theme anpassen und, abgesehen von Video, weder gezielt ansteuern noch verlangsamen.

## full_svg_flutter {#full-svg-flutter}

full_svg_flutter ist für den Fall gedacht, dass das Asset bereits ein SVG ist und eines bleiben soll. Es spielt SMIL, CSS-Keyframes, Path Morphing, Motion Paths, Filter, Masken, Rich Text und den JavaScript-Player von SVGator direkt auf Flutters eigenem Canvas ab, mit einem Controller für Abspielen, Pause, Springen, Geschwindigkeit und Richtung, und behält für statische Dateien das API von flutter_svg bei.

Ein Browser ist es nicht. Skripte sehen eine Bridge zum SVG-DOM statt einer vollständigen Webplattform, Inhalte von `<foreignObject>` werden nicht gerendert, Filterberechnungen laufen in sRGB statt in linearRGB, und im Web laufen keine Skripte. Woher diese Grenzen kommen, zeigt der [Blick in die Engine](guide:how-it-works).

## Lassen sie sich kombinieren? {#together}

Ja. Eine typische App nutzt vielleicht Rive für ein interaktives Maskottchen, Lottie für Animationen aus After Effects und full_svg_flutter für alles, was als SVG ankommt, statische Icons eingeschlossen. Vermeiden sollten Sie nur eine Überschneidung: flutter_svg und full_svg_flutter in derselben Datei zu importieren, denn beide exportieren `SvgPicture`.

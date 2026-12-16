---
title: "full_svg_flutter 1.6: Web-Builds, context-fill und CSS-Animationen in @media"
description: "full_svg_flutter 1.6 lässt sich für das Web und Wasm bauen, bringt context-fill aus SVG 2, spielt CSS-Animationen in @media ab und ist bereit für Flutter 3.50."
---

Seit 1.5.2 sind vier Releases von full_svg_flutter erschienen, zusammen mit quickjs_engine 0.2.0 und woff2 0.1.1. Zwei davon betreten Neuland: Das Paket lässt sich jetzt für das Web bauen, und Context Paint aus SVG 2 ist da. Die anderen beiden sorgen dafür, dass es sich weiterhin überall bauen lässt, auch mit Flutter 3.50. Hier lesen Sie, was sich geändert hat.

## Flutter Web, mit und ohne Wasm (1.5.4)

Apps mit full_svg_flutter lassen sich wieder für das Web bauen, mit `flutter build web` und mit `flutter build web --wasm`. Seit mit 1.1.0 die JavaScript-Bridge dazukam, wurde quickjs_engine, das `dart:ffi` braucht, auf jeder Plattform importiert. Deshalb schlug jeder Web-Build fehl, und pub.dev führte Web nicht als unterstützte Plattform.

Im Web werden `<script>`-Elemente in SVGs jetzt übersprungen. Alles andere wird wie bisher gerendert und animiert: statische Inhalte, SMIL, CSS-Animationen und Filter. Ein JavaScript-Export von SVGator zeigt dort sein statisches Markup. Exportieren Sie also im SMIL- oder CSS-Modus, wenn die Animation im Web laufen muss.

Diese Skripte habe ich bewusst nicht in der eigenen JavaScript-Engine des Browsers ausgeführt. Die Bridge braucht synchrone Aufrufe und ersetzt `window` und `document`, sie müsste also denselben Ursprung (Origin) wie die Host-Seite haben. Ein SVG-Skript, oft aus dem Netzwerk geladen, könnte dann Cookies, Storage und DOM der App lesen. Auf nativen Plattformen bleiben die Skripte in der Sandbox von QuickJS. Das erste übersprungene Skript schreibt eine Zeile in die Konsole, und jedes übersprungene Skript schickt ein Trace-Event an `onTrace`.

## context-fill und context-stroke (1.6.0)

In SVG 2 kann ein Marker Füllung oder Kontur von der Form übernehmen, die ihn verwendet. Ein einziger Pfeilspitzen-Marker passt jetzt zu jeder Linie, die er abschließt:

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
```

Im Inhalt von `<use>` übernehmen dieselben Schlüsselwörter Füllung bzw. Kontur des `<use>`-Elements. Farben, `currentColor` eingeschlossen, werden am Kontextelement aufgelöst, und außerhalb von Markern und `<use>` bedeuten beide Schlüsselwörter `none`, wie in Browsern. Vor 1.6.0 wurden sie schwarz gerendert.

## CSS-Animationen in @media (1.6.0)

Regeln in `@media`-Blöcken wurden bisher verworfen. Avatare von DiceBear und anderen Generatoren, die ihre Animationen in `@media (prefers-reduced-motion: no-preference)` verpacken, blieben deshalb still. Jetzt werden Medientypen und `prefers-reduced-motion` ausgewertet, und `reduce` greift, wenn die Plattform weniger Bewegung verlangt: „Bewegung reduzieren“ auf iOS, „Animationen entfernen“ auf Android.

Derselbe Release hat außerdem einige CSS-Details korrigiert:

- `var()` und `calc()` funktionieren in `animation`-Werten, sodass `animation: spin calc(var(--speed, 1) * 3.8s) infinite` nicht mehr als Animation mit null Sekunden Dauer gelesen wird.
- `animation-*`-Deklarationen aus verschiedenen Regeln für ein Element werden wie andere CSS-Eigenschaften zusammengeführt.
- `:has()` prüft Nachfahren, Kinder und Geschwister, statt auf jedes Element zu passen.
- Kommentare und Statement-At-Regeln wie `@import` verschlucken nicht mehr die Regel, die auf sie folgt.

## Bereit für Flutter 3.50 (1.6.1)

Flutter 3.47 hat `package:flutter/material.dart` zugunsten von `package:material_ui` als veraltet markiert. Das Paket brauchte immer nur `package:flutter/widgets.dart`, importiert jetzt nur noch das und funktioniert weiter, wenn Material das Framework verlässt, ohne neue Abhängigkeit und ohne Änderung an den unterstützten Flutter-Versionen. Das Repository selbst ist auf Flutter 3.50.3 umgestiegen, und die Beispiel-App läuft mit aktuellem Flutter auf jeder Plattform, mit Swift Package Manager auf iOS und macOS und integriertem Kotlin auf Android. Die CI testet das Paket mit Flutter 3.50.3 und 3.38.1.

## Linux-Builds (1.5.3)

Jeder Linux-Build schlug mit „'FLUTTER_PLUGIN_EXPORT' does not name a type“ fehl, weil der Plugin-Header von quickjs_engine das Makro verwendete, ohne es zu definieren. quickjs_engine 0.1.7 definiert es so, wie es das Plugin-Template von Flutter tut.

## quickjs_engine 0.2.0

Strings, die Skripte durch Verkettung aufbauen, kommen jetzt in Dart an. QuickJS-NG speichert solche Strings als Ropes, mit einem Tag, das die Dart-Seite nicht kannte, deshalb kam ein Wert wie `'a' + 'b'.repeat(5000)` als `null` zurück.

Für Code, der quickjs_engine direkt aufruft, gibt es eine inkompatible Änderung: Ganze Zahlen kommen jetzt als `int` an. QuickJS-NG speichert Zahlen aus `JSON.parse` und aus Rechenoperationen als float64, auch wenn sie ganzzahlig sind, deshalb lieferte `JSON.parse('[1,2]')` den Wert `[1.0, 2.0]`. Ein Cast wie `as double` muss zu `as num` werden. full_svg_flutter liest Skriptergebnisse als Strings oder `num`, am SVG-Rendering ändert sich also nichts.

## woff2 0.1.1

[woff2](page:docs#woff2) wird auf pub.dev jetzt als Web-kompatibel geführt. Die zlib-Dekodierung steckt hinter einem bedingten Import, sodass weder das Paket noch die Pakete, die davon abhängen, als im Web nicht unterstützt markiert werden. Im Web wird unkomprimiertes WOFF1 weiterhin dekodiert, und komprimierte Schriften schlagen wie bisher sauber fehl.

## Upgrade

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Oder führen Sie `flutter pub upgrade full_svg_flutter` aus. Das Paket braucht weiterhin Flutter 3.32 oder neuer.

## Dokumentation auf dieser Website

full_svg_flutter hat hier jetzt einen eigenen Bereich, mit Anleitungen und Deep-Dives dazu, wie die Engine funktioniert: die Pipeline von Bytes zu Pixeln, das SMIL-Timing-Modell, Path Morphing, die Filter-Pipeline und die JavaScript-Bridge, dazu Live-Illustrationen in SVG. Beginnen Sie mit der [Übersicht zu full_svg_flutter](page:full-svg-flutter) oder steigen Sie direkt mit [So funktioniert es](guide:how-it-works) ein.

## Danke

Danke an [@StillMisty](https://github.com/StillMisty) für die Diagnose und den Fix des Linux-Builds und an [@DaAppLab](https://github.com/DaAppLab) für die Bestätigung, an [@rbozan](https://github.com/rbozan) für die Meldung des `@media`-Problems mit einem vollständigen SVG und an [@Hedon-dev](https://github.com/Hedon-dev) für die Fixes und Tests in quickjs_engine.

Alle Änderungen: [pub.dev/packages/full_svg_flutter/changelog](https://pub.dev/packages/full_svg_flutter/changelog)

---
title: "SVGator und SVG mit JavaScript in Flutter"
nav: SVGator und JavaScript
description: "SVGator-Exporte in Flutter abspielen, ob SMIL/CSS oder JavaScript: wie die QuickJS-Bridge SVG-Skripte ausführt, was sie nutzen können und wo Grenzen liegen."
---

SVGator gehört zu den beliebtesten Tools für animiertes SVG, und seine Exporte gibt es in zwei Varianten. full_svg_flutter spielt beide ab. Ein Designer muss eine Animation also nicht neu exportieren, nur weil das Tool JavaScript gewählt hat. Diese Anleitung erklärt die beiden Modi und die JavaScript-Bridge hinter dem zweiten.

## Zwei Exportarten {#exports}

**SMIL- oder CSS-Export.** Die Animation ist deklarativ und steckt im SVG-Markup. Sie läuft auf der eingebauten Animations-Engine des Pakets, auf jeder Plattform einschließlich Web.

**JavaScript-Export.** Die Datei enthält ein `<script>` mit dem Player von SVGator, der das DOM in jedem Animationsframe aktualisiert. Viele SVGator-Vorlagen nutzen diesen Modus, weil er kleinere Dateien erzeugt. Auf Android, iOS, macOS, Windows und Linux führt full_svg_flutter diesen Player unverändert aus.

In beiden Fällen ist der Flutter-Code derselbe:

```dart
FSvgPicture.asset(
  'assets/svgator/character.svg',
  width: 300,
  height: 300,
)
```

## So funktioniert die JavaScript-Bridge {#bridge}

Enthält ein Dokument ein eingebettetes `<script>`, erzeugt das Widget eine QuickJS-NG-Runtime aus dem Paket [quickjs_engine](page:docs#quickjs-engine). Version 1.6.1 nutzt quickjs_engine 0.2.0 mit QuickJS-NG 0.14.0. Dokumente ohne Skripte starten nie eine Engine und zahlen dafür nichts.

In der Runtime definiert ein Polyfill `document`, `window` und Elementobjekte mit `style`, `classList`, `textContent`, `getBBox()` und `getCTM()`. Jeder Aufruf, der das echte Dokument erreichen muss, wechselt über einen Message-Handler nach Dart:

- `setAttribute` und Schreibzugriffe auf Styles aktualisieren das `SvgDocument`, und der nächste Frame wird neu gezeichnet.
- `requestAnimationFrame` wird vom Frame-Scheduler von Flutter angetrieben, skriptgesteuerte Animation ist also mit vsync synchronisiert; Callbacks erhalten `performance.now()`.
- `setTimeout` und `setInterval` werden auf Dart-Timer abgebildet, wobei Intervalle auf 16 ms bis eine Minute begrenzt sind.
- `getTotalLength()` und `getPointAtLength()` berechnen die echte Bogenlänge aus der Pfadgeometrie. Der Player von SVGator braucht sie für Bewegungen entlang von Kurven.

```figure-js-bridge
Ein Skript in QuickJS erreicht das SVG über die Bridge: Lookups und Schreibzugriffe auf Attribute gehen an das Dart-Dokument, Frame-Callbacks, Geometrieabfragen und Events kommen zurück. Der Painter liest ausschließlich die Dart-Seite.
```

## Was ein Skript nutzen kann {#api}

| Verfügbar | Hinweise |
|---|---|
| `document.getElementById` | Elemente werden über ihre `id` gefunden |
| `setAttribute`, `getAttribute`, `style`, `classList`, `textContent` | Schreibzugriffe erreichen den Renderer im nächsten Frame |
| `addEventListener` auf SVG-Elementen | `load`, `click` und eigene Events |
| `requestAnimationFrame`, `setTimeout`, `setInterval` | Angetrieben vom Scheduler und den Timern von Flutter |
| `getTotalLength`, `getPointAtLength`, `getBBox`, `getCTM` | Echte Geometrie |
| `<script src="…">` | Wird mit dem HTTP-Client von Dart geladen und dann lokal ausgeführt |

Nicht vorhanden sind `fetch` und `XMLHttpRequest`, `MutationObserver`, Layout-APIs, `window.location`, History, IndexedDB und WebGL. `matchMedia` meldet immer, dass keine Abfrage zutrifft. Elemente, die mit `createElementNS` erzeugt werden, existieren für das Skript, werden aber nicht gerendert. Verwenden Sie lieber `addEventListener` als Inline-Attribute wie `onclick`.

## Eigene Skripte schreiben {#custom-scripts}

Jedes Skript, das Elemente über ihre id findet und Attribute schreibt, funktioniert. Sie können also auch kleine Animationen von Hand schreiben:

```xml
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <circle id="dot" cx="50" cy="50" r="10" fill="hotpink"/>
  <script><![CDATA[
    let t = 0;
    function tick() {
      t += 0.05;
      document.getElementById('dot')
        .setAttribute('cx', 50 + Math.cos(t) * 30);
      requestAnimationFrame(tick);
    }
    tick();
  ]]></script>
</svg>
```

```dart
FSvgPicture.asset('assets/orbit.svg'); // the script just runs
```

## Sicherheit und Web {#security}

Ein Skript sieht das SVG nur über die Bridge: Es kann weder den Storage Ihrer App noch ihre Einstellungen oder andere Widgets lesen. Es läuft allerdings auf dem UI-Isolate, ohne Zeitlimit und ohne Begrenzung des Arbeitsspeichers, und `<script src>` kann Netzwerkanfragen auslösen. Behandeln Sie ein SVG mit Skript wie Code und rendern Sie Dateien mit Skripten nur aus Quellen, denen Sie vertrauen; bei SVGs, die Nutzer hochladen, entfernen Sie die `<script>`-Elemente vor dem Rendern.

Im Web werden Skripte übersprungen. QuickJS braucht `dart:ffi`, das es in Web-Builds nicht gibt, und liefen SVG-Skripte in der eigenen Engine des Browsers, bekämen sie den Ursprung (Origin) der Seite und damit Zugriff auf deren Cookies, Storage und DOM. Alles andere in der Datei wird weiterhin gerendert und animiert; ein JavaScript-Export von SVGator zeigt sein statisches Markup, exportieren Sie fürs Web also im SMIL- oder CSS-Modus. Jedes übersprungene Skript wird einmal in der Konsole und als Trace-Event gemeldet:

```dart
AnimatedSvgPicture.asset(
  'assets/svgator/character.svg',
  onTrace: (event) => debugPrint('${event.category}: ${event.message}'),
)
```

## Fehlerbehebung bei nativen Builds {#troubleshooting}

| Symptom | Lösung |
|---|---|
| iOS: `Failed to lookup symbol 'jsNewRuntime'` | quickjs_engine 0.1.6 oder neuer verwenden oder auf Swift Package Manager umsteigen |
| Linux: `'FLUTTER_PLUGIN_EXPORT' does not name a type` | quickjs_engine 0.1.7 oder neuer verwenden |
| Web: `dart:ffi` ist nicht verfügbar | full_svg_flutter 1.5.4 oder neuer verwenden |
| `flutter test` kann auf dem Desktop die QuickJS-Bibliothek nicht laden | `LIBQUICKJSC_TEST_PATH` auf die native Bibliothek setzen |
| Google Play lehnt die App wegen der 16-KB-Seitengröße ab | quickjs_engine 0.1.3 oder neuer mit Android Gradle Plugin 8.5.1 oder neuer verwenden |

In aktuellen Versionen ist all das behoben, meist genügt also `flutter pub upgrade full_svg_flutter`.

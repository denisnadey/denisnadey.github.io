---
title: "Erste Schritte mit full_svg_flutter: SVG in Flutter rendern"
nav: Erste Schritte
description: "full_svg_flutter installieren, statisches und animiertes SVG aus Assets, Netzwerk, Strings und Bytes rendern, dann Größe, Theme und Screenreader-Label setzen."
---

full_svg_flutter rendert SVG-Dateien direkt in Flutter: gestochen scharfe statische Icons ebenso wie vollständig animierte Szenen, und zwar mit demselben Widget. Diese Anleitung führt Sie von einer leeren `pubspec.yaml` bis zu einem barrierefreien SVG auf dem Bildschirm, das Ihrem Theme folgt. Sie bezieht sich auf Version 1.6.1, die Flutter 3.32 oder neuer voraussetzt.

## Installation {#install}

Fügen Sie das Paket mit einem einzigen Befehl hinzu:

```bash
flutter pub add full_svg_flutter
```

Oder tragen Sie es selbst in die `pubspec.yaml` ein:

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Das Paket hängt von quickjs_engine ab, der JavaScript-Engine, die SVG-Dateien mit `<script>` ausführt. quickjs_engine ist ein gewöhnliches Flutter-Plugin: `flutter run` und `flutter build` kompilieren seine native Bridge zusammen mit Ihrer App. Sie müssen also weder CMake noch das NDK oder eine andere Toolchain von Hand installieren.

Registrieren Sie die SVG-Dateien, die Sie mit der App ausliefern, als Assets:

```yaml
flutter:
  assets:
    - assets/icons/
    - assets/animations/logo.svg
```

## Ihr erstes SVG {#first-svg}

Importieren Sie das Paket und rendern Sie eine Datei mit `FSvgPicture`:

```dart
import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/animations/logo.svg',
  width: 210,
  semanticsLabel: 'Animated logo',
)
```

`FSvgPicture` ist das Widget für den Alltag. Es liest das Dokument, sucht nach Animationsmarkern und wählt einen Renderer: den statischen Pfad für Icons und Illustrationen, die animierte Runtime, sobald es SMIL, CSS-Animationen oder ein Skript findet. Dieselbe Codezeile funktioniert für beide Arten von Dateien, und bei einer statischen Datei werden die Animationsargumente einfach ignoriert.

```figure-routing
FSvgPicture sucht einmal nach Animationsmarkern, und zwar beim Parsen des Dokuments. Statische Dateien gehen an SvgPicture, das einmal zeichnet und das Ergebnis cacht; animierte Dateien gehen an AnimatedSvgPicture, das eine Timeline abspielt.
```

## Das passende Widget {#widgets}

| Situation | Widget | Warum |
|---|---|---|
| Sie wissen nicht, ob die Datei animiert ist | `FSvgPicture` | Erkennt Animationen und wählt den Renderer |
| Statische Icons, Logos und Illustrationen | `SvgPicture` | Das API von flutter_svg, einmal gezeichnet und gecacht |
| Abspielen, Pause, Springen, Geschwindigkeit, Rückwärtslauf oder Views | `AnimatedSvgPicture` | Nimmt einen `AnimatedSvgController` entgegen |
| Statischen Code von flutter_svg migrieren | `SvgPicture` | Meist ändert sich nur der Import |
| Ein JS-Export von SVGator oder ein Inline-Skript | `FSvgPicture` | Führt das Skript in der mitgelieferten QuickJS-Engine aus |

## Laden aus beliebigen Quellen {#sources}

Jedes Widget bietet dieselben fünf Konstruktoren:

```dart
FSvgPicture.asset('assets/hero.svg')
FSvgPicture.network('https://example.com/hero.svg')
FSvgPicture.string(rawSvg)
FSvgPicture.memory(bytes)
FSvgPicture.file(file)
```

Ein SVG aus dem Netzwerk kann während des Ladens einen Platzhalter und bei einem Fehler einen Fallback anzeigen, und es akzeptiert Header für authentifizierte Anfragen:

```dart
FSvgPicture.network(
  'https://example.com/hero.svg',
  headers: {'Authorization': 'Bearer $token'},
  placeholderBuilder: (context) => const CircularProgressIndicator(),
  errorBuilder: (context, error, stackTrace) => const Icon(Icons.broken_image),
)
```

`FSvgPicture.file` ist für native Plattformen gedacht, weil Browser keinen Zugriff über `file://` erlauben.

## Größe und Layout {#layout}

Ein SVG-Widget bestimmt seine Größe wie ein Bild. Geben Sie ihm eine `width` und eine `height` oder setzen Sie es in eine Box mit fester Größe, und legen Sie fest, wie die viewBox in diese Box eingepasst wird:

```dart
SizedBox.square(
  dimension: 48,
  child: FSvgPicture.asset(
    'assets/icons/profile.svg',
    fit: BoxFit.contain,
    alignment: Alignment.center,
  ),
)
```

`matchTextDirection` spiegelt das Bild in Layouts mit Schreibrichtung von rechts nach links. `allowDrawingOutsideViewBox` und `clipBehavior` entscheiden, ob über die viewBox hinaus gezeichnet werden darf.

## Farben und Themes {#colors}

Es gibt drei Wege, ein SVG umzufärben, vom gröbsten bis zum präzisesten.

`colorFilter` färbt jedes gezeichnete Pixel ein und eignet sich damit für einfarbige Icons:

```dart
FSvgPicture.asset(
  'assets/icons/bell.svg',
  colorFilter: const ColorFilter.mode(Colors.red, BlendMode.srcIn),
)
```

`SvgTheme` liefert `currentColor`, sodass Dateien, die mit `fill="currentColor"` gezeichnet sind, Ihrem Theme folgen:

```dart
FSvgPicture.asset(
  'assets/icons/check.svg',
  theme: const SvgTheme(currentColor: Colors.green),
)
```

`ColorMapper` tauscht gezielt einzelne Quellfarben aus und lässt den Rest einer Illustration unverändert:

```dart
class BrandColors extends ColorMapper {
  const BrandColors(this.primary);
  final Color primary;

  @override
  Color substitute(String? id, String elementName, String attributeName, Color color) {
    return color == const Color(0xFF0057FF) ? primary : color;
  }
}
```

## Barrierefreiheit {#accessibility}

Geben Sie inhaltlich bedeutsamen SVGs ein `semanticsLabel` und verbergen Sie dekorative vor Screenreadern:

```dart
FSvgPicture.asset('assets/success.svg', semanticsLabel: 'Payment completed')
FSvgPicture.asset('assets/background-shape.svg', excludeFromSemantics: true)
```

Die Engine liest außerdem `<title>` und `<desc>` aus dem Dokument selbst und stellt sie im Semantikbaum von Flutter als Label und Hint bereit.

## Plattformen {#platforms}

full_svg_flutter läuft auf Android, iOS, macOS, Windows, Linux und im Web, auch mit `flutter build web --wasm`. Rendering und Animation funktionieren überall, mit drei Ausnahmen im Web: `<script>`-Elemente in SVGs werden übersprungen, komprimierte WOFF- und WOFF2-Schriften aus `@font-face` werden nicht dekodiert, und `file://` steht nicht zur Verfügung. Auf den übrigen Plattformen laufen Skripte in QuickJS; wie das funktioniert, erklärt die Anleitung [SVGator und JavaScript](guide:svgator-and-javascript).

## Performance-Grundlagen {#performance}

- Nutzen Sie für mitgelieferte Dateien bevorzugt Assets: Das Laden ist vorhersehbar und braucht kein Netzwerk. `SvgPicture` hält geladene Dateien in `svg.cache`, einem LRU-Cache mit standardmäßig 100 Einträgen, dessen Größe Sie mit `svg.cache.maximumSize = 200;` ändern können.
- Statische SVGs werden einmal gezeichnet und in einer Repaint-Boundary gehalten, sie werden also nur neu gezeichnet, wenn sich ihr Layout ändert.
- Geben Sie großen SVGs mit `SizedBox` oder `AspectRatio` eine feste Größe.
- Lange Filterketten und Hunderte animierter Elemente kosten auf schwächeren Geräten Frame-Zeit. Testen Sie deshalb auf dem langsamsten Gerät, das Sie unterstützen.

Als Nächstes können Sie [Animationen abspielen und steuern](guide:animation) oder nachlesen, [wie die Engine im Inneren funktioniert](guide:how-it-works).

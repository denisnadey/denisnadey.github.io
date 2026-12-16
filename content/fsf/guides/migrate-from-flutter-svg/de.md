---
title: "Von flutter_svg zu full_svg_flutter migrieren"
nav: Migration von flutter_svg
description: "Eine Flutter-App von flutter_svg auf full_svg_flutter umstellen: ein Import für statisches SVG, FSvgPicture für animierte Dateien und was sich intern ändert."
---

flutter_svg ist der Standardweg, um statisches SVG in Flutter anzuzeigen, und full_svg_flutter ist so gebaut, dass der Umstieg nur Minuten dauert. Statische Aufrufstellen behalten ihren Code; animierte Dateien wechseln zu einem einzigen neuen Widget. Diese Anleitung führt durch den Umstieg und die wenigen Punkte, die Sie danach prüfen sollten.

## Gründe für die Migration {#why}

Meist gibt einer von drei Gründen den Anstoß:

- **Animiertes SVG.** flutter_svg rendert den ersten Frame einer animierten Datei und ignoriert ihre SMIL- und CSS-Animationen. full_svg_flutter spielt sie ab.
- **Rendering-Treue.** Dieselbe Engine zeichnet auch statische Dateien, deshalb bekommen Icons und Illustrationen alle 17 Filterprimitive, Luminanz- und Alphamasken, `textPath` und bidirektionalen Text.
- **Ein Paket für beides.** Statisches und animiertes SVG teilen sich eine Abhängigkeit, eine API-Familie und einen Cache.

## Schritt 1: Abhängigkeit austauschen {#dependency}

```yaml
# Before
dependencies:
  flutter_svg: ^2.0.0

# After
dependencies:
  full_svg_flutter: ^1.6.1
```

flutter_svg können Sie vollständig entfernen: full_svg_flutter exportiert ein eigenes `SvgPicture` mit demselben API.

## Schritt 2: Imports ändern {#imports}

```dart
// Before
import 'package:flutter_svg/flutter_svg.dart';

// After
import 'package:full_svg_flutter/full_svg_flutter.dart';
```

Für statisches SVG ist die Migration damit abgeschlossen. Aufrufe wie `SvgPicture.asset`, `SvgPicture.network`, `SvgPicture.string` und `SvgPicture.memory` behalten ihre Signaturen, ebenso `ColorMapper`, `SvgTheme` und die Loader.

## Schritt 3: animierte Dateien auf FSvgPicture umstellen {#animated}

`SvgPicture` bleibt bewusst statisch. Wo eine Datei animiert ist, verwenden Sie `FSvgPicture`, das die Animation erkennt und abspielt:

```dart
// Static: SvgPicture keeps working
SvgPicture.asset('assets/icon.svg')

// Animated: FSvgPicture plays SMIL, CSS and scripts
FSvgPicture.asset('assets/spinner.svg')
FSvgPicture.asset('assets/hero.svg', autoPlay: true, playbackRate: 1.0)
```

Wenn Sie nicht sicher sind, welche Dateien animiert sind, verwenden Sie überall `FSvgPicture`: Eine statische Datei kostet dadurch nichts extra.

## Schritt 4: Playback-Steuerung ergänzen, wo nötig {#controller}

```dart
final controller = AnimatedSvgController();

AnimatedSvgPicture.asset(
  'assets/loader.svg',
  controller: controller,
  autoPlay: false,
);

controller.resume();
controller.seek(const Duration(seconds: 2));
controller.setPlaybackRate(0.5);
```

Geben Sie den Controller in `State.dispose` frei. Das vollständige API des Controllers finden Sie unter [Animation und Playback](guide:animation).

## API-Kompatibilität {#api}

| flutter_svg | full_svg_flutter | Status |
|---|---|---|
| `SvgPicture.asset`, `.network`, `.string`, `.memory`, `.file` | `SvgPicture` mit denselben Konstruktoren | Gleiche Signaturen |
| `ColorMapper`, `SvgTheme` | `ColorMapper`, `SvgTheme` | Identisch |
| `SvgAssetLoader`, `SvgNetworkLoader`, `SvgFileLoader`, `SvgStringLoader` | Dieselben Loader | Identisch |
| Eigene Unterklassen von `BytesLoader` | Werden wie bisher an `SvgPicture` übergeben | Kompatibel |
| `renderingStrategy` | Wird akzeptiert | Aus Kompatibilitätsgründen erhalten, ohne Wirkung |
| Keine Animation | `FSvgPicture`, `AnimatedSvgPicture`, `AnimatedSvgController` | Neu |

## Was sich unter der Haube ändert {#under-the-hood}

flutter_svg kompiliert SVG in Zeichenbefehle von vector_graphics. full_svg_flutter verwendet vector_graphics überhaupt nicht: `SvgPicture` parst das Dokument in das eigene DOM der Engine und zeichnet es einmal innerhalb einer `RepaintBoundary`. Daraus ergeben sich zwei praktische Folgen.

Erstens kann das Rendering dort abweichen, wo flutter_svg nur näherungsweise gearbeitet hat, vor allem bei Filtern, Masken und Text; Screenshot- oder Golden-Tests brauchen dann womöglich neue Referenzbilder. Zweitens gibt es für Dateien, die mit `vector_graphics_compiler` vorkompiliert wurden, hier kein Gegenstück; behalten Sie die originalen `.svg`-Dateien als Assets.

`svg.cache` gibt es für `SvgPicture` weiterhin: einen LRU-Cache für geladene Dateien mit standardmäßig 100 Einträgen.

## Häufige Fragen {#issues}

**Mein statisches SVG sieht nach der Migration anders aus.** Öffnen Sie dieselbe Datei in einem Browser. Weicht full_svg_flutter vom Browser ab, ist das ein Bug, der eine [Meldung mit angehängter Datei](https://github.com/denisnadey/flutter_full_svg_support/issues) wert ist.

**Mein animiertes SVG bewegt sich immer noch nicht.** Vermutlich wird es mit `SvgPicture` gerendert, das bewusst statisch ist. Verwenden Sie `FSvgPicture` oder `AnimatedSvgPicture`.

**Können flutter_svg und full_svg_flutter in einer App nebeneinander bestehen?** Ja, aber beide exportieren `SvgPicture`, Sie bräuchten also ein Import-Präfix. Vollständig zu migrieren ist einfacher.

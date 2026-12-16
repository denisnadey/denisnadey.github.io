---
title: "Getting started with full_svg_flutter: render SVG in Flutter"
nav: Getting started
description: "Install full_svg_flutter, render static and animated SVG from assets, network, strings and bytes, then size, theme and label it for screen readers."
---

full_svg_flutter renders SVG files directly inside Flutter: crisp static icons and fully animated scenes, from the same widget. This guide takes you from an empty `pubspec.yaml` to a themed, accessible SVG on screen. It is written for version 1.6.1, which needs Flutter 3.32 or newer.

## Install {#install}

Add the package with one command:

```bash
flutter pub add full_svg_flutter
```

Or declare it in `pubspec.yaml` yourself:

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

The package depends on quickjs_engine, the JavaScript engine that runs SVG files containing `<script>`. It is an ordinary Flutter plugin: `flutter run` and `flutter build` compile its native bridge together with your app, so there is no CMake, NDK or other toolchain to install by hand.

Register the SVG files you ship as assets:

```yaml
flutter:
  assets:
    - assets/icons/
    - assets/animations/logo.svg
```

## Your first SVG {#first-svg}

Import the package and render a file with `FSvgPicture`:

```dart
import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/animations/logo.svg',
  width: 210,
  semanticsLabel: 'Animated logo',
)
```

`FSvgPicture` is the everyday widget. It reads the document, looks for animation markers and picks a renderer: the static path for icons and illustrations, the animated runtime when it finds SMIL, CSS animation or a script. The same line of code works for both kinds of file, and the animation arguments are simply ignored when a file is static.

```figure-routing
FSvgPicture looks for animation markers once, when the document is parsed. Static files go to SvgPicture, which paints once and caches the result; animated files go to AnimatedSvgPicture, which runs a timeline.
```

## Which widget to use {#widgets}

| Situation | Widget | Why |
|---|---|---|
| You don't know whether the file animates | `FSvgPicture` | Detects animation and picks the renderer |
| Static icons, logos and illustrations | `SvgPicture` | The flutter_svg API, painted once and cached |
| Play, pause, seek, speed, reverse or views | `AnimatedSvgPicture` | Accepts an `AnimatedSvgController` |
| Migrating static code from flutter_svg | `SvgPicture` | Usually only the import changes |
| An SVGator JS export or an inline script | `FSvgPicture` | Runs the script in the bundled QuickJS engine |

## Load from anywhere {#sources}

Every widget offers the same five constructors:

```dart
FSvgPicture.asset('assets/hero.svg')
FSvgPicture.network('https://example.com/hero.svg')
FSvgPicture.string(rawSvg)
FSvgPicture.memory(bytes)
FSvgPicture.file(file)
```

A network SVG can show a placeholder while it loads and a fallback when it fails, and it accepts headers for authenticated requests:

```dart
FSvgPicture.network(
  'https://example.com/hero.svg',
  headers: {'Authorization': 'Bearer $token'},
  placeholderBuilder: (context) => const CircularProgressIndicator(),
  errorBuilder: (context, error, stackTrace) => const Icon(Icons.broken_image),
)
```

`FSvgPicture.file` is meant for native platforms, because browsers do not allow `file://` access.

## Size and layout {#layout}

An SVG widget sizes itself like an image. Give it a `width` and a `height`, or place it in a box with a stable size, and choose how the viewBox fits into that box:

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

`matchTextDirection` mirrors the picture in right-to-left layouts. `allowDrawingOutsideViewBox` and `clipBehavior` decide whether paint may spill outside the viewBox.

## Colors and themes {#colors}

There are three ways to recolor an SVG, from the bluntest to the most precise.

`colorFilter` tints every painted pixel, which suits single-color icons:

```dart
FSvgPicture.asset(
  'assets/icons/bell.svg',
  colorFilter: const ColorFilter.mode(Colors.red, BlendMode.srcIn),
)
```

`SvgTheme` provides `currentColor`, so files drawn with `fill="currentColor"` follow your theme:

```dart
FSvgPicture.asset(
  'assets/icons/check.svg',
  theme: const SvgTheme(currentColor: Colors.green),
)
```

`ColorMapper` swaps specific source colors and leaves the rest of an illustration untouched:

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

## Accessibility {#accessibility}

Give meaningful SVGs a `semanticsLabel` and hide decorative ones from screen readers:

```dart
FSvgPicture.asset('assets/success.svg', semanticsLabel: 'Payment completed')
FSvgPicture.asset('assets/background-shape.svg', excludeFromSemantics: true)
```

The engine also reads the document's own `<title>` and `<desc>` and exposes them to Flutter's semantics tree as a label and a hint.

## Platforms {#platforms}

full_svg_flutter runs on Android, iOS, macOS, Windows, Linux and the web, including `flutter build web --wasm`. Everything renders and animates everywhere, with three exceptions on the web: SVG `<script>` is skipped, compressed WOFF and WOFF2 fonts from `@font-face` are not decoded, and `file://` is unavailable. On the other platforms scripts run in QuickJS; [SVGator and JavaScript](guide:svgator-and-javascript) explains how.

## Performance basics {#performance}

- Prefer assets for bundled files: loading is predictable and needs no network. `SvgPicture` keeps loaded files in `svg.cache`, an LRU cache of 100 entries by default that you can resize with `svg.cache.maximumSize = 200;`.
- Static SVGs are painted once and kept in a repaint boundary, so they repaint only when their layout changes.
- Give large SVGs a stable size with `SizedBox` or `AspectRatio`.
- Long filter chains and hundreds of animated elements cost frame time on low-end devices, so test on the slowest device you support.

Next, [animate and control playback](guide:animation), or read [how the engine works](guide:how-it-works) inside.

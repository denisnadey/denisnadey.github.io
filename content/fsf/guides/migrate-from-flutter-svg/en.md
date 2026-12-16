---
title: "Migrate from flutter_svg to full_svg_flutter"
nav: Migrate from flutter_svg
description: "Move a Flutter app from flutter_svg to full_svg_flutter: one import for static SVG, FSvgPicture for animated files, and what changes under the hood."
---

flutter_svg is the standard way to show static SVG in Flutter, and full_svg_flutter is designed so that leaving it takes minutes. Static call sites keep their code; animated files switch to one new widget. This guide walks through the move and the few things worth checking afterwards.

## Why migrate {#why}

Three reasons usually start it:

- **Animated SVG.** flutter_svg renders the first frame of an animated file and ignores its SMIL and CSS animation. full_svg_flutter plays it.
- **Rendering fidelity.** The same engine draws static files, so icons and illustrations get all 17 filter primitives, luminance and alpha masks, `textPath` and bidirectional text.
- **One package for both.** Static and animated SVG share one dependency, one API family and one cache.

## Step 1: swap the dependency {#dependency}

```yaml
# Before
dependencies:
  flutter_svg: ^2.0.0

# After
dependencies:
  full_svg_flutter: ^1.6.1
```

You can remove flutter_svg entirely: full_svg_flutter exports its own `SvgPicture` with the same API.

## Step 2: change the imports {#imports}

```dart
// Before
import 'package:flutter_svg/flutter_svg.dart';

// After
import 'package:full_svg_flutter/full_svg_flutter.dart';
```

For static SVG that is the whole migration. Calls such as `SvgPicture.asset`, `SvgPicture.network`, `SvgPicture.string` and `SvgPicture.memory`, together with `ColorMapper`, `SvgTheme` and the loaders, keep their signatures.

## Step 3: switch animated files to FSvgPicture {#animated}

`SvgPicture` stays static by design. Where a file animates, use `FSvgPicture`, which detects the animation and plays it:

```dart
// Static: SvgPicture keeps working
SvgPicture.asset('assets/icon.svg')

// Animated: FSvgPicture plays SMIL, CSS and scripts
FSvgPicture.asset('assets/spinner.svg')
FSvgPicture.asset('assets/hero.svg', autoPlay: true, playbackRate: 1.0)
```

If you are unsure which files animate, use `FSvgPicture` everywhere: a static file costs nothing extra.

## Step 4: add playback control where needed {#controller}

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

Dispose of the controller in `State.dispose`. [Animation and playback](guide:animation) lists the full controller API.

## API compatibility {#api}

| flutter_svg | full_svg_flutter | Status |
|---|---|---|
| `SvgPicture.asset`, `.network`, `.string`, `.memory`, `.file` | `SvgPicture` with the same constructors | Same signatures |
| `ColorMapper`, `SvgTheme` | `ColorMapper`, `SvgTheme` | Same |
| `SvgAssetLoader`, `SvgNetworkLoader`, `SvgFileLoader`, `SvgStringLoader` | The same loaders | Same |
| Custom `BytesLoader` subclasses | Passed to `SvgPicture` as before | Compatible |
| `renderingStrategy` | Accepted | Kept for compatibility, no effect |
| No animation | `FSvgPicture`, `AnimatedSvgPicture`, `AnimatedSvgController` | New |

## What changes under the hood {#under-the-hood}

flutter_svg compiles SVG into vector_graphics drawing commands. full_svg_flutter does not use vector_graphics at all: `SvgPicture` parses the document into the engine's own DOM and paints it once inside a `RepaintBoundary`. Two practical effects follow.

First, rendering can differ in places where flutter_svg was approximate, mostly filters, masks and text, so screenshot or golden tests may need new baselines. Second, files precompiled with `vector_graphics_compiler` have no counterpart here; keep the original `.svg` files as your assets.

`svg.cache` is still there for `SvgPicture`: an LRU cache of loaded files, 100 entries by default.

## Common questions {#issues}

**My static SVG looks different after migrating.** Open the same file in a browser. If full_svg_flutter differs from the browser, that is a bug worth [reporting with the file attached](https://github.com/denisnadey/flutter_full_svg_support/issues).

**My animated SVG still does not move.** It is probably rendered with `SvgPicture`, which is static by design. Use `FSvgPicture` or `AnimatedSvgPicture`.

**Can flutter_svg and full_svg_flutter live in one app?** They can, but both export `SvgPicture`, so you would need an import prefix. Migrating fully is simpler.

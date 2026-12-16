---
title: "SVGator and JavaScript SVG in Flutter"
nav: SVGator and JavaScript
description: "Play SVGator exports in Flutter in both modes, SMIL/CSS and JavaScript: how the QuickJS bridge runs SVG scripts, what they can use, and their limits."
---

SVGator is one of the most popular tools for animated SVG, and its exports come in two flavors. full_svg_flutter plays both, which means a designer does not have to re-export an animation just because the tool chose JavaScript. This guide explains the two modes and the JavaScript bridge behind the second.

## Two kinds of export {#exports}

**SMIL or CSS export.** The animation is declarative and lives in the SVG markup. It runs on the package's built-in animation engine on every platform, the web included.

**JavaScript export.** The file carries a `<script>` with SVGator's player, which updates the DOM on every animation frame. Many SVGator templates use this mode because it produces smaller files. On Android, iOS, macOS, Windows and Linux, full_svg_flutter runs that player as is.

Either way, the Flutter code is the same:

```dart
FSvgPicture.asset(
  'assets/svgator/character.svg',
  width: 300,
  height: 300,
)
```

## How the JavaScript bridge works {#bridge}

When a document contains inline `<script>`, the widget creates a QuickJS-NG runtime from the [quickjs_engine](page:docs#quickjs-engine) package. Version 1.6.1 uses quickjs_engine 0.2.0 with QuickJS-NG 0.14.0. Documents without scripts never start an engine and pay nothing for it.

Inside the runtime, a polyfill defines `document`, `window` and element objects with `style`, `classList`, `textContent`, `getBBox()` and `getCTM()`. Each call that has to reach the real document crosses into Dart through a message handler:

- `setAttribute` and style writes update the `SvgDocument`, and the next frame repaints.
- `requestAnimationFrame` is driven by Flutter's frame scheduler, so scripted animation is synchronized with vsync; callbacks receive `performance.now()`.
- `setTimeout` and `setInterval` map to Dart timers, with intervals clamped between 16 ms and one minute.
- `getTotalLength()` and `getPointAtLength()` compute real arc length from the path geometry. SVGator's player depends on them for motion along curves.

```figure-js-bridge
A script in QuickJS reaches the SVG through the bridge: lookups and attribute writes travel to the Dart document, while frame callbacks, geometry queries and events travel back. The painter only ever reads the Dart side.
```

## What a script can use {#api}

| Available | Notes |
|---|---|
| `document.getElementById` | Elements are found by `id` |
| `setAttribute`, `getAttribute`, `style`, `classList`, `textContent` | Writes reach the renderer on the next frame |
| `addEventListener` on SVG elements | `load`, `click` and custom events |
| `requestAnimationFrame`, `setTimeout`, `setInterval` | Driven by Flutter's scheduler and timers |
| `getTotalLength`, `getPointAtLength`, `getBBox`, `getCTM` | Real geometry |
| `<script src="…">` | Fetched with Dart's HTTP client, then run locally |

What is not there: `fetch` and `XMLHttpRequest`, `MutationObserver`, layout APIs, `window.location`, History, IndexedDB and WebGL. `matchMedia` always reports no match. Elements created with `createElementNS` exist for the script but are not rendered. Prefer `addEventListener` to inline `onclick` attributes.

## Writing your own script {#custom-scripts}

Any script that finds elements by id and writes attributes works, so you can hand-write small animations too:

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

## Security and the web {#security}

A script sees the SVG only through the bridge: it cannot read your app's storage, preferences or other widgets. It does run on the UI isolate without a time or memory limit, though, and `<script src>` can make network requests. Treat a scripted SVG like code, and render scripted files only from sources you trust; for user-uploaded SVG, remove `<script>` elements before rendering.

On the web, scripts are skipped. QuickJS needs `dart:ffi`, which web builds do not have, and running SVG scripts in the browser's own engine would give them the page's origin, with its cookies, storage and DOM. Everything else in the file still renders and animates; an SVGator JavaScript export shows its static markup, so export in SMIL or CSS mode for the web. Each skip is reported once in the console and as a trace event:

```dart
AnimatedSvgPicture.asset(
  'assets/svgator/character.svg',
  onTrace: (event) => debugPrint('${event.category}: ${event.message}'),
)
```

## Native build troubleshooting {#troubleshooting}

| Symptom | Fix |
|---|---|
| iOS: `Failed to lookup symbol 'jsNewRuntime'` | Use quickjs_engine 0.1.6 or newer, or Swift Package Manager |
| Linux: `'FLUTTER_PLUGIN_EXPORT' does not name a type` | Use quickjs_engine 0.1.7 or newer |
| Web: `dart:ffi` is not available | Use full_svg_flutter 1.5.4 or newer |
| `flutter test` on desktop cannot load the QuickJS library | Point `LIBQUICKJSC_TEST_PATH` at the native library |
| Google Play rejects 16 KB page size | Use quickjs_engine 0.1.3 or newer with Android Gradle Plugin 8.5.1 or newer |

All of these are fixed in current versions, so `flutter pub upgrade full_svg_flutter` is usually enough.

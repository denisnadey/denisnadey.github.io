---
title: "full_svg_flutter 1.6: web builds, context-fill, and CSS animations inside @media"
description: "full_svg_flutter 1.6 builds for the web and Wasm, adds SVG 2 context-fill, plays CSS animations inside @media, and is ready for Flutter 3.50."
---

Four releases of full_svg_flutter went out since 1.5.2, together with quickjs_engine 0.2.0 and woff2 0.1.1. Two of them open new ground: the package now builds for the web, and SVG 2 context paint arrived. The other two keep it building everywhere, including on Flutter 3.50. Here is what changed.

## Flutter Web, with and without Wasm (1.5.4)

Apps that use full_svg_flutter build for the web again, with `flutter build web` and with `flutter build web --wasm`. Since the JavaScript bridge arrived in 1.1.0, quickjs_engine, which needs `dart:ffi`, was imported on every platform, so every web build failed and pub.dev did not list Web as a supported platform.

On the web, SVG `<script>` elements are now skipped. Everything else renders and animates as before: static content, SMIL, CSS animations and filters. An SVGator JavaScript export shows its static markup there, so export in SMIL or CSS mode if the animation has to play on the web.

I deliberately did not run these scripts in the browser's own JavaScript engine. The bridge needs synchronous calls and replaces `window` and `document`, so it would have to share the host page's origin, and an SVG script, often loaded from the network, could then read the app's cookies, storage and DOM. On native platforms the scripts stay inside the QuickJS sandbox. The first skipped script prints one console line, and every skip sends a trace event to `onTrace`.

## context-fill and context-stroke (1.6.0)

SVG 2 lets a marker take its paint from the shape that uses it. One arrowhead marker can now match every line it ends:

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
```

Inside `<use>` content, the same keywords take the paint of the `<use>` element. Colors, `currentColor` included, resolve on the context element, and outside markers and `<use>` both keywords mean `none`, as in browsers. Before 1.6.0 they rendered black.

## CSS animations inside @media (1.6.0)

Rules inside `@media` blocks used to be dropped, so avatars from DiceBear and other generators that wrap their animations in `@media (prefers-reduced-motion: no-preference)` stayed still. Now media types and `prefers-reduced-motion` are evaluated, and `reduce` matches when the platform asks for less motion: Reduce Motion on iOS, Remove animations on Android.

The same release fixed several CSS details:

- `var()` and `calc()` work in `animation` values, so `animation: spin calc(var(--speed, 1) * 3.8s) infinite` no longer reads as a zero-second animation.
- `animation-*` declarations from different rules for one element combine like other CSS properties.
- `:has()` checks descendants, children and siblings instead of matching every element.
- Comments and statement at-rules such as `@import` no longer swallow the rule that follows them.

## Ready for Flutter 3.50 (1.6.1)

Flutter 3.47 deprecated `package:flutter/material.dart` in favor of `package:material_ui`. The package only ever needed `package:flutter/widgets.dart`, so it now imports just that, and it keeps working when Material leaves the framework, with no new dependency and no change to the supported Flutter versions. The repository itself moved to Flutter 3.50.3, and the example app runs on current Flutter on every platform, with Swift Package Manager on iOS and macOS and built-in Kotlin on Android. CI tests the package on Flutter 3.50.3 and 3.38.1.

## Linux builds (1.5.3)

Every Linux build failed with "'FLUTTER_PLUGIN_EXPORT' does not name a type", because the quickjs_engine plugin header used the macro without defining it. quickjs_engine 0.1.7 defines it the way Flutter's plugin template does.

## quickjs_engine 0.2.0

Strings that scripts build by concatenation now reach Dart. QuickJS-NG keeps such strings as ropes, with a tag the Dart side did not know, so a value like `'a' + 'b'.repeat(5000)` came back as `null`.

There is one breaking change for code that calls quickjs_engine directly: whole numbers now arrive as `int`. QuickJS-NG stores numbers from `JSON.parse` and arithmetic as float64 even when they are whole, so `JSON.parse('[1,2]')` returned `[1.0, 2.0]`. A cast such as `as double` needs to become `as num`. full_svg_flutter reads script results as strings or `num`, so SVG rendering is unchanged.

## woff2 0.1.1

[woff2](page:docs#woff2) is now listed as Web-compatible on pub.dev. Its zlib decoding sits behind a conditional import, so it no longer marks the package, and every package that depends on it, as unsupported on the web. On the web, uncompressed WOFF1 still decodes, and compressed fonts fail gracefully as before.

## Upgrade

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Or run `flutter pub upgrade full_svg_flutter`. The package still needs Flutter 3.32 or newer.

## Documentation on this site

full_svg_flutter now has its own section here, with guides and deep dives into how the engine works: the pipeline from bytes to pixels, the SMIL timing model, path morphing, the filter pipeline and the JavaScript bridge, with live SVG illustrations. Start at the [full_svg_flutter overview](page:full-svg-flutter) or go straight to [how it works](guide:how-it-works).

## Thank you

Thank you to [@StillMisty](https://github.com/StillMisty) for diagnosing and fixing the Linux build and to [@DaAppLab](https://github.com/DaAppLab) for confirming it, to [@rbozan](https://github.com/rbozan) for reporting the `@media` issue with a complete SVG, and to [@Hedon-dev](https://github.com/Hedon-dev) for the quickjs_engine fixes and tests.

Full changelog: [pub.dev/packages/full_svg_flutter/changelog](https://pub.dev/packages/full_svg_flutter/changelog)

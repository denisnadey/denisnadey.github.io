---
title: "How full_svg_flutter works: an SVG engine inside Flutter"
nav: How it works
description: "From bytes to pixels: how full_svg_flutter parses SVG into a DOM, compiles SMIL and CSS into one timeline, and paints each frame on Flutter's canvas."
---

full_svg_flutter is neither a converter nor a wrapper around a browser. It is a rendering engine written in Dart, about 70,000 lines in 209 files under `lib/`, checked by 288 test files, and it does for SVG roughly what a browser's SVG module does: parse, style, animate and paint. This page follows one file through that pipeline. Everything here describes version 1.6.1.

## The pipeline at a glance {#pipeline}

The work splits into two halves. Everything that depends only on the document happens once, when the file is loaded. Everything that depends on time happens on every frame.

```figure-pipeline
The parse-once half turns bytes into a DOM, an animation list and a resolved timeline. The per-frame half is a loop: the clock produces a time, the timeline turns it into attribute values, and the painter draws them onto Flutter's canvas. Scripts are a side input that writes attributes into the same DOM.
```

## 1. Choosing a renderer {#routing}

`FSvgPicture` loads the text from the asset bundle, the network, a file or memory, and hands it to `AnimationDetector`. The detector is deliberately cheap: a few regular expressions over the raw text that look for `<animate`, `<animateTransform`, `<animateMotion`, `<set`, `<animateColor`, `@keyframes`, and `animation` or `transition` properties. A false positive costs almost nothing, because the animated path then simply finds no animations to run.

If nothing matches, the file goes to `SvgPicture`, the flutter_svg-compatible widget. Since version 1.2.0 that widget no longer uses vector_graphics: it renders through this same engine with playback switched off, inside a `RepaintBoundary`, so it is painted once and reused. That is why a static icon gets exactly the filter, mask and text support that an animated scene gets.

## 2. Parsing into a live DOM {#dom}

The text is parsed with `package:xml`, and `SvgParser` turns the XML tree into an `SvgDocument`: a tree of `SvgNode` objects with a tag, an id, classes, a parent and children, and the accessibility text from `<title>` and `<desc>`.

The interesting part is how attributes are stored. Each one is an `AnimatableSvgAttribute` with two slots: the base value from the file and an optional animated value. Reading an attribute returns the animated value if there is one. Animation therefore never rewrites the source document. It fills the animated slot, and clearing that slot, which is what `fill="remove"` does, restores the original instantly.

Colors and numbers are parsed when the file loads. Geometry such as `d`, `points` and `transform` stays a string until it is painted, because animation may replace it on every frame anyway.

`<style>` blocks go through a small hand-written CSS parser. It strips comments, matches braces, splits declarations and evaluates `@media` blocks once, at parse time. Media types such as `screen` match, and so does `prefers-reduced-motion`, which reads the platform's accessibility settings. Other at-rules are skipped.

## 3. Styles: the cascade {#cascade}

The cascade decides which declaration wins when several sources set the same property. `CssCascadeResolver` ranks them the way a browser does:

| Source | Example | Rank |
|---|---|---|
| Presentation attribute | `fill="red"` | Lowest, specificity zero |
| Stylesheet rule | `.icon { fill: blue }` | By specificity, then source order |
| Inline style | `style="fill: green"` | Above every stylesheet rule |
| Important declaration | `fill: black !important` | Above everything else |

Selector matches are cached per combination of tag, id, classes and pseudo-state, so a repeated icon does not re-run selector matching. Inheritance follows SVG rules: `fill`, `stroke` and font properties inherit, while `opacity`, `filter`, `mask`, `clip-path` and `overflow` do not.

Custom properties are resolved through ancestors, stylesheet rules and the context of a `<use>` element, with nested fallbacks. `calc()` has real operator precedence, supports `min()`, `max()` and `clamp()`, and understands every common unit from `px` and `em` to `vw` and `vmin`.

## 4. One animation model for SMIL and CSS {#animation-model}

`SmilParser` reads the SMIL elements. `CssToSmilConverter` translates CSS animations into the same form: every property animated by a `@keyframes` rule becomes one `SmilAnimation`, and timing functions, delays, iteration counts, directions and fill modes are mapped onto SMIL equivalents. The two lists are joined, so the rest of the engine sees exactly one kind of animation.

`SvgTimeline` then resolves when everything starts. It follows syncbase references such as `a.end+1s` through a dependency graph, detects cycles, registers event-driven animations and computes the total length of the timeline. [Inside the animation engine](guide:animation-engine) covers these rules in detail.

## 5. One clock, every frame {#clock}

An animated picture owns a single `AnimationController`, Flutter's vsync-driven clock, whose duration is the length of the timeline. On each tick the elapsed time is computed from the controller's value and passed to `timeline.seek(t)`. Every active animation computes its value for that exact instant and writes it into the animated slot of its attribute. Then the widget rebuilds, and a new painter draws the frame.

This makes the engine seek-based rather than delta-based: a frame is a pure function of `t`. Pause stops the controller, seek moves it, speed changes its duration and reverse runs it backwards, but none of them needs special code in the animations themselves. The DevTools inspector drives the same clock, which is why seeking from DevTools does not create a second timeline.

## 6. Painting {#painting}

`AnimatedSvgPainter` is a `CustomPainter`. Each `paint()` call refreshes values that depend on the viewport, prepares its caches, builds the cascade resolver, applies the viewBox and `preserveAspectRatio` matrix, and walks the tree. For every node the order is fixed:

```flow
display and visibility
save the canvas, then apply the transform
nested viewports
clip path
mask layer
filter passes
the node's own content
its children, then restore
```

Layers are expensive, so the painter opens one with `saveLayer` only when a group needs it: opacity below 1, `isolation`, a blend mode, or a filter. The opacity of a single shape is folded into the alpha of its paint instead, which costs nothing extra. Clip paths are combined into one anti-aliased `clipPath` call.

The painter caches what is costly to rebuild: up to 128 gradient shaders, 64 pattern images and 512 laid-out text paragraphs. The caches are reused while time stands still and cleared when it moves, because an animated gradient or text run may differ in the next frame.

## 7. Side inputs: images, fonts and scripts {#side-inputs}

Three things arrive asynchronously and trigger a repaint when they are ready. Images referenced by `<image>` and `feImage` load from assets, the network, data URIs or files. Fonts declared with `@font-face` are decoded by the [woff2](page:docs#woff2) package and registered with Flutter's `FontLoader`. And scripts run in a QuickJS runtime, which writes attributes into the same DOM the painter reads; [SVGator and JavaScript](guide:svgator-and-javascript) explains that bridge.

Filters that need per-pixel math on an image, such as lighting and displacement, are computed once from the raw pixels after the image is decoded, not on every frame.

## 8. Debugging hooks {#debugging}

In debug builds every renderer registers itself with a small registry that holds weak references, and the package exposes service extensions under `ext.full_svg_flutter`. The FullSVG DevTools extension uses them to list renderers, browse the DOM, control the clock and highlight nodes. The registration sits inside an `assert`, so release builds compile it out. [The DevTools inspector guide](guide:devtools-inspector) shows it in use.

## What it costs {#performance}

The repository contains one recorded stress test: a scene with 3,074 elements and 1,667 simultaneous animations, played for 60 seconds on macOS in release mode next to Chrome playing the same file. The engine averaged 36.2 frames per second against Chrome's 30.1, with a 99th-percentile frame time of 38.5 ms against 50.1 ms, though its single slowest frame took longer, 107 ms against 58 ms. The run was recorded in April 2026 with version 1.0.2 on an unrecorded machine, so treat it as an indication rather than a benchmark of the current release.

Ordinary assets such as icons, illustrations and loaders are orders of magnitude lighter than that scene. The practical rules are simple: let static files take the static path, keep animated per-pixel filters such as turbulence to small areas, and test on the slowest device you support.

## Where to read the code {#source}

| Stage | Files under `lib/` |
|---|---|
| Routing | `svg.dart`, `src/animation/animation_detector.dart` |
| Parsing | `src/animation/svg_parser.dart`, `src/animation/svg_dom.dart` |
| Cascade | `src/animation/css_cascade.dart`, `src/animation/css_selectors.dart` |
| CSS to SMIL | `src/animation/css_to_smil_converter.dart` |
| Timeline | `src/animation/smil/smil_timeline.dart` |
| Clock | `src/animation/animated_svg_picture_lifecycle.dart` |
| Painting | `src/animation/animated_svg_painter.dart`, `src/animation/animated_svg_painter_tree.dart` |
| Filters | `src/animation/svg_filters_registry_pipeline.dart` |
| JavaScript | `src/animation/svg_js_bridge.dart` |

The source is on [GitHub](https://github.com/denisnadey/flutter_full_svg_support), under the MIT license.

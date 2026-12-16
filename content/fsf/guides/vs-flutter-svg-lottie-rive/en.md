---
title: "full_svg_flutter vs flutter_svg, Lottie, Rive and WebView"
nav: Compare approaches
description: "How to choose between full_svg_flutter, flutter_svg, Lottie, Rive and a WebView for vector graphics and animation in Flutter, with the trade-offs of each."
---

Flutter has several good answers to "how do I show this vector animation?", and they are good at different things. This page compares them honestly, so you can pick the one that fits the asset you have rather than the one you heard of first.

## The short answer {#short-answer}

| You have | Use |
|---|---|
| Static SVG icons and illustrations | flutter_svg, or `SvgPicture` from full_svg_flutter for richer filters, masks and text |
| SVG files that animate with SMIL, CSS or a script | full_svg_flutter |
| SVGator exports | full_svg_flutter, in either export mode |
| Animations made in After Effects | Lottie |
| Interactive characters with state machines, made in Rive | Rive |
| HTML content, or SVG that needs the full browser DOM | A WebView |

## flutter_svg {#flutter-svg}

The most widely used SVG package in the ecosystem, and a very good one for static artwork. It compiles SVG into vector_graphics drawing commands and can precompile assets at build time. It does not play SMIL or CSS animation, and its support for filters and text is partial, which is fine for icons and limiting for illustrations.

## Lottie {#lottie}

Lottie plays Bodymovin JSON exported from After Effects, so it is the natural choice when motion designers work in After Effects. It is not an SVG format: using an existing SVG means converting it, and the converted file becomes a second source of truth that has to be kept in sync with the original.

## Rive {#rive}

Rive has its own editor, file format and runtime, with state machines and interactivity that SVG does not try to offer. It shines when an animation is designed for Rive from the start. Like Lottie, it means converting an existing SVG rather than playing it.

## WebView {#webview}

A WebView renders SVG with a real browser engine, so fidelity is perfect. The cost is everything around it: a platform view, extra memory, slower startup, limited composition with Flutter widgets, no Flutter-level playback control, and a separate rendering system to test and secure. It is the right tool for HTML, and a heavy one for a loader.

## GIF, WebP and video {#raster}

Rasterizing an animation always works, but the result does not scale with screen density, is usually much larger than the SVG, cannot be themed, and, apart from video, cannot be seeked or slowed down.

## full_svg_flutter {#full-svg-flutter}

full_svg_flutter is for the case where the asset already is an SVG and should stay one. It plays SMIL, CSS keyframes, path morphing, motion paths, filters, masks, rich text and SVGator's JavaScript player inside Flutter's own canvas, with a controller for play, pause, seek, speed and direction, and it keeps the flutter_svg API for static files.

It is not a browser. Scripts see an SVG DOM bridge rather than a full web platform, `<foreignObject>` content is not rendered, filter math runs in sRGB rather than linearRGB, and scripts do not run on the web. [Inside the engine](guide:how-it-works) shows where those edges come from.

## Can they live together? {#together}

Yes. A typical app might use Rive for one interactive mascot, Lottie for animations that come from After Effects, and full_svg_flutter for everything that arrives as SVG, static icons included. The only overlap to avoid is importing flutter_svg and full_svg_flutter in the same file, since both export `SvgPicture`.

---
title: "Inside the animation engine: SMIL timing, easing and path morphing"
nav: Animation engine
description: "How full_svg_flutter resolves SMIL begin times and syncbase chains, solves keySplines, paces values, stacks additive animations and morphs paths."
---

Every animated frame in full_svg_flutter comes from one question: given a time `t`, what is the value of each animated attribute? This page explains how the engine answers it, from begin times to easing curves, path morphing and motion along a path. It describes version 1.6.1.

## SMIL timing {#smil-timing}

An SMIL animation starts at its `begin` time and runs for its active duration. A `begin` can be an offset such as `2s`, a reference to another animation such as `intro.end+0.5s`, `fade.begin` or `loop.repeat(2)`, an event such as `click`, or `indefinite`, which waits for a script or an event.

References turn the animations of a document into a dependency graph. `SvgTimeline` resolves it before the first frame: it detects cycles, makes up to ten passes, and keeps the earliest time when several begins compete. A syncbase value such as `a.end+1s` resolves to the begin of `a` plus its duration times its repeat count, plus the offset.

Event begins work differently. An animation that waits for `click` starts out unresolved; when a tap hits its element, its begin becomes the current time plus the offset. Even with `autoPlay: false`, the clock keeps running for such animations so that they can react.

The active duration is `dur` multiplied by `repeatCount`, limited by `repeatDur` and by an `end` offset. When it ends, `fill="freeze"` holds the last value, including fractional repeats such as `repeatCount="2.5"`, while the default, `remove`, clears the animated slot so that the original value shows again.

```figure-timeline
Three animations on one timeline: #fade runs for two seconds and freezes, #slide starts half a second after #fade ends and repeats twice, and #pulse waits for a click. The vertical line is the clock that seeks all of them.
```

## Interpolation and calcMode {#calc-mode}

Between two values, `calcMode` decides how time maps to progress:

- `linear` gives every interval of `values` the same share of time, or the share set by `keyTimes`.
- `discrete` jumps from value to value without interpolating.
- `paced` computes `keyTimes` from the distances between values, so the change happens at a constant speed. The engine measures distance for numbers, lengths, colors, paths and transforms.
- `spline` eases each interval with a cubic Bézier curve from `keySplines`, like CSS `cubic-bezier()`.

```figure-calc-modes
The same values under four calcModes. The browser animates each dot with the calcMode its panel names, using the exact attributes shown, so you can watch linear change speed between intervals, paced stay constant, spline ease in and out, and discrete jump.
```

A spline is defined by `x(s)` and `y(s)`, but the animation knows `x`, which is time, and needs `y`. The engine first solves `x(s) = t` for `s` with Newton's method, at most eight iterations to a tolerance of one millionth, then evaluates `y(s)`. The idea, simplified:

```dart
double bezier(double s, double p1, double p2) =>
    3 * (1 - s) * (1 - s) * s * p1 + 3 * (1 - s) * s * s * p2 + s * s * s;

double slope(double s, double p1, double p2) =>
    3 * (1 - s) * (1 - s) * p1 + 6 * (1 - s) * s * (p2 - p1) + 3 * s * s * (1 - p2);

double ease(double t, double x1, double y1, double x2, double y2) {
  var s = t;
  for (var i = 0; i < 8; i++) {
    final error = bezier(s, x1, x2) - t;
    if (error.abs() < 1e-6) break;
    final d = slope(s, x1, x2);
    if (d.abs() < 1e-6) break;
    s -= error / d;
  }
  return bezier(s, y1, y2);
}
```

## What can be interpolated {#interpolators}

- **Numbers and lengths** keep their units. Since 1.5.1 a percentage stays a percentage through interpolation, additive composition and paced timing.
- **Colors** are interpolated per channel in 8-bit sRGB, alpha included.
- **Transform lists** are interpolated function by function when both lists have the same shape, and through matrix decomposition when they do not.
- **Lists of numbers** of different lengths cannot be interpolated, so they switch at the halfway point, as in browsers.
- **Paths** have their own rules, described below.

## Additive and cumulative animation {#composition}

Several animations may target the same attribute. The engine computes each one in three steps: the raw value for the current time, then `accumulate="sum"`, which adds the final value once per completed repeat, then `additive="sum"`, which adds the result onto the value underneath instead of replacing it. Animations on one attribute are applied in document order, SMIL first and CSS after it, so a replacing animation resets the stack and each summing one adds to it. `<animateMotion>` uses the same mechanism: it adds a translation and a rotation to the element's transform.

## Path morphing {#path-morphing}

Morphing animates the `d` attribute from one shape to another. Two paths can be interpolated when they have the same number of segments and the same command at each position, the same rule Chrome's path blender applies. The engine then converts both into absolute cubic Bézier segments, splitting arcs into pieces of at most 90 degrees, and interpolates every control point.

When the structure does not match, smooth interpolation is impossible, and the animation switches from one path to the other at the halfway point. The rule applies to the file, not to the engine, so the fix belongs in the asset: export both shapes from the same tool with the same number of points, or convert every segment to a cubic curve.

```figure-morph
Left: a triangle and a circle drawn with twelve cubic segments each; anchor i travels to anchor i. Middle: the result, interpolated by your browser under the same rule. Right: a triangle made of lines and a circle made of arcs do not match, so the shape swaps at the halfway point instead of morphing.
```

## Motion paths {#motion-paths}

`<animateMotion>` moves an element along a path given by its `path` attribute, an `<mpath>` reference, a list of `values`, or `from`, `to` and `by`. The engine measures the path with Flutter's `PathMetrics`, so positions are spaced by real arc length rather than by curve parameter, and reads the position and tangent at `length × progress`.

`rotate="auto"` turns the element to the tangent, `auto-reverse` adds 180 degrees, and a number fixes the angle. `keyPoints` and `keyTimes` together choose where along the path the element is at given moments, which lets an object slow down on a curve without changing the path. The result is written into the element's transform as a translation and a rotation.

## CSS keyframes become SMIL {#css-to-smil}

CSS animations do not get a second engine. `CssToSmilConverter` translates them into the SMIL model:

| CSS | In the SMIL model |
|---|---|
| A `@keyframes` rule | One animation per animated property, with `values` and `keyTimes` |
| `cubic-bezier()` and keywords such as `ease-in-out` | `keySplines`, per keyframe when keyframes set their own |
| `steps(n, start)` and `steps(n, end)` | Step timing |
| `animation-iteration-count` | `repeatCount`, `infinite` included |
| `animation-delay`, negative values too | `begin` |
| `animation-direction` | Playback direction per iteration |
| `animation-fill-mode` | `freeze`, `backwards`, `both` or `remove` |
| `animation-play-state: paused` | The animation stops updating |

Numbers, colors and transforms interpolate smoothly; other properties switch discretely. 3D transforms are composed as a full 4×4 matrix with `perspective` and the transform origin, then flattened to a 2D matrix for Flutter's canvas.

## Why every frame is reproducible {#determinism}

Because every value is a function of `t` and nothing accumulates between frames, the same time always produces the same picture. That is what makes the controller simple: seeking backwards, playing in reverse and changing speed are all just different ways of choosing `t`. It also keeps golden tests stable and lets the DevTools inspector pause any renderer on an exact frame.

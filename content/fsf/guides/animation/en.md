---
title: "Animated SVG in Flutter: SMIL, CSS keyframes and playback control"
nav: Animation and playback
description: "Play SMIL and CSS-animated SVG in Flutter with FSvgPicture, then pause, seek, change speed, reverse and switch views with AnimatedSvgController."
---

Flutter paints vector paths well, but an animated SVG is more than paths: it carries its own timeline. full_svg_flutter plays that timeline as written, whether the file uses SMIL elements, CSS `@keyframes` or a script. This guide covers playing animated files and controlling them from Dart.

## Play an animated file {#play}

Use the same widget as for static files. `FSvgPicture` finds the animation and starts it:

```dart
FSvgPicture.asset(
  'assets/animations/spinner.svg',
  width: 64,
  height: 64,
  autoPlay: true,
  playbackRate: 1.0,
  initialTime: Duration.zero,
)
```

| Argument | What it does |
|---|---|
| `autoPlay` | Starts the animation as soon as the file is ready; `true` by default |
| `playbackRate` | Speed multiplier: `0.5` is half speed, `2.0` is double speed |
| `initialTime` | Starts the timeline at a given position |
| `backgroundColor` | Paints a background behind the animated content |

## SMIL animation {#smil}

SMIL is the animation model built into SVG itself. Elements such as `<animate>` sit inside the shape they change, and their timing attributes describe when and how:

```xml
<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
  <circle cx="20" cy="60" r="10" fill="#1649ff">
    <animate id="out" attributeName="cx" values="20;100"
             dur="1s" fill="freeze" calcMode="spline"
             keyTimes="0;1" keySplines="0.4 0 0.2 1"/>
    <animate attributeName="r" values="10;18;10"
             dur="0.6s" begin="out.end+0.2s"/>
  </circle>
</svg>
```

full_svg_flutter implements `<animate>`, `<animateTransform>`, `<animateMotion>` with `<mpath>`, `<set>` and `<animateColor>`, together with the timing model around them: offset, syncbase and event begins, `dur`, `repeatCount`, `repeatDur`, `end` offsets, `fill="freeze"`, `keyTimes`, `keySplines`, `keyPoints`, every `calcMode`, and additive and cumulative animation. [Inside the animation engine](guide:animation-engine) explains how each piece is computed.

## CSS animation {#css-animation}

Many tools export CSS instead of SMIL. Rules in the document's `<style>` element run as well:

```xml
<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
  <style>
    .spin { transform-origin: 60px 60px;
            animation: spin calc(var(--speed, 1) * 2s) linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); }
                      to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .spin { animation: none; } }
  </style>
  <rect class="spin" x="35" y="35" width="50" height="50" rx="8" fill="#c7f064"/>
</svg>
```

Supported: `@keyframes` with per-keyframe timing functions and `steps()`, every `animation-*` property including `animation-direction`, `animation-fill-mode` and `animation-play-state`, 2D transforms and 3D transforms flattened to a 2D matrix, `var()` and `calc()` inside animation values, and rules inside `@media`. The engine converts all of it into the same animation model as SMIL, so CSS and SMIL in one file share one clock. Since version 1.6.0 `prefers-reduced-motion` follows the platform setting, such as Reduce Motion on iOS or Remove animations on Android, so files that respect it, like DiceBear avatars, stay still for people who asked for less motion.

## Playback control {#playback-control}

For buttons, sliders or scrubbing, use `AnimatedSvgPicture` with an `AnimatedSvgController`. The controller is a `ChangeNotifier`, so dispose of it with its `State`:

```dart
class LoaderDemo extends StatefulWidget {
  const LoaderDemo({super.key});

  @override
  State<LoaderDemo> createState() => _LoaderDemoState();
}

class _LoaderDemoState extends State<LoaderDemo> {
  final controller = AnimatedSvgController();

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedSvgPicture.asset(
      'assets/animations/loader.svg',
      controller: controller,
      autoPlay: false,
    );
  }
}
```

| Call | Effect |
|---|---|
| `pause()`, `resume()`, `togglePlayPause()` | Stops and restarts the clock |
| `seek(Duration)` | Jumps to a position on the timeline |
| `restart()` | Seeks to zero and resumes |
| `setPlaybackRate(double)` | Changes the speed, for example `0.25` for slow motion |
| `reverse()`, `forward()`, `toggleDirection()` | Changes the direction of time |
| `switchToView(String?)` | Shows an SVG `<view>`; `null` returns to the root viewBox |

The controller exposes its state as `isPaused`, `playbackRate`, `isReversed`, `availableViews` and `currentTimeMs`, and it notifies listeners when that state changes, so a play button can rebuild itself:

```dart
controller.addListener(() => setState(() {}));
```

```figure-showreel
Try the same controller model here. The browser plays one SVG file, and every button moves one shared clock that the SMIL and CSS animations are seeked to, just as AnimatedSvgController drives the renderer. The line under the buttons shows the matching Dart call.
```

## SVG views {#views}

An SVG can define named viewports with `<view id="detail" viewBox="…">`. The controller lists them and switches between them, which is handy for one illustration with several framings:

```dart
print(controller.availableViews); // [intro, detail, outro]
controller.switchToView('detail');
controller.switchToView(null);    // back to the root viewBox
```

## Reduced motion {#reduced-motion}

CSS animations wrapped in `@media (prefers-reduced-motion: no-preference)` already follow the system setting. For SMIL files, check the setting yourself and start paused:

```dart
FSvgPicture.asset(
  'assets/animations/hero.svg',
  autoPlay: !MediaQuery.disableAnimationsOf(context),
)
```

## Interaction and links {#interaction}

Animated SVGs can react to the user. Hit-testing follows the real geometry of shapes, strokes, text and `<use>` instances and respects `pointer-events`; CSS `:hover` and `:active` apply to elements that have an `id`; and SMIL can begin an animation on an event, as in `begin="click"`. Links inside the document reach your code through `onLinkTap`:

```dart
AnimatedSvgPicture.asset(
  'assets/map.svg',
  onLinkTap: (link) => debugPrint('Tapped ${link.href}'),
)
```

## When an animation looks wrong {#debugging}

Open the same file in a browser first and compare. If they differ, the [FullSVG DevTools inspector](guide:devtools-inspector) shows the live DOM, the animated attribute values and the timeline of the renderer that is on screen, and lets you pause and seek it. If the difference is in the engine, [open an issue](https://github.com/denisnadey/flutter_full_svg_support/issues) with the SVG attached.

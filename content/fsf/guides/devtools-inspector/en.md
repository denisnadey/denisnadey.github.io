---
title: "FullSVG inspector: debug animated SVG in Flutter DevTools"
nav: DevTools inspector
description: "Inspect live SVG renderers in Flutter DevTools with the FullSVG extension: the DOM tree, animated attribute values, playback control, highlighting and stats."
---

When an animated SVG looks right in a browser but wrong in your app, you need to see what the renderer actually did. Since version 1.5.0, full_svg_flutter ships an official Flutter DevTools extension, FullSVG, that connects to a running debug app and inspects the real renderers on screen: the same document, timeline and painter that draw your frames.

```figure-devtools
A schematic of the FullSVG inspector: live renderers on the left, the lazily loaded DOM in the middle, the selected node's raw and animated attributes on the right, and playback controls along the bottom.
```

## Open it {#open}

1. Run your app in debug mode.
2. Open Flutter DevTools from your IDE or from the `flutter run` output.
3. Enable DevTools extensions when asked.
4. Select the full_svg_flutter extension; its panel is titled FullSVG.

There is nothing to configure. At least one `FSvgPicture`, `SvgPicture` or `AnimatedSvgPicture` has to be mounted so that the package registers its service extensions. The inspector reconnects after a hot restart.

## Instances {#instances}

The left pane lists every live renderer separately, even when the same asset is mounted twice, with its source, its animation state and the number of DOM nodes. Instance ids such as `svg-1` live as long as the renderer and never come from `hashCode`. The registry holds weak references and also unregisters renderers when they are disposed, so DevTools never keeps a closed route alive.

## The DOM {#dom}

The middle pane shows the live SVG DOM. Child nodes load only when you expand a row, so a large document stays responsive. Selecting a node shows its tag, id, classes, raw and resolved attribute values, which attributes are animated right now, and the SMIL and CSS animations that target it. Long values such as path data stay selectable.

## Playback {#playback}

For an animated renderer, the toolbar drives the renderer's own clock: play, pause, restart, seek to any time, and rates from 0.25× to 2×. The inspector does not create a second timeline. If the picture was mounted with `autoPlay: false`, its ticker starts only when you press play in DevTools.

## Highlighting {#highlight}

Selecting a node outlines it in the running app, using its real render geometry and without touching its attributes. The outline is a debug paint pass, so it can appear in a screenshot taken while it is active.

## Statistics {#stats}

The stats section reports values that are exact and cheap to read: DOM nodes, animations, active animations, filter primitives, masks, gradients, clip paths, whether the document has JavaScript, the current time and the duration. It deliberately reports no parse or paint timings, because the renderer does not measure them.

## Limits and release builds {#limits}

- Service extensions need the main isolate running, not paused at a breakpoint.
- The inspector reports whether a document has JavaScript, but never evaluates code through DevTools.
- Computed CSS with cascade provenance, picking individual `<use>` instances and frame timings are not exposed yet.
- Registration sits inside an `assert`, so release and profile builds compile it out: they do not register renderers or collect inspector data.

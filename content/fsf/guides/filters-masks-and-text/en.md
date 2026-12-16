---
title: "SVG filters, masks and text in Flutter, inside full_svg_flutter"
nav: Filters, masks and text
description: "How full_svg_flutter renders SVG filter graphs, luminance masks, clip paths and text on a path, and which of that work runs on the GPU or in Dart."
---

Filters, masks and text are where simple SVG renderers usually stop. They need off-screen layers, per-pixel math and real typography. This page explains how full_svg_flutter handles each of them inside Flutter's canvas, as of version 1.6.1.

## Filters {#filters}

An SVG filter is a small graph. Each primitive reads one or two inputs, named by `in` and `in2`, and writes a named `result`. A missing `in` means the output of the previous primitive, and the first primitive reads `SourceGraphic`, the element itself.

The engine compiles that graph into an ordered list of paint passes, each of which is an image filter, a color filter, a blend mode or an offset. It then redraws the element once per pass, clipped to the filter region, which defaults to 10% beyond the element's bounding box on every side. A reference cycle produces a transparent result instead of an endless loop.

```figure-filter-graph
A drop shadow built from five primitives wired by their result names, and its output rendered live by your browser from the same markup. The blur radius and the offset are animated with SMIL.
```

## Where the pixels are computed {#gpu-and-cpu}

Most primitives map straight onto Flutter's own filters, which run on the GPU. A few need math that Flutter does not offer, and those run in Dart on raw RGBA bytes.

| Primitive | How it runs |
|---|---|
| `feGaussianBlur` | Flutter's `ImageFilter.blur`, with the deviation capped at 50 |
| `feMorphology` | Flutter's dilate and erode filters |
| `feColorMatrix`, linear `feComponentTransfer` | A `ColorFilter.matrix` |
| `feFlood`, `feOffset`, `feDropShadow` | Flood fills, offsets and blurred copies |
| `feBlend`, `feComposite` | Canvas blend modes, with `arithmetic` computed separately |
| `feTurbulence` | Perlin noise generated in Dart on every paint |
| `feDiffuseLighting`, `feSpecularLighting`, `feDisplacementMap`, `feConvolveMatrix` | Dart pixel math, computed once after the image is decoded |

Two consequences matter in practice. Turbulence is recomputed on every paint, so animating it across a large area is the most expensive thing an SVG can ask for. And filters work on sRGB values, while browsers default to linearRGB for `color-interpolation-filters`, so soft gradients produced by blurs and lighting can come out slightly different from Chrome.

```figure-filter-gallery
All seventeen filter primitives applied to the same small drawing. Your browser renders these tiles from SVG filter markup of the kind full_svg_flutter parses, so this is what each primitive is meant to do.
```

## Masks and clipping {#masks-and-clipping}

A clip path is pure geometry. The engine combines the shapes of a `<clipPath>` into one path and applies it with a single anti-aliased `clipPath` call; nested clip paths intersect. With `clipPathUnits="objectBoundingBox"`, the box is the element's geometry without its stroke, which is what browsers use too.

A mask is an image. The engine opens one layer for the content, paints the content, opens a second layer whose paint uses the `dstIn` blend mode, paints the mask into it, and restores both. For a luminance mask, the default, the second layer also carries a color matrix that turns brightness into alpha with the coefficients the SVG specification gives:

```dart
// The last row writes alpha from luminance: 0.2126 R + 0.7152 G + 0.0722 B.
const luminanceToAlpha = <double>[
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
];
```

An alpha mask, `mask-type="alpha"`, skips the matrix and uses the mask's alpha directly. Nested masks intersect.

```figure-mask
Luminance masking: where the mask is white the content stays, where it is black the content disappears, and gray lets part of it through. The bright spot in the mask is animated, so the visible window moves.
```

Group opacity follows the same thinking about layers. A group with an opacity below 1 needs its own layer, because its children have to be composited together before they are faded, but a single shape does not: its opacity is folded into the alpha of its paint, which is far cheaper.

## Text {#text}

Text is laid out with Flutter's `ParagraphBuilder`, so it uses the platform's font stack, OpenType features and variations, decorations and shadows. Each run is laid out once and cached. When a `<text>` or `<tspan>` gives per-character `x`, `y`, `dx`, `dy` or `rotate` lists, the engine switches to one small paragraph per glyph so that every character can be placed on its own.

On a `<textPath>`, each glyph is positioned by arc length along the path, starting at `startOffset`, and rotated to the tangent at its center. Right-to-left and mixed text go through the engine's own bidi handling, which understands `direction`, `unicode-bidi`, isolation and `<bdo>`.

```figure-text-path
Glyphs placed by arc length along a curve. Each character sits at its own distance along the path and turns with the tangent; animating startOffset slides the whole line along the curve.
```

Fonts declared with `@font-face` are decoded by the woff2 package, which turns WOFF and WOFF2 into the TTF or OTF data Flutter's `FontLoader` accepts. Fonts embedded as `data:` URLs work out of the box, and a `fontLoader` callback on `AnimatedSvgPicture` can supply the others. On the web, compressed WOFF and WOFF2 fonts are not decoded and the text falls back to the next family.

## Markers and context paint {#markers}

Markers draw arrowheads and dots at the vertices of a path, honoring `orient`, `markerUnits`, `refX` and `refY`. Since 1.6.0 they also understand the SVG 2 paint values `context-fill` and `context-stroke`: inside a marker they take the paint of the shape that uses the marker, so one arrowhead matches every line it ends.

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
<path d="M10 80H190" stroke="#1649ff" stroke-width="3" marker-end="url(#arrow)"/>
```

Inside the content of a `<use>` element, the same keywords take the paint of the `<use>` itself.

## Where results can differ from a browser {#differences}

- Filter math runs on sRGB values instead of linearRGB, so blurred and lit gradients can look slightly different.
- 3D CSS transforms are flattened to a 2D matrix, so there is no true perspective foreshortening.
- Mixed left-to-right and right-to-left text in one `<text>` element can break lines differently.
- `<foreignObject>` is parsed and takes up space, but its HTML content is not rendered.

If you find another difference, the fastest fix is an [issue with the SVG attached](https://github.com/denisnadey/flutter_full_svg_support/issues).

---
title: "Filtres, masques et texte SVG dans Flutter avec full_svg_flutter"
nav: Filtres, masques et texte
description: "Graphes de filtres SVG, masques de luminance, clip paths et texte sur un chemin : comment full_svg_flutter les rend, et ce qui tourne sur le GPU ou en Dart."
---

Les filtres, les masques et le texte, c’est généralement là que s’arrêtent les moteurs de rendu SVG simples. Ils exigent des calques hors écran, des calculs pixel par pixel et une vraie typographie. Cette page explique comment full_svg_flutter traite chacun d’eux dans le canvas de Flutter, dans sa version 1.6.1.

## Filtres {#filters}

Un filtre SVG est un petit graphe. Chaque primitive lit une ou deux entrées, désignées par `in` et `in2`, et écrit un `result` nommé. Un `in` absent désigne la sortie de la primitive précédente, et la première primitive lit `SourceGraphic`, c’est-à-dire l’élément lui-même.

Le moteur compile ce graphe en une liste ordonnée de passes de dessin, chacune étant un filtre d’image, un filtre de couleur, un mode de fusion ou un décalage. Il redessine ensuite l’élément une fois par passe, découpé à la région du filtre, qui dépasse par défaut de 10 % la boîte englobante de l’élément de chaque côté. Un cycle de références produit un résultat transparent plutôt qu’une boucle infinie.

```figure-filter-graph
Une ombre portée construite à partir de cinq primitives reliées par leurs noms de résultat, et sa sortie rendue en direct par votre navigateur à partir du même balisage. Le rayon du flou et le décalage sont animés en SMIL.
```

## Où les pixels sont calculés {#gpu-and-cpu}

La plupart des primitives correspondent directement aux filtres de Flutter, qui s’exécutent sur le GPU. Quelques-unes exigent des calculs que Flutter ne propose pas : celles-là s’exécutent en Dart, sur des octets RGBA bruts.

| Primitive | Exécution |
|---|---|
| `feGaussianBlur` | `ImageFilter.blur` de Flutter, avec un écart type plafonné à 50 |
| `feMorphology` | Les filtres de dilatation et d’érosion de Flutter |
| `feColorMatrix`, `feComponentTransfer` linéaire | Un `ColorFilter.matrix` |
| `feFlood`, `feOffset`, `feDropShadow` | Remplissages unis, décalages et copies floutées |
| `feBlend`, `feComposite` | Modes de fusion du canvas, `arithmetic` étant calculé à part |
| `feTurbulence` | Bruit de Perlin généré en Dart à chaque dessin |
| `feDiffuseLighting`, `feSpecularLighting`, `feDisplacementMap`, `feConvolveMatrix` | Calculs de pixels en Dart, effectués une seule fois après le décodage de l’image |

Deux conséquences comptent en pratique. La turbulence est recalculée à chaque dessin : l’animer sur une grande surface est donc ce qu’un SVG peut demander de plus coûteux. Et les filtres travaillent sur des valeurs sRGB, alors que les navigateurs utilisent par défaut linearRGB pour `color-interpolation-filters` : les dégradés doux produits par les flous et les éclairages peuvent donc légèrement différer de Chrome.

```figure-filter-gallery
Les dix-sept primitives de filtre appliquées au même petit dessin. Votre navigateur rend ces vignettes à partir d’un balisage de filtres SVG du type de celui qu’analyse full_svg_flutter : voici donc ce que chaque primitive est censée produire.
```

## Masques et clipping {#masks-and-clipping}

Un clip path relève de la géométrie pure. Le moteur combine les formes d’un `<clipPath>` en un seul chemin et l’applique avec un unique appel `clipPath` avec anticrénelage ; les clip paths imbriqués s’intersectent. Avec `clipPathUnits="objectBoundingBox"`, la boîte correspond à la géométrie de l’élément sans son contour, comme dans les navigateurs.

Un masque est une image. Le moteur ouvre un calque pour le contenu, dessine ce contenu, ouvre un second calque dont la peinture utilise le mode de fusion `dstIn`, y dessine le masque, puis restaure les deux. Pour un masque de luminance, le cas par défaut, le second calque porte aussi une matrice de couleurs qui convertit la luminosité en alpha avec les coefficients donnés par la spécification SVG :

```dart
// The last row writes alpha from luminance: 0.2126 R + 0.7152 G + 0.0722 B.
const luminanceToAlpha = <double>[
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
];
```

Un masque alpha, `mask-type="alpha"`, se passe de la matrice et utilise directement l’alpha du masque. Les masques imbriqués s’intersectent.

```figure-mask
Masquage par luminance : là où le masque est blanc, le contenu reste ; là où il est noir, le contenu disparaît ; le gris en laisse passer une partie. La tache claire du masque est animée, si bien que la fenêtre visible se déplace.
```

L’opacité de groupe suit la même logique de calques. Un groupe dont l’opacité est inférieure à 1 a besoin de son propre calque, car ses enfants doivent être composés ensemble avant d’être estompés, mais pas une forme isolée : son opacité est intégrée à l’alpha de sa peinture, ce qui coûte bien moins cher.

## Texte {#text}

Le texte est mis en page avec le `ParagraphBuilder` de Flutter : il profite donc de la pile de polices de la plateforme, des fonctionnalités et variations OpenType, des décorations et des ombres. Chaque segment de texte est mis en page une fois puis mis en cache. Quand un `<text>` ou un `<tspan>` fournit des listes `x`, `y`, `dx`, `dy` ou `rotate` par caractère, le moteur passe à un petit paragraphe par glyphe, afin que chaque caractère puisse être placé individuellement.

Sur un `<textPath>`, chaque glyphe est positionné selon la longueur d’arc le long du chemin, à partir de `startOffset`, et orienté selon la tangente en son centre. Le texte de droite à gauche et le texte mixte passent par la gestion bidi propre au moteur, qui comprend `direction`, `unicode-bidi`, l’isolation et `<bdo>`.

```figure-text-path
Des glyphes placés selon la longueur d’arc le long d’une courbe. Chaque caractère se trouve à sa propre distance sur le chemin et pivote avec la tangente ; animer startOffset fait glisser toute la ligne le long de la courbe.
```

Les polices déclarées avec `@font-face` sont décodées par le package woff2, qui convertit le WOFF et le WOFF2 en données TTF ou OTF acceptées par le `FontLoader` de Flutter. Les polices embarquées sous forme d’URL `data:` fonctionnent d’emblée, et un callback `fontLoader` sur `AnimatedSvgPicture` peut fournir les autres. Sur le Web, les polices WOFF et WOFF2 compressées ne sont pas décodées, et le texte se rabat sur la famille suivante.

## Marqueurs et peinture de contexte {#markers}

Les marqueurs dessinent des pointes de flèche et des points aux sommets d’un chemin, en respectant `orient`, `markerUnits`, `refX` et `refY`. Depuis la 1.6.0, ils comprennent aussi les valeurs de peinture SVG 2 `context-fill` et `context-stroke` : dans un marqueur, elles reprennent la peinture de la forme qui utilise ce marqueur, si bien qu’une même pointe de flèche s’accorde avec chaque ligne qu’elle termine.

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
<path d="M10 80H190" stroke="#1649ff" stroke-width="3" marker-end="url(#arrow)"/>
```

Dans le contenu d’un élément `<use>`, les mêmes mots-clés reprennent la peinture du `<use>` lui-même.

## Où le résultat peut différer d’un navigateur {#differences}

- Les calculs de filtres portent sur des valeurs sRGB et non linearRGB : les dégradés flous ou éclairés peuvent donc paraître légèrement différents.
- Les transformations CSS 3D sont aplaties en matrice 2D : il n’y a donc pas de véritable raccourci de perspective.
- Un texte mêlant les sens de gauche à droite et de droite à gauche dans un même élément `<text>` peut être coupé en lignes différemment.
- `<foreignObject>` est analysé et occupe de la place, mais son contenu HTML n’est pas rendu.

Si vous trouvez une autre différence, le plus rapide pour la corriger est d’ouvrir une [issue avec le SVG en pièce jointe](https://github.com/denisnadey/flutter_full_svg_support/issues).

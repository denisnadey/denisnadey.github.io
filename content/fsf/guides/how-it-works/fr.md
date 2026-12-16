---
title: "Comment fonctionne full_svg_flutter : un moteur SVG dans Flutter"
nav: Comment ça marche
description: "Des octets aux pixels : comment full_svg_flutter analyse le SVG en DOM, compile SMIL et CSS en une seule timeline et dessine chaque frame sur le canvas Flutter."
---

full_svg_flutter n’est ni un convertisseur ni une surcouche autour d’un navigateur. C’est un moteur de rendu écrit en Dart, environ 70 000 lignes réparties dans 209 fichiers sous `lib/`, vérifiées par 288 fichiers de test, qui fait pour le SVG à peu près ce que fait le module SVG d’un navigateur : analyser, appliquer les styles, animer et dessiner. Cette page suit un fichier à travers ce pipeline. Tout ce qui suit décrit la version 1.6.1.

## Le pipeline en un coup d’œil {#pipeline}

Le travail se divise en deux moitiés. Tout ce qui ne dépend que du document a lieu une seule fois, au chargement du fichier. Tout ce qui dépend du temps a lieu à chaque frame.

```figure-pipeline
La moitié exécutée une seule fois transforme les octets en DOM, en liste d’animations et en timeline résolue. La moitié exécutée à chaque frame est une boucle : l’horloge produit un instant, la timeline le traduit en valeurs d’attributs, et le painter les dessine sur le canvas de Flutter. Les scripts sont une entrée annexe qui écrit des attributs dans ce même DOM.
```

## 1. Choisir un moteur de rendu {#routing}

`FSvgPicture` charge le texte depuis l’asset bundle, le réseau, un fichier ou la mémoire, puis le transmet à `AnimationDetector`. Le détecteur est volontairement peu coûteux : quelques expressions régulières appliquées au texte brut, qui cherchent `<animate`, `<animateTransform`, `<animateMotion`, `<set`, `<animateColor`, `@keyframes` et les propriétés `animation` ou `transition`. Un faux positif ne coûte presque rien, car la branche animée ne trouve alors tout simplement aucune animation à exécuter.

Si rien ne correspond, le fichier part vers `SvgPicture`, le widget compatible avec flutter_svg. Depuis la version 1.2.0, ce widget n’utilise plus vector_graphics : il fait son rendu avec ce même moteur, lecture désactivée, dans un `RepaintBoundary`, si bien qu’il est dessiné une fois puis réutilisé. Voilà pourquoi une icône statique bénéficie exactement de la même prise en charge des filtres, des masques et du texte qu’une scène animée.

## 2. De l’analyse au DOM vivant {#dom}

Le texte est analysé avec `package:xml`, puis `SvgParser` transforme l’arbre XML en `SvgDocument` : un arbre d’objets `SvgNode` dotés d’une balise, d’un id, de classes, d’un parent et d’enfants, ainsi que du texte d’accessibilité issu de `<title>` et `<desc>`.

Le plus intéressant, c’est la façon dont les attributs sont stockés. Chacun est un `AnimatableSvgAttribute` à deux emplacements : la valeur de base issue du fichier et une valeur animée facultative. Lire un attribut renvoie la valeur animée s’il y en a une. L’animation ne réécrit donc jamais le document source. Elle remplit l’emplacement animé, et vider cet emplacement, ce que fait `fill="remove"`, restaure instantanément la valeur d’origine.

Les couleurs et les nombres sont analysés au chargement du fichier. La géométrie, comme `d`, `points` et `transform`, reste une chaîne jusqu’au moment du dessin, car l’animation risque de toute façon de la remplacer à chaque frame.

Les blocs `<style>` passent par un petit parseur CSS écrit à la main. Il retire les commentaires, apparie les accolades, découpe les déclarations et évalue les blocs `@media` une seule fois, à l’analyse. Les types de média comme `screen` correspondent, tout comme `prefers-reduced-motion`, qui lit les réglages d’accessibilité de la plateforme. Les autres règles @ sont ignorées.

## 3. Les styles : la cascade {#cascade}

La cascade décide quelle déclaration l’emporte quand plusieurs sources définissent la même propriété. `CssCascadeResolver` les classe comme le fait un navigateur :

| Source | Exemple | Rang |
|---|---|---|
| Attribut de présentation | `fill="red"` | Le plus bas, spécificité nulle |
| Règle de feuille de style | `.icon { fill: blue }` | Selon la spécificité, puis l’ordre dans la source |
| Style inline | `style="fill: green"` | Au-dessus de toute règle de feuille de style |
| Déclaration importante | `fill: black !important` | Au-dessus de tout le reste |

Les correspondances de sélecteurs sont mises en cache pour chaque combinaison de balise, d’id, de classes et de pseudo-état : une icône répétée ne relance donc pas la mise en correspondance des sélecteurs. L’héritage suit les règles du SVG : `fill`, `stroke` et les propriétés de police sont héritées, contrairement à `opacity`, `filter`, `mask`, `clip-path` et `overflow`.

Les propriétés personnalisées sont résolues via les ancêtres, les règles de feuille de style et le contexte d’un élément `<use>`, avec des valeurs de repli imbriquées. `calc()` respecte réellement la priorité des opérateurs, prend en charge `min()`, `max()` et `clamp()`, et comprend toutes les unités courantes, de `px` et `em` à `vw` et `vmin`.

## 4. Un seul modèle d’animation pour SMIL et CSS {#animation-model}

`SmilParser` lit les éléments SMIL. `CssToSmilConverter` traduit les animations CSS sous la même forme : chaque propriété animée par une règle `@keyframes` devient une `SmilAnimation`, et les fonctions de timing, les délais, les nombres d’itérations, les directions et les modes de remplissage sont transposés en équivalents SMIL. Les deux listes sont fusionnées, si bien que le reste du moteur ne voit qu’un seul type d’animation.

`SvgTimeline` détermine ensuite quand tout commence. Il suit les références syncbase comme `a.end+1s` à travers un graphe de dépendances, détecte les cycles, enregistre les animations déclenchées par des événements et calcule la durée totale de la timeline. [Au cœur du moteur d’animation](guide:animation-engine) détaille ces règles.

## 5. Une seule horloge, à chaque frame {#clock}

Une image animée possède un unique `AnimationController`, l’horloge de Flutter cadencée par la vsync, dont la durée est celle de la timeline. À chaque tick, le temps écoulé est calculé à partir de la valeur du contrôleur et transmis à `timeline.seek(t)`. Chaque animation active calcule sa valeur pour cet instant précis et l’écrit dans l’emplacement animé de son attribut. Puis le widget se reconstruit, et un nouveau painter dessine la frame.

Le moteur fonctionne donc par positionnement (seek) et non par incréments (delta) : une frame est une fonction pure de `t`. La pause arrête le contrôleur, le seek le déplace, la vitesse change sa durée et le sens inverse le fait tourner à rebours, sans qu’aucune de ces opérations n’exige de code particulier dans les animations elles-mêmes. L’inspecteur DevTools pilote la même horloge : c’est pourquoi un seek depuis DevTools ne crée pas de seconde timeline.

## 6. Le dessin {#painting}

`AnimatedSvgPainter` est un `CustomPainter`. Chaque appel à `paint()` rafraîchit les valeurs qui dépendent du viewport, prépare ses caches, construit le résolveur de cascade, applique la matrice de la viewBox et de `preserveAspectRatio`, puis parcourt l’arbre. Pour chaque nœud, l’ordre est fixe :

```flow
display et visibility
sauvegarde du canvas, puis application de la transformation
viewports imbriqués
clip path
calque de masque
passes de filtre
contenu propre du nœud
ses enfants, puis restauration
```

Les calques coûtent cher : le painter n’en ouvre un avec `saveLayer` que lorsqu’un groupe en a besoin, à cause d’une opacité inférieure à 1, d’`isolation`, d’un mode de fusion ou d’un filtre. L’opacité d’une forme isolée est plutôt intégrée à l’alpha de sa peinture, ce qui ne coûte rien de plus. Les clip paths sont combinés en un seul appel `clipPath` avec anticrénelage.

Le painter met en cache ce qui coûte cher à reconstruire : jusqu’à 128 shaders de dégradé, 64 images de motif et 512 paragraphes de texte mis en page. Ces caches sont réutilisés tant que le temps est figé et vidés dès qu’il change, car un dégradé animé ou un segment de texte peut différer à la frame suivante.

## 7. Entrées annexes : images, polices et scripts {#side-inputs}

Trois éléments arrivent de façon asynchrone et déclenchent un nouveau dessin quand ils sont prêts. Les images référencées par `<image>` et `feImage` se chargent depuis les assets, le réseau, des data URI ou des fichiers. Les polices déclarées avec `@font-face` sont décodées par le package [woff2](page:docs#woff2) et enregistrées auprès du `FontLoader` de Flutter. Quant aux scripts, ils s’exécutent dans un runtime QuickJS qui écrit des attributs dans le DOM même que lit le painter ; [SVGator et JavaScript](guide:svgator-and-javascript) explique ce pont.

Les filtres qui exigent des calculs pixel par pixel sur une image, comme l’éclairage et le déplacement, sont calculés une seule fois à partir des pixels bruts après le décodage de l’image, et non à chaque frame.

## 8. Points d’accroche pour le débogage {#debugging}

Dans les builds debug, chaque instance de rendu s’inscrit auprès d’un petit registre qui conserve des références faibles, et le package expose des extensions de service sous `ext.full_svg_flutter`. L’extension DevTools FullSVG s’en sert pour lister les instances de rendu, parcourir le DOM, piloter l’horloge et mettre des nœuds en surbrillance. L’enregistrement se trouve dans un `assert`, si bien que les builds release l’éliminent à la compilation. [Le guide de l’inspecteur DevTools](guide:devtools-inspector) le montre en action.

## Ce que ça coûte {#performance}

Le dépôt contient un seul test de stress enregistré : une scène de 3 074 éléments et 1 667 animations simultanées, jouée pendant 60 secondes sur macOS en mode release, en parallèle de Chrome qui jouait le même fichier. Le moteur a tenu en moyenne 36,2 images par seconde contre 30,1 pour Chrome, avec un temps de frame au 99e centile de 38,5 ms contre 50,1 ms, même si sa frame la plus lente a pris plus de temps : 107 ms contre 58 ms. La mesure a été enregistrée en avril 2026 avec la version 1.0.2, sur une machine dont les caractéristiques n’ont pas été relevées : prenez-la comme une indication plutôt que comme un benchmark de la version actuelle.

Les assets ordinaires, comme les icônes, les illustrations et les indicateurs de chargement, sont plus légers que cette scène de plusieurs ordres de grandeur. Les règles pratiques sont simples : laissez les fichiers statiques passer par la voie statique, limitez à de petites zones les filtres animés calculés pixel par pixel, comme la turbulence, et testez sur l’appareil le plus lent que vous prenez en charge.

## Où lire le code {#source}

| Étape | Fichiers sous `lib/` |
|---|---|
| Aiguillage | `svg.dart`, `src/animation/animation_detector.dart` |
| Analyse | `src/animation/svg_parser.dart`, `src/animation/svg_dom.dart` |
| Cascade | `src/animation/css_cascade.dart`, `src/animation/css_selectors.dart` |
| CSS vers SMIL | `src/animation/css_to_smil_converter.dart` |
| Timeline | `src/animation/smil/smil_timeline.dart` |
| Horloge | `src/animation/animated_svg_picture_lifecycle.dart` |
| Dessin | `src/animation/animated_svg_painter.dart`, `src/animation/animated_svg_painter_tree.dart` |
| Filtres | `src/animation/svg_filters_registry_pipeline.dart` |
| JavaScript | `src/animation/svg_js_bridge.dart` |

Le code source est sur [GitHub](https://github.com/denisnadey/flutter_full_svg_support), sous licence MIT.

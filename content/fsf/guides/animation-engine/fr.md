---
title: "Au cœur du moteur d’animation : timing SMIL, easing et path morphing"
nav: Moteur d’animation
description: "Déclenchements SMIL et chaînes syncbase, keySplines, mode paced, animations additives et path morphing : comment full_svg_flutter calcule chaque valeur animée."
---

Chaque frame animée de full_svg_flutter répond à une seule question : à l’instant `t`, quelle est la valeur de chaque attribut animé ? Cette page explique comment le moteur y répond, des instants de début aux courbes d’easing, en passant par le path morphing et le déplacement le long d’un chemin. Elle décrit la version 1.6.1.

## Le timing SMIL {#smil-timing}

Une animation SMIL démarre à son instant `begin` et s’exécute pendant sa durée active. Un `begin` peut être un décalage comme `2s`, une référence à une autre animation comme `intro.end+0.5s`, `fade.begin` ou `loop.repeat(2)`, un événement comme `click`, ou `indefinite`, qui attend un script ou un événement.

Les références transforment les animations d’un document en graphe de dépendances. `SvgTimeline` le résout avant la première frame : il détecte les cycles, effectue jusqu’à dix passes et retient l’instant le plus précoce quand plusieurs instants de début sont en concurrence. Une valeur syncbase comme `a.end+1s` se résout en l’instant de début de `a`, plus sa durée multipliée par son nombre de répétitions, plus le décalage.

Les déclenchements sur événement fonctionnent autrement. Une animation qui attend `click` reste d’abord non résolue ; quand un appui atteint son élément, son début est fixé à l’instant courant plus le décalage. Même avec `autoPlay: false`, l’horloge continue de tourner pour ces animations, afin qu’elles puissent réagir.

La durée active vaut `dur` multiplié par `repeatCount`, dans la limite de `repeatDur` et d’un décalage `end`. À son terme, `fill="freeze"` fige la dernière valeur, y compris pour les répétitions fractionnaires comme `repeatCount="2.5"`, tandis que la valeur par défaut, `remove`, vide l’emplacement animé pour que la valeur d’origine réapparaisse.

```figure-timeline
Trois animations sur une même timeline : #fade dure deux secondes puis se fige, #slide démarre une demi-seconde après la fin de #fade et se répète deux fois, et #pulse attend un clic. La ligne verticale est l’horloge qui les positionne toutes.
```

## Interpolation et calcMode {#calc-mode}

Entre deux valeurs, `calcMode` détermine comment le temps se traduit en progression :

- `linear` accorde à chaque intervalle de `values` la même part du temps, ou la part fixée par `keyTimes`.
- `discrete` saute d’une valeur à l’autre sans interpoler.
- `paced` calcule les `keyTimes` à partir des distances entre les valeurs, si bien que le changement se fait à vitesse constante. Le moteur sait mesurer la distance entre des nombres, des longueurs, des couleurs, des chemins et des transformations.
- `spline` adoucit chaque intervalle avec une courbe de Bézier cubique tirée de `keySplines`, comme `cubic-bezier()` en CSS.

```figure-calc-modes
Les mêmes valeurs sous quatre calcMode. Le navigateur anime chaque point avec le calcMode indiqué sur son panneau, en utilisant exactement les attributs affichés : vous voyez ainsi linear changer de vitesse d’un intervalle à l’autre, paced rester constant, spline accélérer puis ralentir, et discrete sauter.
```

Une spline est définie par `x(s)` et `y(s)`, mais l’animation connaît `x`, c’est-à-dire le temps, et a besoin de `y`. Le moteur résout d’abord `x(s) = t` en `s` par la méthode de Newton, en huit itérations au plus et avec une tolérance d’un millionième, puis évalue `y(s)`. Le principe, simplifié :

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

## Ce qui peut être interpolé {#interpolators}

- **Les nombres et les longueurs** conservent leurs unités. Depuis la 1.5.1, un pourcentage reste un pourcentage pendant l’interpolation, la composition additive et le timing paced.
- **Les couleurs** sont interpolées canal par canal en sRGB 8 bits, alpha compris.
- **Les listes de transformations** sont interpolées fonction par fonction quand les deux listes ont la même structure, et par décomposition matricielle sinon.
- **Les listes de nombres** de longueurs différentes ne peuvent pas être interpolées : elles basculent donc à mi-parcours, comme dans les navigateurs.
- **Les chemins** obéissent à leurs propres règles, décrites plus bas.

## Animations additives et cumulatives {#composition}

Plusieurs animations peuvent cibler le même attribut. Le moteur calcule chacune en trois étapes : la valeur brute pour l’instant courant, puis `accumulate="sum"`, qui ajoute la valeur finale une fois par répétition achevée, puis `additive="sum"`, qui ajoute le résultat à la valeur sous-jacente au lieu de la remplacer. Les animations d’un même attribut s’appliquent dans l’ordre du document, SMIL d’abord, CSS ensuite : une animation de remplacement réinitialise la pile, et chaque animation additive s’y ajoute. `<animateMotion>` utilise le même mécanisme : il ajoute une translation et une rotation à la transformation de l’élément.

## Path morphing {#path-morphing}

Le morphing anime l’attribut `d` d’une forme à une autre. Deux chemins peuvent être interpolés s’ils ont le même nombre de segments et la même commande à chaque position, la règle qu’applique aussi l’interpolateur de chemins de Chrome. Le moteur convertit alors les deux en segments de Bézier cubiques absolus, en découpant les arcs en morceaux de 90 degrés au plus, et interpole chaque point de contrôle.

Quand les structures ne concordent pas, une interpolation fluide est impossible, et l’animation passe d’un chemin à l’autre à mi-parcours. Cette règle tient au fichier, pas au moteur, et la correction relève donc de l’asset : exportez les deux formes depuis le même outil avec le même nombre de points, ou convertissez chaque segment en courbe cubique.

```figure-morph
À gauche : un triangle et un cercle tracés chacun avec douze segments cubiques ; le point d’ancrage i rejoint le point d’ancrage i. Au centre : le résultat, interpolé par votre navigateur selon la même règle. À droite : un triangle fait de lignes et un cercle fait d’arcs ne concordent pas, si bien que la forme bascule à mi-parcours au lieu de se transformer.
```

## Motion paths {#motion-paths}

`<animateMotion>` déplace un élément le long d’un chemin défini par son attribut `path`, par une référence `<mpath>`, par une liste de `values`, ou par `from`, `to` et `by`. Le moteur mesure le chemin avec les `PathMetrics` de Flutter, si bien que les positions sont espacées selon la longueur d’arc réelle et non selon le paramètre de la courbe, puis lit la position et la tangente en `length × progress`.

`rotate="auto"` oriente l’élément selon la tangente, `auto-reverse` ajoute 180 degrés, et un nombre fixe l’angle. Ensemble, `keyPoints` et `keyTimes` déterminent où se trouve l’élément sur le chemin à des instants donnés, ce qui permet à un objet de ralentir dans une courbe sans modifier le chemin. Le résultat est écrit dans la transformation de l’élément sous forme de translation et de rotation.

## Les keyframes CSS deviennent du SMIL {#css-to-smil}

Les animations CSS n’ont pas droit à un second moteur. `CssToSmilConverter` les traduit dans le modèle SMIL :

| CSS | Dans le modèle SMIL |
|---|---|
| Une règle `@keyframes` | Une animation par propriété animée, avec `values` et `keyTimes` |
| `cubic-bezier()` et les mots-clés comme `ease-in-out` | `keySplines`, par keyframe quand les keyframes définissent les leurs |
| `steps(n, start)` et `steps(n, end)` | Timing par paliers |
| `animation-iteration-count` | `repeatCount`, `infinite` compris |
| `animation-delay`, valeurs négatives comprises | `begin` |
| `animation-direction` | Sens de lecture à chaque itération |
| `animation-fill-mode` | `freeze`, `backwards`, `both` ou `remove` |
| `animation-play-state: paused` | L’animation cesse de se mettre à jour |

Les nombres, les couleurs et les transformations s’interpolent de façon continue ; les autres propriétés changent de manière discrète. Les transformations 3D sont composées en une matrice 4×4 complète, avec `perspective` et l’origine de transformation, puis aplaties en matrice 2D pour le canvas de Flutter.

## Pourquoi chaque frame est reproductible {#determinism}

Comme chaque valeur est une fonction de `t` et que rien ne s’accumule d’une frame à l’autre, un même instant produit toujours la même image. C’est ce qui rend le contrôleur simple : revenir en arrière, lire à rebours ou changer de vitesse ne sont que différentes façons de choisir `t`. Cela garde aussi les golden tests stables et permet à l’inspecteur DevTools de mettre n’importe quelle instance de rendu en pause sur une frame précise.

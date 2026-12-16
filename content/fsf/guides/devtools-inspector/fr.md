---
title: "Inspecteur FullSVG : déboguer le SVG animé dans Flutter DevTools"
nav: Inspecteur DevTools
description: "Inspectez vos SVG en direct dans Flutter DevTools avec l’extension FullSVG : arbre DOM, attributs animés, contrôle de la lecture, surbrillance et statistiques."
---

Quand un SVG animé s’affiche bien dans un navigateur mais mal dans votre app, il faut pouvoir voir ce que le moteur de rendu a réellement fait. Depuis la version 1.5.0, full_svg_flutter embarque une extension Flutter DevTools officielle, FullSVG, qui se connecte à une app lancée en mode debug et inspecte les instances de rendu réelles à l’écran : le même document, la même timeline et le même painter que ceux qui dessinent vos frames.

```figure-devtools
Schéma de l’inspecteur FullSVG : les instances de rendu actives à gauche, le DOM chargé à la demande au centre, les attributs bruts et animés du nœud sélectionné à droite, et les commandes de lecture en bas.
```

## Ouvrir l’inspecteur {#open}

1. Lancez votre app en mode debug.
2. Ouvrez Flutter DevTools depuis votre IDE ou depuis la sortie de `flutter run`.
3. Activez les extensions DevTools quand on vous le demande.
4. Sélectionnez l’extension full_svg_flutter ; son panneau s’intitule FullSVG.

Il n’y a rien à configurer. Au moins un `FSvgPicture`, un `SvgPicture` ou un `AnimatedSvgPicture` doit être monté pour que le package enregistre ses extensions de service. L’inspecteur se reconnecte après un hot restart.

## Instances {#instances}

Le volet de gauche liste séparément chaque instance de rendu active, même lorsqu’un même asset est monté deux fois, avec sa source, l’état de son animation et son nombre de nœuds DOM. Les identifiants d’instance comme `svg-1` vivent aussi longtemps que l’instance de rendu et ne proviennent jamais de `hashCode`. Le registre conserve des références faibles et désinscrit en outre les instances de rendu lorsqu’elles sont libérées : DevTools ne maintient donc jamais en vie une route fermée.

## Le DOM {#dom}

Le volet central affiche le DOM SVG vivant. Les nœuds enfants ne se chargent que lorsque vous dépliez une ligne, si bien qu’un gros document reste réactif. Sélectionner un nœud affiche sa balise, son id, ses classes, les valeurs brutes et résolues de ses attributs, les attributs animés à cet instant, ainsi que les animations SMIL et CSS qui le ciblent. Les valeurs longues, comme les données de chemin, restent sélectionnables.

## Lecture {#playback}

Pour une instance de rendu animée, la barre d’outils pilote l’horloge propre au moteur de rendu : lecture, pause, relance, positionnement à n’importe quel instant et vitesses de 0,25× à 2×. L’inspecteur ne crée pas de seconde timeline. Si l’image a été montée avec `autoPlay: false`, son ticker ne démarre que lorsque vous appuyez sur lecture dans DevTools.

## Mise en surbrillance {#highlight}

Sélectionner un nœud l’entoure d’un contour dans l’app en cours d’exécution, d’après sa géométrie de rendu réelle et sans toucher à ses attributs. Ce contour est une passe de dessin de debug : il peut donc apparaître sur une capture d’écran prise pendant qu’il est actif.

## Statistiques {#stats}

La section des statistiques présente des valeurs exactes et peu coûteuses à lire : nœuds DOM, animations, animations actives, primitives de filtre, masques, dégradés, clip paths, présence de JavaScript dans le document, position de lecture et durée. Elle n’affiche volontairement aucun temps d’analyse ou de dessin, car le moteur de rendu ne les mesure pas.

## Limites et builds release {#limits}

- Les extensions de service exigent que l’isolate principal soit en cours d’exécution, et non en pause sur un point d’arrêt.
- L’inspecteur indique si un document contient du JavaScript, mais n’évalue jamais de code via DevTools.
- Le CSS calculé avec l’origine des valeurs dans la cascade, la sélection d’instances `<use>` individuelles et les temps par frame ne sont pas encore exposés.
- L’enregistrement se trouve dans un `assert`, si bien que les builds release et profile l’éliminent à la compilation : ils n’enregistrent aucune instance de rendu et ne collectent aucune donnée pour l’inspecteur.

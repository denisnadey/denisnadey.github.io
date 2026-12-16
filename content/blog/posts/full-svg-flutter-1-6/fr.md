---
title: "full_svg_flutter 1.6 : builds web, context-fill et animations CSS dans @media"
description: "full_svg_flutter 1.6 se compile pour le Web et Wasm, ajoute context-fill de SVG 2, joue les animations CSS placées dans @media et est prêt pour Flutter 3.50."
---

Depuis la 1.5.2, quatre versions de full_svg_flutter sont sorties, accompagnées de quickjs_engine 0.2.0 et de woff2 0.1.1. Deux d’entre elles ouvrent de nouveaux horizons : le package se compile désormais pour le Web, et la peinture de contexte de SVG 2 est arrivée. Les deux autres font en sorte qu’il continue de se compiler partout, y compris sur Flutter 3.50. Voici ce qui a changé.

## Flutter Web, avec et sans Wasm (1.5.4)

Les apps qui utilisent full_svg_flutter se compilent de nouveau pour le Web, avec `flutter build web` comme avec `flutter build web --wasm`. Depuis l’arrivée du pont JavaScript dans la 1.1.0, quickjs_engine, qui a besoin de `dart:ffi`, était importé sur toutes les plateformes : chaque build web échouait, et pub.dev ne listait pas le Web parmi les plateformes prises en charge.

Sur le Web, les éléments `<script>` des SVG sont désormais ignorés. Tout le reste s’affiche et s’anime comme avant : contenu statique, SMIL, animations CSS et filtres. Un export JavaScript de SVGator n’y affiche que son balisage statique : exportez donc en mode SMIL ou CSS si l’animation doit tourner sur le Web.

J’ai délibérément choisi de ne pas exécuter ces scripts dans le moteur JavaScript du navigateur. Le pont a besoin d’appels synchrones et remplace `window` et `document` : il devrait donc partager l’origine de la page hôte, et un script SVG, souvent chargé depuis le réseau, pourrait alors lire les cookies, le stockage et le DOM de l’app. Sur les plateformes natives, les scripts restent confinés dans le bac à sable de QuickJS. Le premier script ignoré affiche une ligne dans la console, et chaque script ignoré envoie un événement de trace à `onTrace`.

## context-fill et context-stroke (1.6.0)

SVG 2 permet à un marqueur de reprendre la peinture de la forme qui l’utilise. Un même marqueur en pointe de flèche peut désormais s’accorder avec chaque ligne qu’il termine :

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
```

Dans le contenu d’un `<use>`, les mêmes mots-clés reprennent la peinture de l’élément `<use>`. Les couleurs, `currentColor` compris, sont résolues sur l’élément de contexte, et en dehors des marqueurs et de `<use>`, les deux mots-clés valent `none`, comme dans les navigateurs. Avant la 1.6.0, ils s’affichaient en noir.

## Animations CSS dans @media (1.6.0)

Les règles placées dans des blocs `@media` étaient jusqu’ici ignorées : les avatars de DiceBear et d’autres générateurs qui enveloppent leurs animations dans `@media (prefers-reduced-motion: no-preference)` restaient donc immobiles. Désormais, les types de média et `prefers-reduced-motion` sont évalués, et `reduce` correspond quand la plateforme demande moins de mouvement : « Réduire les animations » sur iOS, « Supprimer les animations » sur Android.

La même version corrige plusieurs détails CSS :

- `var()` et `calc()` fonctionnent dans les valeurs d’`animation` : `animation: spin calc(var(--speed, 1) * 3.8s) infinite` n’est donc plus interprété comme une animation de zéro seconde.
- Les déclarations `animation-*` issues de différentes règles pour un même élément se combinent comme les autres propriétés CSS.
- `:has()` vérifie les descendants, les enfants et les éléments frères au lieu de correspondre à tous les éléments.
- Les commentaires et les règles @ de type instruction, comme `@import`, n’avalent plus la règle qui les suit.

## Prêt pour Flutter 3.50 (1.6.1)

Flutter 3.47 a rendu obsolète `package:flutter/material.dart` au profit de `package:material_ui`. Le package n’a jamais eu besoin que de `package:flutter/widgets.dart` : il n’importe donc plus que celui-ci, et il continuera de fonctionner quand Material quittera le framework, sans nouvelle dépendance ni changement des versions de Flutter prises en charge. Le dépôt lui-même est passé à Flutter 3.50.3, et l’app d’exemple tourne sur la version actuelle de Flutter sur toutes les plateformes, avec Swift Package Manager sur iOS et macOS et le Kotlin intégré sur Android. La CI teste le package sur Flutter 3.50.3 et 3.38.1.

## Builds Linux (1.5.3)

Chaque build Linux échouait avec « 'FLUTTER_PLUGIN_EXPORT' does not name a type », car l’en-tête du plugin quickjs_engine utilisait la macro sans la définir. quickjs_engine 0.1.7 la définit comme le fait le modèle de plugin de Flutter.

## quickjs_engine 0.2.0

Les chaînes que les scripts construisent par concaténation arrivent désormais jusqu’à Dart. QuickJS-NG conserve ces chaînes sous forme de cordes (ropes), avec un tag que le côté Dart ne connaissait pas, si bien qu’une valeur comme `'a' + 'b'.repeat(5000)` revenait sous la forme `null`.

Il y a un changement cassant pour le code qui appelle directement quickjs_engine : les nombres entiers arrivent désormais sous forme d’`int`. QuickJS-NG stocke les nombres issus de `JSON.parse` et des calculs arithmétiques en float64, même quand ils sont entiers : `JSON.parse('[1,2]')` renvoyait donc `[1.0, 2.0]`. Un cast comme `as double` doit devenir `as num`. full_svg_flutter lit les résultats des scripts sous forme de chaînes ou de `num`, le rendu SVG est donc inchangé.

## woff2 0.1.1

[woff2](page:docs#woff2) est désormais indiqué comme compatible Web sur pub.dev. Son décodage zlib se trouve derrière un import conditionnel : il ne fait donc plus passer le package, ni aucun package qui en dépend, pour incompatible avec le Web. Sur le Web, le WOFF1 non compressé se décode toujours, et les polices compressées échouent proprement, comme avant.

## Mise à jour

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Ou lancez `flutter pub upgrade full_svg_flutter`. Le package nécessite toujours Flutter 3.32 ou une version plus récente.

## La documentation sur ce site

full_svg_flutter a désormais sa propre section sur ce site, avec des guides et des analyses approfondies du fonctionnement du moteur : le pipeline des octets aux pixels, le modèle temporel de SMIL, le path morphing, le pipeline de filtres et le pont JavaScript, avec des illustrations SVG animées en direct. Commencez par la [présentation de full_svg_flutter](page:full-svg-flutter) ou passez directement à [son fonctionnement](guide:how-it-works).

## Merci

Merci à [@StillMisty](https://github.com/StillMisty) d’avoir diagnostiqué et corrigé le build Linux, à [@DaAppLab](https://github.com/DaAppLab) d’avoir confirmé le correctif, à [@rbozan](https://github.com/rbozan) d’avoir signalé le problème `@media` avec un SVG complet, et à [@Hedon-dev](https://github.com/Hedon-dev) pour les correctifs et les tests de quickjs_engine.

Changelog complet : [pub.dev/packages/full_svg_flutter/changelog](https://pub.dev/packages/full_svg_flutter/changelog)

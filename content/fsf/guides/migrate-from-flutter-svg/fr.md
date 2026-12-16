---
title: "Migrer de flutter_svg vers full_svg_flutter"
nav: Migrer depuis flutter_svg
description: "Passez une app Flutter de flutter_svg à full_svg_flutter : un import pour le SVG statique, FSvgPicture pour les fichiers animés, et ce qui change en interne."
---

flutter_svg est la solution standard pour afficher du SVG statique dans Flutter, et full_svg_flutter est conçu pour qu’on puisse le quitter en quelques minutes. Les appels statiques gardent leur code ; les fichiers animés passent à un seul nouveau widget. Ce guide détaille la migration et les quelques points à vérifier ensuite.

## Pourquoi migrer {#why}

Trois raisons motivent généralement la migration :

- **Le SVG animé.** flutter_svg affiche la première frame d’un fichier animé et ignore ses animations SMIL et CSS. full_svg_flutter les joue.
- **La fidélité du rendu.** Le même moteur dessine les fichiers statiques : icônes et illustrations profitent donc des 17 primitives de filtre, des masques de luminance et alpha, de `textPath` et du texte bidirectionnel.
- **Un seul package pour les deux.** SVG statique et SVG animé partagent une seule dépendance, une seule famille d’API et un seul cache.

## Étape 1 : remplacer la dépendance {#dependency}

```yaml
# Before
dependencies:
  flutter_svg: ^2.0.0

# After
dependencies:
  full_svg_flutter: ^1.6.1
```

Vous pouvez supprimer complètement flutter_svg : full_svg_flutter exporte son propre `SvgPicture`, avec la même API.

## Étape 2 : changer les imports {#imports}

```dart
// Before
import 'package:flutter_svg/flutter_svg.dart';

// After
import 'package:full_svg_flutter/full_svg_flutter.dart';
```

Pour le SVG statique, la migration s’arrête là. Les appels comme `SvgPicture.asset`, `SvgPicture.network`, `SvgPicture.string` et `SvgPicture.memory`, de même que `ColorMapper`, `SvgTheme` et les loaders, conservent leurs signatures.

## Étape 3 : passer les fichiers animés à FSvgPicture {#animated}

`SvgPicture` reste statique, par conception. Là où un fichier est animé, utilisez `FSvgPicture`, qui détecte l’animation et la joue :

```dart
// Static: SvgPicture keeps working
SvgPicture.asset('assets/icon.svg')

// Animated: FSvgPicture plays SMIL, CSS and scripts
FSvgPicture.asset('assets/spinner.svg')
FSvgPicture.asset('assets/hero.svg', autoPlay: true, playbackRate: 1.0)
```

Si vous ne savez pas quels fichiers sont animés, utilisez `FSvgPicture` partout : un fichier statique ne coûte rien de plus.

## Étape 4 : ajouter le contrôle de la lecture là où il le faut {#controller}

```dart
final controller = AnimatedSvgController();

AnimatedSvgPicture.asset(
  'assets/loader.svg',
  controller: controller,
  autoPlay: false,
);

controller.resume();
controller.seek(const Duration(seconds: 2));
controller.setPlaybackRate(0.5);
```

Libérez le contrôleur dans `State.dispose`. Le guide [Animation et lecture](guide:animation) détaille toute l’API du contrôleur.

## Compatibilité de l’API {#api}

| flutter_svg | full_svg_flutter | Statut |
|---|---|---|
| `SvgPicture.asset`, `.network`, `.string`, `.memory`, `.file` | `SvgPicture` avec les mêmes constructeurs | Mêmes signatures |
| `ColorMapper`, `SvgTheme` | `ColorMapper`, `SvgTheme` | Identique |
| `SvgAssetLoader`, `SvgNetworkLoader`, `SvgFileLoader`, `SvgStringLoader` | Les mêmes loaders | Identique |
| Sous-classes personnalisées de `BytesLoader` | Passées à `SvgPicture` comme avant | Compatible |
| `renderingStrategy` | Accepté | Conservé pour la compatibilité, sans effet |
| Pas d’animation | `FSvgPicture`, `AnimatedSvgPicture`, `AnimatedSvgController` | Nouveau |

## Ce qui change en interne {#under-the-hood}

flutter_svg compile le SVG en commandes de dessin vector_graphics. full_svg_flutter n’utilise pas du tout vector_graphics : `SvgPicture` analyse le document dans le DOM propre au moteur et le dessine une seule fois dans un `RepaintBoundary`. Il en découle deux effets pratiques.

D’abord, le rendu peut différer là où flutter_svg était approximatif, surtout pour les filtres, les masques et le texte : vos tests par captures d’écran ou vos golden tests peuvent donc nécessiter de nouvelles références. Ensuite, les fichiers précompilés avec `vector_graphics_compiler` n’ont pas d’équivalent ici ; gardez les fichiers `.svg` d’origine comme assets.

`svg.cache` reste disponible pour `SvgPicture` : un cache LRU des fichiers chargés, de 100 entrées par défaut.

## Questions fréquentes {#issues}

**Mon SVG statique n’a plus le même rendu après la migration.** Ouvrez le même fichier dans un navigateur. Si full_svg_flutter diffère du navigateur, c’est un bug qui mérite d’être [signalé avec le fichier en pièce jointe](https://github.com/denisnadey/flutter_full_svg_support/issues).

**Mon SVG animé ne bouge toujours pas.** Il est probablement rendu avec `SvgPicture`, qui est statique par conception. Utilisez `FSvgPicture` ou `AnimatedSvgPicture`.

**flutter_svg et full_svg_flutter peuvent-ils cohabiter dans une même app ?** Oui, mais les deux exportent `SvgPicture` : il vous faudrait donc un préfixe d’import. Migrer entièrement est plus simple.

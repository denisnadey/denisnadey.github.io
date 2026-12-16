---
title: "Bien démarrer avec full_svg_flutter : afficher du SVG dans Flutter"
nav: Premiers pas
description: "Installez full_svg_flutter, affichez du SVG statique et animé depuis un asset, le réseau, une chaîne ou des octets, puis réglez taille, thème et accessibilité."
---

full_svg_flutter affiche les fichiers SVG directement dans Flutter : des icônes statiques nettes comme des scènes entièrement animées, avec le même widget. Ce guide vous mène d’un `pubspec.yaml` vide à un SVG affiché à l’écran, intégré à votre thème et accessible. Il est écrit pour la version 1.6.1, qui nécessite Flutter 3.32 ou une version plus récente.

## Installation {#install}

Ajoutez le package en une seule commande :

```bash
flutter pub add full_svg_flutter
```

Ou déclarez-le vous-même dans `pubspec.yaml` :

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Le package dépend de quickjs_engine, le moteur JavaScript qui exécute les fichiers SVG contenant un `<script>`. C’est un plugin Flutter ordinaire : `flutter run` et `flutter build` compilent son pont natif en même temps que votre app, si bien qu’il n’y a ni CMake, ni NDK, ni aucune autre toolchain à installer à la main.

Déclarez comme assets les fichiers SVG que vous embarquez :

```yaml
flutter:
  assets:
    - assets/icons/
    - assets/animations/logo.svg
```

## Votre premier SVG {#first-svg}

Importez le package et affichez un fichier avec `FSvgPicture` :

```dart
import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/animations/logo.svg',
  width: 210,
  semanticsLabel: 'Animated logo',
)
```

`FSvgPicture` est le widget du quotidien. Il lit le document, cherche des marqueurs d’animation et choisit un moteur de rendu : le rendu statique pour les icônes et les illustrations, le runtime d’animation dès qu’il trouve du SMIL, une animation CSS ou un script. La même ligne de code fonctionne pour les deux types de fichiers, et les arguments d’animation sont tout simplement ignorés quand le fichier est statique.

```figure-routing
FSvgPicture cherche les marqueurs d’animation une seule fois, à l’analyse du document. Les fichiers statiques vont à SvgPicture, qui les dessine une fois et met le résultat en cache ; les fichiers animés vont à AnimatedSvgPicture, qui fait tourner une timeline.
```

## Quel widget choisir {#widgets}

| Situation | Widget | Pourquoi |
|---|---|---|
| Vous ne savez pas si le fichier est animé | `FSvgPicture` | Détecte l’animation et choisit le moteur de rendu |
| Icônes, logos et illustrations statiques | `SvgPicture` | L’API de flutter_svg, un seul dessin mis en cache |
| Lecture, pause, seek, vitesse, sens inverse ou vues | `AnimatedSvgPicture` | Accepte un `AnimatedSvgController` |
| Migration de code statique depuis flutter_svg | `SvgPicture` | En général, seul l’import change |
| Un export JS de SVGator ou un script inline | `FSvgPicture` | Exécute le script dans le moteur QuickJS embarqué |

## Charger depuis n’importe quelle source {#sources}

Chaque widget propose les cinq mêmes constructeurs :

```dart
FSvgPicture.asset('assets/hero.svg')
FSvgPicture.network('https://example.com/hero.svg')
FSvgPicture.string(rawSvg)
FSvgPicture.memory(bytes)
FSvgPicture.file(file)
```

Un SVG chargé depuis le réseau peut afficher un widget d’attente pendant le chargement et un widget de repli en cas d’échec ; il accepte aussi des en-têtes pour les requêtes authentifiées :

```dart
FSvgPicture.network(
  'https://example.com/hero.svg',
  headers: {'Authorization': 'Bearer $token'},
  placeholderBuilder: (context) => const CircularProgressIndicator(),
  errorBuilder: (context, error, stackTrace) => const Icon(Icons.broken_image),
)
```

`FSvgPicture.file` est destiné aux plateformes natives, car les navigateurs n’autorisent pas l’accès `file://`.

## Taille et mise en page {#layout}

Un widget SVG se dimensionne comme une image. Renseignez `width` et `height`, ou placez-le dans une boîte de taille stable, puis choisissez comment la viewBox s’inscrit dans cette boîte :

```dart
SizedBox.square(
  dimension: 48,
  child: FSvgPicture.asset(
    'assets/icons/profile.svg',
    fit: BoxFit.contain,
    alignment: Alignment.center,
  ),
)
```

`matchTextDirection` retourne l’image en miroir dans les mises en page de droite à gauche. `allowDrawingOutsideViewBox` et `clipBehavior` déterminent si le dessin peut déborder de la viewBox.

## Couleurs et thèmes {#colors}

Il existe trois façons de recolorer un SVG, de la plus radicale à la plus précise.

`colorFilter` teinte chaque pixel dessiné, ce qui convient aux icônes monochromes :

```dart
FSvgPicture.asset(
  'assets/icons/bell.svg',
  colorFilter: const ColorFilter.mode(Colors.red, BlendMode.srcIn),
)
```

`SvgTheme` fournit `currentColor`, si bien que les fichiers dessinés avec `fill="currentColor"` suivent votre thème :

```dart
FSvgPicture.asset(
  'assets/icons/check.svg',
  theme: const SvgTheme(currentColor: Colors.green),
)
```

`ColorMapper` remplace certaines couleurs précises de la source et laisse le reste de l’illustration intact :

```dart
class BrandColors extends ColorMapper {
  const BrandColors(this.primary);
  final Color primary;

  @override
  Color substitute(String? id, String elementName, String attributeName, Color color) {
    return color == const Color(0xFF0057FF) ? primary : color;
  }
}
```

## Accessibilité {#accessibility}

Donnez un `semanticsLabel` aux SVG porteurs de sens et masquez les SVG décoratifs aux lecteurs d’écran :

```dart
FSvgPicture.asset('assets/success.svg', semanticsLabel: 'Payment completed')
FSvgPicture.asset('assets/background-shape.svg', excludeFromSemantics: true)
```

Le moteur lit aussi les éléments `<title>` et `<desc>` du document et les expose à l’arbre sémantique de Flutter sous forme de libellé et d’indication.

## Plateformes {#platforms}

full_svg_flutter fonctionne sur Android, iOS, macOS, Windows, Linux et le Web, y compris avec `flutter build web --wasm`. Tout s’affiche et s’anime partout, à trois exceptions près sur le Web : les `<script>` SVG sont ignorés, les polices WOFF et WOFF2 compressées déclarées par `@font-face` ne sont pas décodées, et `file://` n’est pas disponible. Sur les autres plateformes, les scripts s’exécutent dans QuickJS ; le guide [SVGator et JavaScript](guide:svgator-and-javascript) explique comment.

## Bonnes pratiques de performance {#performance}

- Pour les fichiers fournis avec l’app, préférez les assets : le chargement est prévisible et ne dépend pas du réseau. `SvgPicture` conserve les fichiers chargés dans `svg.cache`, un cache LRU de 100 entrées par défaut, que vous pouvez agrandir ou réduire avec `svg.cache.maximumSize = 200;`.
- Les SVG statiques sont dessinés une seule fois et conservés dans un RepaintBoundary : ils ne sont redessinés que si leur mise en page change.
- Donnez aux grands SVG une taille stable avec `SizedBox` ou `AspectRatio`.
- Les longues chaînes de filtres et les centaines d’éléments animés coûtent du temps de frame sur les appareils d’entrée de gamme : testez sur l’appareil le plus lent que vous prenez en charge.

Ensuite, [animez vos SVG et pilotez leur lecture](guide:animation), ou découvrez [le fonctionnement interne du moteur](guide:how-it-works).

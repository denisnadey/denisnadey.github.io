---
title: "SVG animé dans Flutter : SMIL, keyframes CSS et contrôle de la lecture"
nav: Animation et lecture
description: "Jouez du SVG animé en SMIL ou en CSS dans Flutter avec FSvgPicture, puis gérez pause, seek, vitesse, sens et vues avec AnimatedSvgController."
---

Flutter dessine très bien les chemins vectoriels, mais un SVG animé est plus qu’une suite de chemins : il porte sa propre timeline. full_svg_flutter joue cette timeline telle qu’elle est écrite, que le fichier utilise des éléments SMIL, des `@keyframes` CSS ou un script. Ce guide explique comment lire des fichiers animés et les piloter depuis Dart.

## Lire un fichier animé {#play}

Utilisez le même widget que pour les fichiers statiques. `FSvgPicture` détecte l’animation et la démarre :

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

| Argument | Rôle |
|---|---|
| `autoPlay` | Démarre l’animation dès que le fichier est prêt ; `true` par défaut |
| `playbackRate` | Multiplicateur de vitesse : `0.5` pour la moitié de la vitesse, `2.0` pour le double |
| `initialTime` | Démarre la timeline à une position donnée |
| `backgroundColor` | Peint un fond derrière le contenu animé |

## Animation SMIL {#smil}

SMIL est le modèle d’animation intégré au SVG lui-même. Des éléments comme `<animate>` se placent à l’intérieur de la forme qu’ils modifient, et leurs attributs de timing décrivent quand et comment :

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

full_svg_flutter implémente `<animate>`, `<animateTransform>`, `<animateMotion>` avec `<mpath>`, `<set>` et `<animateColor>`, ainsi que le modèle temporel qui les entoure : déclenchements par décalage, par syncbase ou sur événement, `dur`, `repeatCount`, `repeatDur`, décalages `end`, `fill="freeze"`, `keyTimes`, `keySplines`, `keyPoints`, tous les `calcMode`, et les animations additives et cumulatives. [Au cœur du moteur d’animation](guide:animation-engine) explique comment chaque brique est calculée.

## Animation CSS {#css-animation}

Beaucoup d’outils exportent du CSS plutôt que du SMIL. Les règles de l’élément `<style>` du document s’exécutent elles aussi :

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

Sont pris en charge : `@keyframes` avec des fonctions de timing par keyframe et `steps()`, toutes les propriétés `animation-*`, dont `animation-direction`, `animation-fill-mode` et `animation-play-state`, les transformations 2D ainsi que les transformations 3D aplaties en matrice 2D, `var()` et `calc()` dans les valeurs d’animation, et les règles placées dans `@media`. Le moteur convertit le tout dans le même modèle d’animation que SMIL : au sein d’un même fichier, CSS et SMIL partagent donc une seule horloge. Depuis la version 1.6.0, `prefers-reduced-motion` suit le réglage de la plateforme, comme « Réduire les animations » sur iOS ou « Supprimer les animations » sur Android : les fichiers qui en tiennent compte, comme les avatars DiceBear, restent immobiles pour les personnes qui ont demandé à limiter les mouvements.

## Contrôle de la lecture {#playback-control}

Pour des boutons, des curseurs ou un déplacement manuel dans la timeline, utilisez `AnimatedSvgPicture` avec un `AnimatedSvgController`. Le contrôleur est un `ChangeNotifier`, libérez-le donc en même temps que son `State` :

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

| Appel | Effet |
|---|---|
| `pause()`, `resume()`, `togglePlayPause()` | Arrête et relance l’horloge |
| `seek(Duration)` | Saute à une position de la timeline |
| `restart()` | Revient à zéro et reprend la lecture |
| `setPlaybackRate(double)` | Change la vitesse, par exemple `0.25` pour un ralenti |
| `reverse()`, `forward()`, `toggleDirection()` | Change le sens du temps |
| `switchToView(String?)` | Affiche une `<view>` SVG ; `null` revient à la viewBox racine |

Le contrôleur expose son état via `isPaused`, `playbackRate`, `isReversed`, `availableViews` et `currentTimeMs`, et notifie ses écouteurs quand cet état change, si bien qu’un bouton de lecture peut se reconstruire de lui-même :

```dart
controller.addListener(() => setState(() {}));
```

```figure-showreel
Essayez ici le même modèle de contrôleur. Le navigateur joue un seul fichier SVG, et chaque bouton agit sur une horloge partagée sur laquelle les animations SMIL et CSS sont calées, exactement comme AnimatedSvgController pilote le moteur de rendu. La ligne sous les boutons affiche l’appel Dart correspondant.
```

## Vues SVG {#views}

Un SVG peut définir des viewports nommés avec `<view id="detail" viewBox="…">`. Le contrôleur les liste et passe de l’un à l’autre, ce qui est pratique pour une même illustration déclinée en plusieurs cadrages :

```dart
print(controller.availableViews); // [intro, detail, outro]
controller.switchToView('detail');
controller.switchToView(null);    // back to the root viewBox
```

## Réduction des animations {#reduced-motion}

Les animations CSS enveloppées dans `@media (prefers-reduced-motion: no-preference)` suivent déjà le réglage du système. Pour les fichiers SMIL, vérifiez ce réglage vous-même et démarrez en pause :

```dart
FSvgPicture.asset(
  'assets/animations/hero.svg',
  autoPlay: !MediaQuery.disableAnimationsOf(context),
)
```

## Interactions et liens {#interaction}

Les SVG animés peuvent réagir à l’utilisateur. Le hit testing suit la géométrie réelle des formes, des contours, du texte et des instances `<use>`, et respecte `pointer-events` ; en CSS, `:hover` et `:active` s’appliquent aux éléments qui ont un `id` ; et SMIL peut démarrer une animation sur un événement, comme avec `begin="click"`. Les liens du document parviennent à votre code via `onLinkTap` :

```dart
AnimatedSvgPicture.asset(
  'assets/map.svg',
  onLinkTap: (link) => debugPrint('Tapped ${link.href}'),
)
```

## Quand une animation s’affiche mal {#debugging}

Ouvrez d’abord le même fichier dans un navigateur et comparez. S’ils diffèrent, l’[inspecteur DevTools FullSVG](guide:devtools-inspector) montre le DOM vivant, les valeurs animées des attributs et la timeline du moteur de rendu affiché à l’écran, que vous pouvez mettre en pause et parcourir à volonté. Si la différence vient du moteur, [ouvrez une issue](https://github.com/denisnadey/flutter_full_svg_support/issues) en joignant le SVG.

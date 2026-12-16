---
title: "SVGator et SVG avec JavaScript dans Flutter"
nav: SVGator et JavaScript
description: "Jouez les exports SVGator dans Flutter, en SMIL/CSS comme en JavaScript : comment le pont QuickJS exécute les scripts SVG, les API disponibles et leurs limites."
---

SVGator est l’un des outils les plus populaires pour le SVG animé, et ses exports existent en deux variantes. full_svg_flutter lit les deux : un designer n’a donc pas à réexporter une animation simplement parce que l’outil a choisi JavaScript. Ce guide explique les deux modes et le pont JavaScript sur lequel repose le second.

## Deux types d’export {#exports}

**Export SMIL ou CSS.** L’animation est déclarative et vit dans le balisage SVG. Elle tourne sur le moteur d’animation intégré au package, sur toutes les plateformes, Web compris.

**Export JavaScript.** Le fichier embarque un `<script>` contenant le lecteur de SVGator, qui met à jour le DOM à chaque frame d’animation. Beaucoup de modèles SVGator utilisent ce mode, car il produit des fichiers plus légers. Sur Android, iOS, macOS, Windows et Linux, full_svg_flutter exécute ce lecteur tel quel.

Dans les deux cas, le code Flutter est le même :

```dart
FSvgPicture.asset(
  'assets/svgator/character.svg',
  width: 300,
  height: 300,
)
```

## Comment fonctionne le pont JavaScript {#bridge}

Quand un document contient un `<script>` inline, le widget crée un runtime QuickJS-NG à partir du package [quickjs_engine](page:docs#quickjs-engine). La version 1.6.1 utilise quickjs_engine 0.2.0 avec QuickJS-NG 0.14.0. Les documents sans script ne démarrent jamais de moteur et n’en paient donc pas le coût.

Dans le runtime, un polyfill définit `document`, `window` et des objets élément dotés de `style`, `classList`, `textContent`, `getBBox()` et `getCTM()`. Chaque appel qui doit atteindre le vrai document passe côté Dart par un gestionnaire de messages :

- `setAttribute` et les écritures de style mettent à jour le `SvgDocument`, et la frame suivante est redessinée.
- `requestAnimationFrame` est piloté par le planificateur de frames de Flutter, si bien que l’animation scriptée est synchronisée sur la vsync ; les callbacks reçoivent `performance.now()`.
- `setTimeout` et `setInterval` correspondent à des timers Dart, avec des intervalles bornés entre 16 ms et une minute.
- `getTotalLength()` et `getPointAtLength()` calculent la longueur d’arc réelle à partir de la géométrie du chemin. Le lecteur de SVGator s’appuie sur elles pour les déplacements le long de courbes.

```figure-js-bridge
Un script dans QuickJS atteint le SVG par le pont : les recherches d’éléments et les écritures d’attributs partent vers le document Dart, tandis que les callbacks de frame, les requêtes de géométrie et les événements font le chemin inverse. Le painter ne lit jamais que le côté Dart.
```

## Ce qu’un script peut utiliser {#api}

| Disponible | Remarques |
|---|---|
| `document.getElementById` | Les éléments sont trouvés par leur `id` |
| `setAttribute`, `getAttribute`, `style`, `classList`, `textContent` | Les écritures atteignent le moteur de rendu à la frame suivante |
| `addEventListener` sur les éléments SVG | `load`, `click` et événements personnalisés |
| `requestAnimationFrame`, `setTimeout`, `setInterval` | Pilotés par le planificateur et les timers de Flutter |
| `getTotalLength`, `getPointAtLength`, `getBBox`, `getCTM` | Géométrie réelle |
| `<script src="…">` | Téléchargé avec le client HTTP de Dart, puis exécuté localement |

Ce qui manque : `fetch` et `XMLHttpRequest`, `MutationObserver`, les API de mise en page, `window.location`, History, IndexedDB et WebGL. `matchMedia` ne renvoie jamais de correspondance. Les éléments créés avec `createElementNS` existent pour le script, mais ne sont pas rendus. Préférez `addEventListener` aux attributs `onclick` inline.

## Écrire vos propres scripts {#custom-scripts}

Tout script qui trouve des éléments par leur id et écrit des attributs fonctionne, si bien que vous pouvez aussi écrire vous-même de petites animations :

```xml
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <circle id="dot" cx="50" cy="50" r="10" fill="hotpink"/>
  <script><![CDATA[
    let t = 0;
    function tick() {
      t += 0.05;
      document.getElementById('dot')
        .setAttribute('cx', 50 + Math.cos(t) * 30);
      requestAnimationFrame(tick);
    }
    tick();
  ]]></script>
</svg>
```

```dart
FSvgPicture.asset('assets/orbit.svg'); // the script just runs
```

## Sécurité et Web {#security}

Un script ne voit le SVG qu’à travers le pont : il ne peut lire ni le stockage de votre app, ni ses préférences, ni les autres widgets. En revanche, il s’exécute sur l’isolate de l’UI sans limite de temps ni de mémoire, et `<script src>` peut émettre des requêtes réseau. Traitez un SVG scripté comme du code et n’affichez de fichiers scriptés que s’ils proviennent de sources de confiance ; pour les SVG envoyés par les utilisateurs, supprimez les éléments `<script>` avant le rendu.

Sur le Web, les scripts sont ignorés. QuickJS a besoin de `dart:ffi`, dont les builds web ne disposent pas, et exécuter les scripts SVG dans le moteur du navigateur leur donnerait l’origine de la page, avec ses cookies, son stockage et son DOM. Tout le reste du fichier s’affiche et s’anime normalement ; un export JavaScript de SVGator n’affiche que son balisage statique, il faut donc exporter en mode SMIL ou CSS pour le Web. Chaque script ignoré est signalé une fois dans la console et sous forme d’événement de trace :

```dart
AnimatedSvgPicture.asset(
  'assets/svgator/character.svg',
  onTrace: (event) => debugPrint('${event.category}: ${event.message}'),
)
```

## Dépannage des builds natifs {#troubleshooting}

| Symptôme | Solution |
|---|---|
| iOS : `Failed to lookup symbol 'jsNewRuntime'` | Utilisez quickjs_engine 0.1.6 ou plus récent, ou Swift Package Manager |
| Linux : `'FLUTTER_PLUGIN_EXPORT' does not name a type` | Utilisez quickjs_engine 0.1.7 ou plus récent |
| Web : `dart:ffi` n’est pas disponible | Utilisez full_svg_flutter 1.5.4 ou plus récent |
| `flutter test` sur desktop n’arrive pas à charger la bibliothèque QuickJS | Faites pointer `LIBQUICKJSC_TEST_PATH` vers la bibliothèque native |
| Google Play refuse l’app à cause de la taille de page de 16 Ko | Utilisez quickjs_engine 0.1.3 ou plus récent avec Android Gradle Plugin 8.5.1 ou plus récent |

Tous ces problèmes sont corrigés dans les versions actuelles : `flutter pub upgrade full_svg_flutter` suffit donc en général.

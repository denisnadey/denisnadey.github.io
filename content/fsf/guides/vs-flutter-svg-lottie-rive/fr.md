---
title: "full_svg_flutter face à flutter_svg, Lottie, Rive et WebView"
nav: Comparer les approches
description: "Choisir entre full_svg_flutter, flutter_svg, Lottie, Rive et un WebView pour le vectoriel et l’animation dans Flutter, avec les compromis de chaque option."
---

Flutter offre plusieurs bonnes réponses à la question « comment afficher cette animation vectorielle ? », et chacune excelle dans un domaine différent. Cette page les compare honnêtement, pour que vous choisissiez celle qui convient à l’asset que vous avez, et non celle dont vous avez entendu parler en premier.

## En bref {#short-answer}

| Vous avez | Utilisez |
|---|---|
| Des icônes et illustrations SVG statiques | flutter_svg, ou le `SvgPicture` de full_svg_flutter pour des filtres, des masques et du texte plus riches |
| Des fichiers SVG animés en SMIL, en CSS ou par un script | full_svg_flutter |
| Des exports SVGator | full_svg_flutter, quel que soit le mode d’export |
| Des animations réalisées dans After Effects | Lottie |
| Des personnages interactifs avec machines à états, conçus dans Rive | Rive |
| Du contenu HTML, ou du SVG qui a besoin du DOM complet d’un navigateur | Un WebView |

## flutter_svg {#flutter-svg}

Le package SVG le plus utilisé de l’écosystème, et un très bon choix pour les visuels statiques. Il compile le SVG en commandes de dessin vector_graphics et peut précompiler les assets au moment du build. Il ne lit pas les animations SMIL ou CSS, et sa prise en charge des filtres et du texte est partielle, ce qui suffit pour des icônes mais devient limitant pour des illustrations.

## Lottie {#lottie}

Lottie lit le JSON Bodymovin exporté depuis After Effects : c’est donc le choix naturel quand les motion designers travaillent dans After Effects. Ce n’est pas un format SVG : utiliser un SVG existant implique de le convertir, et le fichier converti devient une seconde source de vérité, à garder synchronisée avec l’original.

## Rive {#rive}

Rive a son propre éditeur, son propre format de fichier et son propre runtime, avec des machines à états et une interactivité que le SVG ne cherche pas à offrir. Il brille quand une animation est conçue pour Rive dès le départ. Comme avec Lottie, il faut alors convertir un SVG existant plutôt que le lire.

## WebView {#webview}

Un WebView rend le SVG avec un véritable moteur de navigateur : la fidélité est donc parfaite. Le prix à payer, c’est tout ce qui l’entoure : une platform view, de la mémoire en plus, un démarrage plus lent, une composition limitée avec les widgets Flutter, aucun contrôle de la lecture côté Flutter et un système de rendu distinct à tester et à sécuriser. C’est le bon outil pour du HTML, et un outil bien lourd pour un indicateur de chargement.

## GIF, WebP et vidéo {#raster}

Rastériser une animation fonctionne toujours, mais le résultat ne s’adapte pas à la densité de l’écran, pèse généralement bien plus lourd que le SVG, ne peut pas suivre un thème et, sauf pour la vidéo, ne permet ni de se déplacer dans l’animation ni de la ralentir.

## full_svg_flutter {#full-svg-flutter}

full_svg_flutter est fait pour le cas où l’asset est déjà un SVG et doit le rester. Il joue SMIL, les keyframes CSS, le path morphing, les motion paths, les filtres, les masques, le texte riche et le lecteur JavaScript de SVGator directement dans le canvas de Flutter, avec un contrôleur pour la lecture, la pause, le seek, la vitesse et le sens, et il conserve l’API de flutter_svg pour les fichiers statiques.

Ce n’est pas un navigateur. Les scripts voient un pont vers le DOM SVG et non une plateforme web complète, le contenu de `<foreignObject>` n’est pas rendu, les calculs de filtres se font en sRGB et non en linearRGB, et les scripts ne s’exécutent pas sur le Web. [Au cœur du moteur](guide:how-it-works) montre d’où viennent ces limites.

## Peuvent-ils cohabiter ? {#together}

Oui. Une app typique peut utiliser Rive pour une mascotte interactive, Lottie pour les animations issues d’After Effects, et full_svg_flutter pour tout ce qui arrive en SVG, icônes statiques comprises. Le seul chevauchement à éviter : importer flutter_svg et full_svg_flutter dans le même fichier, puisque les deux exportent `SvgPicture`.

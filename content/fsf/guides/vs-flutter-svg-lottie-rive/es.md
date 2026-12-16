---
title: "full_svg_flutter frente a flutter_svg, Lottie, Rive y WebView"
nav: Comparativa de enfoques
description: "Cómo elegir entre full_svg_flutter, flutter_svg, Lottie, Rive y un WebView para gráficos vectoriales y animación en Flutter, con los trade-offs de cada opción."
---

Flutter tiene varias buenas respuestas a «¿cómo muestro esta animación vectorial?», y cada una destaca en cosas distintas. Esta página las compara con honestidad para que elijas la que encaja con el asset que tienes, y no la primera de la que oíste hablar.

## La respuesta corta {#short-answer}

| Tienes | Usa |
|---|---|
| Iconos e ilustraciones SVG estáticos | flutter_svg, o `SvgPicture` de full_svg_flutter si quieres filtros, máscaras y texto más completos |
| Archivos SVG animados con SMIL, CSS o un script | full_svg_flutter |
| Exportaciones de SVGator | full_svg_flutter, en cualquiera de los dos modos de exportación |
| Animaciones hechas en After Effects | Lottie |
| Personajes interactivos con máquinas de estados, hechos en Rive | Rive |
| Contenido HTML, o SVG que necesita el DOM completo de un navegador | Un WebView |

## flutter_svg {#flutter-svg}

Es el paquete SVG más usado del ecosistema, y uno muy bueno para gráficos estáticos. Compila el SVG a comandos de dibujo de vector_graphics y puede precompilar los assets en tiempo de build. No reproduce animación SMIL ni CSS, y su soporte de filtros y texto es parcial, lo que basta para iconos y se queda corto para ilustraciones.

## Lottie {#lottie}

Lottie reproduce el JSON de Bodymovin exportado desde After Effects, así que es la opción natural cuando los motion designers trabajan en After Effects. No es un formato SVG: usar un SVG existente implica convertirlo, y el archivo convertido pasa a ser una segunda fuente de verdad que hay que mantener sincronizada con el original.

## Rive {#rive}

Rive tiene su propio editor, su propio formato de archivo y su propio runtime, con máquinas de estados e interactividad que SVG no pretende ofrecer. Brilla cuando una animación se diseña para Rive desde el principio. Igual que con Lottie, usarlo implica convertir un SVG existente en lugar de reproducirlo.

## WebView {#webview}

Un WebView renderiza el SVG con un motor de navegador de verdad, así que la fidelidad es perfecta. El precio es todo lo que lo rodea: una platform view, más memoria, un arranque más lento, una composición limitada con los widgets de Flutter, ningún control de reproducción a nivel de Flutter y un sistema de renderizado aparte que hay que probar y proteger. Es la herramienta adecuada para HTML, y una demasiado pesada para un indicador de carga.

## GIF, WebP y video {#raster}

Rasterizar una animación siempre funciona, pero el resultado no escala con la densidad de pantalla, suele pesar mucho más que el SVG, no se puede adaptar al tema y, salvo el video, tampoco permite hacer seek ni ralentizarlo.

## full_svg_flutter {#full-svg-flutter}

full_svg_flutter es para cuando el asset ya es un SVG y debe seguir siéndolo. Reproduce SMIL, keyframes CSS, path morphing, motion paths, filtros, máscaras, texto enriquecido y el reproductor JavaScript de SVGator dentro del propio canvas de Flutter, con un controlador para reproducir, pausar, hacer seek y cambiar la velocidad y el sentido, y mantiene la API de flutter_svg para los archivos estáticos.

No es un navegador. Los scripts ven un puente al DOM de SVG y no una plataforma web completa, el contenido de `<foreignObject>` no se renderiza, los cálculos de los filtros se hacen en sRGB y no en linearRGB, y los scripts no se ejecutan en la web. [Dentro del motor](guide:how-it-works) muestra de dónde vienen esos límites.

## ¿Pueden convivir? {#together}

Sí. Una app típica podría usar Rive para una mascota interactiva, Lottie para las animaciones que vienen de After Effects y full_svg_flutter para todo lo que llega como SVG, iconos estáticos incluidos. Lo único que hay que evitar es importar flutter_svg y full_svg_flutter en el mismo archivo, porque los dos exportan `SvgPicture`.

---
title: "Inspector FullSVG: depura SVG animados en Flutter DevTools"
nav: Inspector de DevTools
description: "Inspecciona renderizadores SVG en vivo en Flutter DevTools con la extensión FullSVG: árbol DOM, valores animados, control de reproducción, resaltado y métricas."
---

Cuando un SVG animado se ve bien en el navegador pero mal en tu app, necesitas ver qué ha hecho realmente el renderizador. Desde la versión 1.5.0, full_svg_flutter incluye una extensión oficial para Flutter DevTools, FullSVG, que se conecta a una app que se ejecuta en modo debug e inspecciona los renderizadores reales que hay en pantalla: el mismo documento, la misma línea de tiempo y el mismo painter que dibujan tus fotogramas.

```figure-devtools
Esquema del inspector FullSVG: los renderizadores en vivo a la izquierda, el DOM con carga diferida en el centro, los atributos en bruto y animados del nodo seleccionado a la derecha y los controles de reproducción en la parte inferior.
```

## Cómo abrirlo {#open}

1. Ejecuta tu app en modo debug.
2. Abre Flutter DevTools desde tu IDE o desde la salida de `flutter run`.
3. Activa las extensiones de DevTools cuando se te pida.
4. Selecciona la extensión full_svg_flutter; su panel se titula FullSVG.

No hay nada que configurar. Tiene que haber al menos un `FSvgPicture`, `SvgPicture` o `AnimatedSvgPicture` montado para que el paquete registre sus extensiones de servicio. El inspector se reconecta tras un hot restart.

## Instancias {#instances}

El panel izquierdo muestra por separado cada renderizador vivo, incluso cuando el mismo asset está montado dos veces, con su origen, el estado de su animación y el número de nodos del DOM. Los ids de instancia, como `svg-1`, duran lo mismo que el renderizador y nunca se derivan de `hashCode`. El registro guarda referencias débiles y además da de baja los renderizadores cuando se liberan, así que DevTools nunca mantiene viva una ruta cerrada.

## El DOM {#dom}

El panel central muestra el DOM del SVG en vivo. Los nodos hijos solo se cargan al expandir una fila, así que un documento grande sigue respondiendo con fluidez. Al seleccionar un nodo se ven su etiqueta, su id, sus clases, los valores en bruto y resueltos de sus atributos, qué atributos se están animando en ese momento y las animaciones SMIL y CSS dirigidas a él. Los valores largos, como los datos de un trazado, se pueden seleccionar.

## Reproducción {#playback}

En un renderizador animado, la barra de herramientas controla el reloj del propio renderizador: reproducir, pausar, reiniciar, saltar a cualquier instante y velocidades de 0,25× a 2×. El inspector no crea una segunda línea de tiempo. Si la imagen se montó con `autoPlay: false`, su ticker solo arranca cuando pulsas reproducir en DevTools.

## Resaltado {#highlight}

Al seleccionar un nodo, este se marca con un contorno en la app en ejecución, a partir de su geometría de renderizado real y sin tocar sus atributos. El contorno es una pasada de pintado de depuración, así que puede salir en una captura de pantalla hecha mientras está activo.

## Estadísticas {#stats}

La sección de estadísticas muestra valores exactos y baratos de obtener: nodos del DOM, animaciones, animaciones activas, primitivas de filtro, máscaras, degradados, trazados de recorte, si el documento tiene JavaScript, el tiempo actual y la duración. De forma deliberada no muestra tiempos de parseo ni de pintado, porque el renderizador no los mide.

## Limitaciones y compilaciones release {#limits}

- Las extensiones de servicio necesitan que el isolate principal esté en ejecución, no detenido en un punto de interrupción.
- El inspector indica si un documento tiene JavaScript, pero nunca evalúa código a través de DevTools.
- El CSS computado con su procedencia en la cascada, la selección de instancias `<use>` individuales y los tiempos por fotograma todavía no están disponibles.
- El registro está dentro de un `assert`, así que las compilaciones release y profile lo eliminan al compilar: no registran renderizadores ni recopilan datos para el inspector.

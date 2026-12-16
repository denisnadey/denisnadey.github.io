---
title: "Filtros, máscaras y texto SVG en Flutter, dentro de full_svg_flutter"
nav: Filtros, máscaras y texto
description: "Cómo renderiza full_svg_flutter grafos de filtros SVG, máscaras de luminancia, trazados de recorte y texto en un trazado, y qué se ejecuta en la GPU o en Dart."
---

Los filtros, las máscaras y el texto marcan el límite hasta el que suelen llegar los renderizadores SVG sencillos. Necesitan capas fuera de pantalla, cálculos por píxel y tipografía de verdad. Esta página explica cómo resuelve full_svg_flutter cada uno de ellos dentro del canvas de Flutter, en la versión 1.6.1.

## Filtros {#filters}

Un filtro SVG es un pequeño grafo. Cada primitiva lee una o dos entradas, indicadas con `in` e `in2`, y escribe un `result` con nombre. Si falta `in`, se toma la salida de la primitiva anterior, y la primera primitiva lee `SourceGraphic`, el propio elemento.

El motor compila ese grafo en una lista ordenada de pasadas de pintado, cada una de las cuales es un filtro de imagen, un filtro de color, un modo de fusión o un desplazamiento. Después vuelve a dibujar el elemento una vez por pasada, recortado a la región del filtro, que por defecto se extiende un 10 % más allá de la caja delimitadora del elemento por cada lado. Un ciclo de referencias produce un resultado transparente en lugar de un bucle infinito.

```figure-filter-graph
Una sombra paralela construida con cinco primitivas conectadas por sus nombres de resultado, y su salida, renderizada en vivo por tu navegador a partir del mismo marcado. El radio del desenfoque y el desplazamiento están animados con SMIL.
```

## Dónde se calculan los píxeles {#gpu-and-cpu}

La mayoría de las primitivas se corresponden directamente con filtros propios de Flutter, que se ejecutan en la GPU. Unas pocas necesitan cálculos que Flutter no ofrece, y esas se ejecutan en Dart sobre bytes RGBA en bruto.

| Primitiva | Cómo se ejecuta |
|---|---|
| `feGaussianBlur` | `ImageFilter.blur` de Flutter, con la desviación limitada a 50 |
| `feMorphology` | Los filtros de dilatación y erosión de Flutter |
| `feColorMatrix`, `feComponentTransfer` lineal | Un `ColorFilter.matrix` |
| `feFlood`, `feOffset`, `feDropShadow` | Rellenos uniformes, desplazamientos y copias desenfocadas |
| `feBlend`, `feComposite` | Modos de fusión del canvas, con `arithmetic` calculado aparte |
| `feTurbulence` | Ruido de Perlin generado en Dart en cada pintado |
| `feDiffuseLighting`, `feSpecularLighting`, `feDisplacementMap`, `feConvolveMatrix` | Cálculo de píxeles en Dart, una sola vez después de decodificar la imagen |

En la práctica, hay dos consecuencias importantes. La turbulencia se recalcula en cada pintado, así que animarla sobre una zona grande es lo más caro que puede pedir un SVG. Y los filtros trabajan con valores sRGB, mientras que los navegadores usan linearRGB por defecto para `color-interpolation-filters`, así que los degradados suaves que producen los desenfoques y la iluminación pueden salir ligeramente distintos de como se ven en Chrome.

```figure-filter-gallery
Las diecisiete primitivas de filtro aplicadas al mismo dibujo pequeño. Tu navegador renderiza estas miniaturas a partir de un marcado de filtros SVG como el que parsea full_svg_flutter, así que esto es lo que debe hacer cada primitiva.
```

## Máscaras y recorte {#masks-and-clipping}

Un trazado de recorte es geometría pura. El motor combina las formas de un `<clipPath>` en un solo trazado y lo aplica con una única llamada a `clipPath` con antialiasing; los trazados de recorte anidados se intersecan. Con `clipPathUnits="objectBoundingBox"`, la caja es la geometría del elemento sin su trazo, que es también lo que usan los navegadores.

Una máscara es una imagen. El motor abre una capa para el contenido, pinta el contenido, abre una segunda capa cuya pintura usa el modo de fusión `dstIn`, pinta la máscara en ella y restaura las dos. En una máscara de luminancia, que es la opción por defecto, la segunda capa lleva además una matriz de color que convierte el brillo en alfa con los coeficientes que da la especificación SVG:

```dart
// The last row writes alpha from luminance: 0.2126 R + 0.7152 G + 0.0722 B.
const luminanceToAlpha = <double>[
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
];
```

Una máscara alfa, `mask-type="alpha"`, se salta la matriz y usa directamente el alfa de la máscara. Las máscaras anidadas se intersecan.

```figure-mask
Máscara de luminancia: donde la máscara es blanca, el contenido se mantiene; donde es negra, desaparece; y el gris deja pasar una parte. El punto brillante de la máscara está animado, así que la ventana visible se desplaza.
```

La opacidad de grupo sigue la misma lógica de capas. Un grupo con una opacidad inferior a 1 necesita su propia capa, porque sus hijos tienen que componerse juntos antes de aplicarles la opacidad, pero una forma suelta no: su opacidad se integra en el alfa de su pintura, lo que sale mucho más barato.

## Texto {#text}

El layout del texto lo hace `ParagraphBuilder` de Flutter, así que usa el sistema de fuentes de la plataforma, las características y variaciones OpenType, las decoraciones y las sombras. El layout de cada fragmento de texto se calcula una vez y se guarda en caché. Cuando un `<text>` o un `<tspan>` da listas `x`, `y`, `dx`, `dy` o `rotate` por carácter, el motor pasa a usar un pequeño párrafo por glifo para poder colocar cada carácter por separado.

En un `<textPath>`, cada glifo se coloca según la longitud de arco a lo largo del trazado, empezando en `startOffset`, y se gira según la tangente en su centro. El texto de derecha a izquierda y el mixto pasan por el tratamiento bidi propio del motor, que entiende `direction`, `unicode-bidi`, el aislamiento y `<bdo>`.

```figure-text-path
Glifos colocados según la longitud de arco a lo largo de una curva. Cada carácter está a su propia distancia sobre el trazado y gira con la tangente; animar startOffset desliza toda la línea a lo largo de la curva.
```

Las fuentes declaradas con `@font-face` las decodifica el paquete woff2, que convierte WOFF y WOFF2 en los datos TTF u OTF que acepta el `FontLoader` de Flutter. Las fuentes incrustadas como URL `data:` funcionan de serie, y un callback `fontLoader` en `AnimatedSvgPicture` puede proporcionar las demás. En la web, las fuentes WOFF y WOFF2 comprimidas no se decodifican y el texto recurre a la siguiente familia.

## Marcadores y pintura de contexto {#markers}

Los marcadores dibujan puntas de flecha y puntos en los vértices de un trazado, respetando `orient`, `markerUnits`, `refX` y `refY`. Desde la 1.6.0 también entienden los valores de pintura `context-fill` y `context-stroke` de SVG 2: dentro de un marcador toman la pintura de la forma que usa ese marcador, así que una misma punta de flecha se adapta a cada línea que remata.

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
<path d="M10 80H190" stroke="#1649ff" stroke-width="3" marker-end="url(#arrow)"/>
```

Dentro del contenido de un elemento `<use>`, esas mismas palabras clave toman la pintura del propio `<use>`.

## Dónde el resultado puede diferir del de un navegador {#differences}

- Los cálculos de los filtros usan valores sRGB en lugar de linearRGB, así que los degradados desenfocados e iluminados pueden verse ligeramente distintos.
- Las transformaciones CSS 3D se aplanan a una matriz 2D, así que no hay un escorzo de perspectiva real.
- El texto que mezcla escritura de izquierda a derecha y de derecha a izquierda en un mismo elemento `<text>` puede partir las líneas de otra manera.
- `<foreignObject>` se parsea y ocupa espacio, pero su contenido HTML no se renderiza.

Si encuentras otra diferencia, la vía más rápida para corregirla es un [issue con el SVG adjunto](https://github.com/denisnadey/flutter_full_svg_support/issues).

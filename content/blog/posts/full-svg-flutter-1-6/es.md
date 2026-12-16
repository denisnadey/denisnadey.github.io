---
title: "full_svg_flutter 1.6: Flutter Web, context-fill y animaciones CSS en @media"
description: "full_svg_flutter 1.6 compila para la web y Wasm, añade context-fill de SVG 2, reproduce animaciones CSS dentro de @media y está listo para Flutter 3.50."
---

Desde la 1.5.2 han salido cuatro versiones de full_svg_flutter, junto con quickjs_engine 0.2.0 y woff2 0.1.1. Dos de ellas abren terreno nuevo: el paquete ya compila para la web y ha llegado la pintura de contexto de SVG 2. Las otras dos hacen que siga compilando en todas partes, también en Flutter 3.50. Esto es lo que ha cambiado.

## Flutter Web, con y sin Wasm (1.5.4)

Las apps que usan full_svg_flutter vuelven a compilar para la web, con `flutter build web` y con `flutter build web --wasm`. Desde que llegó el puente de JavaScript en la 1.1.0, quickjs_engine, que necesita `dart:ffi`, se importaba en todas las plataformas, así que todas las compilaciones web fallaban y pub.dev no incluía Web entre las plataformas soportadas.

En la web, ahora se omiten los elementos `<script>` de los SVG. Todo lo demás se renderiza y se anima como antes: el contenido estático, SMIL, las animaciones CSS y los filtros. Allí, una exportación JavaScript de SVGator muestra su marcado estático, así que exporta en modo SMIL o CSS si la animación tiene que reproducirse en la web.

Decidí a propósito no ejecutar estos scripts en el motor JavaScript del propio navegador. El puente necesita llamadas síncronas y sustituye `window` y `document`, así que tendría que compartir el origen de la página anfitriona, y un script SVG, que muchas veces se carga desde la red, podría leer entonces las cookies, el almacenamiento y el DOM de la app. En las plataformas nativas, los scripts se quedan dentro del sandbox de QuickJS. El primer script omitido escribe una línea en la consola, y cada omisión envía un evento de traza a `onTrace`.

## context-fill y context-stroke (1.6.0)

SVG 2 permite que un marcador tome la pintura de la forma que lo usa. Ahora un mismo marcador de punta de flecha se adapta a cada línea que remata:

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
```

Dentro del contenido de `<use>`, esas mismas palabras clave toman la pintura del elemento `<use>`. Los colores, `currentColor` incluido, se resuelven en el elemento de contexto, y fuera de los marcadores y de `<use>` ambas palabras clave equivalen a `none`, como en los navegadores. Antes de la 1.6.0 se renderizaban en negro.

## Animaciones CSS dentro de @media (1.6.0)

Antes se descartaban las reglas dentro de bloques `@media`, así que los avatares de DiceBear y de otros generadores que envuelven sus animaciones en `@media (prefers-reduced-motion: no-preference)` se quedaban quietos. Ahora se evalúan los tipos de medio y `prefers-reduced-motion`, y `reduce` coincide cuando la plataforma pide menos movimiento: Reducir movimiento en iOS, Quitar animaciones en Android.

La misma versión corrigió varios detalles de CSS:

- `var()` y `calc()` funcionan en los valores de `animation`, así que `animation: spin calc(var(--speed, 1) * 3.8s) infinite` ya no se interpreta como una animación de cero segundos.
- Las declaraciones `animation-*` de distintas reglas para un mismo elemento se combinan como las demás propiedades CSS.
- `:has()` comprueba descendientes, hijos y hermanos en lugar de coincidir con todos los elementos.
- Los comentarios y las at-rules de una sola sentencia, como `@import`, ya no se tragan la regla que va a continuación.

## Listo para Flutter 3.50 (1.6.1)

Flutter 3.47 marcó como obsoleto `package:flutter/material.dart` en favor de `package:material_ui`. El paquete nunca necesitó más que `package:flutter/widgets.dart`, así que ahora importa solo eso y seguirá funcionando cuando Material salga del framework, sin dependencias nuevas y sin cambios en las versiones de Flutter soportadas. El propio repositorio pasó a Flutter 3.50.3, y la app de ejemplo funciona con el Flutter actual en todas las plataformas, con Swift Package Manager en iOS y macOS y con el Kotlin integrado en Android. La CI prueba el paquete en Flutter 3.50.3 y 3.38.1.

## Compilaciones en Linux (1.5.3)

Todas las compilaciones en Linux fallaban con «'FLUTTER_PLUGIN_EXPORT' does not name a type», porque la cabecera del plugin de quickjs_engine usaba la macro sin definirla. quickjs_engine 0.1.7 la define igual que lo hace la plantilla de plugins de Flutter.

## quickjs_engine 0.2.0

Las cadenas que los scripts construyen por concatenación ahora llegan a Dart. QuickJS-NG guarda esas cadenas como ropes, con una etiqueta que el lado de Dart no conocía, así que un valor como `'a' + 'b'.repeat(5000)` volvía como `null`.

Hay un cambio incompatible para el código que llama directamente a quickjs_engine: los números enteros ahora llegan como `int`. QuickJS-NG guarda como float64 los números que salen de `JSON.parse` y de operaciones aritméticas aunque sean enteros, así que `JSON.parse('[1,2]')` devolvía `[1.0, 2.0]`. Un cast como `as double` tiene que pasar a ser `as num`. full_svg_flutter lee los resultados de los scripts como strings o como `num`, así que el renderizado de SVG no cambia.

## woff2 0.1.1

[woff2](page:docs#woff2) ya aparece en pub.dev como compatible con Web. Su decodificación zlib está detrás de un import condicional, así que ya no hace que el paquete, ni ninguno de los que dependen de él, figure como no compatible con la web. En la web, WOFF1 sin comprimir se sigue decodificando y las fuentes comprimidas fallan de forma controlada, como antes.

## Cómo actualizar

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

O ejecuta `flutter pub upgrade full_svg_flutter`. El paquete sigue necesitando Flutter 3.32 o posterior.

## Documentación en este sitio

full_svg_flutter tiene ahora su propia sección aquí, con guías y análisis a fondo de cómo funciona el motor: el pipeline de los bytes a los píxeles, el modelo de temporización SMIL, el path morphing, el pipeline de filtros y el puente de JavaScript, con ilustraciones SVG en vivo. Empieza por la [visión general de full_svg_flutter](page:full-svg-flutter) o ve directamente a [cómo funciona](guide:how-it-works).

## Gracias

Gracias a [@StillMisty](https://github.com/StillMisty) por diagnosticar y corregir la compilación en Linux y a [@DaAppLab](https://github.com/DaAppLab) por confirmar la corrección, a [@rbozan](https://github.com/rbozan) por reportar el problema de `@media` con un SVG completo y a [@Hedon-dev](https://github.com/Hedon-dev) por las correcciones y los tests de quickjs_engine.

Registro de cambios completo: [pub.dev/packages/full_svg_flutter/changelog](https://pub.dev/packages/full_svg_flutter/changelog)

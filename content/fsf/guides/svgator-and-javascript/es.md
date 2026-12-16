---
title: "SVGator y SVG con JavaScript en Flutter"
nav: SVGator y JavaScript
description: "Reproduce exportaciones de SVGator en Flutter en ambos modos, SMIL/CSS y JavaScript: cómo el puente QuickJS ejecuta scripts SVG, qué pueden usar y sus límites."
---

SVGator es una de las herramientas más populares para crear SVG animados, y sus exportaciones vienen en dos variantes. full_svg_flutter reproduce las dos, así que un diseñador no tiene que volver a exportar una animación solo porque la herramienta eligió JavaScript. Esta guía explica los dos modos y el puente de JavaScript que hay detrás del segundo.

## Dos tipos de exportación {#exports}

**Exportación SMIL o CSS.** La animación es declarativa y vive en el marcado del SVG. Se ejecuta en el motor de animación integrado del paquete en todas las plataformas, la web incluida.

**Exportación JavaScript.** El archivo lleva un `<script>` con el reproductor de SVGator, que actualiza el DOM en cada fotograma de la animación. Muchas plantillas de SVGator usan este modo porque genera archivos más pequeños. En Android, iOS, macOS, Windows y Linux, full_svg_flutter ejecuta ese reproductor tal cual.

En los dos casos, el código Flutter es el mismo:

```dart
FSvgPicture.asset(
  'assets/svgator/character.svg',
  width: 300,
  height: 300,
)
```

## Cómo funciona el puente de JavaScript {#bridge}

Cuando un documento contiene un `<script>` inline, el widget crea un runtime de QuickJS-NG con el paquete [quickjs_engine](page:docs#quickjs-engine). La versión 1.6.1 usa quickjs_engine 0.2.0 con QuickJS-NG 0.14.0. Los documentos sin scripts nunca arrancan un motor y no pagan nada por él.

Dentro del runtime, un polyfill define `document`, `window` y objetos de elemento con `style`, `classList`, `textContent`, `getBBox()` y `getCTM()`. Cada llamada que tiene que llegar al documento real cruza a Dart a través de un manejador de mensajes:

- `setAttribute` y las escrituras de estilo actualizan el `SvgDocument`, y el siguiente fotograma se repinta.
- `requestAnimationFrame` lo controla el planificador de fotogramas de Flutter, así que la animación por script está sincronizada con vsync; los callbacks reciben `performance.now()`.
- `setTimeout` y `setInterval` se traducen a timers de Dart, con intervalos acotados entre 16 ms y un minuto.
- `getTotalLength()` y `getPointAtLength()` calculan la longitud de arco real a partir de la geometría del trazado. El reproductor de SVGator depende de ellas para el movimiento a lo largo de curvas.

```figure-js-bridge
Un script en QuickJS llega al SVG a través del puente: las búsquedas y las escrituras de atributos viajan al documento de Dart, mientras que los callbacks de fotograma, las consultas de geometría y los eventos hacen el camino de vuelta. El painter solo lee el lado de Dart.
```

## Qué puede usar un script {#api}

| Disponible | Notas |
|---|---|
| `document.getElementById` | Los elementos se buscan por `id` |
| `setAttribute`, `getAttribute`, `style`, `classList`, `textContent` | Las escrituras llegan al renderizador en el siguiente fotograma |
| `addEventListener` en elementos SVG | `load`, `click` y eventos personalizados |
| `requestAnimationFrame`, `setTimeout`, `setInterval` | Los controlan el planificador y los timers de Flutter |
| `getTotalLength`, `getPointAtLength`, `getBBox`, `getCTM` | Geometría real |
| `<script src="…">` | Se descarga con el cliente HTTP de Dart y después se ejecuta en local |

Lo que no está disponible: `fetch`, `XMLHttpRequest`, `MutationObserver`, las API de layout, `window.location`, History, IndexedDB y WebGL. `matchMedia` siempre responde que no hay coincidencia. Los elementos creados con `createElementNS` existen para el script, pero no se renderizan. Usa `addEventListener` en lugar de atributos `onclick` inline.

## Escribe tu propio script {#custom-scripts}

Funciona cualquier script que busque elementos por id y escriba atributos, así que también puedes escribir a mano pequeñas animaciones:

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

## Seguridad y la web {#security}

Un script solo ve el SVG a través del puente: no puede leer el almacenamiento de tu app, sus preferencias ni otros widgets. Eso sí, se ejecuta en el isolate de la UI sin límite de tiempo ni de memoria, y `<script src>` puede hacer peticiones de red. Trata un SVG con scripts como si fuera código, y renderiza archivos con scripts solo si vienen de fuentes de confianza; en los SVG que suben los usuarios, elimina los elementos `<script>` antes de renderizarlos.

En la web, los scripts se omiten. QuickJS necesita `dart:ffi`, que las compilaciones web no tienen, y ejecutar los scripts SVG en el motor del propio navegador les daría el origen de la página, con sus cookies, su almacenamiento y su DOM. Todo lo demás del archivo se sigue renderizando y animando; una exportación JavaScript de SVGator muestra su marcado estático, así que para la web exporta en modo SMIL o CSS. Cada omisión se notifica una vez en la consola y como evento de traza:

```dart
AnimatedSvgPicture.asset(
  'assets/svgator/character.svg',
  onTrace: (event) => debugPrint('${event.category}: ${event.message}'),
)
```

## Problemas de compilación nativa {#troubleshooting}

| Síntoma | Solución |
|---|---|
| iOS: `Failed to lookup symbol 'jsNewRuntime'` | Usa quickjs_engine 0.1.6 o posterior, o Swift Package Manager |
| Linux: `'FLUTTER_PLUGIN_EXPORT' does not name a type` | Usa quickjs_engine 0.1.7 o posterior |
| Web: `dart:ffi` no está disponible | Usa full_svg_flutter 1.5.4 o posterior |
| `flutter test` en escritorio no puede cargar la biblioteca de QuickJS | Apunta `LIBQUICKJSC_TEST_PATH` a la biblioteca nativa |
| Google Play rechaza la app por el tamaño de página de 16 KB | Usa quickjs_engine 0.1.3 o posterior con Android Gradle Plugin 8.5.1 o posterior |

Todos están corregidos en las versiones actuales, así que normalmente basta con `flutter pub upgrade full_svg_flutter`.

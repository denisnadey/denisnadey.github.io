---
title: "Cómo funciona full_svg_flutter: un motor SVG dentro de Flutter"
nav: Cómo funciona
description: "De bytes a píxeles: cómo full_svg_flutter parsea el SVG en un DOM, compila SMIL y CSS en una línea de tiempo y pinta cada fotograma en el canvas de Flutter."
---

full_svg_flutter no es un conversor ni un wrapper alrededor de un navegador. Es un motor de renderizado escrito en Dart, de unas 70 000 líneas repartidas en 209 archivos dentro de `lib/` y verificado por 288 archivos de tests, que hace con el SVG más o menos lo mismo que el módulo SVG de un navegador: parsear, aplicar estilos, animar y pintar. Esta página sigue un archivo a lo largo de ese pipeline. Todo lo que se describe aquí corresponde a la versión 1.6.1.

## El pipeline de un vistazo {#pipeline}

El trabajo se divide en dos mitades. Todo lo que depende solo del documento ocurre una vez, al cargar el archivo. Todo lo que depende del tiempo ocurre en cada fotograma.

```figure-pipeline
La mitad que se ejecuta una sola vez, al parsear, convierte los bytes en un DOM, una lista de animaciones y una línea de tiempo resuelta. La mitad de cada fotograma es un bucle: el reloj produce un instante, la línea de tiempo lo convierte en valores de atributos y el painter los dibuja sobre el canvas de Flutter. Los scripts son una entrada lateral que escribe atributos en el mismo DOM.
```

## 1. Elegir el renderizador {#routing}

`FSvgPicture` carga el texto desde el asset bundle, la red, un archivo o la memoria, y se lo pasa a `AnimationDetector`. El detector es barato a propósito: unas pocas expresiones regulares sobre el texto en bruto que buscan `<animate`, `<animateTransform`, `<animateMotion`, `<set`, `<animateColor`, `@keyframes` y las propiedades `animation` o `transition`. Un falso positivo no cuesta casi nada, porque en ese caso el camino animado simplemente no encuentra animaciones que ejecutar.

Si no hay ninguna coincidencia, el archivo va a `SvgPicture`, el widget compatible con flutter_svg. Desde la versión 1.2.0, ese widget ya no usa vector_graphics: renderiza con este mismo motor, con la reproducción desactivada y dentro de un `RepaintBoundary`, así que se pinta una vez y se reutiliza. Por eso un icono estático tiene exactamente el mismo soporte de filtros, máscaras y texto que una escena animada.

## 2. Parseo a un DOM vivo {#dom}

El texto se parsea con `package:xml`, y `SvgParser` convierte el árbol XML en un `SvgDocument`: un árbol de objetos `SvgNode` con etiqueta, id, clases, padre e hijos, y el texto de accesibilidad de `<title>` y `<desc>`.

Lo interesante es cómo se guardan los atributos. Cada uno es un `AnimatableSvgAttribute` con dos huecos: el valor base del archivo y un valor animado opcional. Al leer un atributo se obtiene el valor animado, si lo hay. Por eso la animación nunca reescribe el documento original. Rellena el hueco animado, y vaciar ese hueco, que es lo que hace `fill="remove"`, restaura el original al instante.

Los colores y los números se parsean al cargar el archivo. La geometría, como `d`, `points` y `transform`, se queda como string hasta que se pinta, porque de todos modos la animación puede sustituirla en cada fotograma.

Los bloques `<style>` pasan por un pequeño parser de CSS escrito a mano. Elimina los comentarios, empareja las llaves, separa las declaraciones y evalúa los bloques `@media` una sola vez, al parsear. Los tipos de medio como `screen` coinciden, y también `prefers-reduced-motion`, que lee los ajustes de accesibilidad de la plataforma. Las demás at-rules se omiten.

## 3. Estilos: la cascada {#cascade}

La cascada decide qué declaración gana cuando varias fuentes fijan la misma propiedad. `CssCascadeResolver` las ordena igual que un navegador:

| Origen | Ejemplo | Prioridad |
|---|---|---|
| Atributo de presentación | `fill="red"` | La más baja, especificidad cero |
| Regla de hoja de estilos | `.icon { fill: blue }` | Por especificidad y después por orden de aparición |
| Estilo inline | `style="fill: green"` | Por encima de cualquier regla de hoja de estilos |
| Declaración con !important | `fill: black !important` | Por encima de todo lo demás |

Las coincidencias de selectores se guardan en caché por combinación de etiqueta, id, clases y pseudoestado, así que un icono repetido no vuelve a evaluar los selectores. La herencia sigue las reglas de SVG: `fill`, `stroke` y las propiedades de fuente se heredan, mientras que `opacity`, `filter`, `mask`, `clip-path` y `overflow` no.

Las propiedades personalizadas se resuelven a través de los ancestros, las reglas de las hojas de estilos y el contexto de un elemento `<use>`, con valores de reserva anidados. `calc()` respeta de verdad la precedencia de operadores, admite `min()`, `max()` y `clamp()`, y entiende todas las unidades habituales, de `px` y `em` a `vw` y `vmin`.

## 4. Un único modelo de animación para SMIL y CSS {#animation-model}

`SmilParser` lee los elementos SMIL. `CssToSmilConverter` traduce las animaciones CSS a la misma forma: cada propiedad animada por una regla `@keyframes` se convierte en una `SmilAnimation`, y las funciones de temporización, los retardos, el número de iteraciones, las direcciones y los modos de relleno se traducen a sus equivalentes en SMIL. Las dos listas se unen, así que el resto del motor ve un único tipo de animación.

Después, `SvgTimeline` resuelve cuándo empieza cada cosa. Sigue las referencias syncbase como `a.end+1s` a través de un grafo de dependencias, detecta ciclos, registra las animaciones que dependen de eventos y calcula la duración total de la línea de tiempo. [Dentro del motor de animación](guide:animation-engine) explica estas reglas en detalle.

## 5. Un solo reloj, en cada fotograma {#clock}

Una imagen animada tiene un único `AnimationController`, el reloj de Flutter sincronizado con vsync, cuya duración es la de la línea de tiempo. En cada tick, el tiempo transcurrido se calcula a partir del valor del controlador y se pasa a `timeline.seek(t)`. Cada animación activa calcula su valor para ese instante exacto y lo escribe en el hueco animado de su atributo. Después, el widget se reconstruye y un nuevo painter dibuja el fotograma.

Esto hace que el motor se base en seek y no en deltas: un fotograma es una función pura de `t`. Pausar detiene el controlador, hacer seek lo mueve, cambiar la velocidad modifica su duración e invertir el sentido lo hace correr hacia atrás, pero nada de eso necesita código especial en las propias animaciones. El inspector de DevTools controla ese mismo reloj, y por eso hacer seek desde DevTools no crea una segunda línea de tiempo.

## 6. El pintado {#painting}

`AnimatedSvgPainter` es un `CustomPainter`. Cada llamada a `paint()` actualiza los valores que dependen del viewport, prepara sus cachés, construye el resolvedor de la cascada, aplica la matriz del viewBox y de `preserveAspectRatio` y recorre el árbol. Para cada nodo, el orden es fijo:

```flow
display y visibility
guardar el canvas y aplicar la transformación
viewports anidados
trazado de recorte
capa de máscara
pasadas de filtro
el contenido propio del nodo
sus hijos y, al final, restaurar
```

Las capas son caras, así que el painter solo abre una con `saveLayer` cuando un grupo la necesita: opacidad por debajo de 1, `isolation`, un modo de fusión o un filtro. En cambio, la opacidad de una forma suelta se integra en el alfa de su pintura, lo que no cuesta nada extra. Los trazados de recorte se combinan en una sola llamada a `clipPath` con antialiasing.

El painter guarda en caché lo que es costoso reconstruir: hasta 128 shaders de degradado, 64 imágenes de patrón y 512 párrafos de texto con el layout ya calculado. Las cachés se reutilizan mientras el tiempo está detenido y se vacían cuando avanza, porque un degradado o un fragmento de texto animado puede cambiar en el siguiente fotograma.

## 7. Entradas laterales: imágenes, fuentes y scripts {#side-inputs}

Hay tres cosas que llegan de forma asíncrona y provocan un repintado cuando están listas. Las imágenes referenciadas por `<image>` y `feImage` se cargan desde assets, la red, data URIs o archivos. Las fuentes declaradas con `@font-face` las decodifica el paquete [woff2](page:docs#woff2) y se registran con el `FontLoader` de Flutter. Y los scripts se ejecutan en un runtime de QuickJS, que escribe atributos en el mismo DOM que lee el painter; [SVGator y JavaScript](guide:svgator-and-javascript) explica ese puente.

Los filtros que necesitan cálculos por píxel sobre una imagen, como la iluminación y el desplazamiento, se calculan una sola vez a partir de los píxeles en bruto, después de decodificar la imagen, y no en cada fotograma.

## 8. Hooks de depuración {#debugging}

En las compilaciones debug, cada renderizador se da de alta en un pequeño registro que guarda referencias débiles, y el paquete expone extensiones de servicio bajo `ext.full_svg_flutter`. La extensión FullSVG para DevTools las usa para listar renderizadores, explorar el DOM, controlar el reloj y resaltar nodos. El registro está dentro de un `assert`, así que las compilaciones release lo eliminan al compilar. [La guía del inspector de DevTools](guide:devtools-inspector) lo muestra en acción.

## Cuánto cuesta {#performance}

El repositorio contiene una única prueba de estrés registrada: una escena con 3074 elementos y 1667 animaciones simultáneas, reproducida durante 60 segundos en macOS en modo release junto a Chrome reproduciendo el mismo archivo. El motor promedió 36,2 fotogramas por segundo frente a los 30,1 de Chrome, con un tiempo de fotograma en el percentil 99 de 38,5 ms frente a 50,1 ms, aunque su fotograma más lento tardó más: 107 ms frente a 58 ms. La medición se hizo en abril de 2026 con la versión 1.0.2, en una máquina que no quedó registrada, así que tómala como una indicación y no como un benchmark de la versión actual.

Los assets habituales, como iconos, ilustraciones e indicadores de carga, son órdenes de magnitud más ligeros que esa escena. Las reglas prácticas son sencillas: deja que los archivos estáticos sigan el camino estático, limita a zonas pequeñas los filtros por píxel animados, como la turbulencia, y haz pruebas en el dispositivo más lento que soportes.

## Dónde leer el código {#source}

| Etapa | Archivos en `lib/` |
|---|---|
| Enrutado | `svg.dart`, `src/animation/animation_detector.dart` |
| Parseo | `src/animation/svg_parser.dart`, `src/animation/svg_dom.dart` |
| Cascada | `src/animation/css_cascade.dart`, `src/animation/css_selectors.dart` |
| De CSS a SMIL | `src/animation/css_to_smil_converter.dart` |
| Línea de tiempo | `src/animation/smil/smil_timeline.dart` |
| Reloj | `src/animation/animated_svg_picture_lifecycle.dart` |
| Pintado | `src/animation/animated_svg_painter.dart`, `src/animation/animated_svg_painter_tree.dart` |
| Filtros | `src/animation/svg_filters_registry_pipeline.dart` |
| JavaScript | `src/animation/svg_js_bridge.dart` |

El código fuente está en [GitHub](https://github.com/denisnadey/flutter_full_svg_support), con licencia MIT.

---
title: "Dentro del motor de animación: tiempos SMIL, easing y path morphing"
nav: Motor de animación
description: "Cómo full_svg_flutter resuelve inicios SMIL y cadenas syncbase, calcula keySplines, aplica el ritmo paced, apila animaciones aditivas y hace path morphing."
---

Cada fotograma animado de full_svg_flutter sale de una sola pregunta: dado un instante `t`, ¿qué valor tiene cada atributo animado? Esta página explica cómo la responde el motor, desde los tiempos de inicio hasta las curvas de easing, el path morphing y el movimiento a lo largo de un trazado. Describe la versión 1.6.1.

## Temporización SMIL {#smil-timing}

Una animación SMIL empieza en su tiempo `begin` y se ejecuta durante su duración activa. Un `begin` puede ser un desfase como `2s`, una referencia a otra animación como `intro.end+0.5s`, `fade.begin` o `loop.repeat(2)`, un evento como `click`, o `indefinite`, que espera a un script o a un evento.

Las referencias convierten las animaciones de un documento en un grafo de dependencias. `SvgTimeline` lo resuelve antes del primer fotograma: detecta ciclos, hace hasta diez pasadas y se queda con el tiempo más temprano cuando compiten varios inicios. Un valor syncbase como `a.end+1s` se resuelve como el inicio de `a`, más su duración multiplicada por su número de repeticiones, más el desfase.

Los inicios por evento funcionan de otra manera. Una animación que espera un `click` empieza sin resolver; cuando un toque alcanza su elemento, su inicio pasa a ser el tiempo actual más el desfase. Incluso con `autoPlay: false`, el reloj sigue corriendo para estas animaciones, de modo que puedan reaccionar.

La duración activa es `dur` multiplicado por `repeatCount`, limitada por `repeatDur` y por un desfase en `end`. Cuando termina, `fill="freeze"` mantiene el último valor, también con repeticiones fraccionarias como `repeatCount="2.5"`, mientras que el valor por defecto, `remove`, vacía el hueco animado para que vuelva a verse el valor original.

```figure-timeline
Tres animaciones en una misma línea de tiempo: #fade dura dos segundos y se congela, #slide empieza medio segundo después de que termine #fade y se repite dos veces, y #pulse espera un clic. La línea vertical es el reloj que hace seek en todas ellas.
```

## Interpolación y calcMode {#calc-mode}

Entre dos valores, `calcMode` decide cómo se traduce el tiempo en progreso:

- `linear` da a cada intervalo de `values` la misma parte del tiempo, o la que fije `keyTimes`.
- `discrete` salta de un valor a otro sin interpolar.
- `paced` calcula `keyTimes` a partir de las distancias entre valores, así que el cambio se produce a velocidad constante. El motor mide distancias entre números, longitudes, colores, trazados y transformaciones.
- `spline` aplica easing a cada intervalo con una curva de Bézier cúbica tomada de `keySplines`, como `cubic-bezier()` en CSS.

```figure-calc-modes
Los mismos valores con cuatro calcMode distintos. El navegador anima cada punto con el calcMode que indica su panel, usando exactamente los atributos que se muestran, así que puedes ver cómo linear cambia de velocidad entre intervalos, paced se mantiene constante, spline acelera y frena con suavidad y discrete salta.
```

Una spline se define mediante `x(s)` e `y(s)`, pero la animación conoce `x`, que es el tiempo, y necesita `y`. El motor primero despeja `s` en `x(s) = t` con el método de Newton, con un máximo de ocho iteraciones y una tolerancia de una millonésima, y después evalúa `y(s)`. La idea, simplificada:

```dart
double bezier(double s, double p1, double p2) =>
    3 * (1 - s) * (1 - s) * s * p1 + 3 * (1 - s) * s * s * p2 + s * s * s;

double slope(double s, double p1, double p2) =>
    3 * (1 - s) * (1 - s) * p1 + 6 * (1 - s) * s * (p2 - p1) + 3 * s * s * (1 - p2);

double ease(double t, double x1, double y1, double x2, double y2) {
  var s = t;
  for (var i = 0; i < 8; i++) {
    final error = bezier(s, x1, x2) - t;
    if (error.abs() < 1e-6) break;
    final d = slope(s, x1, x2);
    if (d.abs() < 1e-6) break;
    s -= error / d;
  }
  return bezier(s, y1, y2);
}
```

## Qué se puede interpolar {#interpolators}

- **Los números y las longitudes** conservan sus unidades. Desde la 1.5.1, un porcentaje sigue siendo un porcentaje durante la interpolación, la composición aditiva y la temporización paced.
- **Los colores** se interpolan canal a canal en sRGB de 8 bits, alfa incluido.
- **Las listas de transformaciones** se interpolan función a función cuando las dos listas tienen la misma forma, y mediante descomposición de matrices cuando no la tienen.
- **Las listas de números** de distinta longitud no se pueden interpolar, así que cambian en el punto medio, como en los navegadores.
- **Los trazados** tienen sus propias reglas, que se describen más abajo.

## Animación aditiva y acumulativa {#composition}

Varias animaciones pueden apuntar al mismo atributo. El motor calcula cada una en tres pasos: el valor en bruto para el tiempo actual, después `accumulate="sum"`, que suma el valor final una vez por cada repetición completada, y después `additive="sum"`, que suma el resultado al valor de debajo en lugar de sustituirlo. Las animaciones de un mismo atributo se aplican en el orden del documento, primero SMIL y después CSS, así que una animación que sustituye reinicia la pila y cada una que suma se añade a ella. `<animateMotion>` usa el mismo mecanismo: añade una traslación y una rotación a la transformación del elemento.

## Path morphing {#path-morphing}

El morphing anima el atributo `d` de una forma a otra. Dos trazados se pueden interpolar cuando tienen el mismo número de segmentos y el mismo comando en cada posición, la misma regla que aplica el path blender de Chrome. Después, el motor convierte ambos en segmentos de Bézier cúbicos absolutos, divide los arcos en trozos de 90 grados como máximo e interpola cada punto de control.

Cuando la estructura no coincide, la interpolación suave es imposible y la animación salta de un trazado al otro en el punto medio. La regla afecta al archivo, no al motor, así que la solución está en el asset: exporta las dos formas desde la misma herramienta con el mismo número de puntos, o convierte cada segmento en una curva cúbica.

```figure-morph
A la izquierda, un triángulo y un círculo dibujados con doce segmentos cúbicos cada uno; el punto de ancla i viaja hasta el punto de ancla i. En el centro, el resultado, interpolado por tu navegador con la misma regla. A la derecha, un triángulo hecho de líneas y un círculo hecho de arcos no coinciden, así que la forma salta en el punto medio en lugar de transformarse.
```

## Motion paths {#motion-paths}

`<animateMotion>` mueve un elemento a lo largo de un trazado definido por su atributo `path`, una referencia `<mpath>`, una lista de `values` o `from`, `to` y `by`. El motor mide el trazado con `PathMetrics` de Flutter, así que las posiciones se espacian según la longitud de arco real y no según el parámetro de la curva, y lee la posición y la tangente en `length × progress`.

`rotate="auto"` orienta el elemento según la tangente, `auto-reverse` le suma 180 grados y un número fija el ángulo. `keyPoints` y `keyTimes` juntos eligen en qué punto del trazado está el elemento en momentos concretos, lo que permite que un objeto frene en una curva sin cambiar el trazado. El resultado se escribe en la transformación del elemento como una traslación y una rotación.

## Los keyframes CSS se convierten en SMIL {#css-to-smil}

Las animaciones CSS no tienen un segundo motor. `CssToSmilConverter` las traduce al modelo SMIL:

| CSS | En el modelo SMIL |
|---|---|
| Una regla `@keyframes` | Una animación por propiedad animada, con `values` y `keyTimes` |
| `cubic-bezier()` y palabras clave como `ease-in-out` | `keySplines`, por fotograma clave si cada uno define la suya |
| `steps(n, start)` y `steps(n, end)` | Temporización por pasos |
| `animation-iteration-count` | `repeatCount`, `infinite` incluido |
| `animation-delay`, también con valores negativos | `begin` |
| `animation-direction` | Sentido de reproducción por iteración |
| `animation-fill-mode` | `freeze`, `backwards`, `both` o `remove` |
| `animation-play-state: paused` | La animación deja de actualizarse |

Los números, los colores y las transformaciones se interpolan de forma continua; las demás propiedades cambian de forma discreta. Las transformaciones 3D se componen como una matriz 4×4 completa con `perspective` y el origen de la transformación, y después se aplanan a una matriz 2D para el canvas de Flutter.

## Por qué cada fotograma es reproducible {#determinism}

Como cada valor es una función de `t` y nada se acumula entre fotogramas, el mismo instante produce siempre la misma imagen. Eso es lo que hace sencillo el controlador: hacer seek hacia atrás, reproducir al revés y cambiar la velocidad no son más que formas distintas de elegir `t`. También mantiene estables los golden tests y permite que el inspector de DevTools pause cualquier renderizador en un fotograma exacto.

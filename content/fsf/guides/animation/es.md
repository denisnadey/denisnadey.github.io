---
title: "SVG animado en Flutter: SMIL, keyframes CSS y control de reproducción"
nav: Animación y reproducción
description: "Reproduce SVG animados con SMIL y CSS en Flutter con FSvgPicture, y pausa, haz seek, cambia la velocidad, invierte o cambia de vista con AnimatedSvgController."
---

Flutter pinta bien los trazados vectoriales, pero un SVG animado es más que trazados: lleva su propia línea de tiempo. full_svg_flutter reproduce esa línea de tiempo tal como está escrita, ya use el archivo elementos SMIL, `@keyframes` de CSS o un script. Esta guía explica cómo reproducir archivos animados y cómo controlarlos desde Dart.

## Reproduce un archivo animado {#play}

Usa el mismo widget que para los archivos estáticos. `FSvgPicture` encuentra la animación y la inicia:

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

| Argumento | Qué hace |
|---|---|
| `autoPlay` | Inicia la animación en cuanto el archivo está listo; `true` por defecto |
| `playbackRate` | Multiplicador de velocidad: `0.5` es la mitad de velocidad y `2.0`, el doble |
| `initialTime` | Inicia la línea de tiempo en una posición dada |
| `backgroundColor` | Pinta un fondo detrás del contenido animado |

## Animación SMIL {#smil}

SMIL es el modelo de animación integrado en el propio SVG. Elementos como `<animate>` van dentro de la forma que modifican, y sus atributos de temporización describen cuándo y cómo:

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

full_svg_flutter implementa `<animate>`, `<animateTransform>`, `<animateMotion>` con `<mpath>`, `<set>` y `<animateColor>`, junto con el modelo de temporización que los rodea: inicios por desfase, por syncbase y por evento, `dur`, `repeatCount`, `repeatDur`, desfases en `end`, `fill="freeze"`, `keyTimes`, `keySplines`, `keyPoints`, todos los `calcMode` y la animación aditiva y acumulativa. [Dentro del motor de animación](guide:animation-engine) explica cómo se calcula cada pieza.

## Animación CSS {#css-animation}

Muchas herramientas exportan CSS en lugar de SMIL. Las reglas del elemento `<style>` del documento también se ejecutan:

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

Se admiten `@keyframes` con funciones de temporización por fotograma clave y `steps()`, todas las propiedades `animation-*`, incluidas `animation-direction`, `animation-fill-mode` y `animation-play-state`, las transformaciones 2D y las 3D aplanadas a una matriz 2D, `var()` y `calc()` dentro de los valores de animación, y las reglas dentro de `@media`. El motor lo convierte todo al mismo modelo de animación que SMIL, así que el CSS y el SMIL de un mismo archivo comparten un único reloj. Desde la versión 1.6.0, `prefers-reduced-motion` sigue el ajuste de la plataforma, como Reducir movimiento en iOS o Quitar animaciones en Android, de modo que los archivos que lo respetan, como los avatares de DiceBear, se quedan quietos para quien ha pedido menos movimiento.

## Control de reproducción {#playback-control}

Para botones, sliders o para recorrer la animación arrastrando, usa `AnimatedSvgPicture` con un `AnimatedSvgController`. El controlador es un `ChangeNotifier`, así que libéralo junto con su `State`:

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

| Llamada | Efecto |
|---|---|
| `pause()`, `resume()`, `togglePlayPause()` | Detiene y reanuda el reloj |
| `seek(Duration)` | Salta a una posición de la línea de tiempo |
| `restart()` | Vuelve a cero y reanuda |
| `setPlaybackRate(double)` | Cambia la velocidad, por ejemplo `0.25` para cámara lenta |
| `reverse()`, `forward()`, `toggleDirection()` | Cambia el sentido del tiempo |
| `switchToView(String?)` | Muestra una `<view>` del SVG; `null` vuelve al viewBox raíz |

El controlador expone su estado como `isPaused`, `playbackRate`, `isReversed`, `availableViews` y `currentTimeMs`, y notifica a sus listeners cuando ese estado cambia, así que un botón de reproducción puede reconstruirse solo:

```dart
controller.addListener(() => setState(() {}));
```

```figure-showreel
Prueba aquí el mismo modelo de controlador. El navegador reproduce un único archivo SVG, y cada botón mueve un reloj compartido al que las animaciones SMIL y CSS se ajustan mediante seek, igual que AnimatedSvgController controla el renderizador. La línea bajo los botones muestra la llamada de Dart equivalente.
```

## Vistas SVG {#views}

Un SVG puede definir viewports con nombre mediante `<view id="detail" viewBox="…">`. El controlador los enumera y cambia de uno a otro, algo muy práctico para una misma ilustración con varios encuadres:

```dart
print(controller.availableViews); // [intro, detail, outro]
controller.switchToView('detail');
controller.switchToView(null);    // back to the root viewBox
```

## Movimiento reducido {#reduced-motion}

Las animaciones CSS envueltas en `@media (prefers-reduced-motion: no-preference)` ya siguen el ajuste del sistema. En los archivos SMIL, comprueba tú mismo el ajuste y empieza en pausa:

```dart
FSvgPicture.asset(
  'assets/animations/hero.svg',
  autoPlay: !MediaQuery.disableAnimationsOf(context),
)
```

## Interacción y enlaces {#interaction}

Los SVG animados pueden reaccionar al usuario. El hit testing sigue la geometría real de las formas, los trazos, el texto y las instancias de `<use>`, y respeta `pointer-events`; `:hover` y `:active` de CSS se aplican a los elementos que tienen `id`; y SMIL puede iniciar una animación con un evento, como en `begin="click"`. Los enlaces del documento llegan a tu código a través de `onLinkTap`:

```dart
AnimatedSvgPicture.asset(
  'assets/map.svg',
  onLinkTap: (link) => debugPrint('Tapped ${link.href}'),
)
```

## Cuando una animación no se ve bien {#debugging}

Primero abre el mismo archivo en un navegador y compara. Si hay diferencias, el [inspector FullSVG para DevTools](guide:devtools-inspector) muestra el DOM en vivo, los valores animados de los atributos y la línea de tiempo del renderizador que está en pantalla, y te permite pausarlo y hacer seek. Si la diferencia está en el motor, [abre un issue](https://github.com/denisnadey/flutter_full_svg_support/issues) con el SVG adjunto.

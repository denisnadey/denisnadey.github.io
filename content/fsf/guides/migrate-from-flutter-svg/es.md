---
title: "Migrar de flutter_svg a full_svg_flutter"
nav: Migrar desde flutter_svg
description: "Pasa una app Flutter de flutter_svg a full_svg_flutter: un import para el SVG estático, FSvgPicture para los archivos animados y qué cambia por dentro."
---

flutter_svg es la forma estándar de mostrar SVG estático en Flutter, y full_svg_flutter está diseñado para que dejarlo te lleve minutos. Los usos estáticos conservan su código; los archivos animados pasan a un único widget nuevo. Esta guía recorre el cambio y las pocas cosas que conviene revisar después.

## Por qué migrar {#why}

Suele haber tres motivos:

- **SVG animado.** flutter_svg renderiza el primer fotograma de un archivo animado e ignora su animación SMIL y CSS. full_svg_flutter la reproduce.
- **Fidelidad de renderizado.** El mismo motor dibuja los archivos estáticos, así que los iconos y las ilustraciones cuentan con las 17 primitivas de filtro, máscaras de luminancia y alfa, `textPath` y texto bidireccional.
- **Un solo paquete para los dos.** El SVG estático y el animado comparten una dependencia, una familia de API y una caché.

## Paso 1: cambia la dependencia {#dependency}

```yaml
# Before
dependencies:
  flutter_svg: ^2.0.0

# After
dependencies:
  full_svg_flutter: ^1.6.1
```

Puedes quitar flutter_svg por completo: full_svg_flutter exporta su propio `SvgPicture` con la misma API.

## Paso 2: cambia los imports {#imports}

```dart
// Before
import 'package:flutter_svg/flutter_svg.dart';

// After
import 'package:full_svg_flutter/full_svg_flutter.dart';
```

Para el SVG estático, esa es toda la migración. Llamadas como `SvgPicture.asset`, `SvgPicture.network`, `SvgPicture.string` y `SvgPicture.memory`, junto con `ColorMapper`, `SvgTheme` y los loaders, conservan sus firmas.

## Paso 3: pasa los archivos animados a FSvgPicture {#animated}

`SvgPicture` es estático por diseño. Donde un archivo tenga animación, usa `FSvgPicture`, que la detecta y la reproduce:

```dart
// Static: SvgPicture keeps working
SvgPicture.asset('assets/icon.svg')

// Animated: FSvgPicture plays SMIL, CSS and scripts
FSvgPicture.asset('assets/spinner.svg')
FSvgPicture.asset('assets/hero.svg', autoPlay: true, playbackRate: 1.0)
```

Si no tienes claro qué archivos tienen animación, usa `FSvgPicture` en todas partes: un archivo estático no cuesta nada de más.

## Paso 4: añade control de reproducción donde haga falta {#controller}

```dart
final controller = AnimatedSvgController();

AnimatedSvgPicture.asset(
  'assets/loader.svg',
  controller: controller,
  autoPlay: false,
);

controller.resume();
controller.seek(const Duration(seconds: 2));
controller.setPlaybackRate(0.5);
```

Libera el controlador en `State.dispose`. [Animación y reproducción](guide:animation) recoge la API completa del controlador.

## Compatibilidad de la API {#api}

| flutter_svg | full_svg_flutter | Estado |
|---|---|---|
| `SvgPicture.asset`, `.network`, `.string`, `.memory`, `.file` | `SvgPicture` con los mismos constructores | Mismas firmas |
| `ColorMapper`, `SvgTheme` | `ColorMapper`, `SvgTheme` | Igual |
| `SvgAssetLoader`, `SvgNetworkLoader`, `SvgFileLoader`, `SvgStringLoader` | Los mismos loaders | Igual |
| Subclases propias de `BytesLoader` | Se pasan a `SvgPicture` como antes | Compatible |
| `renderingStrategy` | Se acepta | Se mantiene por compatibilidad, sin efecto |
| Sin animación | `FSvgPicture`, `AnimatedSvgPicture`, `AnimatedSvgController` | Nuevo |

## Qué cambia por dentro {#under-the-hood}

flutter_svg compila el SVG a comandos de dibujo de vector_graphics. full_svg_flutter no usa vector_graphics en absoluto: `SvgPicture` parsea el documento en el DOM propio del motor y lo pinta una vez dentro de un `RepaintBoundary`. Esto tiene dos efectos prácticos.

Primero, el renderizado puede variar allí donde flutter_svg era aproximado, sobre todo en filtros, máscaras y texto, así que los tests de capturas de pantalla o los golden tests pueden necesitar nuevas imágenes de referencia. Segundo, los archivos precompilados con `vector_graphics_compiler` no tienen equivalente aquí; usa como assets los archivos `.svg` originales.

`svg.cache` sigue disponible para `SvgPicture`: una caché LRU de archivos cargados, con 100 entradas por defecto.

## Preguntas habituales {#issues}

**Mi SVG estático se ve distinto después de migrar.** Abre el mismo archivo en un navegador. Si full_svg_flutter no coincide con el navegador, es un bug que merece la pena [reportar con el archivo adjunto](https://github.com/denisnadey/flutter_full_svg_support/issues).

**Mi SVG animado sigue sin moverse.** Probablemente se renderiza con `SvgPicture`, que es estático por diseño. Usa `FSvgPicture` o `AnimatedSvgPicture`.

**¿Pueden convivir flutter_svg y full_svg_flutter en la misma app?** Pueden, pero los dos exportan `SvgPicture`, así que necesitarías un prefijo en el import. Migrar del todo es más sencillo.

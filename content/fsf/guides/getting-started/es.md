---
title: "Primeros pasos con full_svg_flutter: renderiza SVG en Flutter"
nav: Primeros pasos
description: "Instala full_svg_flutter, renderiza SVG estático y animado desde assets, red, strings y bytes, y ajusta su tamaño, tema y etiqueta para lectores de pantalla."
---

full_svg_flutter renderiza archivos SVG directamente dentro de Flutter: iconos estáticos nítidos y escenas totalmente animadas, con el mismo widget. Esta guía te lleva de un `pubspec.yaml` vacío a un SVG accesible y adaptado a tu tema en pantalla. Está escrita para la versión 1.6.1, que necesita Flutter 3.32 o posterior.

## Instalación {#install}

Añade el paquete con un solo comando:

```bash
flutter pub add full_svg_flutter
```

O decláralo tú mismo en `pubspec.yaml`:

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

El paquete depende de quickjs_engine, el motor JavaScript que ejecuta los archivos SVG que contienen `<script>`. Es un plugin de Flutter normal: `flutter run` y `flutter build` compilan su puente nativo junto con tu app, así que no tienes que instalar a mano CMake, el NDK ni ninguna otra toolchain.

Registra como assets los archivos SVG que incluyas en la app:

```yaml
flutter:
  assets:
    - assets/icons/
    - assets/animations/logo.svg
```

## Tu primer SVG {#first-svg}

Importa el paquete y renderiza un archivo con `FSvgPicture`:

```dart
import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/animations/logo.svg',
  width: 210,
  semanticsLabel: 'Animated logo',
)
```

`FSvgPicture` es el widget de uso diario. Lee el documento, busca marcadores de animación y elige un renderizador: el camino estático para iconos e ilustraciones, y el runtime animado cuando encuentra SMIL, animación CSS o un script. La misma línea de código sirve para los dos tipos de archivo, y los argumentos de animación simplemente se ignoran cuando el archivo es estático.

```figure-routing
FSvgPicture busca marcadores de animación una sola vez, al parsear el documento. Los archivos estáticos van a SvgPicture, que pinta una vez y guarda el resultado en caché; los animados van a AnimatedSvgPicture, que ejecuta una línea de tiempo.
```

## Qué widget usar {#widgets}

| Situación | Widget | Por qué |
|---|---|---|
| No sabes si el archivo tiene animación | `FSvgPicture` | Detecta la animación y elige el renderizador |
| Iconos, logotipos e ilustraciones estáticos | `SvgPicture` | La API de flutter_svg; se pinta una vez y queda en caché |
| Reproducción, pausa, seek, velocidad, sentido inverso o vistas | `AnimatedSvgPicture` | Acepta un `AnimatedSvgController` |
| Migrar código estático desde flutter_svg | `SvgPicture` | Normalmente solo cambia el import |
| Una exportación JS de SVGator o un script inline | `FSvgPicture` | Ejecuta el script en el motor QuickJS incluido |

## Carga desde cualquier origen {#sources}

Todos los widgets ofrecen los mismos cinco constructores:

```dart
FSvgPicture.asset('assets/hero.svg')
FSvgPicture.network('https://example.com/hero.svg')
FSvgPicture.string(rawSvg)
FSvgPicture.memory(bytes)
FSvgPicture.file(file)
```

Un SVG de la red puede mostrar un placeholder mientras se descarga y un widget alternativo si falla, y acepta cabeceras para peticiones autenticadas:

```dart
FSvgPicture.network(
  'https://example.com/hero.svg',
  headers: {'Authorization': 'Bearer $token'},
  placeholderBuilder: (context) => const CircularProgressIndicator(),
  errorBuilder: (context, error, stackTrace) => const Icon(Icons.broken_image),
)
```

`FSvgPicture.file` está pensado para las plataformas nativas, porque los navegadores no permiten el acceso a `file://`.

## Tamaño y layout {#layout}

Un widget SVG calcula su tamaño igual que una imagen. Dale un `width` y un `height`, o colócalo en una caja de tamaño estable, y elige cómo encaja el viewBox en esa caja:

```dart
SizedBox.square(
  dimension: 48,
  child: FSvgPicture.asset(
    'assets/icons/profile.svg',
    fit: BoxFit.contain,
    alignment: Alignment.center,
  ),
)
```

`matchTextDirection` refleja la imagen en los layouts de derecha a izquierda. `allowDrawingOutsideViewBox` y `clipBehavior` deciden si lo pintado puede salirse del viewBox.

## Colores y temas {#colors}

Hay tres formas de cambiar los colores de un SVG, de la más tosca a la más precisa.

`colorFilter` tiñe todos los píxeles pintados, lo que va bien para iconos de un solo color:

```dart
FSvgPicture.asset(
  'assets/icons/bell.svg',
  colorFilter: const ColorFilter.mode(Colors.red, BlendMode.srcIn),
)
```

`SvgTheme` proporciona `currentColor`, así que los archivos dibujados con `fill="currentColor"` siguen tu tema:

```dart
FSvgPicture.asset(
  'assets/icons/check.svg',
  theme: const SvgTheme(currentColor: Colors.green),
)
```

`ColorMapper` sustituye colores concretos del original y deja intacto el resto de la ilustración:

```dart
class BrandColors extends ColorMapper {
  const BrandColors(this.primary);
  final Color primary;

  @override
  Color substitute(String? id, String elementName, String attributeName, Color color) {
    return color == const Color(0xFF0057FF) ? primary : color;
  }
}
```

## Accesibilidad {#accessibility}

Dale un `semanticsLabel` a los SVG que transmiten información y oculta los decorativos a los lectores de pantalla:

```dart
FSvgPicture.asset('assets/success.svg', semanticsLabel: 'Payment completed')
FSvgPicture.asset('assets/background-shape.svg', excludeFromSemantics: true)
```

El motor también lee el `<title>` y el `<desc>` del propio documento y los expone al árbol de semántica de Flutter como etiqueta y como sugerencia.

## Plataformas {#platforms}

full_svg_flutter funciona en Android, iOS, macOS, Windows, Linux y la web, incluido `flutter build web --wasm`. Todo se renderiza y se anima en todas partes, con tres excepciones en la web: se omite el `<script>` de los SVG, las fuentes WOFF y WOFF2 comprimidas de `@font-face` no se decodifican y `file://` no está disponible. En las demás plataformas, los scripts se ejecutan en QuickJS; [SVGator y JavaScript](guide:svgator-and-javascript) explica cómo.

## Claves de rendimiento {#performance}

- Para los archivos que van dentro de la app, usa assets: la carga es predecible y no necesita red. `SvgPicture` guarda los archivos cargados en `svg.cache`, una caché LRU de 100 entradas por defecto cuyo tamaño puedes cambiar con `svg.cache.maximumSize = 200;`.
- Los SVG estáticos se pintan una vez y se guardan en un repaint boundary, así que solo se repintan cuando cambia su layout.
- Da a los SVG grandes un tamaño estable con `SizedBox` o `AspectRatio`.
- Las cadenas largas de filtros y los cientos de elementos animados consumen tiempo de fotograma en los dispositivos de gama baja, así que haz pruebas en el dispositivo más lento que soportes.

Después, [anima y controla la reproducción](guide:animation), o lee [cómo funciona el motor](guide:how-it-works) por dentro.

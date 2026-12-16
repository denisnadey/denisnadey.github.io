---
title: "Migracja z flutter_svg na full_svg_flutter"
nav: Migracja z flutter_svg
description: "Przenieś aplikację Flutter z flutter_svg na full_svg_flutter: jeden import dla statycznych SVG, FSvgPicture dla animowanych i to, co zmienia się pod maską."
---

flutter_svg to standardowy sposób na wyświetlanie statycznych SVG we Flutterze, a full_svg_flutter zaprojektowano tak, żeby przesiadka zajmowała minuty. Statyczne wywołania zachowują swój kod, a animowane pliki przechodzą na jeden nowy widget. Ten przewodnik prowadzi przez całą zmianę i kilka rzeczy, które warto potem sprawdzić.

## Po co migrować {#why}

Zwykle zaczyna się od jednego z trzech powodów:

- **Animowane SVG.** flutter_svg renderuje pierwszą klatkę animowanego pliku i ignoruje jego animacje SMIL i CSS. full_svg_flutter je odtwarza.
- **Wierność renderowania.** Ten sam silnik rysuje pliki statyczne, więc ikony i ilustracje dostają wszystkie 17 prymitywów filtrów, maski luminancji i alfa, `textPath` i tekst dwukierunkowy.
- **Jeden pakiet do obu zadań.** Statyczne i animowane SVG dzielą jedną zależność, jedną rodzinę API i jeden cache.

## Krok 1: podmień zależność {#dependency}

```yaml
# Before
dependencies:
  flutter_svg: ^2.0.0

# After
dependencies:
  full_svg_flutter: ^1.6.1
```

flutter_svg możesz usunąć całkowicie: full_svg_flutter eksportuje własny `SvgPicture` z tym samym API.

## Krok 2: zmień importy {#imports}

```dart
// Before
import 'package:flutter_svg/flutter_svg.dart';

// After
import 'package:full_svg_flutter/full_svg_flutter.dart';
```

Dla statycznych SVG to cała migracja. Wywołania takie jak `SvgPicture.asset`, `SvgPicture.network`, `SvgPicture.string` i `SvgPicture.memory` – razem z `ColorMapper`, `SvgTheme` i loaderami – zachowują swoje sygnatury.

## Krok 3: przenieś animowane pliki na FSvgPicture {#animated}

`SvgPicture` z założenia pozostaje statyczny. Tam, gdzie plik jest animowany, użyj `FSvgPicture`, który wykryje animację i ją odtworzy:

```dart
// Static: SvgPicture keeps working
SvgPicture.asset('assets/icon.svg')

// Animated: FSvgPicture plays SMIL, CSS and scripts
FSvgPicture.asset('assets/spinner.svg')
FSvgPicture.asset('assets/hero.svg', autoPlay: true, playbackRate: 1.0)
```

Jeśli nie wiesz, które pliki są animowane, używaj `FSvgPicture` wszędzie: plik statyczny nic przez to dodatkowo nie kosztuje.

## Krok 4: dodaj sterowanie odtwarzaniem tam, gdzie trzeba {#controller}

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

Zwolnij kontroler w `State.dispose`. Pełne API kontrolera znajdziesz w przewodniku [Animacja i odtwarzanie](guide:animation).

## Zgodność API {#api}

| flutter_svg | full_svg_flutter | Stan |
|---|---|---|
| `SvgPicture.asset`, `.network`, `.string`, `.memory`, `.file` | `SvgPicture` z tymi samymi konstruktorami | Te same sygnatury |
| `ColorMapper`, `SvgTheme` | `ColorMapper`, `SvgTheme` | Bez zmian |
| `SvgAssetLoader`, `SvgNetworkLoader`, `SvgFileLoader`, `SvgStringLoader` | Te same loadery | Bez zmian |
| Własne podklasy `BytesLoader` | Przekazywane do `SvgPicture` tak jak dotąd | Zgodne |
| `renderingStrategy` | Akceptowany | Zachowany dla zgodności, bez efektu |
| Brak animacji | `FSvgPicture`, `AnimatedSvgPicture`, `AnimatedSvgController` | Nowe |

## Co zmienia się pod maską {#under-the-hood}

flutter_svg kompiluje SVG do poleceń rysowania vector_graphics. full_svg_flutter w ogóle nie używa vector_graphics: `SvgPicture` parsuje dokument do własnego DOM silnika i rysuje go raz wewnątrz `RepaintBoundary`. Wynikają z tego dwie praktyczne konsekwencje.

Po pierwsze, renderowanie może się różnić tam, gdzie flutter_svg był przybliżony – głównie w filtrach, maskach i tekście – więc testy na zrzutach ekranu albo testy golden mogą wymagać nowych wzorców. Po drugie, pliki prekompilowane przez `vector_graphics_compiler` nie mają tu odpowiednika; jako assety trzymaj oryginalne pliki `.svg`.

`svg.cache` nadal działa dla `SvgPicture`: to cache LRU załadowanych plików, domyślnie na 100 wpisów.

## Częste pytania {#issues}

**Po migracji moje statyczne SVG wygląda inaczej.** Otwórz ten sam plik w przeglądarce. Jeśli full_svg_flutter różni się od przeglądarki, to błąd, który warto [zgłosić razem z plikiem](https://github.com/denisnadey/flutter_full_svg_support/issues).

**Moje animowane SVG nadal się nie rusza.** Prawdopodobnie renderuje je `SvgPicture`, który z założenia jest statyczny. Użyj `FSvgPicture` albo `AnimatedSvgPicture`.

**Czy flutter_svg i full_svg_flutter mogą działać w jednej aplikacji?** Mogą, ale oba eksportują `SvgPicture`, więc potrzebny byłby prefiks importu. Pełna migracja jest prostsza.

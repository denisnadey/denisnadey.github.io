---
title: "Pierwsze kroki z full_svg_flutter: renderowanie SVG we Flutterze"
nav: Pierwsze kroki
description: "Zainstaluj full_svg_flutter, renderuj statyczne i animowane SVG z assetów, sieci, stringów i bajtów, a potem ustaw rozmiar, motyw i opis dla czytników ekranu."
---

full_svg_flutter renderuje pliki SVG bezpośrednio we Flutterze: ostre statyczne ikony i w pełni animowane sceny, tym samym widgetem. Ten przewodnik prowadzi od pustego `pubspec.yaml` do SVG na ekranie – dopasowanego do motywu i dostępnego. Opisuje wersję 1.6.1, która wymaga Fluttera 3.32 lub nowszego.

## Instalacja {#install}

Dodaj pakiet jednym poleceniem:

```bash
flutter pub add full_svg_flutter
```

Albo zadeklaruj go ręcznie w `pubspec.yaml`:

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Pakiet zależy od quickjs_engine – silnika JavaScript, który uruchamia pliki SVG zawierające `<script>`. To zwykły plugin Fluttera: `flutter run` i `flutter build` kompilują jego natywny most razem z aplikacją, więc nie trzeba ręcznie instalować CMake, NDK ani żadnego innego toolchaina.

Zarejestruj dostarczane z aplikacją pliki SVG jako assety:

```yaml
flutter:
  assets:
    - assets/icons/
    - assets/animations/logo.svg
```

## Pierwsze SVG {#first-svg}

Zaimportuj pakiet i wyrenderuj plik przez `FSvgPicture`:

```dart
import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/animations/logo.svg',
  width: 210,
  semanticsLabel: 'Animated logo',
)
```

`FSvgPicture` to widget do codziennego użytku. Czyta dokument, szuka znaczników animacji i wybiera renderer: ścieżkę statyczną dla ikon i ilustracji albo animowany runtime, jeśli znajdzie SMIL, animację CSS lub skrypt. Ta sama linijka kodu działa dla obu rodzajów plików, a gdy plik jest statyczny, argumenty animacji są po prostu ignorowane.

```figure-routing
FSvgPicture szuka znaczników animacji raz, podczas parsowania dokumentu. Pliki statyczne trafiają do SvgPicture, który rysuje raz i zapamiętuje wynik; animowane – do AnimatedSvgPicture, który odtwarza oś czasu.
```

## Który widget wybrać {#widgets}

| Sytuacja | Widget | Dlaczego |
|---|---|---|
| Nie wiesz, czy plik jest animowany | `FSvgPicture` | Wykrywa animację i wybiera renderer |
| Statyczne ikony, logo i ilustracje | `SvgPicture` | API flutter_svg; rysuje raz i trzyma wynik w cache |
| Odtwarzanie, pauza, seek, tempo, odwracanie kierunku albo widoki | `AnimatedSvgPicture` | Przyjmuje `AnimatedSvgController` |
| Migracja statycznego kodu z flutter_svg | `SvgPicture` | Zwykle zmienia się tylko import |
| Eksport JS z SVGatora albo skrypt inline | `FSvgPicture` | Uruchamia skrypt w dołączonym silniku QuickJS |

## Ładowanie z dowolnego źródła {#sources}

Każdy widget ma te same pięć konstruktorów:

```dart
FSvgPicture.asset('assets/hero.svg')
FSvgPicture.network('https://example.com/hero.svg')
FSvgPicture.string(rawSvg)
FSvgPicture.memory(bytes)
FSvgPicture.file(file)
```

SVG z sieci może w trakcie ładowania pokazywać placeholder, a po błędzie – widok zastępczy. Przyjmuje też nagłówki dla żądań wymagających uwierzytelnienia:

```dart
FSvgPicture.network(
  'https://example.com/hero.svg',
  headers: {'Authorization': 'Bearer $token'},
  placeholderBuilder: (context) => const CircularProgressIndicator(),
  errorBuilder: (context, error, stackTrace) => const Icon(Icons.broken_image),
)
```

`FSvgPicture.file` jest przeznaczony dla platform natywnych, bo przeglądarki nie pozwalają na dostęp przez `file://`.

## Rozmiar i układ {#layout}

Widget SVG dobiera rozmiar tak jak obraz. Podaj mu `width` i `height` albo umieść go w kontenerze o stałym rozmiarze i wybierz, jak viewBox ma się w nim zmieścić:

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

`matchTextDirection` odwraca obraz w poziomie w układach od prawej do lewej. `allowDrawingOutsideViewBox` i `clipBehavior` decydują, czy rysunek może wychodzić poza viewBox.

## Kolory i motywy {#colors}

SVG można przekolorować na trzy sposoby – od najbardziej topornego do najbardziej precyzyjnego.

`colorFilter` barwi każdy narysowany piksel, co pasuje do jednokolorowych ikon:

```dart
FSvgPicture.asset(
  'assets/icons/bell.svg',
  colorFilter: const ColorFilter.mode(Colors.red, BlendMode.srcIn),
)
```

`SvgTheme` dostarcza `currentColor`, więc pliki narysowane z `fill="currentColor"` podążają za motywem aplikacji:

```dart
FSvgPicture.asset(
  'assets/icons/check.svg',
  theme: const SvgTheme(currentColor: Colors.green),
)
```

`ColorMapper` podmienia konkretne kolory ze źródła i zostawia resztę ilustracji bez zmian:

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

## Dostępność {#accessibility}

SVG, które niosą treść, opisz przez `semanticsLabel`, a dekoracyjne ukryj przed czytnikami ekranu:

```dart
FSvgPicture.asset('assets/success.svg', semanticsLabel: 'Payment completed')
FSvgPicture.asset('assets/background-shape.svg', excludeFromSemantics: true)
```

Silnik czyta też własne `<title>` i `<desc>` dokumentu i przekazuje je do drzewa semantyki Fluttera jako etykietę i podpowiedź.

## Platformy {#platforms}

full_svg_flutter działa na Androidzie, iOS, macOS, Windowsie, Linuksie i webie, także z `flutter build web --wasm`. Wszystko renderuje się i animuje wszędzie, z trzema wyjątkami na webie: `<script>` w SVG jest pomijany, skompresowane fonty WOFF i WOFF2 z `@font-face` nie są dekodowane, a `file://` jest niedostępne. Na pozostałych platformach skrypty działają w QuickJS; jak to wygląda, wyjaśnia przewodnik [SVGator i JavaScript](guide:svgator-and-javascript).

## Podstawy wydajności {#performance}

- Pliki dołączane do aplikacji trzymaj w assetach: ładowanie jest przewidywalne i nie wymaga sieci. `SvgPicture` przechowuje załadowane pliki w `svg.cache` – to cache LRU, domyślnie na 100 wpisów, którego rozmiar zmienisz przez `svg.cache.maximumSize = 200;`.
- Statyczne SVG są rysowane raz i trzymane w repaint boundary, więc przerysowują się tylko wtedy, gdy zmieni się ich layout.
- Dużym SVG nadaj stały rozmiar przez `SizedBox` albo `AspectRatio`.
- Długie łańcuchy filtrów i setki animowanych elementów kosztują czas klatki na słabszych urządzeniach, więc testuj na najwolniejszym urządzeniu, które wspierasz.

Dalej możesz [animować SVG i sterować odtwarzaniem](guide:animation) albo przeczytać, [jak działa silnik](guide:how-it-works) od środka.

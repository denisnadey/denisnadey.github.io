---
title: "Filtry, maski i tekst SVG we Flutterze: jak robi to full_svg_flutter"
nav: Filtry, maski i tekst
description: "Jak full_svg_flutter renderuje grafy filtrów SVG, maski luminancji, ścieżki przycinania i tekst na ścieżce oraz które z tych obliczeń robi GPU, a które Dart."
---

Na filtrach, maskach i tekście proste renderery SVG zwykle się zatrzymują. Wymagają warstw renderowanych poza ekranem, obliczeń na pojedynczych pikselach i prawdziwej typografii. Ta strona wyjaśnia, jak full_svg_flutter radzi sobie z każdym z tych obszarów na canvasie Fluttera, według stanu na wersję 1.6.1.

## Filtry {#filters}

Filtr SVG to mały graf. Każdy prymityw czyta jedno lub dwa wejścia, wskazane przez `in` i `in2`, i zapisuje nazwany `result`. Brak `in` oznacza wyjście poprzedniego prymitywu, a pierwszy prymityw czyta `SourceGraphic`, czyli sam element.

Silnik kompiluje ten graf do uporządkowanej listy przebiegów rysowania, z których każdy jest filtrem obrazu, filtrem koloru, trybem mieszania albo przesunięciem. Potem rysuje element ponownie raz na każdy przebieg, przycięty do regionu filtra, który domyślnie wychodzi o 10% poza bounding box elementu z każdej strony. Cykl referencji daje przezroczysty wynik zamiast nieskończonej pętli.

```figure-filter-graph
Cień rzucany zbudowany z pięciu prymitywów połączonych nazwami wyników, a obok jego efekt, który przeglądarka renderuje na żywo z tych samych znaczników. Promień rozmycia i przesunięcie są animowane przez SMIL.
```

## Gdzie liczone są piksele {#gpu-and-cpu}

Większość prymitywów mapuje się bezpośrednio na własne filtry Fluttera, które działają na GPU. Kilka wymaga obliczeń, których Flutter nie oferuje – te działają w Darcie na surowych bajtach RGBA.

| Prymityw | Jak działa |
|---|---|
| `feGaussianBlur` | `ImageFilter.blur` z Fluttera, z odchyleniem ograniczonym do 50 |
| `feMorphology` | Filtry dilate i erode z Fluttera |
| `feColorMatrix`, liniowy `feComponentTransfer` | `ColorFilter.matrix` |
| `feFlood`, `feOffset`, `feDropShadow` | Wypełnienia kolorem, przesunięcia i rozmyte kopie |
| `feBlend`, `feComposite` | Tryby mieszania canvasu, a `arithmetic` jest liczony osobno |
| `feTurbulence` | Szum Perlina generowany w Darcie przy każdym rysowaniu |
| `feDiffuseLighting`, `feSpecularLighting`, `feDisplacementMap`, `feConvolveMatrix` | Obliczenia na pikselach w Darcie, wykonywane raz po zdekodowaniu obrazu |

W praktyce liczą się dwie konsekwencje. Turbulencja jest przeliczana przy każdym rysowaniu, więc animowanie jej na dużym obszarze to najdroższa rzecz, o jaką może poprosić SVG. Do tego filtry działają na wartościach sRGB, podczas gdy przeglądarki domyślnie używają linearRGB dla `color-interpolation-filters`, więc miękkie gradienty z rozmyć i oświetlenia mogą wyjść nieco inaczej niż w Chrome.

```figure-filter-gallery
Wszystkie siedemnaście prymitywów filtrów nałożonych na ten sam mały rysunek. Przeglądarka renderuje te kafelki ze znaczników filtrów SVG takich, jakie parsuje full_svg_flutter, więc tak właśnie ma działać każdy prymityw.
```

## Maski i przycinanie {#masks-and-clipping}

Ścieżka przycinania to czysta geometria. Silnik łączy kształty z `<clipPath>` w jedną ścieżkę i nakłada ją jednym wywołaniem `clipPath` z antyaliasingiem; zagnieżdżone ścieżki przycinania wyznaczają część wspólną. Przy `clipPathUnits="objectBoundingBox"` prostokątem odniesienia jest geometria elementu bez obrysu – tak samo jak w przeglądarkach.

Maska to obraz. Silnik otwiera jedną warstwę na treść, rysuje treść, otwiera drugą warstwę z trybem mieszania `dstIn`, rysuje w niej maskę i przywraca obie. W przypadku maski luminancji, czyli domyślnej, druga warstwa niesie też macierz kolorów, która zamienia jasność na kanał alfa ze współczynnikami podanymi w specyfikacji SVG:

```dart
// The last row writes alpha from luminance: 0.2126 R + 0.7152 G + 0.0722 B.
const luminanceToAlpha = <double>[
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
];
```

Maska alfa, `mask-type="alpha"`, pomija macierz i bezpośrednio używa kanału alfa maski. Zagnieżdżone maski wyznaczają część wspólną.

```figure-mask
Maskowanie luminancją: tam, gdzie maska jest biała, treść zostaje, tam, gdzie czarna – znika, a szarość przepuszcza jej część. Jasna plama w masce jest animowana, więc widoczne okno się przesuwa.
```

Krycie grup opiera się na tym samym myśleniu o warstwach. Grupa z kryciem poniżej 1 potrzebuje własnej warstwy, bo jej dzieci trzeba najpierw złożyć razem, a dopiero potem wygasić, ale pojedynczy kształt jej nie potrzebuje: jego krycie jest wliczane w alfę obiektu Paint, co jest znacznie tańsze.

## Tekst {#text}

Tekst jest składany przez `ParagraphBuilder` z Fluttera, więc korzysta z systemowego stosu fontów, funkcji i wariacji OpenType, dekoracji i cieni. Każdy fragment jest składany raz i trafia do cache. Gdy `<text>` albo `<tspan>` podaje listy `x`, `y`, `dx`, `dy` lub `rotate` dla poszczególnych znaków, silnik przechodzi na jeden mały akapit na glif, żeby każdy znak dało się umieścić osobno.

Na `<textPath>` każdy glif jest ustawiany według długości łuku wzdłuż ścieżki, zaczynając od `startOffset`, i obracany zgodnie ze styczną w swoim środku. Tekst od prawej do lewej i tekst mieszany przechodzą przez własną obsługę bidi w silniku, która rozumie `direction`, `unicode-bidi`, izolację i `<bdo>`.

```figure-text-path
Glify rozmieszczone według długości łuku wzdłuż krzywej. Każdy znak stoi we własnej odległości wzdłuż ścieżki i obraca się razem ze styczną; animowanie startOffset przesuwa cały wiersz po krzywej.
```

Fonty zadeklarowane w `@font-face` dekoduje pakiet woff2, który zamienia WOFF i WOFF2 na dane TTF lub OTF, jakie przyjmuje `FontLoader` Fluttera. Fonty osadzone jako URL-e `data:` działają od razu, a pozostałe może dostarczyć callback `fontLoader` w `AnimatedSvgPicture`. Na webie skompresowane fonty WOFF i WOFF2 nie są dekodowane, a tekst przechodzi na następną rodzinę fontów.

## Markery i context paint {#markers}

Markery rysują groty strzałek i kropki w wierzchołkach ścieżki, z uwzględnieniem `orient`, `markerUnits`, `refX` i `refY`. Od wersji 1.6.0 rozumieją też wprowadzone w SVG 2 wartości `context-fill` i `context-stroke`: wewnątrz markera przejmują one wypełnienie lub obrys kształtu, który używa markera, więc jeden grot strzałki pasuje do każdej linii, którą kończy.

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
<path d="M10 80H190" stroke="#1649ff" stroke-width="3" marker-end="url(#arrow)"/>
```

W zawartości elementu `<use>` te same słowa kluczowe przejmują wypełnienie i obrys samego `<use>`.

## Gdzie wynik może się różnić od przeglądarki {#differences}

- Obliczenia filtrów działają na wartościach sRGB zamiast linearRGB, więc rozmyte i oświetlone gradienty mogą wyglądać nieco inaczej.
- Transformacje 3D z CSS są spłaszczane do macierzy 2D, więc nie ma prawdziwego skrótu perspektywicznego.
- Tekst mieszany, od lewej do prawej i od prawej do lewej, w jednym elemencie `<text>` może inaczej łamać wiersze.
- `<foreignObject>` jest parsowany i zajmuje miejsce, ale jego treść HTML nie jest renderowana.

Jeśli trafisz na inną różnicę, najszybszą drogą do poprawki jest [zgłoszenie z dołączonym plikiem SVG](https://github.com/denisnadey/flutter_full_svg_support/issues).

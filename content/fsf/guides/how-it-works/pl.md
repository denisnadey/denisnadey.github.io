---
title: "Jak działa full_svg_flutter: silnik SVG wewnątrz Fluttera"
nav: Jak to działa
description: "Od bajtów do pikseli: jak full_svg_flutter parsuje SVG do DOM, kompiluje SMIL i CSS do jednej osi czasu i rysuje każdą klatkę na canvasie Fluttera."
---

full_svg_flutter nie jest ani konwerterem, ani nakładką na przeglądarkę. To silnik renderujący napisany w Darcie: około 70 000 linii w 209 plikach w `lib/`, pilnowanych przez 288 plików testów. Robi dla SVG mniej więcej to samo co moduł SVG w przeglądarce: parsuje, nakłada style, animuje i rysuje. Ta strona prowadzi jeden plik przez cały ten pipeline. Wszystko, co tu opisano, dotyczy wersji 1.6.1.

## Pipeline w skrócie {#pipeline}

Praca dzieli się na dwie połowy. Wszystko, co zależy tylko od dokumentu, dzieje się raz, przy ładowaniu pliku. Wszystko, co zależy od czasu, dzieje się w każdej klatce.

```figure-pipeline
Połowa wykonywana raz zamienia bajty w DOM, listę animacji i wyliczoną oś czasu. Połowa wykonywana co klatkę to pętla: zegar podaje czas, oś czasu zamienia go na wartości atrybutów, a painter rysuje je na canvasie Fluttera. Skrypty to boczne wejście, które zapisuje atrybuty do tego samego DOM.
```

## 1. Wybór renderera {#routing}

`FSvgPicture` ładuje tekst z asset bundle, sieci, pliku albo pamięci i przekazuje go do `AnimationDetector`. Detektor jest celowo tani: to kilka wyrażeń regularnych na surowym tekście, które szukają `<animate`, `<animateTransform`, `<animateMotion`, `<set`, `<animateColor`, `@keyframes` oraz właściwości `animation` lub `transition`. Fałszywy alarm nie kosztuje prawie nic, bo ścieżka animowana po prostu nie znajduje wtedy żadnych animacji do odtworzenia.

Jeśli nic nie pasuje, plik trafia do `SvgPicture`, widgetu zgodnego z flutter_svg. Od wersji 1.2.0 ten widget nie używa już vector_graphics: renderuje przez ten sam silnik z wyłączonym odtwarzaniem, wewnątrz `RepaintBoundary`, więc jest rysowany raz i potem używany ponownie. Dlatego statyczna ikona dostaje dokładnie tę samą obsługę filtrów, masek i tekstu co animowana scena.

## 2. Parsowanie do żywego DOM {#dom}

Tekst jest parsowany przez `package:xml`, a `SvgParser` zamienia drzewo XML w `SvgDocument`: drzewo obiektów `SvgNode` z tagiem, id, klasami, rodzicem i dziećmi oraz tekstem dostępności z `<title>` i `<desc>`.

Najciekawsze jest to, jak przechowywane są atrybuty. Każdy z nich to `AnimatableSvgAttribute` z dwoma slotami: wartością bazową z pliku i opcjonalną wartością animowaną. Odczyt atrybutu zwraca wartość animowaną, jeśli taka istnieje. Animacja nigdy więc nie nadpisuje dokumentu źródłowego. Wypełnia animowany slot, a wyczyszczenie tego slotu – a to właśnie robi `fill="remove"` – natychmiast przywraca oryginał.

Kolory i liczby są parsowane przy ładowaniu pliku. Geometria, taka jak `d`, `points` i `transform`, pozostaje stringiem aż do rysowania, bo animacja i tak może ją podmieniać w każdej klatce.

Bloki `<style>` przechodzą przez mały, ręcznie napisany parser CSS. Usuwa on komentarze, paruje nawiasy klamrowe, dzieli deklaracje i raz, w czasie parsowania, wylicza bloki `@media`. Pasują typy mediów, takie jak `screen`, a także `prefers-reduced-motion`, które czyta ustawienia dostępności platformy. Pozostałe reguły @ są pomijane.

## 3. Style: kaskada {#cascade}

Kaskada decyduje, która deklaracja wygrywa, gdy kilka źródeł ustawia tę samą właściwość. `CssCascadeResolver` układa je w takiej kolejności jak przeglądarka:

| Źródło | Przykład | Priorytet |
|---|---|---|
| Atrybut prezentacyjny | `fill="red"` | Najniższy, specyficzność zero |
| Reguła z arkusza stylów | `.icon { fill: blue }` | Według specyficzności, potem kolejności w źródle |
| Styl inline | `style="fill: green"` | Wyżej niż każda reguła z arkusza |
| Deklaracja z !important | `fill: black !important` | Ponad wszystkim innym |

Dopasowania selektorów są cache'owane dla każdej kombinacji tagu, id, klas i pseudostanu, więc powtórzona ikona nie uruchamia dopasowywania selektorów od nowa. Dziedziczenie działa według reguł SVG: `fill`, `stroke` i właściwości fontu są dziedziczone, a `opacity`, `filter`, `mask`, `clip-path` i `overflow` – nie.

Wartości właściwości niestandardowych (custom properties) silnik ustala na podstawie przodków, reguł arkusza stylów i kontekstu elementu `<use>`, z obsługą zagnieżdżonych wartości zapasowych. `calc()` ma prawdziwe priorytety operatorów, obsługuje `min()`, `max()` i `clamp()` i rozumie wszystkie popularne jednostki – od `px` i `em` po `vw` i `vmin`.

## 4. Jeden model animacji dla SMIL i CSS {#animation-model}

`SmilParser` czyta elementy SMIL. `CssToSmilConverter` tłumaczy animacje CSS na tę samą postać: każda właściwość animowana przez regułę `@keyframes` staje się jedną `SmilAnimation`, a funkcje timingu, opóźnienia, liczby iteracji, kierunki i tryby wypełnienia są mapowane na odpowiedniki z SMIL. Obie listy są łączone, więc reszta silnika widzi dokładnie jeden rodzaj animacji.

Potem `SvgTimeline` ustala, kiedy co startuje. Podąża za referencjami syncbase, takimi jak `a.end+1s`, przez graf zależności, wykrywa cykle, rejestruje animacje sterowane zdarzeniami i wylicza całkowitą długość osi czasu. Szczegółowo opisuje te reguły przewodnik [Silnik animacji od środka](guide:animation-engine).

## 5. Jeden zegar, każda klatka {#clock}

Animowany obraz ma jeden `AnimationController` – zegar Fluttera napędzany przez vsync – którego czas trwania równa się długości osi czasu. Przy każdym ticku czas, który upłynął, jest wyliczany z wartości kontrolera i przekazywany do `timeline.seek(t)`. Każda aktywna animacja liczy swoją wartość dokładnie dla tej chwili i zapisuje ją w animowanym slocie swojego atrybutu. Potem widget się przebudowuje, a nowy painter rysuje klatkę.

Silnik liczy więc klatki od pozycji na osi czasu, a nie przez sumowanie przyrostów: klatka jest czystą funkcją `t`. Pauza zatrzymuje kontroler, seek go przestawia, zmiana tempa zmienia jego czas trwania, a odwrócenie kierunku puszcza go wstecz – i żadna z tych operacji nie wymaga specjalnego kodu w samych animacjach. Inspektor DevTools steruje tym samym zegarem, dlatego przewijanie z DevTools nie tworzy drugiej osi czasu.

## 6. Rysowanie {#painting}

`AnimatedSvgPainter` to `CustomPainter`. Każde wywołanie `paint()` odświeża wartości zależne od viewportu, przygotowuje cache, buduje resolver kaskady, nakłada macierz wynikającą z viewBox i `preserveAspectRatio` i przechodzi po drzewie. Dla każdego węzła kolejność jest stała:

```flow
display i visibility
zapis stanu canvasu, potem transformacja
zagnieżdżone viewporty
ścieżka przycinania
warstwa maski
przebiegi filtrów
własna treść węzła
dzieci węzła, potem przywrócenie stanu
```

Warstwy są drogie, więc painter otwiera warstwę przez `saveLayer` tylko wtedy, gdy grupa jej potrzebuje: przy kryciu poniżej 1, `isolation`, trybie mieszania albo filtrze. Krycie pojedynczego kształtu jest za to wliczane w alfę obiektu Paint, którym jest rysowany, co nic dodatkowo nie kosztuje. Ścieżki przycinania są łączone w jedno wywołanie `clipPath` z antyaliasingiem.

Painter cache'uje to, co drogo byłoby odbudowywać: do 128 shaderów gradientów, 64 obrazów wzorów i 512 złożonych akapitów tekstu. Cache jest używany ponownie, dopóki czas stoi w miejscu, i czyszczony, gdy czas rusza, bo animowany gradient albo fragment tekstu może w następnej klatce wyglądać inaczej.

## 7. Wejścia boczne: obrazy, fonty i skrypty {#side-inputs}

Trzy rzeczy przychodzą asynchronicznie i gdy są gotowe, wywołują przerysowanie. Obrazy wskazywane przez `<image>` i `feImage` ładują się z assetów, sieci, data URI albo plików. Fonty zadeklarowane w `@font-face` dekoduje pakiet [woff2](page:docs#woff2), a potem trafiają do `FontLoader` Fluttera. Skrypty z kolei działają w runtime QuickJS, który zapisuje atrybuty do tego samego DOM, z którego czyta painter; ten most opisuje przewodnik [SVGator i JavaScript](guide:svgator-and-javascript).

Filtry, które wymagają obliczeń na pojedynczych pikselach obrazu, takie jak oświetlenie i przemieszczenie, są liczone raz z surowych pikseli po zdekodowaniu obrazu, a nie w każdej klatce.

## 8. Hooki do debugowania {#debugging}

W buildach debug każdy renderer rejestruje się w małym rejestrze, który trzyma słabe referencje, a pakiet udostępnia service extensions pod `ext.full_svg_flutter`. Rozszerzenie FullSVG dla DevTools używa ich, żeby wyliczać renderery, przeglądać DOM, sterować zegarem i podświetlać węzły. Rejestracja siedzi wewnątrz `assert`, więc buildy release wycinają ją przy kompilacji. Jak to wygląda w praktyce, pokazuje [przewodnik po inspektorze DevTools](guide:devtools-inspector).

## Ile to kosztuje {#performance}

Repozytorium zawiera jeden zapisany test obciążeniowy: scenę z 3074 elementami i 1667 jednoczesnymi animacjami, odtwarzaną przez 60 sekund na macOS w trybie release obok Chrome, który odtwarzał ten sam plik. Silnik osiągnął średnio 36,2 klatki na sekundę wobec 30,1 w Chrome, a czas klatki w 99. percentylu wyniósł 38,5 ms wobec 50,1 ms, choć jego najwolniejsza pojedyncza klatka trwała dłużej: 107 ms wobec 58 ms. Pomiar wykonano w kwietniu 2026 roku na wersji 1.0.2, a sprzętu nie odnotowano, więc traktuj go jako orientacyjny, a nie jako benchmark aktualnego wydania.

Zwykłe assety, takie jak ikony, ilustracje i loadery, są o rzędy wielkości lżejsze od tej sceny. Praktyczne zasady są proste: pozwól plikom statycznym iść ścieżką statyczną, animowane filtry liczone na pojedynczych pikselach, takie jak turbulencja, ograniczaj do małych obszarów i testuj na najwolniejszym urządzeniu, które wspierasz.

## Gdzie czytać kod {#source}

| Etap | Pliki w `lib/` |
|---|---|
| Wybór renderera | `svg.dart`, `src/animation/animation_detector.dart` |
| Parsowanie | `src/animation/svg_parser.dart`, `src/animation/svg_dom.dart` |
| Kaskada | `src/animation/css_cascade.dart`, `src/animation/css_selectors.dart` |
| CSS na SMIL | `src/animation/css_to_smil_converter.dart` |
| Oś czasu | `src/animation/smil/smil_timeline.dart` |
| Zegar | `src/animation/animated_svg_picture_lifecycle.dart` |
| Rysowanie | `src/animation/animated_svg_painter.dart`, `src/animation/animated_svg_painter_tree.dart` |
| Filtry | `src/animation/svg_filters_registry_pipeline.dart` |
| JavaScript | `src/animation/svg_js_bridge.dart` |

Kod źródłowy jest na [GitHubie](https://github.com/denisnadey/flutter_full_svg_support), na licencji MIT.

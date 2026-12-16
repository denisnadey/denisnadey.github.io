---
title: "Silnik animacji od środka: timing SMIL, easing i path morphing"
nav: Silnik animacji
description: "Jak full_svg_flutter wylicza starty SMIL i łańcuchy syncbase, rozwiązuje keySplines, wyrównuje tempo zmian, nakłada animacje addytywne i interpoluje ścieżki."
---

Każda animowana klatka w full_svg_flutter wynika z jednego pytania: jaką wartość ma każdy animowany atrybut w chwili `t`? Ta strona wyjaśnia, jak silnik na nie odpowiada – od czasów startu, przez krzywe easingu, po morphing ścieżek i ruch po ścieżce. Opisuje wersję 1.6.1.

## Timing SMIL {#smil-timing}

Animacja SMIL startuje w chwili `begin` i trwa przez swój aktywny czas trwania. Wartością `begin` może być przesunięcie, takie jak `2s`, referencja do innej animacji, jak `intro.end+0.5s`, `fade.begin` czy `loop.repeat(2)`, zdarzenie, takie jak `click`, albo `indefinite`, które czeka na skrypt lub zdarzenie.

Referencje zamieniają animacje dokumentu w graf zależności. `SvgTimeline` rozwiązuje go przed pierwszą klatką: wykrywa cykle, wykonuje do dziesięciu przebiegów, a gdy konkuruje ze sobą kilka startów, zostawia najwcześniejszy. Wartość syncbase, taka jak `a.end+1s`, rozwiązuje się do startu `a` plus jego czas trwania pomnożony przez liczbę powtórzeń, plus przesunięcie.

Starty po zdarzeniu działają inaczej. Animacja, która czeka na `click`, ma na początku nierozwiązany start; gdy dotknięcie trafi w jej element, start staje się bieżącym czasem plus przesunięcie. Nawet przy `autoPlay: false` zegar dla takich animacji dalej chodzi, żeby mogły zareagować.

Aktywny czas trwania to `dur` pomnożone przez `repeatCount`, ograniczone przez `repeatDur` i przesunięcie `end`. Gdy się skończy, `fill="freeze"` zatrzymuje ostatnią wartość, także przy ułamkowych powtórzeniach, takich jak `repeatCount="2.5"`, a domyślne `remove` czyści animowany slot, więc znów widać oryginalną wartość.

```figure-timeline
Trzy animacje na jednej osi czasu: #fade trwa dwie sekundy i zamraża ostatnią wartość, #slide startuje pół sekundy po końcu #fade i powtarza się dwa razy, a #pulse czeka na kliknięcie. Pionowa linia to zegar, do którego przewijane są wszystkie trzy.
```

## Interpolacja i calcMode {#calc-mode}

Między dwiema wartościami `calcMode` decyduje, jak czas przekłada się na postęp:

- `linear` daje każdemu przedziałowi `values` taki sam udział w czasie albo udział ustawiony przez `keyTimes`.
- `discrete` przeskakuje od wartości do wartości bez interpolacji.
- `paced` wylicza `keyTimes` z odległości między wartościami, więc zmiana zachodzi ze stałą prędkością. Silnik mierzy odległość dla liczb, długości, kolorów, ścieżek i transformacji.
- `spline` wygładza każdy przedział krzywą Béziera trzeciego stopnia z `keySplines`, tak jak `cubic-bezier()` w CSS.

```figure-calc-modes
Te same wartości w czterech trybach calcMode. Przeglądarka animuje każdą kropkę z calcMode podanym nad panelem, dokładnie z pokazanymi atrybutami, więc widać, jak linear zmienia prędkość między przedziałami, paced trzyma stałe tempo, spline łagodnie przyspiesza i zwalnia, a discrete przeskakuje.
```

Krzywa spline jest zdefiniowana przez `x(s)` i `y(s)`, ale animacja zna `x`, czyli czas, a potrzebuje `y`. Silnik najpierw rozwiązuje `x(s) = t` względem `s` metodą Newtona – najwyżej osiem iteracji, z tolerancją jednej milionowej – a potem wylicza `y(s)`. W uproszczeniu wygląda to tak:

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

## Co da się interpolować {#interpolators}

- **Liczby i długości** zachowują swoje jednostki. Od wersji 1.5.1 procent pozostaje procentem przy interpolacji, składaniu addytywnym i timingu paced.
- **Kolory** są interpolowane kanał po kanale w 8-bitowym sRGB, łącznie z kanałem alfa.
- **Listy transformacji** są interpolowane funkcja po funkcji, gdy obie listy mają tę samą strukturę, a przez dekompozycję macierzy, gdy jej nie mają.
- **Listy liczb** o różnych długościach nie dają się interpolować, więc przełączają się w połowie, tak jak w przeglądarkach.
- **Ścieżki** mają własne reguły, opisane niżej.

## Animacje addytywne i kumulatywne {#composition}

Kilka animacji może celować w ten sam atrybut. Silnik liczy każdą z nich w trzech krokach: najpierw surowa wartość dla bieżącego czasu, potem `accumulate="sum"`, który dodaje wartość końcową raz za każde ukończone powtórzenie, a na końcu `additive="sum"`, który dodaje wynik do wartości pod spodem, zamiast ją zastępować. Animacje jednego atrybutu są nakładane w kolejności dokumentu – najpierw SMIL, potem CSS – więc animacja zastępująca resetuje stos, a każda sumująca coś do niego dokłada. `<animateMotion>` korzysta z tego samego mechanizmu: dodaje przesunięcie i obrót do transformacji elementu.

## Morphing ścieżek {#path-morphing}

Morphing animuje atrybut `d` od jednego kształtu do drugiego. Dwie ścieżki da się interpolować, gdy mają tyle samo segmentów i tę samą komendę na każdej pozycji – to ta sama reguła, którą stosuje path blender w Chrome. Silnik zamienia wtedy obie ścieżki na bezwzględne segmenty Béziera trzeciego stopnia, dzieląc łuki na kawałki o rozpiętości najwyżej 90 stopni, i interpoluje każdy punkt kontrolny.

Gdy struktura się nie zgadza, płynna interpolacja jest niemożliwa i animacja przełącza się z jednej ścieżki na drugą w połowie. Ta reguła dotyczy pliku, a nie silnika, więc poprawka należy do assetu: wyeksportuj oba kształty z tego samego narzędzia z tą samą liczbą punktów albo zamień każdy segment na krzywą trzeciego stopnia.

```figure-morph
Po lewej: trójkąt i okrąg, każdy narysowany z dwunastu segmentów trzeciego stopnia; punkt i wędruje do punktu i. Pośrodku: wynik interpolowany przez przeglądarkę według tej samej reguły. Po prawej: trójkąt z odcinków i okrąg z łuków do siebie nie pasują, więc w połowie kształt przeskakuje, zamiast płynnie się przekształcić.
```

## Ruch po ścieżce {#motion-paths}

`<animateMotion>` przesuwa element po ścieżce podanej w atrybucie `path`, przez referencję `<mpath>`, listę `values` albo przez `from`, `to` i `by`. Silnik mierzy ścieżkę przez `PathMetrics` Fluttera, więc pozycje są rozłożone według rzeczywistej długości łuku, a nie parametru krzywej, i odczytuje pozycję oraz styczną w punkcie `length × progress`.

`rotate="auto"` obraca element zgodnie ze styczną, `auto-reverse` dodaje 180 stopni, a liczba ustala stały kąt. `keyPoints` razem z `keyTimes` wyznaczają, w którym miejscu ścieżki element znajduje się w danych chwilach, dzięki czemu obiekt może zwolnić na zakręcie bez zmiany samej ścieżki. Wynik trafia do transformacji elementu jako przesunięcie i obrót.

## Klatki kluczowe CSS stają się SMIL {#css-to-smil}

Animacje CSS nie dostają drugiego silnika. `CssToSmilConverter` tłumaczy je na model SMIL:

| CSS | W modelu SMIL |
|---|---|
| Reguła `@keyframes` | Jedna animacja na każdą animowaną właściwość, z `values` i `keyTimes` |
| `cubic-bezier()` i słowa kluczowe, takie jak `ease-in-out` | `keySplines`, osobno dla każdej klatki kluczowej, jeśli klatki ustawiają własne |
| `steps(n, start)` i `steps(n, end)` | Timing schodkowy |
| `animation-iteration-count` | `repeatCount`, łącznie z `infinite` |
| `animation-delay`, także z wartościami ujemnymi | `begin` |
| `animation-direction` | Kierunek odtwarzania w każdej iteracji |
| `animation-fill-mode` | `freeze`, `backwards`, `both` albo `remove` |
| `animation-play-state: paused` | Animacja przestaje się aktualizować |

Liczby, kolory i transformacje interpolują się płynnie; pozostałe właściwości przełączają się skokowo. Transformacje 3D są składane w pełną macierz 4×4 z `perspective` i punktem odniesienia transformacji, a potem spłaszczane do macierzy 2D dla canvasu Fluttera.

## Dlaczego każdą klatkę da się odtworzyć {#determinism}

Ponieważ każda wartość jest funkcją `t` i nic nie kumuluje się między klatkami, ten sam czas zawsze daje ten sam obraz. Właśnie dlatego kontroler jest prosty: przewijanie wstecz, odtwarzanie od tyłu i zmiana tempa to po prostu różne sposoby wybierania `t`. Dzięki temu testy golden pozostają stabilne, a inspektor DevTools może zatrzymać dowolny renderer na konkretnej klatce.

---
title: "SVGator i SVG z JavaScriptem we Flutterze"
nav: SVGator i JavaScript
description: "Odtwarzaj eksporty SVGatora we Flutterze w obu trybach, SMIL/CSS i JavaScript: jak most QuickJS uruchamia skrypty SVG, czego mogą używać i jakie mają limity."
---

SVGator to jedno z najpopularniejszych narzędzi do animowanych SVG, a jego eksporty występują w dwóch wariantach. full_svg_flutter odtwarza oba, więc projektant nie musi ponownie eksportować animacji tylko dlatego, że narzędzie wybrało JavaScript. Ten przewodnik opisuje oba tryby i most JavaScript, na którym opiera się drugi z nich.

## Dwa rodzaje eksportu {#exports}

**Eksport SMIL albo CSS.** Animacja jest deklaratywna i żyje w znacznikach SVG. Działa na wbudowanym silniku animacji pakietu na każdej platformie, łącznie z webem.

**Eksport JavaScript.** Plik zawiera `<script>` z odtwarzaczem SVGatora, który aktualizuje DOM w każdej klatce animacji. Wiele szablonów SVGatora korzysta z tego trybu, bo daje mniejsze pliki. Na Androidzie, iOS, macOS, Windowsie i Linuksie full_svg_flutter uruchamia ten odtwarzacz bez żadnych zmian.

W obu przypadkach kod we Flutterze jest taki sam:

```dart
FSvgPicture.asset(
  'assets/svgator/character.svg',
  width: 300,
  height: 300,
)
```

## Jak działa most JavaScript {#bridge}

Gdy dokument zawiera `<script>` inline, widget tworzy runtime QuickJS-NG z pakietu [quickjs_engine](page:docs#quickjs-engine). Wersja 1.6.1 używa quickjs_engine 0.2.0 z QuickJS-NG 0.14.0. Dokumenty bez skryptów nigdy nie uruchamiają silnika i nic za niego nie płacą.

Wewnątrz runtime'u polyfill definiuje `document`, `window` i obiekty elementów z `style`, `classList`, `textContent`, `getBBox()` i `getCTM()`. Każde wywołanie, które musi dotrzeć do prawdziwego dokumentu, przechodzi do Darta przez handler wiadomości:

- `setAttribute` i zapisy stylów aktualizują `SvgDocument`, a następna klatka jest przerysowywana.
- `requestAnimationFrame` jest napędzane przez scheduler klatek Fluttera, więc animacja ze skryptu jest zsynchronizowana z vsync; callbacki dostają `performance.now()`.
- `setTimeout` i `setInterval` są mapowane na timery Darta, a interwały ograniczone do zakresu od 16 ms do jednej minuty.
- `getTotalLength()` i `getPointAtLength()` liczą rzeczywistą długość łuku z geometrii ścieżki. Odtwarzacz SVGatora korzysta z nich przy ruchu po krzywych.

```figure-js-bridge
Skrypt w QuickJS sięga do SVG przez most: wyszukiwania elementów i zapisy atrybutów płyną do dokumentu po stronie Darta, a callbacki klatek, zapytania o geometrię i zdarzenia wracają w drugą stronę. Painter czyta wyłącznie stronę Darta.
```

## Czego może używać skrypt {#api}

| Dostępne | Uwagi |
|---|---|
| `document.getElementById` | Elementy są wyszukiwane po `id` |
| `setAttribute`, `getAttribute`, `style`, `classList`, `textContent` | Zapisy docierają do renderera w następnej klatce |
| `addEventListener` na elementach SVG | `load`, `click` i własne zdarzenia |
| `requestAnimationFrame`, `setTimeout`, `setInterval` | Napędzane przez scheduler i timery Fluttera |
| `getTotalLength`, `getPointAtLength`, `getBBox`, `getCTM` | Rzeczywista geometria |
| `<script src="…">` | Pobierany klientem HTTP Darta, a potem uruchamiany lokalnie |

Czego nie ma: `fetch` i `XMLHttpRequest`, `MutationObserver`, API layoutu, `window.location`, History, IndexedDB i WebGL. `matchMedia` zawsze zgłasza brak dopasowania. Elementy utworzone przez `createElementNS` istnieją dla skryptu, ale nie są renderowane. Zamiast atrybutów `onclick` inline używaj `addEventListener`.

## Własne skrypty {#custom-scripts}

Zadziała każdy skrypt, który znajduje elementy po id i zapisuje atrybuty, więc małe animacje możesz pisać też ręcznie:

```xml
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <circle id="dot" cx="50" cy="50" r="10" fill="hotpink"/>
  <script><![CDATA[
    let t = 0;
    function tick() {
      t += 0.05;
      document.getElementById('dot')
        .setAttribute('cx', 50 + Math.cos(t) * 30);
      requestAnimationFrame(tick);
    }
    tick();
  ]]></script>
</svg>
```

```dart
FSvgPicture.asset('assets/orbit.svg'); // the script just runs
```

## Bezpieczeństwo i web {#security}

Skrypt widzi SVG wyłącznie przez most: nie odczyta danych zapisanych przez aplikację, jej ustawień ani innych widgetów. Działa jednak na izolacie UI bez limitu czasu i pamięci, a `<script src>` może wysyłać żądania sieciowe. Traktuj SVG ze skryptem jak kod i renderuj takie pliki tylko z zaufanych źródeł; z SVG przesyłanych przez użytkowników usuwaj elementy `<script>` przed renderowaniem.

Na webie skrypty są pomijane. QuickJS wymaga `dart:ffi`, którego buildy webowe nie mają, a uruchamianie skryptów SVG w silniku samej przeglądarki dałoby im origin strony – razem z jej ciasteczkami, pamięcią lokalną i DOM-em. Cała reszta pliku nadal się renderuje i animuje; eksport JavaScript z SVGatora pokazuje swoje statyczne znaczniki, więc na potrzeby weba eksportuj w trybie SMIL albo CSS. Każde pominięcie jest zgłaszane raz w konsoli i jako zdarzenie śledzenia:

```dart
AnimatedSvgPicture.asset(
  'assets/svgator/character.svg',
  onTrace: (event) => debugPrint('${event.category}: ${event.message}'),
)
```

## Problemy z natywnym buildem {#troubleshooting}

| Objaw | Rozwiązanie |
|---|---|
| iOS: `Failed to lookup symbol 'jsNewRuntime'` | Użyj quickjs_engine 0.1.6 lub nowszego albo Swift Package Managera |
| Linux: `'FLUTTER_PLUGIN_EXPORT' does not name a type` | Użyj quickjs_engine 0.1.7 lub nowszego |
| Web: `dart:ffi` jest niedostępne | Użyj full_svg_flutter 1.5.4 lub nowszego |
| `flutter test` na desktopie nie może załadować biblioteki QuickJS | Wskaż bibliotekę natywną w `LIBQUICKJSC_TEST_PATH` |
| Google Play odrzuca aplikację przez wymóg stron pamięci 16 KB | Użyj quickjs_engine 0.1.3 lub nowszego z Android Gradle Plugin 8.5.1 lub nowszym |

Wszystkie te problemy są naprawione w aktualnych wersjach, więc zwykle wystarczy `flutter pub upgrade full_svg_flutter`.

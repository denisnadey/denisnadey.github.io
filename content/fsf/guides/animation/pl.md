---
title: "Animacja SVG we Flutterze: SMIL, CSS keyframes i kontrola odtwarzania"
nav: Animacja i odtwarzanie
description: "Odtwarzaj we Flutterze SVG z animacjami SMIL i CSS dzięki FSvgPicture, a z AnimatedSvgController pauzuj, przewijaj, zmieniaj tempo, kierunek i widoki."
---

Flutter dobrze rysuje ścieżki wektorowe, ale animowane SVG to coś więcej niż ścieżki: niesie własną oś czasu. full_svg_flutter odtwarza tę oś dokładnie tak, jak ją zapisano – niezależnie od tego, czy plik używa elementów SMIL, CSS `@keyframes`, czy skryptu. Ten przewodnik pokazuje, jak odtwarzać animowane pliki i sterować nimi z Darta.

## Odtwarzanie animowanego pliku {#play}

Użyj tego samego widgetu co dla plików statycznych. `FSvgPicture` sam znajdzie animację i ją uruchomi:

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

| Argument | Co robi |
|---|---|
| `autoPlay` | Uruchamia animację, gdy tylko plik jest gotowy; domyślnie `true` |
| `playbackRate` | Mnożnik tempa: `0.5` to połowa prędkości, `2.0` – podwójna |
| `initialTime` | Zaczyna odtwarzanie od wskazanego miejsca na osi czasu |
| `backgroundColor` | Rysuje tło pod animowaną treścią |

## Animacje SMIL {#smil}

SMIL to model animacji wbudowany w samo SVG. Elementy takie jak `<animate>` siedzą wewnątrz kształtu, który zmieniają, a ich atrybuty czasowe opisują, kiedy i jak ma się to dziać:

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

full_svg_flutter implementuje `<animate>`, `<animateTransform>`, `<animateMotion>` z `<mpath>`, `<set>` i `<animateColor>` razem z całym modelem czasu wokół nich: starty z przesunięciem, po innej animacji (syncbase) i po zdarzeniu, `dur`, `repeatCount`, `repeatDur`, przesunięcia `end`, `fill="freeze"`, `keyTimes`, `keySplines`, `keyPoints`, każdy `calcMode` oraz animacje addytywne i kumulatywne. Jak liczony jest każdy z tych elementów, wyjaśnia przewodnik [Silnik animacji od środka](guide:animation-engine).

## Animacje CSS {#css-animation}

Wiele narzędzi eksportuje CSS zamiast SMIL. Reguły z elementu `<style>` dokumentu też działają:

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

Obsługiwane są: `@keyframes` z funkcjami timingu ustawianymi dla każdej klatki kluczowej i `steps()`, każda właściwość `animation-*`, w tym `animation-direction`, `animation-fill-mode` i `animation-play-state`, transformacje 2D i transformacje 3D spłaszczane do macierzy 2D, `var()` i `calc()` w wartościach animacji oraz reguły wewnątrz `@media`. Silnik zamienia to wszystko na ten sam model animacji co SMIL, więc CSS i SMIL w jednym pliku dzielą jeden zegar. Od wersji 1.6.0 `prefers-reduced-motion` podąża za ustawieniem platformy, takim jak „Ogranicz ruch” na iOS czy „Usuń animacje” na Androidzie, więc pliki, które je respektują, na przykład awatary DiceBear, pozostają nieruchome dla osób, które poprosiły o mniej ruchu.

## Sterowanie odtwarzaniem {#playback-control}

Do przycisków, suwaków albo przewijania osi czasu użyj `AnimatedSvgPicture` z `AnimatedSvgController`. Kontroler to `ChangeNotifier`, więc zwalniaj go razem z jego `State`:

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

| Wywołanie | Efekt |
|---|---|
| `pause()`, `resume()`, `togglePlayPause()` | Zatrzymuje i wznawia zegar |
| `seek(Duration)` | Przeskakuje do wskazanego miejsca na osi czasu |
| `restart()` | Wraca do zera i wznawia odtwarzanie |
| `setPlaybackRate(double)` | Zmienia prędkość, na przykład `0.25` daje zwolnione tempo |
| `reverse()`, `forward()`, `toggleDirection()` | Zmienia kierunek upływu czasu |
| `switchToView(String?)` | Pokazuje `<view>` z SVG; `null` wraca do głównego viewBox |

Kontroler udostępnia swój stan jako `isPaused`, `playbackRate`, `isReversed`, `availableViews` i `currentTimeMs`, a przy każdej jego zmianie powiadamia listenery, więc przycisk odtwarzania może sam się przebudować:

```dart
controller.addListener(() => setState(() {}));
```

```figure-showreel
Wypróbuj tu ten sam model kontrolera. Przeglądarka odtwarza jeden plik SVG, a każdy przycisk przestawia jeden wspólny zegar, do którego przewijane są animacje SMIL i CSS – dokładnie tak, jak AnimatedSvgController steruje rendererem. Wiersz pod przyciskami pokazuje odpowiadające mu wywołanie w Darcie.
```

## Widoki SVG {#views}

SVG może definiować nazwane viewporty przez `<view id="detail" viewBox="…">`. Kontroler zwraca ich listę i potrafi się między nimi przełączać, co przydaje się, gdy jedna ilustracja ma kilka kadrów:

```dart
print(controller.availableViews); // [intro, detail, outro]
controller.switchToView('detail');
controller.switchToView(null);    // back to the root viewBox
```

## Ograniczenie ruchu {#reduced-motion}

Animacje CSS opakowane w `@media (prefers-reduced-motion: no-preference)` same podążają za ustawieniem systemu. W plikach SMIL sprawdź to ustawienie samodzielnie i startuj z zatrzymaną animacją:

```dart
FSvgPicture.asset(
  'assets/animations/hero.svg',
  autoPlay: !MediaQuery.disableAnimationsOf(context),
)
```

## Interakcje i linki {#interaction}

Animowane SVG mogą reagować na użytkownika. Hit testing opiera się na rzeczywistej geometrii kształtów, obrysów, tekstu i instancji `<use>` oraz respektuje `pointer-events`; CSS `:hover` i `:active` działają na elementach, które mają `id`; a SMIL może uruchomić animację po zdarzeniu, jak w `begin="click"`. Linki w dokumencie trafiają do kodu aplikacji przez `onLinkTap`:

```dart
AnimatedSvgPicture.asset(
  'assets/map.svg',
  onLinkTap: (link) => debugPrint('Tapped ${link.href}'),
)
```

## Gdy animacja wygląda źle {#debugging}

Najpierw otwórz ten sam plik w przeglądarce i porównaj. Jeśli wyniki się różnią, [inspektor FullSVG w DevTools](guide:devtools-inspector) pokaże żywy DOM, animowane wartości atrybutów i oś czasu renderera, który jest na ekranie, a także pozwoli go zatrzymać i przewinąć. Jeśli różnica leży po stronie silnika, [otwórz zgłoszenie](https://github.com/denisnadey/flutter_full_svg_support/issues) i dołącz plik SVG.

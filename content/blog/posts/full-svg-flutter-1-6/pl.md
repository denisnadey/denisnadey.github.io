---
title: "full_svg_flutter 1.6: web, context-fill i animacje CSS w @media"
description: "full_svg_flutter 1.6 buduje się na web i Wasm, obsługuje context-fill z SVG 2, odtwarza animacje CSS wewnątrz @media i jest gotowy na Flutter 3.50."
---

Od wersji 1.5.2 wyszły cztery wydania full_svg_flutter, a razem z nimi quickjs_engine 0.2.0 i woff2 0.1.1. Dwa z nich wnoszą coś zupełnie nowego: pakiet buduje się teraz na web, a do tego doszła obsługa context-fill i context-stroke z SVG 2. Dwa pozostałe pilnują, żeby budował się wszędzie, także na Flutterze 3.50. Oto, co się zmieniło.

## Flutter Web z Wasm i bez (1.5.4)

Aplikacje korzystające z full_svg_flutter znowu budują się na web – zarówno przez `flutter build web`, jak i przez `flutter build web --wasm`. Odkąd w wersji 1.1.0 pojawił się most JavaScript, quickjs_engine, który wymaga `dart:ffi`, był importowany na każdej platformie, więc każdy build na web kończył się błędem, a pub.dev nie wymieniał Web wśród obsługiwanych platform.

Na webie elementy `<script>` w SVG są teraz pomijane. Cała reszta renderuje się i animuje tak jak wcześniej: treść statyczna, SMIL, animacje CSS i filtry. Eksport JavaScript z SVGatora pokazuje tam swoje statyczne znaczniki, więc jeśli animacja ma działać na webie, eksportuj w trybie SMIL albo CSS.

Celowo nie uruchomiłem tych skryptów w silniku JavaScript samej przeglądarki. Most potrzebuje synchronicznych wywołań i podmienia `window` oraz `document`, więc musiałby dzielić origin ze stroną hosta, a skrypt SVG, często ładowany z sieci, mógłby wtedy odczytać ciasteczka, pamięć lokalną i DOM aplikacji. Na platformach natywnych skrypty pozostają w piaskownicy QuickJS. Pierwszy pominięty skrypt wypisuje jedną linię w konsoli, a każde pominięcie wysyła zdarzenie śledzenia do `onTrace`.

## context-fill i context-stroke (1.6.0)

SVG 2 pozwala markerowi przejąć wypełnienie i obrys od kształtu, który go używa. Jeden marker z grotem strzałki może teraz pasować do każdej linii, którą kończy:

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
```

W zawartości `<use>` te same słowa kluczowe przejmują wypełnienie i obrys elementu `<use>`. Kolory, łącznie z `currentColor`, są rozwiązywane na elemencie kontekstowym, a poza markerami i `<use>` oba słowa kluczowe oznaczają `none`, tak jak w przeglądarkach. Przed wersją 1.6.0 renderowały się na czarno.

## Animacje CSS wewnątrz @media (1.6.0)

Reguły wewnątrz bloków `@media` były wcześniej odrzucane, więc awatary z DiceBear i innych generatorów, które opakowują swoje animacje w `@media (prefers-reduced-motion: no-preference)`, stały w miejscu. Teraz typy mediów i `prefers-reduced-motion` są wyliczane, a `reduce` pasuje, gdy platforma prosi o mniej ruchu: „Ogranicz ruch” na iOS, „Usuń animacje” na Androidzie.

To samo wydanie poprawiło kilka szczegółów CSS:

- `var()` i `calc()` działają w wartościach `animation`, więc `animation: spin calc(var(--speed, 1) * 3.8s) infinite` nie jest już odczytywane jako animacja trwająca zero sekund.
- Deklaracje `animation-*` z różnych reguł dla jednego elementu łączą się tak jak inne właściwości CSS.
- `:has()` sprawdza potomków, dzieci i rodzeństwo, zamiast dopasowywać każdy element.
- Komentarze i reguły @ bez bloku, takie jak `@import`, nie połykają już reguły, która po nich następuje.

## Gotowość na Flutter 3.50 (1.6.1)

Flutter 3.47 oznaczył `package:flutter/material.dart` jako przestarzały na rzecz `package:material_ui`. Pakiet zawsze potrzebował tylko `package:flutter/widgets.dart`, więc teraz importuje wyłącznie to i nie przestanie działać, kiedy Material zniknie z frameworka – bez nowej zależności i bez zmiany obsługiwanych wersji Fluttera. Samo repozytorium przeszło na Flutter 3.50.3, a przykładowa aplikacja działa na aktualnym Flutterze na każdej platformie, ze Swift Package Manager na iOS i macOS oraz z wbudowanym Kotlinem na Androidzie. CI testuje pakiet na Flutterze 3.50.3 i 3.38.1.

## Buildy na Linuksa (1.5.3)

Każdy build na Linuksa kończył się błędem „'FLUTTER_PLUGIN_EXPORT' does not name a type”, bo nagłówek pluginu quickjs_engine używał tego makra, nie definiując go. quickjs_engine 0.1.7 definiuje je tak samo jak szablon pluginu Fluttera.

## quickjs_engine 0.2.0

Stringi, które skrypty budują przez konkatenację, docierają teraz do Darta. QuickJS-NG przechowuje takie stringi jako struktury typu rope, z tagiem, którego strona Darta nie znała, więc wartość w rodzaju `'a' + 'b'.repeat(5000)` wracała jako `null`.

Jest jedna zmiana łamiąca kompatybilność dla kodu, który wywołuje quickjs_engine bezpośrednio: liczby całkowite przychodzą teraz jako `int`. QuickJS-NG przechowuje liczby z `JSON.parse` i z działań arytmetycznych jako float64, nawet gdy są całkowite, więc `JSON.parse('[1,2]')` zwracało `[1.0, 2.0]`. Rzutowanie w rodzaju `as double` trzeba zmienić na `as num`. full_svg_flutter czyta wyniki skryptów jako stringi albo `num`, więc renderowanie SVG się nie zmienia.

## woff2 0.1.1

[woff2](page:docs#woff2) jest teraz oznaczony na pub.dev jako zgodny z Web. Dekodowanie zlib siedzi za importem warunkowym, więc nie oznacza już pakietu – ani żadnego pakietu, który od niego zależy – jako nieobsługiwanego na webie. Na webie nieskompresowany WOFF1 nadal się dekoduje, a skompresowane fonty, tak jak dotąd, kończą się kontrolowanym błędem.

## Aktualizacja

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Albo uruchom `flutter pub upgrade full_svg_flutter`. Pakiet nadal wymaga Fluttera 3.32 lub nowszego.

## Dokumentacja na tej stronie

full_svg_flutter ma teraz tutaj własną sekcję z przewodnikami i szczegółowymi omówieniami tego, jak działa silnik: pipeline od bajtów do pikseli, model timingu SMIL, path morphing, pipeline filtrów i most JavaScript – wszystko z ilustracjami SVG na żywo. Zacznij od [przeglądu full_svg_flutter](page:full-svg-flutter) albo przejdź od razu do [opisu działania silnika](guide:how-it-works).

## Podziękowania

Dziękuję [@StillMisty](https://github.com/StillMisty) za zdiagnozowanie i naprawienie buildu na Linuksa, [@DaAppLab](https://github.com/DaAppLab) za potwierdzenie poprawki, [@rbozan](https://github.com/rbozan) za zgłoszenie problemu z `@media` razem z kompletnym plikiem SVG, a [@Hedon-dev](https://github.com/Hedon-dev) za poprawki i testy w quickjs_engine.

Pełny changelog: [pub.dev/packages/full_svg_flutter/changelog](https://pub.dev/packages/full_svg_flutter/changelog)

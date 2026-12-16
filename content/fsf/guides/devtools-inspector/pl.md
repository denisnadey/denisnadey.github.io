---
title: "Inspektor FullSVG: debugowanie animowanych SVG we Flutter DevTools"
nav: Inspektor DevTools
description: "Rozszerzenie FullSVG do Flutter DevTools pokazuje działające renderery SVG: drzewo DOM, animowane atrybuty, sterowanie odtwarzaniem, podświetlanie i statystyki."
---

Kiedy animowane SVG wygląda dobrze w przeglądarce, a źle w aplikacji, trzeba zobaczyć, co faktycznie zrobił renderer. Od wersji 1.5.0 full_svg_flutter zawiera oficjalne rozszerzenie Flutter DevTools o nazwie FullSVG, które łączy się z działającą aplikacją w trybie debug i podgląda prawdziwe renderery na ekranie: ten sam dokument, tę samą oś czasu i ten sam painter, które rysują klatki.

```figure-devtools
Schemat inspektora FullSVG: działające renderery po lewej, leniwie ładowany DOM pośrodku, surowe i animowane atrybuty wybranego węzła po prawej, a na dole kontrolki odtwarzania.
```

## Jak go otworzyć {#open}

1. Uruchom aplikację w trybie debug.
2. Otwórz Flutter DevTools z IDE albo z tego, co wypisuje `flutter run`.
3. Gdy pojawi się prośba, włącz rozszerzenia DevTools.
4. Wybierz rozszerzenie full_svg_flutter; jego panel nosi nazwę FullSVG.

Niczego nie trzeba konfigurować. Musi być zamontowany co najmniej jeden `FSvgPicture`, `SvgPicture` albo `AnimatedSvgPicture`, żeby pakiet zarejestrował swoje service extensions. Po hot restarcie inspektor łączy się ponownie.

## Instancje {#instances}

Lewy panel pokazuje każdy działający renderer osobno – nawet gdy ten sam asset jest zamontowany dwa razy – razem ze źródłem, stanem animacji i liczbą węzłów DOM. Identyfikatory instancji, takie jak `svg-1`, żyją tak długo jak renderer i nigdy nie pochodzą z `hashCode`. Rejestr trzyma słabe referencje, a do tego wyrejestrowuje renderery, gdy są zwalniane, więc DevTools nigdy nie utrzymuje przy życiu zamkniętego ekranu.

## Drzewo DOM {#dom}

Środkowy panel pokazuje żywy DOM SVG. Węzły potomne ładują się dopiero po rozwinięciu wiersza, więc nawet duży dokument działa płynnie. Po wybraniu węzła widać jego tag, id, klasy, surowe i przeliczone wartości atrybutów, atrybuty animowane w danej chwili oraz animacje SMIL i CSS, które na niego działają. Długie wartości, na przykład dane ścieżek, nadal można zaznaczać.

## Odtwarzanie {#playback}

W przypadku animowanego renderera pasek narzędzi steruje własnym zegarem renderera: odtwarzanie, pauza, restart, przewinięcie do dowolnego momentu i tempo od 0,25× do 2×. Inspektor nie tworzy drugiej osi czasu. Jeśli obraz zamontowano z `autoPlay: false`, jego ticker rusza dopiero po naciśnięciu odtwarzania w DevTools.

## Podświetlanie {#highlight}

Wybrany węzeł jest obrysowywany w działającej aplikacji na podstawie jego rzeczywistej geometrii renderowania, bez ruszania jego atrybutów. Obrys to debugowy przebieg rysowania, więc może trafić na zrzut ekranu zrobiony w czasie, gdy jest aktywny.

## Statystyki {#stats}

Sekcja statystyk pokazuje wartości, które są dokładne i tanie do odczytania: węzły DOM, animacje, aktywne animacje, prymitywy filtrów, maski, gradienty, ścieżki przycinania, obecność JavaScriptu w dokumencie, bieżący czas i czas trwania. Celowo nie pokazuje czasów parsowania ani rysowania, bo renderer ich nie mierzy.

## Ograniczenia i buildy release {#limits}

- Service extensions wymagają, żeby główny izolat działał, a nie stał na breakpoincie.
- Inspektor pokazuje, czy dokument zawiera JavaScript, ale nigdy nie wykonuje kodu przez DevTools.
- Obliczone style CSS z pochodzeniem wartości w kaskadzie, wybieranie pojedynczych instancji `<use>` i czasy klatek nie są jeszcze dostępne.
- Rejestracja siedzi wewnątrz `assert`, więc buildy release i profile wycinają ją przy kompilacji: nie rejestrują rendererów i nie zbierają danych dla inspektora.

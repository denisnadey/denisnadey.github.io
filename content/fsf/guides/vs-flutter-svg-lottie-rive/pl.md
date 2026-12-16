---
title: "full_svg_flutter a flutter_svg, Lottie, Rive i WebView"
nav: Porównanie podejść
description: "Jak wybrać między full_svg_flutter, flutter_svg, Lottie, Rive i WebView do grafiki wektorowej i animacji we Flutterze – z kompromisami każdego podejścia."
---

Flutter ma kilka dobrych odpowiedzi na pytanie „jak pokazać tę animację wektorową?” i każda z nich sprawdza się w czym innym. Ta strona uczciwie je porównuje, żeby wybór zależał od assetu, który masz, a nie od tego, które rozwiązanie pierwsze obiło ci się o uszy.

## Krótka odpowiedź {#short-answer}

| Masz | Użyj |
|---|---|
| Statyczne ikony i ilustracje SVG | flutter_svg albo `SvgPicture` z full_svg_flutter, jeśli potrzebujesz bogatszych filtrów, masek i tekstu |
| Pliki SVG animowane przez SMIL, CSS albo skrypt | full_svg_flutter |
| Eksporty z SVGatora | full_svg_flutter, w dowolnym trybie eksportu |
| Animacje zrobione w After Effects | Lottie |
| Interaktywne postacie z maszynami stanów, zrobione w Rive | Rive |
| Treść HTML albo SVG, które potrzebuje pełnego DOM przeglądarki | WebView |

## flutter_svg {#flutter-svg}

Najpopularniejszy pakiet SVG w ekosystemie i bardzo dobry wybór do statycznej grafiki. Kompiluje SVG do poleceń rysowania vector_graphics i potrafi prekompilować assety w czasie builda. Nie odtwarza animacji SMIL ani CSS, a filtry i tekst obsługuje tylko częściowo – przy ikonach to wystarcza, przy ilustracjach zaczyna ograniczać.

## Lottie {#lottie}

Lottie odtwarza JSON w formacie Bodymovin eksportowany z After Effects, więc jest naturalnym wyborem, gdy motion designerzy pracują w After Effects. To nie jest format SVG: użycie istniejącego SVG oznacza jego konwersję, a przekonwertowany plik staje się drugim źródłem prawdy, które trzeba synchronizować z oryginałem.

## Rive {#rive}

Rive ma własny edytor, format pliku i runtime, z maszynami stanów i interaktywnością, których SVG nawet nie próbuje oferować. Błyszczy, gdy animacja od początku powstaje z myślą o Rive. Podobnie jak przy Lottie, istniejące SVG trzeba przekonwertować, zamiast je po prostu odtworzyć.

## WebView {#webview}

WebView renderuje SVG prawdziwym silnikiem przeglądarki, więc wierność jest idealna. Kosztem jest wszystko dookoła: platform view, dodatkowa pamięć, wolniejszy start, ograniczone składanie z widgetami Fluttera, brak sterowania odtwarzaniem na poziomie Fluttera i osobny system renderowania, który trzeba testować i zabezpieczać. To właściwe narzędzie do HTML, ale ciężkie jak na loader.

## GIF, WebP i wideo {#raster}

Rasteryzacja animacji zawsze działa, ale wynik nie skaluje się z gęstością ekranu, zwykle jest dużo większy niż SVG, nie da się go dopasować do motywu, a poza wideo nie da się go też przewijać ani spowalniać.

## full_svg_flutter {#full-svg-flutter}

full_svg_flutter powstał z myślą o sytuacji, w której asset już jest SVG i ma nim zostać. Odtwarza SMIL, klatki kluczowe CSS, morphing ścieżek, ruch po ścieżce, filtry, maski, tekst formatowany i odtwarzacz JavaScript z SVGatora na własnym canvasie Fluttera, z kontrolerem do odtwarzania, pauzy, przewijania, tempa i kierunku, a dla plików statycznych zachowuje API flutter_svg.

To nie jest przeglądarka. Skrypty widzą most do DOM SVG, a nie pełną platformę webową, treść `<foreignObject>` nie jest renderowana, obliczenia filtrów odbywają się w sRGB, a nie w linearRGB, a na webie skrypty nie działają. Skąd biorą się te granice, pokazuje [opis silnika od środka](guide:how-it-works).

## Czy mogą działać razem? {#together}

Tak. Typowa aplikacja może używać Rive do jednej interaktywnej maskotki, Lottie do animacji z After Effects i full_svg_flutter do wszystkiego, co przychodzi jako SVG, łącznie ze statycznymi ikonami. Jedyny konflikt, którego trzeba unikać, to importowanie flutter_svg i full_svg_flutter w tym samym pliku, bo oba eksportują `SvgPicture`.

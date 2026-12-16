---
title: "Primi passi con full_svg_flutter: renderizzare SVG in Flutter"
nav: Primi passi
description: "Installa full_svg_flutter, renderizza SVG statici e animati da asset, rete, stringhe e byte, poi gestisci dimensioni, tema ed etichette per gli screen reader."
---

full_svg_flutter renderizza i file SVG direttamente dentro Flutter: icone statiche nitide e scene completamente animate, con lo stesso widget. Questa guida ti porta da un `pubspec.yaml` vuoto a un SVG sullo schermo, accessibile e coerente con il tema. È scritta per la versione 1.6.1, che richiede Flutter 3.32 o versioni successive.

## Installazione {#install}

Aggiungi il package con un solo comando:

```bash
flutter pub add full_svg_flutter
```

Oppure dichiaralo tu stesso in `pubspec.yaml`:

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Il package dipende da quickjs_engine, il motore JavaScript che esegue i file SVG contenenti `<script>`. È un normale plugin Flutter: `flutter run` e `flutter build` compilano il suo bridge nativo insieme alla tua app, quindi non devi installare a mano CMake, NDK o altre toolchain.

Registra come asset i file SVG che distribuisci con l'app:

```yaml
flutter:
  assets:
    - assets/icons/
    - assets/animations/logo.svg
```

## Il tuo primo SVG {#first-svg}

Importa il package e renderizza un file con `FSvgPicture`:

```dart
import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/animations/logo.svg',
  width: 210,
  semanticsLabel: 'Animated logo',
)
```

`FSvgPicture` è il widget di tutti i giorni. Legge il documento, cerca i marcatori di animazione e sceglie un renderer: il percorso statico per icone e illustrazioni, il runtime animato quando trova SMIL, animazioni CSS o uno script. La stessa riga di codice funziona con entrambi i tipi di file, e quando un file è statico gli argomenti dell'animazione vengono semplicemente ignorati.

```figure-routing
FSvgPicture cerca i marcatori di animazione una sola volta, durante il parsing del documento. I file statici vanno a SvgPicture, che li disegna una volta e mette in cache il risultato; i file animati vanno ad AnimatedSvgPicture, che fa girare una timeline.
```

## Quale widget usare {#widgets}

| Situazione | Widget | Perché |
|---|---|---|
| Non sai se il file è animato | `FSvgPicture` | Rileva l'animazione e sceglie il renderer |
| Icone, loghi e illustrazioni statiche | `SvgPicture` | API di flutter_svg, un solo disegno messo in cache |
| Play, pausa, seek, velocità, riproduzione al contrario o view SVG | `AnimatedSvgPicture` | Accetta un `AnimatedSvgController` |
| Migrare codice statico da flutter_svg | `SvgPicture` | Di solito cambia solo l'import |
| Un export JS di SVGator o uno script inline | `FSvgPicture` | Esegue lo script nel motore QuickJS incluso nel package |

## Caricare da qualsiasi sorgente {#sources}

Ogni widget offre gli stessi cinque costruttori:

```dart
FSvgPicture.asset('assets/hero.svg')
FSvgPicture.network('https://example.com/hero.svg')
FSvgPicture.string(rawSvg)
FSvgPicture.memory(bytes)
FSvgPicture.file(file)
```

Un SVG caricato dalla rete può mostrare un placeholder durante il caricamento e un fallback in caso di errore, e accetta header per le richieste autenticate:

```dart
FSvgPicture.network(
  'https://example.com/hero.svg',
  headers: {'Authorization': 'Bearer $token'},
  placeholderBuilder: (context) => const CircularProgressIndicator(),
  errorBuilder: (context, error, stackTrace) => const Icon(Icons.broken_image),
)
```

`FSvgPicture.file` è pensato per le piattaforme native, perché i browser non consentono l'accesso a `file://`.

## Dimensioni e layout {#layout}

Un widget SVG si dimensiona come un'immagine. Assegnagli `width` e `height`, oppure mettilo in un box di dimensioni stabili, e scegli come il viewBox si adatta a quel box:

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

`matchTextDirection` specchia l'immagine nei layout da destra a sinistra. `allowDrawingOutsideViewBox` e `clipBehavior` decidono se il disegno può uscire dal viewBox.

## Colori e temi {#colors}

Ci sono tre modi per ricolorare un SVG, dal più grossolano al più preciso.

`colorFilter` colora ogni pixel disegnato, ed è adatto alle icone monocromatiche:

```dart
FSvgPicture.asset(
  'assets/icons/bell.svg',
  colorFilter: const ColorFilter.mode(Colors.red, BlendMode.srcIn),
)
```

`SvgTheme` fornisce `currentColor`, quindi i file disegnati con `fill="currentColor"` seguono il tuo tema:

```dart
FSvgPicture.asset(
  'assets/icons/check.svg',
  theme: const SvgTheme(currentColor: Colors.green),
)
```

`ColorMapper` sostituisce singoli colori del file sorgente e lascia intatto il resto dell'illustrazione:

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

## Accessibilità {#accessibility}

Dai un `semanticsLabel` agli SVG che comunicano qualcosa e nascondi agli screen reader quelli decorativi:

```dart
FSvgPicture.asset('assets/success.svg', semanticsLabel: 'Payment completed')
FSvgPicture.asset('assets/background-shape.svg', excludeFromSemantics: true)
```

Il motore legge anche `<title>` e `<desc>` del documento e li espone all'albero semantico di Flutter come label e hint.

## Piattaforme {#platforms}

full_svg_flutter funziona su Android, iOS, macOS, Windows, Linux e sul web, anche con `flutter build web --wasm`. Tutto viene renderizzato e animato ovunque, con tre eccezioni sul web: gli `<script>` SVG vengono saltati, i font WOFF e WOFF2 compressi dichiarati con `@font-face` non vengono decodificati e `file://` non è disponibile. Sulle altre piattaforme gli script girano in QuickJS; [SVGator e JavaScript](guide:svgator-and-javascript) spiega come.

## Prestazioni: le basi {#performance}

- Per i file inclusi nell'app preferisci gli asset: il caricamento è prevedibile e non richiede la rete. `SvgPicture` tiene i file caricati in `svg.cache`, una cache LRU da 100 voci di default che puoi ridimensionare con `svg.cache.maximumSize = 200;`.
- Gli SVG statici vengono disegnati una volta e tenuti in un repaint boundary, quindi si ridisegnano solo quando cambia il loro layout.
- Dai agli SVG grandi una dimensione stabile con `SizedBox` o `AspectRatio`.
- Lunghe catene di filtri e centinaia di elementi animati costano tempo di frame sui dispositivi di fascia bassa, quindi fai i test sul dispositivo più lento che supporti.

Poi passa ad [animare e controllare la riproduzione](guide:animation), oppure scopri [come funziona il motore](guide:how-it-works) dall'interno.

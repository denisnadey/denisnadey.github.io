---
title: "Migrare da flutter_svg a full_svg_flutter"
nav: Migrare da flutter_svg
description: "Passa un'app Flutter da flutter_svg a full_svg_flutter: un solo import per gli SVG statici, FSvgPicture per i file animati e cosa cambia dietro le quinte."
---

flutter_svg è il modo standard per mostrare SVG statici in Flutter, e full_svg_flutter è progettato perché lasciarlo richieda pochi minuti. Il codice che mostra SVG statici resta com'è; i file animati passano a un solo widget nuovo. Questa guida ti accompagna nel passaggio e nelle poche verifiche che conviene fare dopo.

## Perché migrare {#why}

Di solito si parte per uno di questi tre motivi:

- **SVG animati.** flutter_svg renderizza il primo frame di un file animato e ne ignora le animazioni SMIL e CSS. full_svg_flutter lo riproduce.
- **Fedeltà di rendering.** Lo stesso motore disegna anche i file statici, quindi icone e illustrazioni beneficiano di tutte le 17 primitive di filtro, delle maschere di luminanza e alpha, di `textPath` e del testo bidirezionale.
- **Un solo package per entrambi.** SVG statici e animati condividono una sola dipendenza, una sola famiglia di API e una sola cache.

## Passo 1: sostituisci la dipendenza {#dependency}

```yaml
# Before
dependencies:
  flutter_svg: ^2.0.0

# After
dependencies:
  full_svg_flutter: ^1.6.1
```

Puoi rimuovere del tutto flutter_svg: full_svg_flutter esporta un proprio `SvgPicture` con la stessa API.

## Passo 2: cambia gli import {#imports}

```dart
// Before
import 'package:flutter_svg/flutter_svg.dart';

// After
import 'package:full_svg_flutter/full_svg_flutter.dart';
```

Per gli SVG statici la migrazione finisce qui. Chiamate come `SvgPicture.asset`, `SvgPicture.network`, `SvgPicture.string` e `SvgPicture.memory`, insieme a `ColorMapper`, `SvgTheme` e ai loader, mantengono le stesse firme.

## Passo 3: passa i file animati a FSvgPicture {#animated}

`SvgPicture` resta statico per scelta progettuale. Dove un file è animato, usa `FSvgPicture`, che rileva l'animazione e la riproduce:

```dart
// Static: SvgPicture keeps working
SvgPicture.asset('assets/icon.svg')

// Animated: FSvgPicture plays SMIL, CSS and scripts
FSvgPicture.asset('assets/spinner.svg')
FSvgPicture.asset('assets/hero.svg', autoPlay: true, playbackRate: 1.0)
```

Se non sai con certezza quali file siano animati, usa `FSvgPicture` ovunque: un file statico non costa nulla in più.

## Passo 4: aggiungi il controllo della riproduzione dove serve {#controller}

```dart
final controller = AnimatedSvgController();

AnimatedSvgPicture.asset(
  'assets/loader.svg',
  controller: controller,
  autoPlay: false,
);

controller.resume();
controller.seek(const Duration(seconds: 2));
controller.setPlaybackRate(0.5);
```

Rilascia il controller in `State.dispose`. [Animazione e riproduzione](guide:animation) elenca l'API completa del controller.

## Compatibilità dell'API {#api}

| flutter_svg | full_svg_flutter | Stato |
|---|---|---|
| `SvgPicture.asset`, `.network`, `.string`, `.memory`, `.file` | `SvgPicture` con gli stessi costruttori | Stesse firme |
| `ColorMapper`, `SvgTheme` | `ColorMapper`, `SvgTheme` | Identici |
| `SvgAssetLoader`, `SvgNetworkLoader`, `SvgFileLoader`, `SvgStringLoader` | Gli stessi loader | Identici |
| Sottoclassi custom di `BytesLoader` | Si passano a `SvgPicture` come prima | Compatibili |
| `renderingStrategy` | Accettato | Mantenuto per compatibilità, senza effetto |
| Nessuna animazione | `FSvgPicture`, `AnimatedSvgPicture`, `AnimatedSvgController` | Novità |

## Cosa cambia dietro le quinte {#under-the-hood}

flutter_svg compila l'SVG in comandi di disegno vector_graphics. full_svg_flutter non usa affatto vector_graphics: `SvgPicture` trasforma il documento nel DOM del motore e lo disegna una volta dentro un `RepaintBoundary`. Ne derivano due effetti pratici.

Primo, il rendering può risultare diverso nei punti in cui flutter_svg era approssimativo, soprattutto in filtri, maschere e testo, quindi i test su screenshot o i golden test potrebbero richiedere nuove baseline. Secondo, i file precompilati con `vector_graphics_compiler` qui non hanno un equivalente: tieni come asset i file `.svg` originali.

`svg.cache` c'è ancora per `SvgPicture`: una cache LRU dei file caricati, da 100 voci di default.

## Domande frequenti {#issues}

**Dopo la migrazione il mio SVG statico appare diverso.** Apri lo stesso file in un browser. Se full_svg_flutter si discosta dal browser, è un bug che vale la pena [segnalare allegando il file](https://github.com/denisnadey/flutter_full_svg_support/issues).

**Il mio SVG animato continua a non muoversi.** Probabilmente è renderizzato con `SvgPicture`, che è statico per scelta progettuale. Usa `FSvgPicture` o `AnimatedSvgPicture`.

**flutter_svg e full_svg_flutter possono convivere nella stessa app?** Sì, ma entrambi esportano `SvgPicture`, quindi ti servirebbe un prefisso di import. Migrare del tutto è più semplice.

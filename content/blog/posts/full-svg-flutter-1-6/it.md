---
title: "full_svg_flutter 1.6: build per il web, context-fill e animazioni CSS dentro @media"
description: "full_svg_flutter 1.6 si compila per il web e per Wasm, aggiunge context-fill di SVG 2, riproduce le animazioni CSS dentro @media ed è pronto per Flutter 3.50."
---

Dalla 1.5.2 sono uscite quattro release di full_svg_flutter, insieme a quickjs_engine 0.2.0 e woff2 0.1.1. Due aprono strade nuove: il package ora si compila per il web, ed è arrivato il context paint di SVG 2. Le altre due fanno sì che continui a compilarsi ovunque, anche su Flutter 3.50. Ecco cosa è cambiato.

## Flutter Web, con e senza Wasm (1.5.4)

Le app che usano full_svg_flutter tornano a compilarsi per il web, sia con `flutter build web` sia con `flutter build web --wasm`. Da quando nella 1.1.0 è arrivato il bridge JavaScript, quickjs_engine, che richiede `dart:ffi`, veniva importato su tutte le piattaforme: così ogni build web falliva e pub.dev non elencava Web tra le piattaforme supportate.

Sul web gli elementi `<script>` degli SVG ora vengono saltati. Tutto il resto viene renderizzato e animato come prima: contenuti statici, SMIL, animazioni CSS e filtri. Lì un export JavaScript di SVGator mostra il suo markup statico, quindi esporta in modalità SMIL o CSS se l'animazione deve girare anche sul web.

Ho scelto di proposito di non eseguire questi script nel motore JavaScript del browser. Il bridge ha bisogno di chiamate sincrone e sostituisce `window` e `document`, quindi dovrebbe condividere l'origine della pagina che lo ospita, e uno script SVG, spesso caricato dalla rete, potrebbe leggere i cookie, lo storage e il DOM dell'app. Sulle piattaforme native gli script restano nella sandbox di QuickJS. Il primo script saltato stampa una riga in console, e ogni script saltato invia un evento di trace a `onTrace`.

## context-fill e context-stroke (1.6.0)

SVG 2 permette a un marker di prendere il paint dalla forma che lo usa. Ora un solo marker a punta di freccia può adattarsi a ogni linea che chiude:

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
```

Nel contenuto di un `<use>`, le stesse keyword prendono il paint dell'elemento `<use>`. I colori, `currentColor` compreso, si risolvono sull'elemento di contesto, e fuori dai marker e da `<use>` entrambe le keyword valgono `none`, come nei browser. Prima della 1.6.0 venivano renderizzate in nero.

## Animazioni CSS dentro @media (1.6.0)

Prima le regole dentro i blocchi `@media` venivano scartate, quindi gli avatar di DiceBear e di altri generatori che racchiudono le animazioni in `@media (prefers-reduced-motion: no-preference)` restavano immobili. Ora i media type e `prefers-reduced-motion` vengono valutati, e la condizione `reduce` è vera quando la piattaforma chiede meno movimento: «Riduci movimento» su iOS, «Rimuovi animazioni» su Android.

La stessa release ha sistemato diversi dettagli del CSS:

- `var()` e `calc()` funzionano nei valori di `animation`, quindi `animation: spin calc(var(--speed, 1) * 3.8s) infinite` non viene più letta come un'animazione di zero secondi.
- Le dichiarazioni `animation-*` provenienti da regole diverse per lo stesso elemento si combinano come le altre proprietà CSS.
- `:has()` controlla discendenti, figli e fratelli invece di corrispondere a qualsiasi elemento.
- I commenti e le at-rule senza blocco, come `@import`, non inghiottono più la regola che li segue.

## Pronto per Flutter 3.50 (1.6.1)

Flutter 3.47 ha deprecato `package:flutter/material.dart` a favore di `package:material_ui`. Al package è sempre bastato `package:flutter/widgets.dart`, quindi ora importa solo quello e continuerà a funzionare quando Material uscirà dal framework, senza nuove dipendenze e senza cambiare le versioni di Flutter supportate. Il repository stesso è passato a Flutter 3.50.3, e l'app di esempio gira sul Flutter attuale su ogni piattaforma, con Swift Package Manager su iOS e macOS e il Kotlin integrato su Android. La CI testa il package su Flutter 3.50.3 e 3.38.1.

## Build Linux (1.5.3)

Tutte le build Linux fallivano con «'FLUTTER_PLUGIN_EXPORT' does not name a type», perché l'header del plugin quickjs_engine usava la macro senza definirla. quickjs_engine 0.1.7 la definisce come fa il template dei plugin di Flutter.

## quickjs_engine 0.2.0

Le stringhe che gli script costruiscono per concatenazione ora arrivano a Dart. QuickJS-NG conserva queste stringhe come rope, con un tag che il lato Dart non conosceva, quindi un valore come `'a' + 'b'.repeat(5000)` tornava come `null`.

C'è un breaking change per il codice che chiama direttamente quickjs_engine: ora i numeri interi arrivano come `int`. QuickJS-NG memorizza come float64 i numeri ottenuti da `JSON.parse` e dalle operazioni aritmetiche anche quando sono interi, quindi `JSON.parse('[1,2]')` restituiva `[1.0, 2.0]`. Un cast come `as double` va trasformato in `as num`. full_svg_flutter legge i risultati degli script come stringhe o `num`, quindi il rendering degli SVG non cambia.

## woff2 0.1.1

[woff2](page:docs#woff2) ora risulta compatibile con Web su pub.dev. La decodifica zlib sta dietro un import condizionale, quindi non fa più risultare incompatibili con il web il package e tutti i package che ne dipendono. Sul web i WOFF1 non compressi si decodificano ancora, e i font compressi falliscono in modo controllato, come prima.

## Aggiornamento

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Oppure esegui `flutter pub upgrade full_svg_flutter`. Il package richiede ancora Flutter 3.32 o versioni successive.

## La documentazione su questo sito

Ora full_svg_flutter ha una sezione tutta sua su questo sito, con guide e approfondimenti su come funziona il motore: la pipeline dai byte ai pixel, il modello di timing SMIL, il path morphing, la pipeline dei filtri e il bridge JavaScript, con illustrazioni SVG dal vivo. Parti dalla [panoramica di full_svg_flutter](page:full-svg-flutter) o vai dritto a [come funziona](guide:how-it-works).

## Grazie

Grazie a [@StillMisty](https://github.com/StillMisty) per aver diagnosticato e corretto il problema della build Linux e a [@DaAppLab](https://github.com/DaAppLab) per aver confermato la correzione, a [@rbozan](https://github.com/rbozan) per aver segnalato il problema con `@media` allegando un SVG completo, e a [@Hedon-dev](https://github.com/Hedon-dev) per i fix e i test di quickjs_engine.

Changelog completo: [pub.dev/packages/full_svg_flutter/changelog](https://pub.dev/packages/full_svg_flutter/changelog)

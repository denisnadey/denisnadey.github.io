---
title: "SVGator e SVG con JavaScript in Flutter"
nav: SVGator e JavaScript
description: "Export SVGator in Flutter in entrambe le modalità, SMIL/CSS e JavaScript: come il bridge QuickJS esegue gli script SVG, cosa possono usare e i loro limiti."
---

SVGator è uno degli strumenti più diffusi per gli SVG animati, e i suoi export esistono in due varianti. full_svg_flutter le riproduce entrambe, quindi un designer non deve riesportare un'animazione solo perché lo strumento ha scelto JavaScript. Questa guida spiega le due modalità e il bridge JavaScript che sta dietro la seconda.

## Due tipi di export {#exports}

**Export SMIL o CSS.** L'animazione è dichiarativa e vive nel markup SVG. Gira sul motore di animazione integrato nel package su ogni piattaforma, web compreso.

**Export JavaScript.** Il file contiene uno `<script>` con il player di SVGator, che aggiorna il DOM a ogni frame dell'animazione. Molti template di SVGator usano questa modalità perché produce file più piccoli. Su Android, iOS, macOS, Windows e Linux, full_svg_flutter esegue quel player così com'è.

In entrambi i casi il codice Flutter è lo stesso:

```dart
FSvgPicture.asset(
  'assets/svgator/character.svg',
  width: 300,
  height: 300,
)
```

## Come funziona il bridge JavaScript {#bridge}

Quando un documento contiene uno `<script>` inline, il widget crea un runtime QuickJS-NG dal package [quickjs_engine](page:docs#quickjs-engine). La versione 1.6.1 usa quickjs_engine 0.2.0 con QuickJS-NG 0.14.0. I documenti senza script non avviano mai un motore e non ne pagano alcun costo.

Dentro il runtime, un polyfill definisce `document`, `window` e gli oggetti degli elementi con `style`, `classList`, `textContent`, `getBBox()` e `getCTM()`. Ogni chiamata che deve raggiungere il documento reale passa a Dart tramite un gestore di messaggi:

- `setAttribute` e le scritture sugli stili aggiornano l'`SvgDocument`, e il frame successivo viene ridisegnato.
- `requestAnimationFrame` è pilotato dallo scheduler dei frame di Flutter, quindi le animazioni via script sono sincronizzate con il vsync; le callback ricevono `performance.now()`.
- `setTimeout` e `setInterval` vengono mappati su timer Dart, con intervalli limitati tra 16 ms e un minuto.
- `getTotalLength()` e `getPointAtLength()` calcolano la lunghezza d'arco reale dalla geometria del path. Il player di SVGator ne ha bisogno per il movimento lungo le curve.

```figure-js-bridge
Uno script in QuickJS raggiunge l'SVG attraverso il bridge: le ricerche di elementi e le scritture degli attributi viaggiano verso il documento Dart, mentre le callback dei frame, le query sulla geometria e gli eventi viaggiano in senso inverso. Il painter legge sempre e solo il lato Dart.
```

## Cosa può usare uno script {#api}

| Disponibile | Note |
|---|---|
| `document.getElementById` | Gli elementi si trovano per `id` |
| `setAttribute`, `getAttribute`, `style`, `classList`, `textContent` | Le scritture arrivano al renderer al frame successivo |
| `addEventListener` sugli elementi SVG | `load`, `click` ed eventi custom |
| `requestAnimationFrame`, `setTimeout`, `setInterval` | Pilotati dallo scheduler e dai timer di Flutter |
| `getTotalLength`, `getPointAtLength`, `getBBox`, `getCTM` | Geometria reale |
| `<script src="…">` | Scaricato con il client HTTP di Dart, poi eseguito in locale |

Cosa manca: `fetch` e `XMLHttpRequest`, `MutationObserver`, le API di layout, `window.location`, History, IndexedDB e WebGL. `matchMedia` non trova mai corrispondenze. Gli elementi creati con `createElementNS` esistono per lo script ma non vengono renderizzati. Preferisci `addEventListener` agli attributi `onclick` inline.

## Scrivere i propri script {#custom-scripts}

Funziona qualsiasi script che trova gli elementi per id e ne scrive gli attributi, quindi puoi anche scrivere a mano piccole animazioni:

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

## Sicurezza e web {#security}

Uno script vede l'SVG solo attraverso il bridge: non può leggere lo storage della tua app, le preferenze o altri widget. Però gira sull'isolate della UI senza limiti di tempo o di memoria, e `<script src>` può fare richieste di rete. Tratta un SVG con script come codice e renderizza file con script solo da fonti di cui ti fidi; per gli SVG caricati dagli utenti, rimuovi gli elementi `<script>` prima del rendering.

Sul web gli script vengono saltati. QuickJS richiede `dart:ffi`, che le build web non hanno, ed eseguire gli script SVG nel motore del browser darebbe loro l'origine della pagina, con i suoi cookie, lo storage e il DOM. Tutto il resto del file viene comunque renderizzato e animato; un export JavaScript di SVGator mostra il suo markup statico, quindi per il web esporta in modalità SMIL o CSS. Ogni script saltato viene segnalato una volta in console e come evento di trace:

```dart
AnimatedSvgPicture.asset(
  'assets/svgator/character.svg',
  onTrace: (event) => debugPrint('${event.category}: ${event.message}'),
)
```

## Risoluzione dei problemi nelle build native {#troubleshooting}

| Sintomo | Soluzione |
|---|---|
| iOS: `Failed to lookup symbol 'jsNewRuntime'` | Usa quickjs_engine 0.1.6 o successivo, oppure Swift Package Manager |
| Linux: `'FLUTTER_PLUGIN_EXPORT' does not name a type` | Usa quickjs_engine 0.1.7 o successivo |
| Web: `dart:ffi` non è disponibile | Usa full_svg_flutter 1.5.4 o successivo |
| `flutter test` su desktop non riesce a caricare la libreria QuickJS | Fai puntare `LIBQUICKJSC_TEST_PATH` alla libreria nativa |
| Google Play rifiuta l'app per il requisito delle pagine da 16 KB | Usa quickjs_engine 0.1.3 o successivo con Android Gradle Plugin 8.5.1 o successivo |

Sono tutti problemi risolti nelle versioni attuali, quindi di solito basta `flutter pub upgrade full_svg_flutter`.

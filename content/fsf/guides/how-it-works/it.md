---
title: "Come funziona full_svg_flutter: un motore SVG dentro Flutter"
nav: Come funziona
description: "Dai byte ai pixel: come full_svg_flutter trasforma un SVG in un DOM, compila SMIL e CSS in un'unica timeline e disegna ogni frame sul canvas di Flutter."
---

full_svg_flutter non è né un convertitore né un wrapper attorno a un browser. È un motore di rendering scritto in Dart, circa 70.000 righe in 209 file sotto `lib/`, verificate da 288 file di test, e fa per l'SVG più o meno ciò che fa il modulo SVG di un browser: parsing, stili, animazione e disegno. Questa pagina segue un file lungo tutta la pipeline. Tutto ciò che trovi qui descrive la versione 1.6.1.

## La pipeline in breve {#pipeline}

Il lavoro si divide in due metà. Tutto ciò che dipende solo dal documento avviene una volta, al caricamento del file. Tutto ciò che dipende dal tempo avviene a ogni frame.

```figure-pipeline
La metà eseguita una sola volta trasforma i byte in un DOM, in una lista di animazioni e in una timeline risolta. La metà eseguita a ogni frame è un ciclo: il clock produce un istante, la timeline lo trasforma in valori degli attributi e il painter li disegna sul canvas di Flutter. Gli script sono un input laterale che scrive attributi nello stesso DOM.
```

## 1. La scelta del renderer {#routing}

`FSvgPicture` carica il testo dall'asset bundle, dalla rete, da un file o dalla memoria e lo passa ad `AnimationDetector`. Il detector è volutamente leggero: poche espressioni regolari sul testo grezzo che cercano `<animate`, `<animateTransform`, `<animateMotion`, `<set`, `<animateColor`, `@keyframes` e le proprietà `animation` o `transition`. Un falso positivo non costa quasi nulla, perché in quel caso il percorso animato semplicemente non trova animazioni da eseguire.

Se non c'è nessuna corrispondenza, il file va a `SvgPicture`, il widget compatibile con flutter_svg. Dalla versione 1.2.0 quel widget non usa più vector_graphics: renderizza con questo stesso motore, con la riproduzione disattivata, dentro un `RepaintBoundary`, quindi viene disegnato una volta e poi riutilizzato. Ecco perché un'icona statica ottiene esattamente lo stesso supporto per filtri, maschere e testo di una scena animata.

## 2. Il parsing in un DOM live {#dom}

Il parsing del testo avviene con `package:xml`, e `SvgParser` trasforma l'albero XML in un `SvgDocument`: un albero di oggetti `SvgNode`, ciascuno con tag, id, classi, un genitore e dei figli, più il testo di accessibilità preso da `<title>` e `<desc>`.

La parte interessante è come vengono memorizzati gli attributi. Ognuno è un `AnimatableSvgAttribute` con due slot: il valore base preso dal file e un valore animato opzionale. Leggere un attributo restituisce il valore animato, se c'è. Per questo l'animazione non riscrive mai il documento sorgente: riempie lo slot animato, e svuotare quello slot, che è ciò che fa `fill="remove"`, ripristina all'istante l'originale.

Il parsing di colori e numeri avviene al caricamento del file. La geometria, come `d`, `points` e `transform`, resta una stringa fino al momento del disegno, perché l'animazione potrebbe comunque sostituirla a ogni frame.

I blocchi `<style>` passano per un piccolo parser CSS scritto a mano. Rimuove i commenti, abbina le parentesi graffe, separa le dichiarazioni e valuta i blocchi `@media` una sola volta, durante il parsing. I media type come `screen` risultano soddisfatti, e lo stesso vale per `prefers-reduced-motion`, che legge le impostazioni di accessibilità della piattaforma. Le altre at-rule vengono saltate.

## 3. Gli stili: la cascata {#cascade}

La cascata decide quale dichiarazione vince quando più sorgenti impostano la stessa proprietà. `CssCascadeResolver` le ordina come fa un browser:

| Sorgente | Esempio | Priorità |
|---|---|---|
| Attributo di presentazione | `fill="red"` | La più bassa, specificità zero |
| Regola del foglio di stile | `.icon { fill: blue }` | Per specificità, poi per ordine nel sorgente |
| Stile inline | `style="fill: green"` | Sopra ogni regola del foglio di stile |
| Dichiarazione !important | `fill: black !important` | Sopra tutto il resto |

Le corrispondenze dei selettori vengono messe in cache per ogni combinazione di tag, id, classi e pseudo-stato, quindi un'icona ripetuta non rifà il matching dei selettori. L'ereditarietà segue le regole di SVG: `fill`, `stroke` e le proprietà dei font si ereditano, mentre `opacity`, `filter`, `mask`, `clip-path` e `overflow` no.

Le custom property vengono risolte attraverso gli antenati, le regole dei fogli di stile e il contesto di un elemento `<use>`, con fallback annidati. `calc()` rispetta davvero la precedenza degli operatori, supporta `min()`, `max()` e `clamp()` e capisce tutte le unità comuni, da `px` ed `em` fino a `vw` e `vmin`.

## 4. Un solo modello di animazione per SMIL e CSS {#animation-model}

`SmilParser` legge gli elementi SMIL. `CssToSmilConverter` traduce le animazioni CSS nella stessa forma: ogni proprietà animata da una regola `@keyframes` diventa una `SmilAnimation`, e timing function, ritardi, numero di iterazioni, direzioni e fill mode vengono mappati sui loro equivalenti SMIL. Le due liste vengono unite, quindi il resto del motore vede un solo tipo di animazione.

Poi `SvgTimeline` stabilisce quando parte ogni cosa. Segue i riferimenti syncbase come `a.end+1s` attraverso un grafo delle dipendenze, rileva i cicli, registra le animazioni guidate da eventi e calcola la durata totale della timeline. [Dentro il motore di animazione](guide:animation-engine) tratta queste regole nel dettaglio.

## 5. Un solo clock, a ogni frame {#clock}

Un widget animato possiede un solo `AnimationController`, il clock di Flutter guidato dal vsync, la cui durata è la lunghezza della timeline. A ogni tick il tempo trascorso viene calcolato dal valore del controller e passato a `timeline.seek(t)`. Ogni animazione attiva calcola il proprio valore per quell'istante esatto e lo scrive nello slot animato del suo attributo. Poi il widget si ricostruisce, e un nuovo painter disegna il frame.

Per questo il motore si basa sul seek e non sugli incrementi: un frame è una funzione pura di `t`. La pausa ferma il controller, il seek lo sposta, la velocità ne cambia la durata e la riproduzione al contrario lo fa andare all'indietro, ma nessuna di queste operazioni richiede codice speciale nelle animazioni. L'inspector di DevTools pilota lo stesso clock, ed è per questo che un seek da DevTools non crea una seconda timeline.

## 6. Il disegno {#painting}

`AnimatedSvgPainter` è un `CustomPainter`. Ogni chiamata a `paint()` aggiorna i valori che dipendono dalla viewport, prepara le cache, costruisce il resolver della cascata, applica la matrice del viewBox e di `preserveAspectRatio` e percorre l'albero. Per ogni nodo l'ordine è fisso:

```flow
display e visibility
salvataggio del canvas, poi applicazione della trasformazione
viewport annidate
clip path
layer della maschera
passaggi dei filtri
il contenuto del nodo
i figli, poi il restore
```

I layer sono costosi, quindi il painter ne apre uno con `saveLayer` solo quando un gruppo ne ha bisogno: opacità sotto 1, `isolation`, un blend mode o un filtro. L'opacità di una singola forma, invece, viene incorporata nell'alpha del suo paint, senza alcun costo aggiuntivo. I clip path vengono combinati in un'unica chiamata `clipPath` con anti-aliasing.

Il painter mette in cache ciò che è costoso ricostruire: fino a 128 shader di gradiente, 64 immagini di pattern e 512 paragrafi di testo già impaginati. Le cache vengono riutilizzate finché il tempo resta fermo e svuotate quando si muove, perché un gradiente o un run di testo animato potrebbe cambiare nel frame successivo.

## 7. Input laterali: immagini, font e script {#side-inputs}

Tre cose arrivano in modo asincrono e, quando sono pronte, provocano un nuovo disegno. Le immagini referenziate da `<image>` e `feImage` si caricano da asset, rete, data URI o file. I font dichiarati con `@font-face` vengono decodificati dal package [woff2](page:docs#woff2) e registrati con il `FontLoader` di Flutter. Infine gli script girano in un runtime QuickJS, che scrive attributi nello stesso DOM letto dal painter; [SVGator e JavaScript](guide:svgator-and-javascript) spiega quel bridge.

I filtri che richiedono calcoli per pixel su un'immagine, come illuminazione e displacement, vengono calcolati una volta sola dai pixel grezzi dopo la decodifica dell'immagine, non a ogni frame.

## 8. Hook per il debug {#debugging}

Nelle build di debug ogni renderer si registra in un piccolo registry che tiene riferimenti deboli, e il package espone delle service extension sotto `ext.full_svg_flutter`. L'estensione FullSVG per DevTools le usa per elencare i renderer, navigare nel DOM, controllare il clock ed evidenziare i nodi. La registrazione sta dentro un `assert`, quindi le build di release la escludono in compilazione. [La guida all'inspector di DevTools](guide:devtools-inspector) mostra l'estensione all'opera.

## Quanto costa {#performance}

Il repository contiene uno stress test registrato: una scena con 3.074 elementi e 1.667 animazioni simultanee, riprodotta per 60 secondi su macOS in modalità release, accanto a Chrome che riproduceva lo stesso file. Il motore ha tenuto una media di 36,2 frame al secondo contro i 30,1 di Chrome, con un tempo di frame al 99° percentile di 38,5 ms contro 50,1 ms, anche se il suo singolo frame più lento ha richiesto di più: 107 ms contro 58 ms. La prova è stata registrata ad aprile 2026 con la versione 1.0.2 su una macchina non specificata, quindi prendila come un'indicazione e non come un benchmark della release attuale.

Gli asset di tutti i giorni, come icone, illustrazioni e loader, sono di ordini di grandezza più leggeri di quella scena. Le regole pratiche sono semplici: lascia che i file statici seguano il percorso statico, limita a piccole aree i filtri animati per pixel come la turbolenza e fai i test sul dispositivo più lento che supporti.

## Dove leggere il codice {#source}

| Fase | File sotto `lib/` |
|---|---|
| Scelta del renderer | `svg.dart`, `src/animation/animation_detector.dart` |
| Parsing | `src/animation/svg_parser.dart`, `src/animation/svg_dom.dart` |
| Cascata | `src/animation/css_cascade.dart`, `src/animation/css_selectors.dart` |
| Da CSS a SMIL | `src/animation/css_to_smil_converter.dart` |
| Timeline | `src/animation/smil/smil_timeline.dart` |
| Clock | `src/animation/animated_svg_picture_lifecycle.dart` |
| Disegno | `src/animation/animated_svg_painter.dart`, `src/animation/animated_svg_painter_tree.dart` |
| Filtri | `src/animation/svg_filters_registry_pipeline.dart` |
| JavaScript | `src/animation/svg_js_bridge.dart` |

Il codice sorgente è su [GitHub](https://github.com/denisnadey/flutter_full_svg_support), con licenza MIT.

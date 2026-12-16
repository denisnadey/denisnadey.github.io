---
title: "Filtri, maschere e testo SVG in Flutter, dentro full_svg_flutter"
nav: Filtri, maschere e testo
description: "Come full_svg_flutter renderizza grafi di filtri SVG, maschere di luminanza, clip path e testo su un path, e quale parte del lavoro gira sulla GPU o in Dart."
---

Filtri, maschere e testo sono il punto in cui di solito i renderer SVG più semplici si fermano. Richiedono layer off-screen, calcoli per pixel e una vera tipografia. Questa pagina spiega come full_svg_flutter gestisce ciascuno di essi dentro il canvas di Flutter, alla versione 1.6.1.

## Filtri {#filters}

Un filtro SVG è un piccolo grafo. Ogni primitiva legge uno o due input, indicati da `in` e `in2`, e scrive un `result` con nome. Un `in` mancante indica l'output della primitiva precedente, e la prima primitiva legge `SourceGraphic`, cioè l'elemento stesso.

Il motore compila quel grafo in una lista ordinata di passaggi di disegno, ognuno dei quali è un filtro immagine, un filtro colore, un blend mode o un offset. Poi ridisegna l'elemento una volta per passaggio, ritagliato sulla regione del filtro, che di default si estende del 10% oltre il bounding box dell'elemento su ogni lato. Un ciclo di riferimenti produce un risultato trasparente invece di un loop infinito.

```figure-filter-graph
Un'ombra portata costruita con cinque primitive collegate tramite i nomi dei loro result, e il suo output renderizzato dal vivo dal tuo browser a partire dallo stesso markup. Il raggio della sfocatura e l'offset sono animati con SMIL.
```

## Dove vengono calcolati i pixel {#gpu-and-cpu}

La maggior parte delle primitive corrisponde direttamente ai filtri di Flutter, che girano sulla GPU. Alcune richiedono calcoli che Flutter non offre, e queste girano in Dart su byte RGBA grezzi.

| Primitiva | Come viene eseguita |
|---|---|
| `feGaussianBlur` | `ImageFilter.blur` di Flutter, con la deviazione limitata a 50 |
| `feMorphology` | I filtri dilate ed erode di Flutter |
| `feColorMatrix`, `feComponentTransfer` lineare | Un `ColorFilter.matrix` |
| `feFlood`, `feOffset`, `feDropShadow` | Riempimenti a tinta unita, offset e copie sfocate |
| `feBlend`, `feComposite` | Blend mode del canvas, con `arithmetic` calcolato a parte |
| `feTurbulence` | Rumore di Perlin generato in Dart a ogni disegno |
| `feDiffuseLighting`, `feSpecularLighting`, `feDisplacementMap`, `feConvolveMatrix` | Calcoli sui pixel in Dart, eseguiti una volta sola dopo la decodifica dell'immagine |

In pratica contano due conseguenze. La turbolenza viene ricalcolata a ogni disegno, quindi animarla su un'area grande è la cosa più costosa che un SVG possa chiedere. E i filtri lavorano su valori sRGB, mentre per `color-interpolation-filters` i browser usano di default linearRGB, quindi le sfumature morbide prodotte da sfocature e illuminazione possono risultare leggermente diverse rispetto a Chrome.

```figure-filter-gallery
Tutte e diciassette le primitive di filtro applicate allo stesso piccolo disegno. Il tuo browser renderizza questi riquadri a partire da markup di filtri SVG dello stesso tipo che analizza full_svg_flutter, quindi ecco l'effetto che ogni primitiva deve produrre.
```

## Maschere e clipping {#masks-and-clipping}

Un clip path è pura geometria. Il motore combina le forme di un `<clipPath>` in un unico path e lo applica con una sola chiamata `clipPath` con anti-aliasing; i clip path annidati si intersecano. Con `clipPathUnits="objectBoundingBox"`, il box è la geometria dell'elemento senza il tratto, la stessa che usano anche i browser.

Una maschera è un'immagine. Il motore apre un layer per il contenuto, disegna il contenuto, apre un secondo layer il cui paint usa il blend mode `dstIn`, ci disegna dentro la maschera e li ripristina entrambi. Per una maschera di luminanza, quella predefinita, il secondo layer porta anche una matrice di colore che converte la luminosità in alpha con i coefficienti indicati dalla specifica SVG:

```dart
// The last row writes alpha from luminance: 0.2126 R + 0.7152 G + 0.0722 B.
const luminanceToAlpha = <double>[
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
];
```

Una maschera alpha, `mask-type="alpha"`, salta la matrice e usa direttamente l'alpha della maschera. Le maschere annidate si intersecano.

```figure-mask
Mascheratura per luminanza: dove la maschera è bianca il contenuto resta, dove è nera scompare, e il grigio ne lascia passare una parte. Il punto luminoso nella maschera è animato, quindi la finestra visibile si sposta.
```

L'opacità dei gruppi segue la stessa logica dei layer. Un gruppo con opacità inferiore a 1 ha bisogno di un proprio layer, perché i suoi figli vanno composti insieme prima di essere sfumati, mentre una singola forma no: la sua opacità viene incorporata nell'alpha del suo paint, il che costa molto meno.

## Testo {#text}

Il testo viene impaginato con il `ParagraphBuilder` di Flutter, quindi usa lo stack di font della piattaforma, le feature e le variazioni OpenType, le decorazioni e le ombre. Ogni run viene impaginato una volta e messo in cache. Quando un `<text>` o un `<tspan>` fornisce liste `x`, `y`, `dx`, `dy` o `rotate` per carattere, il motore passa a un piccolo paragrafo per ogni glifo, così ogni carattere può essere posizionato singolarmente.

Su un `<textPath>`, ogni glifo viene posizionato in base alla lunghezza d'arco lungo il path, a partire da `startOffset`, e ruotato secondo la tangente nel suo centro. Il testo da destra a sinistra e quello misto passano per la gestione bidi del motore, che comprende `direction`, `unicode-bidi`, l'isolamento e `<bdo>`.

```figure-text-path
Glifi posizionati in base alla lunghezza d'arco lungo una curva. Ogni carattere si trova alla propria distanza lungo il path e ruota con la tangente; animando startOffset l'intera riga scorre lungo la curva.
```

I font dichiarati con `@font-face` vengono decodificati dal package woff2, che trasforma WOFF e WOFF2 nei dati TTF o OTF accettati dal `FontLoader` di Flutter. I font incorporati come URL `data:` funzionano senza configurazione, e una callback `fontLoader` su `AnimatedSvgPicture` può fornire gli altri. Sul web i font WOFF e WOFF2 compressi non vengono decodificati e il testo ripiega sulla famiglia successiva.

## Marker e context paint {#markers}

I marker disegnano punte di freccia e punti sui vertici di un path, rispettando `orient`, `markerUnits`, `refX` e `refY`. Dalla 1.6.0 capiscono anche i valori di paint di SVG 2 `context-fill` e `context-stroke`: dentro un marker prendono il paint della forma che usa il marker, così una sola punta di freccia si adatta a ogni linea che chiude.

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
<path d="M10 80H190" stroke="#1649ff" stroke-width="3" marker-end="url(#arrow)"/>
```

Nel contenuto di un elemento `<use>`, le stesse keyword prendono il paint del `<use>` stesso.

## Dove i risultati possono differire da un browser {#differences}

- I calcoli dei filtri usano valori sRGB invece di linearRGB, quindi le sfumature sfocate o illuminate possono apparire leggermente diverse.
- Le trasformazioni CSS 3D vengono appiattite in una matrice 2D, quindi non c'è un vero scorcio prospettico.
- Il testo misto, da sinistra a destra e da destra a sinistra, in un unico elemento `<text>` può andare a capo in modo diverso.
- `<foreignObject>` viene analizzato e occupa spazio, ma il suo contenuto HTML non viene renderizzato.

Se trovi un'altra differenza, la via più rapida per correggerla è una [issue con l'SVG allegato](https://github.com/denisnadey/flutter_full_svg_support/issues).

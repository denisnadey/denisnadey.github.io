---
title: "Dentro il motore di animazione: timing SMIL, easing e path morphing"
nav: Motore di animazione
description: "Come full_svg_flutter risolve i begin SMIL e le catene syncbase, calcola keySplines e timing paced, somma le animazioni additive e fa il morphing dei path."
---

Ogni frame animato di full_svg_flutter nasce da una domanda: dato un istante `t`, qual è il valore di ogni attributo animato? Questa pagina spiega come risponde il motore, dai tempi di begin alle curve di easing, dal path morphing al movimento lungo un path. Descrive la versione 1.6.1.

## Il timing SMIL {#smil-timing}

Un'animazione SMIL parte al suo tempo di `begin` e prosegue per tutta la sua durata attiva. Un `begin` può essere un offset come `2s`, un riferimento a un'altra animazione come `intro.end+0.5s`, `fade.begin` o `loop.repeat(2)`, un evento come `click`, oppure `indefinite`, che aspetta uno script o un evento.

I riferimenti trasformano le animazioni di un documento in un grafo delle dipendenze. `SvgTimeline` lo risolve prima del primo frame: rileva i cicli, esegue fino a dieci passaggi e, quando più begin sono in competizione, tiene l'istante più anticipato. Un valore syncbase come `a.end+1s` si risolve nel begin di `a` più la sua durata moltiplicata per il numero di ripetizioni, più l'offset.

I begin su evento funzionano diversamente. Un'animazione che aspetta `click` all'inizio non è risolta; quando un tap colpisce il suo elemento, il suo begin diventa l'istante corrente più l'offset. Anche con `autoPlay: false`, il clock continua a girare per queste animazioni, così possono reagire.

La durata attiva è `dur` moltiplicato per `repeatCount`, limitata da `repeatDur` e da un offset di `end`. Quando finisce, `fill="freeze"` mantiene l'ultimo valore, anche con ripetizioni frazionarie come `repeatCount="2.5"`, mentre il valore predefinito, `remove`, svuota lo slot animato e fa tornare visibile il valore originale.

```figure-timeline
Tre animazioni su una sola timeline: #fade dura due secondi e si congela sull'ultimo valore, #slide parte mezzo secondo dopo la fine di #fade e si ripete due volte, e #pulse aspetta un click. La linea verticale è il clock che fa il seek di tutte e tre.
```

## Interpolazione e calcMode {#calc-mode}

Tra due valori, `calcMode` decide come il tempo si traduce in avanzamento:

- `linear` dà a ogni intervallo di `values` la stessa quota di tempo, o quella fissata da `keyTimes`.
- `discrete` salta da un valore all'altro senza interpolare.
- `paced` calcola i `keyTimes` dalle distanze tra i valori, così il cambiamento avviene a velocità costante. Il motore misura la distanza per numeri, lunghezze, colori, path e trasformazioni.
- `spline` applica a ogni intervallo un easing con una curva di Bézier cubica presa da `keySplines`, come `cubic-bezier()` in CSS.

```figure-calc-modes
Gli stessi valori con quattro calcMode diversi. Il browser anima ogni punto con il calcMode indicato nel suo riquadro, usando esattamente gli attributi mostrati, così puoi vedere linear cambiare velocità da un intervallo all'altro, paced restare costante, spline accelerare e rallentare e discrete procedere a scatti.
```

Una spline è definita da `x(s)` e `y(s)`, ma l'animazione conosce `x`, cioè il tempo, e le serve `y`. Il motore prima risolve `x(s) = t` rispetto a `s` con il metodo di Newton, al massimo otto iterazioni con una tolleranza di un milionesimo, poi calcola `y(s)`. L'idea, semplificata:

```dart
double bezier(double s, double p1, double p2) =>
    3 * (1 - s) * (1 - s) * s * p1 + 3 * (1 - s) * s * s * p2 + s * s * s;

double slope(double s, double p1, double p2) =>
    3 * (1 - s) * (1 - s) * p1 + 6 * (1 - s) * s * (p2 - p1) + 3 * s * s * (1 - p2);

double ease(double t, double x1, double y1, double x2, double y2) {
  var s = t;
  for (var i = 0; i < 8; i++) {
    final error = bezier(s, x1, x2) - t;
    if (error.abs() < 1e-6) break;
    final d = slope(s, x1, x2);
    if (d.abs() < 1e-6) break;
    s -= error / d;
  }
  return bezier(s, y1, y2);
}
```

## Cosa si può interpolare {#interpolators}

- **Numeri e lunghezze** mantengono le loro unità. Dalla 1.5.1 una percentuale resta una percentuale nell'interpolazione, nella composizione additiva e nel timing paced.
- **I colori** vengono interpolati canale per canale in sRGB a 8 bit, alpha compreso.
- **Le liste di trasformazioni** vengono interpolate funzione per funzione quando hanno la stessa struttura, e tramite scomposizione della matrice quando non ce l'hanno.
- **Le liste di numeri** di lunghezza diversa non si possono interpolare, quindi cambiano a metà, come nei browser.
- **I path** hanno regole proprie, descritte più avanti.

## Animazioni additive e cumulative {#composition}

Più animazioni possono agire sullo stesso attributo. Il motore calcola ciascuna in tre passi: il valore grezzo per l'istante corrente, poi `accumulate="sum"`, che aggiunge il valore finale una volta per ogni ripetizione completata, poi `additive="sum"`, che somma il risultato al valore sottostante invece di sostituirlo. Le animazioni su uno stesso attributo vengono applicate nell'ordine del documento, prima SMIL e poi CSS, quindi un'animazione che sostituisce il valore azzera lo stack, mentre ogni animazione che somma vi si aggiunge. `<animateMotion>` usa lo stesso meccanismo: aggiunge una traslazione e una rotazione alla trasformazione dell'elemento.

## Path morphing {#path-morphing}

Il morphing anima l'attributo `d` da una forma all'altra. Due path si possono interpolare quando hanno lo stesso numero di segmenti e lo stesso comando in ogni posizione, la stessa regola che applica il path blender di Chrome. Il motore poi li converte entrambi in segmenti di Bézier cubici assoluti, spezzando gli archi in tratti di 90 gradi al massimo, e interpola ogni punto di controllo.

Quando la struttura non corrisponde, un'interpolazione fluida è impossibile, e l'animazione passa da un path all'altro a metà. La regola riguarda il file, non il motore, quindi la correzione va fatta nell'asset: esporta entrambe le forme dallo stesso strumento con lo stesso numero di punti, oppure converti ogni segmento in una curva cubica.

```figure-morph
A sinistra: un triangolo e un cerchio disegnati con dodici segmenti cubici ciascuno; il punto di ancoraggio i si sposta sul punto di ancoraggio i. Al centro: il risultato, interpolato dal tuo browser con la stessa regola. A destra: un triangolo fatto di linee e un cerchio fatto di archi non corrispondono, quindi la forma cambia di colpo a metà invece di trasformarsi.
```

## Motion path {#motion-paths}

`<animateMotion>` muove un elemento lungo un path definito dal suo attributo `path`, da un riferimento `<mpath>`, da una lista di `values` oppure da `from`, `to` e `by`. Il motore misura il path con i `PathMetrics` di Flutter, quindi le posizioni sono distribuite secondo la reale lunghezza d'arco e non secondo il parametro della curva, e legge posizione e tangente a `length × progress`.

`rotate="auto"` orienta l'elemento secondo la tangente, `auto-reverse` aggiunge 180 gradi e un numero fissa l'angolo. `keyPoints` e `keyTimes` insieme stabiliscono in quale punto del path si trova l'elemento in determinati istanti, il che permette a un oggetto di rallentare in curva senza modificare il path. Il risultato viene scritto nella trasformazione dell'elemento come traslazione e rotazione.

## I keyframe CSS diventano SMIL {#css-to-smil}

Le animazioni CSS non hanno un secondo motore. `CssToSmilConverter` le traduce nel modello SMIL:

| CSS | Nel modello SMIL |
|---|---|
| Una regola `@keyframes` | Un'animazione per ogni proprietà animata, con `values` e `keyTimes` |
| `cubic-bezier()` e keyword come `ease-in-out` | `keySplines`, per singolo keyframe quando i keyframe definiscono i propri |
| `steps(n, start)` e `steps(n, end)` | Timing a gradini |
| `animation-iteration-count` | `repeatCount`, `infinite` compreso |
| `animation-delay`, anche con valori negativi | `begin` |
| `animation-direction` | Direzione di riproduzione per ogni iterazione |
| `animation-fill-mode` | `freeze`, `backwards`, `both` o `remove` |
| `animation-play-state: paused` | L'animazione smette di aggiornarsi |

Numeri, colori e trasformazioni si interpolano in modo fluido; le altre proprietà cambiano in modo discreto. Le trasformazioni 3D vengono composte come una matrice 4×4 completa, con `perspective` e l'origine della trasformazione, poi appiattite in una matrice 2D per il canvas di Flutter.

## Perché ogni frame è riproducibile {#determinism}

Poiché ogni valore è una funzione di `t` e niente si accumula tra un frame e l'altro, lo stesso istante produce sempre la stessa immagine. È questo che rende semplice il controller: tornare indietro con il seek, riprodurre al contrario e cambiare velocità sono solo modi diversi di scegliere `t`. Questo mantiene stabili anche i golden test e permette all'inspector di DevTools di mettere in pausa qualsiasi renderer su un frame esatto.

---
title: "Inspector FullSVG: debug degli SVG animati in Flutter DevTools"
nav: Inspector DevTools
description: "L'estensione FullSVG per Flutter DevTools ispeziona i renderer SVG live: albero DOM, valori animati degli attributi, riproduzione, evidenziazione e statistiche."
---

Quando un SVG animato appare corretto nel browser ma sbagliato nella tua app, devi poter vedere che cosa ha fatto davvero il renderer. Dalla versione 1.5.0 full_svg_flutter include un'estensione ufficiale per Flutter DevTools, FullSVG, che si collega all'app in esecuzione in modalità debug e ispeziona i renderer reali sullo schermo: lo stesso documento, la stessa timeline e lo stesso painter che disegnano i tuoi frame.

```figure-devtools
Uno schema dell'inspector FullSVG: i renderer attivi a sinistra, il DOM caricato in modo lazy al centro, gli attributi grezzi e animati del nodo selezionato a destra e i controlli di riproduzione in basso.
```

## Come aprirlo {#open}

1. Avvia la tua app in modalità debug.
2. Apri Flutter DevTools dall'IDE o dall'output di `flutter run`.
3. Abilita le estensioni di DevTools quando ti viene chiesto.
4. Seleziona l'estensione full_svg_flutter; il suo pannello si intitola FullSVG.

Non c'è nulla da configurare. Deve essere montato almeno un `FSvgPicture`, `SvgPicture` o `AnimatedSvgPicture`, affinché il package registri le sue service extension. L'inspector si ricollega dopo un hot restart.

## Istanze {#instances}

Il pannello di sinistra elenca separatamente ogni renderer attivo, anche quando lo stesso asset è montato due volte, con la sua sorgente, lo stato dell'animazione e il numero di nodi DOM. Gli id delle istanze, come `svg-1`, vivono quanto il renderer e non derivano mai da `hashCode`. Il registry tiene riferimenti deboli e deregistra i renderer anche quando vengono rilasciati, così DevTools non tiene mai in vita una route chiusa.

## Il DOM {#dom}

Il pannello centrale mostra il DOM SVG live. I nodi figli si caricano solo quando espandi una riga, così anche un documento grande resta reattivo. Selezionando un nodo vedi tag, id, classi, valori grezzi e risolti degli attributi, quali attributi sono animati in quel momento e le animazioni SMIL e CSS che lo hanno come target. I valori lunghi, come i dati dei path, restano selezionabili.

## Riproduzione {#playback}

Per un renderer animato, la toolbar pilota il clock del renderer stesso: play, pausa, riavvio, seek a qualsiasi istante e velocità da 0,25× a 2×. L'inspector non crea una seconda timeline. Se il widget è stato montato con `autoPlay: false`, il suo ticker parte solo quando premi play in DevTools.

## Evidenziazione {#highlight}

Quando selezioni un nodo, l'app in esecuzione ne mostra il contorno, calcolato sulla sua reale geometria di rendering e senza toccarne gli attributi. Il contorno è un passaggio di disegno di debug, quindi può comparire in uno screenshot fatto mentre è attivo.

## Statistiche {#stats}

La sezione delle statistiche riporta valori esatti e poco costosi da leggere: nodi DOM, animazioni, animazioni attive, primitive di filtro, maschere, gradienti, clip path, presenza di JavaScript nel documento, tempo corrente e durata. Di proposito non riporta tempi di parsing o di disegno, perché il renderer non li misura.

## Limiti e build di release {#limits}

- Le service extension richiedono che l'isolate principale sia in esecuzione, non fermo su un breakpoint.
- L'inspector segnala se un documento contiene JavaScript, ma non valuta mai codice tramite DevTools.
- Il CSS calcolato con la provenienza nella cascata, la selezione di singole istanze `<use>` e i tempi dei frame non sono ancora esposti.
- La registrazione sta dentro un `assert`, quindi le build di release e di profile la escludono in compilazione: non registrano renderer e non raccolgono dati per l'inspector.

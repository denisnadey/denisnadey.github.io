---
title: "Animācijas dzinēja uzbūve: SMIL laika modelis, easing un path morphing"
nav: Animācijas dzinējs
description: "Kā full_svg_flutter nosaka SMIL sākuma laikus un syncbase ķēdes, risina keySplines, vienmērīgi sadala vērtības, summē aditīvās animācijas un morfē formas."
---

Katrs animētais kadrs full_svg_flutter pakotnē balstās uz vienu jautājumu: kāda ir katra animētā atribūta vērtība laikā `t`? Šajā lapā aprakstīts, kā dzinējs uz to atbild – no sākuma laikiem līdz easing līknēm, formu morfēšanai un kustībai pa ceļu. Apraksts attiecas uz versiju 1.6.1.

## SMIL laika modelis {#smil-timing}

SMIL animācija sākas savā `begin` laikā un darbojas visu savu aktīvo ilgumu. `begin` var būt nobīde (`2s`), atsauce uz citu animāciju (`intro.end+0.5s`, `fade.begin` vai `loop.repeat(2)`), notikums (`click`) vai `indefinite`, kas gaida skriptu vai notikumu.

Atsauces pārvērš dokumenta animācijas atkarību grafā. `SvgTimeline` to atrisina pirms pirmā kadra: atklāj ciklus, veic līdz desmit gājieniem un, ja konkurē vairāki sākuma laiki, patur agrāko. Syncbase vērtība, piemēram, `a.end+1s`, tiek aprēķināta kā `a` sākums plus tās ilgums, reizināts ar atkārtojumu skaitu, plus nobīde.

Ar notikumiem saistīti sākumi darbojas citādi. Animācijai, kas gaida `click`, sākuma laiks vispirms nav zināms; kad pieskāriens trāpa tās elementam, sākuma laiks kļūst par pašreizējo laiku plus nobīdi. Pat ar `autoPlay: false` pulkstenis šādām animācijām turpina iet, lai tās varētu reaģēt.

Aktīvais ilgums ir `dur`, reizināts ar `repeatCount`, un to ierobežo `repeatDur` un `end` nobīde. Kad tas beidzas, `fill="freeze"` patur pēdējo vērtību, arī daļējiem atkārtojumiem, piemēram, `repeatCount="2.5"`, bet noklusējuma vērtība `remove` notīra animētās vērtības lauku, lai atkal būtu redzama sākotnējā vērtība.

```figure-timeline
Trīs animācijas vienā laika joslā: #fade ilgst divas sekundes un sastingst, #slide sākas pussekundi pēc #fade beigām un atkārtojas divreiz, bet #pulse gaida klikšķi. Vertikālā līnija ir pulkstenis, kas pārtin tās visas.
```

## Interpolācija un calcMode {#calc-mode}

Starp divām vērtībām `calcMode` nosaka, kā laiks tiek pārvērsts progresā:

- `linear` katram `values` intervālam piešķir vienādu laika daļu vai daļu, ko nosaka `keyTimes`.
- `discrete` lēcienveidā pāriet no vērtības uz vērtību bez interpolācijas.
- `paced` aprēķina `keyTimes` no attālumiem starp vērtībām, tāpēc izmaiņas notiek ar nemainīgu ātrumu. Dzinējs mēra attālumu skaitļiem, garumiem, krāsām, ceļiem un transformācijām.
- `spline` katru intervālu izlīdzina ar kubisku Bezjē līkni no `keySplines`, līdzīgi kā CSS `cubic-bezier()`.

```figure-calc-modes
Tās pašas vērtības ar četriem calcMode režīmiem. Pārlūks animē katru punktu ar to calcMode, kas norādīts tā panelī, izmantojot tieši parādītos atribūtus, tāpēc var redzēt, kā linear maina ātrumu starp intervāliem, paced saglabā to nemainīgu, spline vienmērīgi paātrinās un palēninās, bet discrete lec.
```

Splainu definē `x(s)` un `y(s)`, bet animācija zina `x`, kas ir laiks, un tai vajadzīgs `y`. Dzinējs vispirms ar Ņūtona metodi atrisina vienādojumu `x(s) = t` attiecībā pret `s` (ne vairāk kā astoņas iterācijas, pielaide – viena miljonā daļa) un pēc tam aprēķina `y(s)`. Ideja vienkāršotā veidā:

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

## Ko var interpolēt {#interpolators}

- **Skaitļi un garumi** saglabā savas mērvienības. Kopš 1.5.1 procentuāla vērtība paliek procentuāla gan interpolācijā, gan aditīvajā kompozīcijā, gan paced laika aprēķinā.
- **Krāsas** tiek interpolētas pa kanāliem 8 bitu sRGB telpā, ieskaitot alfa kanālu.
- **Transformāciju saraksti** tiek interpolēti funkciju pa funkcijai, ja abiem sarakstiem ir vienāda struktūra, un ar matricas dekompozīciju, ja nav.
- **Dažāda garuma skaitļu sarakstus** nevar interpolēt, tāpēc tie pārslēdzas pusceļā, tāpat kā pārlūkos.
- **Ceļiem** ir savi noteikumi, kas aprakstīti tālāk.

## Aditīvā un kumulatīvā animācija {#composition}

Vienu un to pašu atribūtu var animēt vairākas animācijas. Dzinējs katru no tām aprēķina trīs soļos: vispirms neapstrādāto vērtību pašreizējam laikam, tad `accumulate="sum"`, kas par katru pabeigto atkārtojumu vienreiz pieskaita gala vērtību, un tad `additive="sum"`, kas rezultātu pieskaita apakšā esošajai vērtībai, nevis to aizstāj. Viena atribūta animācijas tiek piemērotas dokumenta secībā, vispirms SMIL un pēc tam CSS, tāpēc aizstājoša animācija atiestata steku, bet katra summējošā tam pieskaita savu vērtību. `<animateMotion>` izmanto to pašu mehānismu: tas elementa transformācijai pieskaita pārbīdi un pagriezienu.

## Formu morfēšana {#path-morphing}

Morfēšana (path morphing) animē `d` atribūtu no vienas formas uz citu. Divus ceļus var interpolēt, ja tiem ir vienāds segmentu skaits un katrā pozīcijā ir tā pati komanda – tas pats noteikums, ko piemēro Chrome ceļu sapludinātājs (path blender). Tad dzinējs abus pārvērš absolūtos kubiskos Bezjē segmentos, sadalot lokus ne vairāk kā 90 grādu daļās, un interpolē katru kontrolpunktu.

Ja struktūra nesakrīt, vienmērīga interpolācija nav iespējama, un animācija pusceļā pārslēdzas no viena ceļa uz otru. Noteikums attiecas uz failu, nevis uz dzinēju, tāpēc labot vajag resursu: eksportējiet abas formas no viena rīka ar vienādu punktu skaitu vai pārvērtiet katru segmentu kubiskā līknē.

```figure-morph
Pa kreisi: trijstūris un aplis, katrs uzzīmēts ar divpadsmit kubiskiem segmentiem; enkurpunkts i pārvietojas uz enkurpunktu i. Vidū: rezultāts, ko jūsu pārlūks interpolē pēc tā paša noteikuma. Pa labi: trijstūris no taisnēm un aplis no lokiem nesakrīt, tāpēc forma pusceļā pārslēdzas, nevis morfējas.
```

## Kustības trajektorijas {#motion-paths}

`<animateMotion>` pārvieto elementu pa ceļu, ko nosaka tā `path` atribūts, `<mpath>` atsauce, `values` saraksts vai `from`, `to` un `by`. Dzinējs mēra ceļu ar Flutter `PathMetrics`, tāpēc pozīcijas tiek izvietotas pēc reālā loka garuma, nevis pēc līknes parametra, un pozīcija un pieskare tiek nolasīta punktā `length × progress`.

`rotate="auto"` pagriež elementu pa pieskari, `auto-reverse` pieliek 180 grādus, bet skaitlis fiksē leņķi. `keyPoints` kopā ar `keyTimes` nosaka, kurā ceļa vietā elements atrodas konkrētos brīžos, tāpēc objekts var palēnināties līknē, nemainot pašu ceļu. Rezultāts tiek ierakstīts elementa transformācijā kā pārbīde un pagrieziens.

## CSS keyframes kļūst par SMIL {#css-to-smil}

CSS animācijām netiek veidots otrs dzinējs. `CssToSmilConverter` pārveido tās SMIL modelī:

| CSS | SMIL modelī |
|---|---|
| `@keyframes` noteikums | Viena animācija katrai animētajai īpašībai ar `values` un `keyTimes` |
| `cubic-bezier()` un atslēgvārdi, piemēram, `ease-in-out` | `keySplines`, katram atslēgkadram atsevišķi, ja atslēgkadri nosaka savas funkcijas |
| `steps(n, start)` un `steps(n, end)` | Pakāpeniska laika funkcija |
| `animation-iteration-count` | `repeatCount`, arī `infinite` |
| `animation-delay`, arī negatīvas vērtības | `begin` |
| `animation-direction` | Atskaņošanas virziens katrai iterācijai |
| `animation-fill-mode` | `freeze`, `backwards`, `both` vai `remove` |
| `animation-play-state: paused` | Animācija pārstāj atjaunināties |

Skaitļi, krāsas un transformācijas tiek interpolēti vienmērīgi; pārējās īpašības pārslēdzas diskrēti. 3D transformācijas tiek saliktas pilnā 4×4 matricā ar `perspective` un transformācijas sākumpunktu, pēc tam reducētas līdz 2D matricai Flutter audeklam.

## Kāpēc katrs kadrs ir atkārtojams {#determinism}

Tā kā katra vērtība ir `t` funkcija un starp kadriem nekas neuzkrājas, viens un tas pats laiks vienmēr dod vienu un to pašu attēlu. Tieši tas padara kontrolleri vienkāršu: pārtīšana atpakaļ, atskaņošana atpakaļgaitā un ātruma maiņa ir tikai dažādi veidi, kā izvēlēties `t`. Tas arī nodrošina stabilus golden testus un ļauj DevTools inspektoram apturēt jebkuru renderētāju precīzi noteiktā kadrā.

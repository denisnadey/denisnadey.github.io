---
title: "Kā darbojas full_svg_flutter: SVG dzinējs Flutter vidē"
nav: Kā tas darbojas
description: "No baitiem līdz pikseļiem: kā full_svg_flutter parsē SVG DOM kokā, kompilē SMIL un CSS vienā laika joslā un zīmē katru kadru uz Flutter audekla."
---

full_svg_flutter nav ne konvertētājs, ne pārlūka apvalks. Tas ir renderēšanas dzinējs, kas rakstīts Dart valodā: aptuveni 70 000 koda rindiņu 209 failos mapē `lib/`, ko pārbauda 288 testu faili. Ar SVG tas dara apmēram to pašu, ko pārlūka SVG modulis: parsē, piemēro stilus, animē un zīmē. Šajā lapā aplūkots, kā viens fails iziet cauri visam šim konveijeram. Viss šeit aprakstītais attiecas uz versiju 1.6.1.

## Konveijers īsumā {#pipeline}

Darbs sadalās divās daļās. Viss, kas atkarīgs tikai no dokumenta, notiek vienreiz – faila ielādes laikā. Viss, kas atkarīgs no laika, notiek katrā kadrā.

```figure-pipeline
Daļa, kas izpildās vienreiz, pārvērš baitus DOM kokā, animāciju sarakstā un atrisinātā laika joslā. Katra kadra daļa ir cikls: pulkstenis dod laiku, laika josla to pārvērš atribūtu vērtībās, un zīmētājs tās zīmē uz Flutter audekla. Skripti ir blakus ievade, kas raksta atribūtus tajā pašā DOM.
```

## 1. Renderētāja izvēle {#routing}

`FSvgPicture` ielādē tekstu no resursu komplekta (asset bundle), tīkla, faila vai atmiņas un nodod to `AnimationDetector`. Detektors apzināti ir lēts: dažas regulārās izteiksmes neapstrādātajā tekstā meklē `<animate`, `<animateTransform`, `<animateMotion`, `<set`, `<animateColor`, `@keyframes` un īpašības `animation` vai `transition`. Kļūdaina atpazīšana gandrīz neko nemaksā, jo animētais ceļš tad vienkārši neatrod nevienu animāciju, ko izpildīt.

Ja nekas neatbilst, fails nonāk pie `SvgPicture` – ar flutter_svg saderīgā logrīka. Kopš versijas 1.2.0 šis logrīks vairs neizmanto vector_graphics: tas renderē ar to pašu dzinēju, atskaņošanu izslēdzot, `RepaintBoundary` iekšpusē, tāpēc tiek uzzīmēts vienreiz un izmantots atkārtoti. Tāpēc statiskai ikonai ir tieši tāds pats filtru, masku un teksta atbalsts kā animētai ainai.

## 2. Parsēšana dzīvā DOM {#dom}

Teksts tiek parsēts ar `package:xml`, un `SvgParser` pārvērš XML koku par `SvgDocument`: `SvgNode` objektu koku, kur katram mezglam ir tags, id, klases, vecākmezgls un pakārtotie mezgli, kā arī piekļūstamības teksts no `<title>` un `<desc>`.

Interesantākais ir tas, kā tiek glabāti atribūti. Katrs no tiem ir `AnimatableSvgAttribute` ar diviem laukiem: bāzes vērtību no faila un neobligātu animēto vērtību. Nolasot atribūtu, tiek atgriezta animētā vērtība, ja tāda ir. Tāpēc animācija nekad nepārraksta avota dokumentu. Tā aizpilda animētās vērtības lauku, un, kad šis lauks tiek notīrīts (tieši to dara `fill="remove"`), uzreiz atgriežas sākotnējā vērtība.

Krāsas un skaitļi tiek parsēti faila ielādes laikā. Ģeometrija, piemēram, `d`, `points` un `transform`, līdz zīmēšanai paliek virkne, jo animācija to tik un tā var aizstāt katrā kadrā.

`<style>` bloki iet caur nelielu, ar roku rakstītu CSS parsētāju. Tas izmet komentārus, sapāro figūriekavas, sadala deklarācijas un `@media` blokus izvērtē vienreiz – parsēšanas laikā. Atbilst mediju tipi, piemēram, `screen`, un arī `prefers-reduced-motion`, kas nolasa platformas piekļūstamības iestatījumus. Pārējie @ noteikumi (at-rules) tiek izlaisti.

## 3. Stili: kaskāde {#cascade}

Kaskāde nosaka, kura deklarācija uzvar, ja vairāki avoti iestata vienu un to pašu īpašību. `CssCascadeResolver` tos sakārto tāpat kā pārlūks:

| Avots | Piemērs | Prioritāte |
|---|---|---|
| Prezentācijas atribūts | `fill="red"` | Zemākā, specifiskums nulle |
| Stilu lapas noteikums | `.icon { fill: blue }` | Pēc specifiskuma, tad pēc secības avotā |
| Iekļautais stils | `style="fill: green"` | Augstāka par jebkuru stilu lapas noteikumu |
| Deklarācija ar !important | `fill: black !important` | Augstāka par visu pārējo |

Selektoru atbilstības tiek kešotas katrai taga, id, klašu un pseidostāvokļa kombinācijai, tāpēc atkārtotai ikonai selektoru salīdzināšana nav jāveic no jauna. Mantošana notiek pēc SVG noteikumiem: `fill`, `stroke` un fontu īpašības tiek mantotas, bet `opacity`, `filter`, `mask`, `clip-path` un `overflow` – ne.

Pielāgotās īpašības (custom properties) tiek atrisinātas caur priekštečiem, stilu lapu noteikumiem un `<use>` elementa kontekstu, ar ligzdotām rezerves vērtībām. `calc()` ievēro īstu operatoru prioritāti, atbalsta `min()`, `max()` un `clamp()` un saprot visas izplatītās mērvienības – no `px` un `em` līdz `vw` un `vmin`.

## 4. Viens animācijas modelis SMIL un CSS {#animation-model}

`SmilParser` nolasa SMIL elementus. `CssToSmilConverter` pārveido CSS animācijas tādā pašā formā: katra īpašība, ko animē `@keyframes` noteikums, kļūst par vienu `SmilAnimation`, un laika funkcijas, aiztures, atkārtojumu skaits, virzieni un aizpildes režīmi tiek attēloti uz SMIL ekvivalentiem. Abi saraksti tiek apvienoti, tāpēc pārējais dzinējs redz tikai viena veida animācijas.

Pēc tam `SvgTimeline` nosaka, kad viss sākas. Tas izseko syncbase atsauces, piemēram, `a.end+1s`, pa atkarību grafu, atklāj ciklus, reģistrē notikumu vadītas animācijas un aprēķina laika joslas kopējo garumu. Sīkāk šie noteikumi aprakstīti ceļvedī [Animācijas dzinēja uzbūve](guide:animation-engine).

## 5. Viens pulkstenis katram kadram {#clock}

Animētam attēlam pieder viens `AnimationController` – Flutter pulkstenis, ko vada vsync, un tā ilgums ir vienāds ar laika joslas garumu. Katrā tikšķī no kontrollera vērtības tiek aprēķināts pagājušais laiks un nodots `timeline.seek(t)`. Katra aktīvā animācija aprēķina savu vērtību tieši šim brīdim un ieraksta to sava atribūta animētās vērtības laukā. Pēc tam logrīks tiek pārbūvēts, un jauns zīmētājs uzzīmē kadru.

Tāpēc dzinējs nevis uzkrāj laika pieaugumus, bet katrā kadrā pārtin uz konkrētu laiku: kadrs ir tīra `t` funkcija. Pauze aptur kontrolleri, pārtīšana to pārvieto, ātruma maiņa maina tā ilgumu, bet atpakaļgaita to darbina pretējā virzienā, un nevienai no šīm darbībām pašās animācijās nav vajadzīgs īpašs kods. DevTools inspektors vada to pašu pulksteni, tāpēc pārtīšana no DevTools nerada otru laika joslu.

## 6. Zīmēšana {#painting}

`AnimatedSvgPainter` ir `CustomPainter`. Katrs `paint()` izsaukums atjauno no skatvietas atkarīgās vērtības, sagatavo kešatmiņas, izveido kaskādes atrisinātāju, piemēro viewBox un `preserveAspectRatio` matricu un apstaigā koku. Katram mezglam secība ir fiksēta:

```flow
display un visibility
audekla saglabāšana, pēc tam transformācija
ligzdotās skatvietas
apgriešanas ceļš
maskas slānis
filtru gājieni
paša mezgla saturs
pakārtotie mezgli, pēc tam atjaunošana
```

Slāņi ir dārgi, tāpēc zīmētājs atver slāni ar `saveLayer` tikai tad, kad tas grupai vajadzīgs: necaurredzamība zem 1, `isolation`, sajaukšanas režīms vai filtrs. Atsevišķas figūras necaurredzamība tā vietā tiek ieskaitīta tās Paint objekta alfa vērtībā, un tas neko papildus neizmaksā. Apgriešanas ceļi tiek apvienoti vienā `clipPath` izsaukumā ar malu nogludināšanu.

Zīmētājs kešo to, ko dārgi veidot no jauna: līdz 128 gradientu šeideriem, 64 rakstu attēliem un 512 izkārtotām teksta rindkopām. Kešatmiņas tiek izmantotas atkārtoti, kamēr laiks stāv uz vietas, un notīrītas, kad tas virzās, jo animēts gradients vai teksta fragments nākamajā kadrā var atšķirties.

## 7. Blakus ievades: attēli, fonti un skripti {#side-inputs}

Trīs lietas ienāk asinhroni un, kad ir gatavas, izraisa pārzīmēšanu. Attēli, uz kuriem atsaucas `<image>` un `feImage`, tiek ielādēti no resursiem, tīkla, data URI vai failiem. Ar `@font-face` deklarētos fontus dekodē pakotne [woff2](page:docs#woff2), un tie tiek reģistrēti ar Flutter `FontLoader`. Savukārt skripti izpildās QuickJS izpildvidē, kas raksta atribūtus tajā pašā DOM, ko lasa zīmētājs; šo tiltu skaidro ceļvedis [SVGator un JavaScript](guide:svgator-and-javascript).

Filtri, kam attēlam vajadzīgi aprēķini katram pikselim, piemēram, apgaismojums un nobīde, tiek aprēķināti vienreiz no neapstrādātajiem pikseļiem pēc attēla dekodēšanas, nevis katrā kadrā.

## 8. Atkļūdošanas iespējas {#debugging}

Atkļūdošanas būvējumos katrs renderētājs reģistrējas nelielā reģistrā, kas glabā vājās atsauces, un pakotne piedāvā servisa paplašinājumus ar prefiksu `ext.full_svg_flutter`. FullSVG DevTools paplašinājums tos izmanto, lai uzskaitītu renderētājus, pārlūkotu DOM, vadītu pulksteni un izceltu mezglus. Reģistrācija atrodas `assert` iekšpusē, tāpēc laidiena būvējumos tā tiek izmesta jau kompilācijas laikā. Kā tas izskatās darbībā, rāda [DevTools inspektora ceļvedis](guide:devtools-inspector).

## Cik tas maksā {#performance}

Repozitorijā ir viens dokumentēts slodzes tests: aina ar 3074 elementiem un 1667 vienlaicīgām animācijām, kas 60 sekundes atskaņota macOS laidiena režīmā līdzās Chrome, kurš atskaņoja to pašu failu. Dzinējs vidēji sasniedza 36,2 kadrus sekundē pret 30,1 pārlūkā Chrome, un 99. procentiles kadra laiks bija 38,5 ms pret 50,1 ms, lai gan viens pats tā lēnākais kadrs ilga vairāk – 107 ms pret 58 ms. Tests veikts 2026. gada aprīlī ar versiju 1.0.2 uz datora, kura konfigurācija nav pierakstīta, tāpēc uztveriet to kā orientieri, nevis kā pašreizējā laidiena veiktspējas mērījumu.

Tipiski resursi, piemēram, ikonas, ilustrācijas un ielādes indikatori, ir par vairākām kārtām vieglāki nekā šī aina. Praktiskie noteikumi ir vienkārši: ļaujiet statiskiem failiem iet statisko ceļu, animētus filtrus ar aprēķiniem katram pikselim, piemēram, turbulenci, izmantojiet tikai nelielos laukumos un testējiet uz lēnākās ierīces, ko atbalstāt.

## Kur lasīt kodu {#source}

| Posms | Faili mapē `lib/` |
|---|---|
| Maršrutēšana | `svg.dart`, `src/animation/animation_detector.dart` |
| Parsēšana | `src/animation/svg_parser.dart`, `src/animation/svg_dom.dart` |
| Kaskāde | `src/animation/css_cascade.dart`, `src/animation/css_selectors.dart` |
| CSS uz SMIL | `src/animation/css_to_smil_converter.dart` |
| Laika josla | `src/animation/smil/smil_timeline.dart` |
| Pulkstenis | `src/animation/animated_svg_picture_lifecycle.dart` |
| Zīmēšana | `src/animation/animated_svg_painter.dart`, `src/animation/animated_svg_painter_tree.dart` |
| Filtri | `src/animation/svg_filters_registry_pipeline.dart` |
| JavaScript | `src/animation/svg_js_bridge.dart` |

Pirmkods ir pieejams vietnē [GitHub](https://github.com/denisnadey/flutter_full_svg_support) ar MIT licenci.

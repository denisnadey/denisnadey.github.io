---
title: "Kā full_svg_flutter renderē SVG filtrus, maskas un tekstu Flutter vidē"
nav: Filtri, maskas un teksts
description: "Kā full_svg_flutter renderē SVG filtru grafus, spilgtuma maskas, apgriešanas ceļus un tekstu pa ceļu un kura darba daļa izpildās GPU, bet kura – Dart kodā."
---

Filtri, maskas un teksts ir tā vieta, kur vienkāršiem SVG renderētājiem parasti pienāk robeža. Tiem vajadzīgi ārpusekrāna slāņi, aprēķini katram pikselim un īsta tipogrāfija. Šajā lapā aprakstīts, kā full_svg_flutter versijā 1.6.1 tiek galā ar katru no tiem uz Flutter audekla.

## Filtri {#filters}

SVG filtrs ir neliels grafs. Katrs primitīvs nolasa vienu vai divas ievades, kas nosauktas ar `in` un `in2`, un ieraksta nosauktu `result`. Ja `in` nav norādīts, tiek izmantota iepriekšējā primitīva izvade, bet pirmais primitīvs nolasa `SourceGraphic` – pašu elementu.

Dzinējs kompilē šo grafu sakārtotā zīmēšanas gājienu sarakstā, kur katrs gājiens ir attēla filtrs, krāsu filtrs, sajaukšanas režīms vai nobīde. Pēc tam tas pārzīmē elementu vienreiz katrā gājienā, apgriežot to līdz filtra apgabalam, kas pēc noklusējuma katrā pusē par 10% pārsniedz elementa ietverošo taisnstūri. Atsauču cikls dod caurspīdīgu rezultātu, nevis bezgalīgu cilpu.

```figure-filter-graph
Krītoša ēna no pieciem primitīviem, kuri savienoti pēc to result nosaukumiem, un tās rezultāts, ko jūsu pārlūks reāllaikā renderē no tā paša marķējuma. Izpludināšanas rādiuss un nobīde ir animēti ar SMIL.
```

## Kur tiek aprēķināti pikseļi {#gpu-and-cpu}

Lielākā daļa primitīvu tieši atbilst Flutter filtriem, kas darbojas GPU. Dažiem vajadzīga matemātika, ko Flutter nepiedāvā, un tie izpildās Dart kodā ar neapstrādātiem RGBA baitiem.

| Primitīvs | Kā tas izpildās |
|---|---|
| `feGaussianBlur` | Flutter `ImageFilter.blur`, novirze ierobežota līdz 50 |
| `feMorphology` | Flutter dilate un erode filtri |
| `feColorMatrix`, lineārs `feComponentTransfer` | `ColorFilter.matrix` |
| `feFlood`, `feOffset`, `feDropShadow` | Aizpildījumi, nobīdes un izpludinātas kopijas |
| `feBlend`, `feComposite` | Audekla sajaukšanas režīmi, `arithmetic` tiek aprēķināts atsevišķi |
| `feTurbulence` | Perlina troksnis, ko Dart ģenerē katrā zīmēšanas reizē |
| `feDiffuseLighting`, `feSpecularLighting`, `feDisplacementMap`, `feConvolveMatrix` | Pikseļu aprēķini Dart kodā, vienreiz pēc attēla dekodēšanas |

Praksē svarīgas ir divas sekas. Turbulence tiek pārrēķināta katrā zīmēšanas reizē, tāpēc tās animēšana lielā laukumā ir dārgākais, ko SVG vispār var pieprasīt. Turklāt filtri strādā ar sRGB vērtībām, bet pārlūki `color-interpolation-filters` pēc noklusējuma izmanto linearRGB, tāpēc maigās krāsu pārejas, ko rada izpludināšana un apgaismojums, var nedaudz atšķirties no Chrome.

```figure-filter-gallery
Visi septiņpadsmit filtru primitīvi, piemēroti vienam un tam pašam nelielam zīmējumam. Jūsu pārlūks renderē šos lauciņus no tāda paša SVG filtru marķējuma, kādu parsē full_svg_flutter, tāpēc šeit redzams, kas katram primitīvam jādara.
```

## Maskas un apgriešana {#masks-and-clipping}

Apgriešanas ceļš ir tīra ģeometrija. Dzinējs apvieno `<clipPath>` figūras vienā ceļā un piemēro to ar vienu `clipPath` izsaukumu ar malu nogludināšanu; ligzdotiem apgriešanas ceļiem tiek ņemts šķēlums. Ar `clipPathUnits="objectBoundingBox"` taisnstūris ir elementa ģeometrija bez apvilkuma – tieši tāpat to nosaka arī pārlūki.

Maska ir attēls. Dzinējs atver vienu slāni saturam, uzzīmē saturu, atver otru slāni, kura Paint izmanto `dstIn` sajaukšanas režīmu, uzzīmē tajā masku un atjauno abus slāņus. Spilgtuma maskai, kas ir noklusējums, otrajā slānī ir arī krāsu matrica, kas pārvērš spilgtumu alfa vērtībā ar SVG specifikācijā noteiktajiem koeficientiem:

```dart
// The last row writes alpha from luminance: 0.2126 R + 0.7152 G + 0.0722 B.
const luminanceToAlpha = <double>[
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
];
```

Alfa maska (`mask-type="alpha"`) iztiek bez matricas un tieši izmanto maskas alfa kanālu. Ligzdotām maskām tiek ņemts šķēlums.

```figure-mask
Maskēšana pēc spilgtuma: kur maska ir balta, saturs paliek, kur melna – saturs pazūd, bet pelēkā krāsa daļu no tā izlaiž cauri. Gaišais plankums maskā ir animēts, tāpēc redzamais logs pārvietojas.
```

Grupas necaurredzamība slāņu ziņā seko tai pašai loģikai. Grupai ar necaurredzamību zem 1 vajadzīgs savs slānis, jo tās pakārtotie elementi vispirms jāapvieno kopā un tikai pēc tam jāpadara caurspīdīgāki, bet atsevišķai figūrai slānis nav vajadzīgs: tās necaurredzamība tiek ieskaitīta Paint alfa vērtībā, un tas ir daudz lētāk.

## Teksts {#text}

Teksts tiek izkārtots ar Flutter `ParagraphBuilder`, tāpēc tas izmanto platformas fontu kopu, OpenType iespējas un variācijas, teksta dekorācijas un ēnas. Katrs teksta fragments tiek izkārtots vienreiz un saglabāts kešatmiņā. Ja `<text>` vai `<tspan>` katrai rakstzīmei norāda `x`, `y`, `dx`, `dy` vai `rotate` sarakstus, dzinējs pāriet uz vienu nelielu rindkopu katram glifam, lai katru rakstzīmi varētu novietot atsevišķi.

`<textPath>` gadījumā katrs glifs tiek novietots pa ceļu pēc loka garuma, sākot no `startOffset`, un pagriezts pa pieskari savā centrā. Teksts no labās uz kreiso un jaukta virziena teksts iet caur paša dzinēja bidi apstrādi, kas saprot `direction`, `unicode-bidi`, izolāciju un `<bdo>`.

```figure-text-path
Glifi, kas izvietoti pa līkni pēc loka garuma. Katra rakstzīme atrodas savā attālumā pa ceļu un griežas līdz ar pieskari; animējot startOffset, visa rinda slīd pa līkni.
```

Ar `@font-face` deklarētos fontus dekodē pakotne woff2, kas pārvērš WOFF un WOFF2 TTF vai OTF datos, kurus pieņem Flutter `FontLoader`. Fonti, kas iegulti kā `data:` URL, darbojas bez papildu darba, bet pārējos var nodrošināt ar `AnimatedSvgPicture` callback funkciju `fontLoader`. Tīmeklī saspiesti WOFF un WOFF2 fonti netiek dekodēti, un teksts tiek attēlots ar nākamo fontu saimi.

## Marķieri un konteksta krāsa {#markers}

Marķieri zīmē bultu uzgaļus un punktus ceļa virsotnēs, ievērojot `orient`, `markerUnits`, `refX` un `refY`. Kopš 1.6.0 tie saprot arī SVG 2 krāsas vērtības `context-fill` un `context-stroke`: marķiera iekšpusē tās pārņem tās figūras krāsu, kura marķieri izmanto, tāpēc viens bultas uzgalis der katrai līnijai, ko tas noslēdz.

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
<path d="M10 80H190" stroke="#1649ff" stroke-width="3" marker-end="url(#arrow)"/>
```

`<use>` elementa saturā tie paši atslēgvārdi pārņem paša `<use>` krāsu.

## Kur rezultāts var atšķirties no pārlūka {#differences}

- Filtru aprēķini notiek ar sRGB, nevis linearRGB vērtībām, tāpēc izpludinātas un apgaismotas krāsu pārejas var izskatīties nedaudz citādi.
- 3D CSS transformācijas tiek reducētas līdz 2D matricai, tāpēc īsta perspektīvas saīsinājuma nav.
- Jaukts teksts no kreisās uz labo un no labās uz kreiso vienā `<text>` elementā var tikt sadalīts rindās citādi.
- `<foreignObject>` tiek parsēts un aizņem vietu, taču tā HTML saturs netiek renderēts.

Ja atrodat vēl kādu atšķirību, ātrākais ceļš uz labojumu ir [problēmas ziņojums ar pievienotu SVG](https://github.com/denisnadey/flutter_full_svg_support/issues).

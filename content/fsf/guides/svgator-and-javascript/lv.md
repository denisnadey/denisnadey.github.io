---
title: "SVGator un SVG ar JavaScript Flutter lietotnē"
nav: SVGator un JavaScript
description: "Atskaņojiet SVGator eksportus Flutter lietotnē abos režīmos – SMIL/CSS un JavaScript: kā QuickJS tilts izpilda SVG skriptus, kas tiem pieejams un kur robežas."
---

SVGator ir viens no populārākajiem rīkiem animētu SVG veidošanai, un tā eksportiem ir divi paveidi. full_svg_flutter atskaņo abus, tāpēc dizainerim nav jāeksportē animācija no jauna tikai tāpēc, ka rīks izvēlējies JavaScript. Šis ceļvedis skaidro abus režīmus un JavaScript tiltu, uz kura balstās otrais.

## Divi eksporta veidi {#exports}

**SMIL vai CSS eksports.** Animācija ir deklaratīva un atrodas SVG marķējumā. Tā darbojas pakotnes iebūvētajā animācijas dzinējā visās platformās, arī tīmeklī.

**JavaScript eksports.** Failā ir `<script>` ar SVGator atskaņotāju, kas atjaunina DOM katrā animācijas kadrā. Daudzas SVGator veidnes izmanto šo režīmu, jo tas dod mazākus failus. Platformās Android, iOS, macOS, Windows un Linux full_svg_flutter izpilda šo atskaņotāju bez izmaiņām.

Abos gadījumos Flutter kods ir vienāds:

```dart
FSvgPicture.asset(
  'assets/svgator/character.svg',
  width: 300,
  height: 300,
)
```

## Kā darbojas JavaScript tilts {#bridge}

Ja dokumentā ir iegults `<script>`, logrīks izveido QuickJS-NG izpildvidi no pakotnes [quickjs_engine](page:docs#quickjs-engine). Versija 1.6.1 izmanto quickjs_engine 0.2.0 ar QuickJS-NG 0.14.0. Dokumenti bez skriptiem dzinēju nekad nepalaiž un par to neko nemaksā.

Izpildvidē polyfill definē `document`, `window` un elementu objektus ar `style`, `classList`, `textContent`, `getBBox()` un `getCTM()`. Katrs izsaukums, kam jāsasniedz īstais dokuments, caur ziņojumu apstrādātāju nonāk Dart pusē:

- `setAttribute` un stilu ieraksti atjaunina `SvgDocument`, un nākamajā kadrā attēls tiek pārzīmēts.
- `requestAnimationFrame` vada Flutter kadru plānotājs, tāpēc skriptu animācija ir sinhronizēta ar vsync; callback funkcijas saņem `performance.now()`.
- `setTimeout` un `setInterval` atbilst Dart taimeriem, un intervāli tiek ierobežoti diapazonā no 16 ms līdz vienai minūtei.
- `getTotalLength()` un `getPointAtLength()` aprēķina reālo loka garumu no ceļa ģeometrijas. Uz tiem paļaujas SVGator atskaņotājs, lai pārvietotu elementus pa līknēm.

```figure-js-bridge
Skripts QuickJS dzinējā piekļūst SVG caur tiltu: elementu meklēšana un atribūtu ieraksti nonāk Dart dokumentā, bet kadru callback funkcijas, ģeometrijas vaicājumi un notikumi atgriežas pretējā virzienā. Zīmētājs vienmēr lasa tikai Dart pusi.
```

## Ko skripts var izmantot {#api}

| Pieejams | Piezīmes |
|---|---|
| `document.getElementById` | Elementus atrod pēc `id` |
| `setAttribute`, `getAttribute`, `style`, `classList`, `textContent` | Ieraksti sasniedz renderētāju nākamajā kadrā |
| `addEventListener` SVG elementiem | `load`, `click` un pielāgoti notikumi |
| `requestAnimationFrame`, `setTimeout`, `setInterval` | Tos vada Flutter plānotājs un taimeri |
| `getTotalLength`, `getPointAtLength`, `getBBox`, `getCTM` | Reālā ģeometrija |
| `<script src="…">` | Tiek ielādēts ar Dart HTTP klientu un izpildīts lokāli |

Nav pieejami: `fetch` un `XMLHttpRequest`, `MutationObserver`, izkārtojuma API, `window.location`, History, IndexedDB un WebGL. `matchMedia` vienmēr ziņo, ka atbilstības nav. Elementi, kas izveidoti ar `createElementNS`, skriptam eksistē, bet netiek renderēti. Iegulto `onclick` atribūtu vietā labāk izmantojiet `addEventListener`.

## Savu skriptu rakstīšana {#custom-scripts}

Darbojas jebkurš skripts, kas atrod elementus pēc id un raksta atribūtus, tāpēc nelielas animācijas varat uzrakstīt arī paši:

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

## Drošība un tīmeklis {#security}

Skripts redz SVG tikai caur tiltu: tas nevar lasīt jūsu lietotnes krātuvi, iestatījumus vai citus logrīkus. Tomēr tas izpildās UI izolātā bez laika vai atmiņas ierobežojuma, un `<script src>` var veikt tīkla pieprasījumus. Izturieties pret SVG ar skriptiem kā pret kodu un renderējiet šādus failus tikai no avotiem, kuriem uzticaties; lietotāju augšupielādētam SVG pirms renderēšanas izņemiet `<script>` elementus.

Tīmeklī skripti tiek izlaisti. QuickJS vajadzīgs `dart:ffi`, kura tīmekļa būvējumos nav, bet, ja SVG skriptus izpildītu paša pārlūka dzinējā, tie iegūtu lapas izcelsmi (origin) ar tās sīkdatnēm, krātuvi un DOM. Viss pārējais failā joprojām tiek renderēts un animēts; SVGator JavaScript eksports rāda savu statisko marķējumu, tāpēc tīmeklim eksportējiet SMIL vai CSS režīmā. Par katru izlaišanu vienreiz tiek ziņots konsolē un nosūtīts trasēšanas notikums:

```dart
AnimatedSvgPicture.asset(
  'assets/svgator/character.svg',
  onTrace: (event) => debugPrint('${event.category}: ${event.message}'),
)
```

## Natīvo būvējumu problēmu novēršana {#troubleshooting}

| Simptoms | Risinājums |
|---|---|
| iOS: `Failed to lookup symbol 'jsNewRuntime'` | Izmantojiet quickjs_engine 0.1.6 vai jaunāku versiju vai Swift Package Manager |
| Linux: `'FLUTTER_PLUGIN_EXPORT' does not name a type` | Izmantojiet quickjs_engine 0.1.7 vai jaunāku versiju |
| Tīmeklis: `dart:ffi` nav pieejams | Izmantojiet full_svg_flutter 1.5.4 vai jaunāku versiju |
| `flutter test` darbvirsmas platformā nevar ielādēt QuickJS bibliotēku | Norādiet `LIBQUICKJSC_TEST_PATH` uz natīvo bibliotēku |
| Google Play noraida lietotni 16 KB lapas izmēra dēļ | Izmantojiet quickjs_engine 0.1.3 vai jaunāku versiju kopā ar Android Gradle Plugin 8.5.1 vai jaunāku |

Pašreizējās versijās tas viss ir izlabots, tāpēc parasti pietiek ar `flutter pub upgrade full_svg_flutter`.

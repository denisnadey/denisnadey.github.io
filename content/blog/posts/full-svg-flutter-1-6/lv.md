---
title: "full_svg_flutter 1.6: tīmekļa būvējumi, context-fill un CSS animācijas @media blokos"
description: "full_svg_flutter 1.6 būvējas tīmeklim un Wasm, pievieno SVG 2 context-fill, atskaņo CSS animācijas @media blokos un ir gatava Flutter 3.50."
---

Kopš versijas 1.5.2 ir iznākuši četri full_svg_flutter laidieni, kā arī quickjs_engine 0.2.0 un woff2 0.1.1. Divi no tiem ienes ko pilnīgi jaunu: pakotni tagad var būvēt tīmeklim, un ir klāt SVG 2 konteksta krāsa (context paint). Pārējie divi rūpējas, lai tā joprojām būvētos visur, arī ar Flutter 3.50. Lūk, kas mainījies.

## Flutter Web ar Wasm un bez tā (1.5.4)

Lietotnes, kas izmanto full_svg_flutter, atkal var būvēt tīmeklim – gan ar `flutter build web`, gan ar `flutter build web --wasm`. Kopš JavaScript tilts parādījās versijā 1.1.0, quickjs_engine, kam vajadzīgs `dart:ffi`, tika importēts visās platformās, tāpēc katrs tīmekļa būvējums beidzās ar kļūdu un pub.dev neuzrādīja Web kā atbalstītu platformu.

Tīmeklī SVG `<script>` elementi tagad tiek izlaisti. Viss pārējais tiek renderēts un animēts tāpat kā līdz šim: statiskais saturs, SMIL, CSS animācijas un filtri. SVGator JavaScript eksports tur rāda savu statisko marķējumu, tāpēc, ja animācijai jādarbojas tīmeklī, eksportējiet to SMIL vai CSS režīmā.

Es apzināti nepalaidu šos skriptus paša pārlūka JavaScript dzinējā. Tiltam vajadzīgi sinhroni izsaukumi, un tas aizstāj `window` un `document`, tāpēc tam būtu jādala izcelsme (origin) ar lapu, kurā tas darbojas, un SVG skripts, kas bieži tiek ielādēts no tīkla, tad varētu nolasīt lietotnes sīkdatnes, krātuvi un DOM. Natīvajās platformās skripti paliek QuickJS smilškastē. Pirmais izlaistais skripts izvada konsolē vienu rindu, un par katru izlaišanu uz `onTrace` tiek nosūtīts trasēšanas notikums.

## context-fill un context-stroke (1.6.0)

SVG 2 ļauj marķierim pārņemt krāsu no figūras, kas to izmanto. Tagad viens bultas uzgaļa marķieris var derēt katrai līnijai, ko tas noslēdz:

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
```

`<use>` saturā tie paši atslēgvārdi pārņem `<use>` elementa krāsu. Krāsas, arī `currentColor`, tiek atrisinātas konteksta elementā, bet ārpus marķieriem un `<use>` abi atslēgvārdi nozīmē `none`, tāpat kā pārlūkos. Pirms 1.6.0 tie tika renderēti melnā krāsā.

## CSS animācijas @media blokos (1.6.0)

Agrāk noteikumi `@media` blokos tika atmesti, tāpēc DiceBear un citu ģeneratoru avatāri, kas savas animācijas ietin `@media (prefers-reduced-motion: no-preference)`, palika nekustīgi. Tagad mediju tipi un `prefers-reduced-motion` tiek izvērtēti, un `reduce` atbilst, ja platforma prasa mazāk kustību: Reduce Motion iOS sistēmā, Remove animations Android sistēmā.

Tajā pašā laidienā izlabotas vairākas CSS detaļas:

- `var()` un `calc()` darbojas `animation` vērtībās, tāpēc `animation: spin calc(var(--speed, 1) * 3.8s) infinite` vairs netiek nolasīta kā animācija ar nulles sekunžu ilgumu.
- `animation-*` deklarācijas no dažādiem noteikumiem vienam elementam apvienojas tāpat kā citas CSS īpašības.
- `:has()` pārbauda pēctečus, tiešos pakārtotos elementus un blakuselementus, nevis atbilst jebkuram elementam.
- Komentāri un @ priekšraksti, piemēram, `@import`, vairs neaprij noteikumu, kas seko aiz tiem.

## Gatavība Flutter 3.50 (1.6.1)

Flutter 3.47 atzina `package:flutter/material.dart` par novecojušu un tā vietā ieteica `package:material_ui`. Pakotnei vienmēr bija vajadzīgs tikai `package:flutter/widgets.dart`, tāpēc tagad tā importē tikai to un turpinās darboties arī tad, kad Material tiks izņemts no ietvara. Tam nav vajadzīgas jaunas atkarības, un atbalstītās Flutter versijas nemainās. Pats repozitorijs pārgāja uz Flutter 3.50.3, un piemēra lietotne darbojas ar pašreizējo Flutter visās platformās – ar Swift Package Manager iOS un macOS platformā un iebūvēto Kotlin Android platformā. CI testē pakotni ar Flutter 3.50.3 un 3.38.1.

## Linux būvējumi (1.5.3)

Katrs Linux būvējums beidzās ar kļūdu „'FLUTTER_PLUGIN_EXPORT' does not name a type”, jo quickjs_engine spraudņa galvenes fails izmantoja makro, to nedefinējot. quickjs_engine 0.1.7 to definē tāpat, kā to dara Flutter spraudņu veidne.

## quickjs_engine 0.2.0

Virknes, ko skripti veido ar konkatenāciju, tagad nonāk līdz Dart. QuickJS-NG šādas virknes glabā kā virves (ropes) ar tagu, ko Dart puse nepazina, tāpēc tāda vērtība kā `'a' + 'b'.repeat(5000)` atgriezās kā `null`.

Kodam, kas izsauc quickjs_engine tieši, ir viena nesaderīga izmaiņa: veseli skaitļi tagad pienāk kā `int`. QuickJS-NG skaitļus no `JSON.parse` un aritmētikas glabā kā float64 pat tad, ja tie ir veseli, tāpēc `JSON.parse('[1,2]')` atgrieza `[1.0, 2.0]`. Tipa pārveidojums, piemēram, `as double`, jāaizstāj ar `as num`. full_svg_flutter skriptu rezultātus nolasa kā virknes vai `num`, tāpēc SVG renderēšana nemainās.

## woff2 0.1.1

Vietnē pub.dev [woff2](page:docs#woff2) tagad norādīta kā saderīga ar Web. Tās zlib dekodēšana atrodas aiz nosacījuma importa, tāpēc tā vairs nepadara par tīmeklī neatbalstītu ne pašu pakotni, ne katru pakotni, kas no tās atkarīga. Tīmeklī nesaspiests WOFF1 joprojām tiek dekodēts, bet saspiestu fontu dekodēšana, tāpat kā līdz šim, korekti beidzas ar kļūdu.

## Atjaunināšana

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Vai arī izpildiet `flutter pub upgrade full_svg_flutter`. Pakotnei joprojām vajadzīga Flutter 3.32 vai jaunāka versija.

## Dokumentācija šajā vietnē

Šajā vietnē tagad ir atsevišķa full_svg_flutter sadaļa ar ceļvežiem un padziļinātiem apskatiem par to, kā darbojas dzinējs: konveijers no baitiem līdz pikseļiem, SMIL laika modelis, formu morfēšana, filtru konveijers un JavaScript tilts, kā arī SVG ilustrācijas, kas animējas tieši lapā. Sāciet ar [full_svg_flutter pārskatu](page:full-svg-flutter) vai uzreiz lasiet, [kā tas darbojas](guide:how-it-works).

## Paldies

Paldies [@StillMisty](https://github.com/StillMisty) par Linux būvējuma problēmas diagnosticēšanu un labojumu un [@DaAppLab](https://github.com/DaAppLab) par tā apstiprināšanu, [@rbozan](https://github.com/rbozan) par ziņojumu par `@media` problēmu ar pilnu SVG piemēru un [@Hedon-dev](https://github.com/Hedon-dev) par quickjs_engine labojumiem un testiem.

Pilns izmaiņu žurnāls: [pub.dev/packages/full_svg_flutter/changelog](https://pub.dev/packages/full_svg_flutter/changelog)

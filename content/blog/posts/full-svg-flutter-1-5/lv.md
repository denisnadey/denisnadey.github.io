---
title: "full_svg_flutter 1.5: reāllaika SVG inspektors DevTools vidē"
description: full_svg_flutter 1.5 pievieno reāllaika SVG inspektoru Flutter DevTools vidē, labo procentu un objectBoundingBox ģeometriju un nostiprina natīvos būvējumus.
---

Kopš versijas 1.4.2 ir iznākuši pieci full_svg_flutter laidieni: divi platformu labojumi, jauns izstrādātāju rīks, vērienīgs darbs pie ģeometrijas pareizības un laidiens, ar kuru JavaScript vadīti SVG sāka darboties iOS platformā. Lūk, kas mainījies un kāpēc tas ir svarīgi.

## FullSVG DevTools inspektors (1.5.0)

Ja animēts SVG pārlūkā izskatās pareizi, bet lietotnē – nepareizi, jums jāredz, ko renderētājs patiesībā ir izdarījis. Sākot ar versiju 1.5.0, full_svg_flutter komplektā ir oficiāls Flutter DevTools paplašinājums. Tas pieslēdzas atkļūdošanas režīmā palaistai lietotnei un izpēta īstos renderētājus: to pašu dokumentu, animācijas laika joslu un zīmētāju, kas attēlo to, ko redzat ekrānā.

Ko jūs iegūstat:

- **Instances reāllaikā.** Katrs pievienotais renderētājs ir redzams atsevišķi ar savu avotu, animācijas stāvokli un DOM mezglu skaitu – pat ja viens un tas pats resurss pievienots divreiz.
- **SVG DOM ar ielādi pēc pieprasījuma.** Pakārtotie mezgli tiek ielādēti tikai tad, kad izvēršat rindu, tāpēc arī lieli dokumenti darbojas raiti. Kad izvēlaties mezglu, redzat tā tagu, id, klases, atribūtu neapstrādātās un aprēķinātās vērtības, atribūtus, kas tiek animēti tieši tagad, kā arī SMIL un CSS animācijas, kas uz to attiecas.
- **Atskaņošanas vadība.** Atskaņošana, pauze, palaišana no sākuma, pārtīšana un ātrums no 0,25× līdz 2×. Vadīklas pārvalda paša renderētāja deterministisko pulksteni, nevis izveido otru laika joslu.
- **Mezglu izcelšana.** Izvēlētais mezgls palaistajā lietotnē tiek apvilkts pēc tā īstās renderēšanas ģeometrijas, un SVG atribūti paliek neskarti.
- **Godīga statistika.** DOM mezglu un animāciju skaits, aktīvās animācijas, filtru primitīvi, maskas, gradienti, apgriešanas ceļi (clip paths), JavaScript klātbūtne, pašreizējais laiks un ilgums. Inspektors neizdomā parsēšanas un zīmēšanas laika rādītājus, kurus renderētājs nemēra.

Kā to atvērt:

1. Palaidiet lietotni atkļūdošanas režīmā.
2. Atveriet Flutter DevTools no savas IDE vai ar saiti, ko izvada `flutter run`.
3. Kad tiek prasīts, iespējojiet DevTools paplašinājumus.
4. Izvēlieties paplašinājumu full_svg_flutter. Saskarnē inspektors redzams ar nosaukumu **FullSVG**.

Nekas nav jāiestata. Tilts darbojas tikai atkļūdošanas režīmā: laidiena būvējumi nereģistrē renderētājus, neglabā DOM kokus un nevāc datus inspektoram. Instances tiek izsekotas ar vājajām atsaucēm un atbilstoši logrīka dzīves ciklam. Pēc hot restart paplašinājums pieslēdzas no jauna.

Ir daži ierobežojumi, par kuriem vērts zināt. Galvenajam izolātam jādarbojas, nevis jābūt apturētam pārtraukumpunktā. Inspektors parāda, vai dokumentā ir JavaScript, taču patvaļīga JavaScript koda izpilde apzināti nav pieejama. Aprēķinātie CSS stili, vērtību izcelsme kaskādē, atsevišķu `<use>` instanču atlase un kadru laika rādītāji pagaidām ir tikai plānos.

Pilna rokasgrāmata atrodama [inspektora dokumentācijā](https://github.com/denisnadey/flutter_full_svg_support/blob/main/doc/en/devtools.md).

## Ģeometrija kā pārlūkā (1.5.1)

Versija 1.5.1 ir veltīta renderēšanas pareizībai, un lielākā daļa izmaiņu tajā nāk no kopienas iesūtītajiem pull request.

- **Procenti tiek rēķināti no pareizās skatvietas.** Pamatfigūras, `<use>` ģeometrija un tā instanču skatvietas, ligzdotie `<svg>`, teksta koordinātas, masku apgabali un trāpījumu pārbaude (hit testing) tagad izmanto pareizo skatvietu. Tas attiecas arī uz saknes SVG bez sava izmēra: tā skatvieta ir pats logrīks.
- **Animācijas nezaudē mērvienības.** SMIL animācijas starp procentuālām un absolūtām vērtībām saglabā abas mērvienības gan interpolācijā, gan aditīvajā kompozīcijā, gan `calcMode="paced"` laika aprēķinā.
- **objectBoundingBox izmanto pareizo taisnstūri.** `clipPathUnits`, `maskUnits` un `maskContentUnits` balstās uz objekta ģeometriskajām robežām, tāpēc apvilkums vairs nepalielina taisnstūri, un teksta elementi tiek ņemti vērā pēc to izkārtojuma robežām, nevis tiek pilnībā apgriezti.
- **Filtru un masku apgabalu animācija tagad darbojas.** Animētās procentuālās vērtības `<filter>` un `<mask>` apgabalos animācijas gaitā tiek nolasītas no jauna, nevis vienreiz parsētas no pirmkoda.
- **Laika aprēķins katrai instancei.** Paced režīma animācijas koplietotā `<symbol>` saturā tiek izskaitļotas katras `<use>` instances skatvietai atsevišķi.

Ja jūsu grafika balstās uz garumiem procentos, kas eksportētos un adaptīvos SVG ir ierasta lieta, šis laidiens to krietni pietuvina tam, ko renderē pārlūks.

## Natīvie būvējumi visās platformās (1.4.3, 1.4.4, 1.5.2)

full_svg_flutter izpilda iegultos skriptus un SVGator eksportus, izmantojot [quickjs_engine](page:docs#quickjs-engine) – manu QuickJS-NG pakotni Flutter lietotnēm. Trīs laidieni bija veltīti tam, lai šis natīvais slānis kļūtu garlaicīgs:

- **1.4.3, Windows.** Windows būvējums no nulles beidzās ar kļūdu, jo Flutter ģenerētais spraudņu reģistrācijas kods izsauca simbolu, kura nebija. Novērsts, pārejot uz quickjs_engine 0.1.4.
- **1.4.4, universālās macOS lietotnes.** Tagad tās tiek piegādātas ar QuickJS tiltu, kurā iekļauts kods gan Apple Silicon, gan Intel procesoriem.
- **1.5.2, iOS, Swift Package Manager un Android Gradle Plugin 9.** JavaScript vadīti SVG tagad inicializējas iOS projektos ar CocoaPods. Iepriekšējās CocoaPods pakotnes versijas neeksportēja nevienu tilta funkciju, tāpēc katra SVG ar `<script>` ielāde beidzās ar kļūdu „Failed to lookup symbol 'jsNewRuntime'”. Turklāt quickjs_engine vairs neliek Flutter atgriezties pie CocoaPods, un Android lietotnes, kas izmanto AGP 9, tiek būvētas ar iebūvēto Kotlin.

Sīkāk par natīvo slāni lasiet atsevišķā rakstā: [quickjs_engine 0.1.6](post:quickjs-engine-0-1-6).

## Atjaunināšana

```yaml
dependencies:
  full_svg_flutter: ^1.5.2
```

Vai arī izpildiet `flutter pub upgrade full_svg_flutter`. Pakotnei vajadzīga Flutter 3.32 vai jaunāka versija, un izmaiņu žurnālā starp versijām 1.4.2 un 1.5.2 nav minētas nesaderīgas API izmaiņas.

## Paldies

Četros no šiem pieciem laidieniem ir kopienas ieguldījums: kļūdu ziņojumi, reproducēšanas piemēri un pull request. Paldies, [@oierxjn](https://github.com/oierxjn), [@remtrik](https://github.com/remtrik), [@dariyooo](https://github.com/dariyooo), [@OrPudding](https://github.com/OrPudding), [@sufiyansayyed](https://github.com/sufiyansayyed) un [@DomingoMG](https://github.com/DomingoMG).

Ja SVG tiek renderēts citādi nekā pārlūkā, atveriet inspektoru, pārbaudiet aprēķinātās atribūtu vērtības un [atsūtiet man failu](https://github.com/denisnadey/flutter_full_svg_support/issues). Tas joprojām ir ātrākais veids, kā uzlabot renderētāju.

Pilns izmaiņu žurnāls: [pub.dev/packages/full_svg_flutter/changelog](https://pub.dev/packages/full_svg_flutter/changelog)

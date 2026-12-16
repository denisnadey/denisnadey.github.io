---
title: "Migrācija no flutter_svg uz full_svg_flutter"
nav: Migrācija no flutter_svg
description: "Kā pārcelt Flutter lietotni no flutter_svg uz full_svg_flutter: viens imports statiskam SVG, FSvgPicture animētiem failiem un kas mainās pakotnes iekšienē."
---

flutter_svg ir standarta veids, kā Flutter lietotnē parādīt statisku SVG, un full_svg_flutter ir veidota tā, lai pāreja no flutter_svg aizņemtu tikai dažas minūtes. Statiskajos izsaukumos kods paliek tāds pats; animētiem failiem jāpāriet uz vienu jaunu logrīku. Šis ceļvedis soli pa solim apraksta pāreju un dažas lietas, ko pēc tam vērts pārbaudīt.

## Kāpēc migrēt {#why}

Parasti iemesli ir trīs:

- **Animēts SVG.** flutter_svg renderē animēta faila pirmo kadru un ignorē tā SMIL un CSS animācijas. full_svg_flutter to atskaņo.
- **Renderēšanas precizitāte.** Tas pats dzinējs zīmē arī statiskos failus, tāpēc ikonām un ilustrācijām ir pieejami visi 17 filtru primitīvi, spilgtuma un alfa maskas, `textPath` un divvirzienu teksts.
- **Viena pakotne abiem gadījumiem.** Statiskais un animētais SVG izmanto vienu atkarību, vienu API saimi un vienu kešatmiņu.

## 1. solis: nomainiet atkarību {#dependency}

```yaml
# Before
dependencies:
  flutter_svg: ^2.0.0

# After
dependencies:
  full_svg_flutter: ^1.6.1
```

flutter_svg var izņemt pavisam: full_svg_flutter eksportē savu `SvgPicture` ar tādu pašu API.

## 2. solis: nomainiet importus {#imports}

```dart
// Before
import 'package:flutter_svg/flutter_svg.dart';

// After
import 'package:full_svg_flutter/full_svg_flutter.dart';
```

Statiskam SVG ar to migrācija ir pabeigta. Tādi izsaukumi kā `SvgPicture.asset`, `SvgPicture.network`, `SvgPicture.string` un `SvgPicture.memory`, kā arī `ColorMapper`, `SvgTheme` un ielādētāji saglabā savas signatūras.

## 3. solis: animētiem failiem izmantojiet FSvgPicture {#animated}

`SvgPicture` apzināti paliek statisks. Ja fails ir animēts, izmantojiet `FSvgPicture`, kas atpazīst animāciju un to atskaņo:

```dart
// Static: SvgPicture keeps working
SvgPicture.asset('assets/icon.svg')

// Animated: FSvgPicture plays SMIL, CSS and scripts
FSvgPicture.asset('assets/spinner.svg')
FSvgPicture.asset('assets/hero.svg', autoPlay: true, playbackRate: 1.0)
```

Ja neesat pārliecināti, kuri faili ir animēti, izmantojiet `FSvgPicture` visur: statisks fails neko papildus neizmaksā.

## 4. solis: kur vajadzīgs, pievienojiet atskaņošanas vadību {#controller}

```dart
final controller = AnimatedSvgController();

AnimatedSvgPicture.asset(
  'assets/loader.svg',
  controller: controller,
  autoPlay: false,
);

controller.resume();
controller.seek(const Duration(seconds: 2));
controller.setPlaybackRate(0.5);
```

Atbrīvojiet kontrolleri metodē `State.dispose`. Pilns kontrollera API aprakstīts ceļvedī [Animācija un atskaņošana](guide:animation).

## API saderība {#api}

| flutter_svg | full_svg_flutter | Statuss |
|---|---|---|
| `SvgPicture.asset`, `.network`, `.string`, `.memory`, `.file` | `SvgPicture` ar tiem pašiem konstruktoriem | Tās pašas signatūras |
| `ColorMapper`, `SvgTheme` | `ColorMapper`, `SvgTheme` | Bez izmaiņām |
| `SvgAssetLoader`, `SvgNetworkLoader`, `SvgFileLoader`, `SvgStringLoader` | Tie paši ielādētāji | Bez izmaiņām |
| Pielāgotas `BytesLoader` apakšklases | Tiek nodotas `SvgPicture` tāpat kā līdz šim | Saderīgs |
| `renderingStrategy` | Tiek pieņemts | Saglabāts saderībai, neko neietekmē |
| Animācijas nav | `FSvgPicture`, `AnimatedSvgPicture`, `AnimatedSvgController` | Jauns |

## Kas mainās pakotnes iekšienē {#under-the-hood}

flutter_svg kompilē SVG vector_graphics zīmēšanas komandās. full_svg_flutter vector_graphics vispār neizmanto: `SvgPicture` parsē dokumentu paša dzinēja DOM un uzzīmē to vienreiz `RepaintBoundary` iekšpusē. No tā izriet divas praktiskas sekas.

Pirmkārt, renderēšana var atšķirties tur, kur flutter_svg zīmēja tikai aptuveni, galvenokārt filtros, maskās un tekstā, tāpēc ekrānuzņēmumu vai golden testiem var nākties atjaunināt atsauces attēlus. Otrkārt, failiem, kas iepriekš kompilēti ar `vector_graphics_compiler`, šeit nav atbilstības; kā resursus glabājiet oriģinālos `.svg` failus.

`svg.cache` joprojām ir pieejams `SvgPicture` logrīkam: tā ir ielādēto failu LRU kešatmiņa, pēc noklusējuma 100 ierakstu.

## Biežākie jautājumi {#issues}

**Pēc migrācijas statiskais SVG izskatās citādi.** Atveriet to pašu failu pārlūkā. Ja full_svg_flutter rezultāts atšķiras no pārlūka, tā ir kļūda, par kuru vērts [ziņot, pievienojot failu](https://github.com/denisnadey/flutter_full_svg_support/issues).

**Animētais SVG joprojām nekustas.** Visticamāk, tas tiek renderēts ar `SvgPicture`, kas apzināti ir statisks. Izmantojiet `FSvgPicture` vai `AnimatedSvgPicture`.

**Vai flutter_svg un full_svg_flutter var pastāvēt vienā lietotnē?** Var, taču abas pakotnes eksportē `SvgPicture`, tāpēc būs vajadzīgs importa prefikss. Pilnīga migrācija ir vienkāršāka.

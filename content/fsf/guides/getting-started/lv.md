---
title: "Pirmie soļi ar full_svg_flutter: SVG renderēšana Flutter lietotnē"
nav: Pirmie soļi
description: "Instalējiet full_svg_flutter, renderējiet statisku un animētu SVG no resursiem, tīkla, virknēm un baitiem, iestatiet izmēru, krāsas un tekstu ekrāna lasītājiem."
---

full_svg_flutter renderē SVG failus tieši Flutter vidē: gan asas statiskas ikonas, gan pilnībā animētas ainas – ar vienu un to pašu logrīku. Šis ceļvedis ved no tukša `pubspec.yaml` faila līdz SVG uz ekrāna, kas atbilst lietotnes motīvam un ir piekļūstams. Tas rakstīts versijai 1.6.1, kurai vajadzīga Flutter 3.32 vai jaunāka versija.

## Instalēšana {#install}

Pievienojiet pakotni ar vienu komandu:

```bash
flutter pub add full_svg_flutter
```

Vai arī ierakstiet to `pubspec.yaml` failā paši:

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Pakotne ir atkarīga no quickjs_engine – JavaScript dzinēja, kas izpilda SVG failus ar `<script>`. Tas ir parasts Flutter spraudnis: `flutter run` un `flutter build` kompilē tā natīvo tiltu kopā ar jūsu lietotni, tāpēc CMake, NDK vai cita rīkķēde nav jāinstalē manuāli.

Reģistrējiet SVG failus, ko iekļaujat lietotnē, kā resursus (assets):

```yaml
flutter:
  assets:
    - assets/icons/
    - assets/animations/logo.svg
```

## Jūsu pirmais SVG {#first-svg}

Importējiet pakotni un renderējiet failu ar `FSvgPicture`:

```dart
import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/animations/logo.svg',
  width: 210,
  semanticsLabel: 'Animated logo',
)
```

`FSvgPicture` ir logrīks ikdienas darbam. Tas nolasa dokumentu, meklē animācijas pazīmes un izvēlas renderētāju: statisko ceļu ikonām un ilustrācijām vai animācijas izpildvidi, ja atrod SMIL, CSS animāciju vai skriptu. Viena un tā pati koda rinda der abu veidu failiem, un statiskam failam animācijas argumenti vienkārši tiek ignorēti.

```figure-routing
FSvgPicture meklē animācijas pazīmes vienreiz – dokumenta parsēšanas laikā. Statiskie faili nonāk pie SvgPicture, kas tos uzzīmē vienreiz un saglabā rezultātu kešatmiņā; animētie faili nonāk pie AnimatedSvgPicture, kas darbina laika joslu.
```

## Kuru logrīku izmantot {#widgets}

| Situācija | Logrīks | Kāpēc |
|---|---|---|
| Nezināt, vai fails ir animēts | `FSvgPicture` | Atpazīst animāciju un izvēlas renderētāju |
| Statiskas ikonas, logotipi un ilustrācijas | `SvgPicture` | flutter_svg API, uzzīmē vienreiz un glabā kešatmiņā |
| Atskaņošana, pauze, pārtīšana, ātrums, atpakaļgaita vai skati | `AnimatedSvgPicture` | Pieņem `AnimatedSvgController` |
| Statiska koda migrācija no flutter_svg | `SvgPicture` | Parasti mainās tikai imports |
| SVGator JS eksports vai iegults skripts | `FSvgPicture` | Izpilda skriptu iekļautajā QuickJS dzinējā |

## Ielāde no jebkura avota {#sources}

Katram logrīkam ir tie paši pieci konstruktori:

```dart
FSvgPicture.asset('assets/hero.svg')
FSvgPicture.network('https://example.com/hero.svg')
FSvgPicture.string(rawSvg)
FSvgPicture.memory(bytes)
FSvgPicture.file(file)
```

SVG no tīkla ielādes laikā var rādīt vietturi, bet kļūdas gadījumā – rezerves logrīku, un tas pieņem galvenes autentificētiem pieprasījumiem:

```dart
FSvgPicture.network(
  'https://example.com/hero.svg',
  headers: {'Authorization': 'Bearer $token'},
  placeholderBuilder: (context) => const CircularProgressIndicator(),
  errorBuilder: (context, error, stackTrace) => const Icon(Icons.broken_image),
)
```

`FSvgPicture.file` ir paredzēts natīvajām platformām, jo pārlūki neļauj piekļūt `file://`.

## Izmērs un izkārtojums {#layout}

SVG logrīks nosaka savu izmēru tāpat kā attēls. Norādiet `width` un `height` vai ievietojiet to konteinerā ar stabilu izmēru un izvēlieties, kā viewBox tajā iekļaujas:

```dart
SizedBox.square(
  dimension: 48,
  child: FSvgPicture.asset(
    'assets/icons/profile.svg',
    fit: BoxFit.contain,
    alignment: Alignment.center,
  ),
)
```

`matchTextDirection` spoguļo attēlu izkārtojumos no labās uz kreiso. `allowDrawingOutsideViewBox` un `clipBehavior` nosaka, vai zīmējums drīkst iziet ārpus viewBox.

## Krāsas un motīvi {#colors}

SVG var pārkrāsot trīs veidos – no visrupjākā līdz visprecīzākajam.

`colorFilter` iekrāso katru uzzīmēto pikseli, un tas der vienkrāsainām ikonām:

```dart
FSvgPicture.asset(
  'assets/icons/bell.svg',
  colorFilter: const ColorFilter.mode(Colors.red, BlendMode.srcIn),
)
```

`SvgTheme` nodrošina `currentColor`, tāpēc faili, kas zīmēti ar `fill="currentColor"`, seko jūsu motīvam:

```dart
FSvgPicture.asset(
  'assets/icons/check.svg',
  theme: const SvgTheme(currentColor: Colors.green),
)
```

`ColorMapper` aizstāj konkrētas avota krāsas, bet pārējā ilustrācija paliek neskarta:

```dart
class BrandColors extends ColorMapper {
  const BrandColors(this.primary);
  final Color primary;

  @override
  Color substitute(String? id, String elementName, String attributeName, Color color) {
    return color == const Color(0xFF0057FF) ? primary : color;
  }
}
```

## Piekļūstamība {#accessibility}

Jēgpilniem SVG norādiet `semanticsLabel`, bet dekoratīvos paslēpiet no ekrāna lasītājiem:

```dart
FSvgPicture.asset('assets/success.svg', semanticsLabel: 'Payment completed')
FSvgPicture.asset('assets/background-shape.svg', excludeFromSemantics: true)
```

Dzinējs nolasa arī paša dokumenta `<title>` un `<desc>` un nodod tos Flutter semantikas kokam kā etiķeti (label) un mājienu (hint).

## Platformas {#platforms}

full_svg_flutter darbojas Android, iOS, macOS, Windows un Linux platformās un tīmeklī, arī ar `flutter build web --wasm`. Viss tiek renderēts un animēts visās platformās, izņemot trīs gadījumus tīmeklī: SVG `<script>` tiek izlaists, saspiesti WOFF un WOFF2 fonti no `@font-face` netiek dekodēti, un `file://` nav pieejams. Pārējās platformās skripti izpildās QuickJS dzinējā; kā tas notiek, skaidro ceļvedis [SVGator un JavaScript](guide:svgator-and-javascript).

## Veiktspējas pamati {#performance}

- Lietotnē iekļautiem failiem izmantojiet resursus (assets): ielāde ir paredzama un nav atkarīga no tīkla. `SvgPicture` glabā ielādētos failus `svg.cache` – LRU kešatmiņā, kurā pēc noklusējuma ir 100 ierakstu un kuras izmēru var mainīt ar `svg.cache.maximumSize = 200;`.
- Statiski SVG tiek uzzīmēti vienreiz un ir ietverti pārzīmēšanas robežā, tāpēc tie tiek pārzīmēti tikai tad, kad mainās to izkārtojums.
- Lieliem SVG piešķiriet stabilu izmēru ar `SizedBox` vai `AspectRatio`.
- Garas filtru ķēdes un simtiem animētu elementu vājās ierīcēs patērē kadra laiku, tāpēc testējiet uz lēnākās ierīces, ko atbalstāt.

Tālāk varat [animēt un vadīt atskaņošanu](guide:animation) vai izlasīt, [kā dzinējs darbojas](guide:how-it-works) no iekšpuses.

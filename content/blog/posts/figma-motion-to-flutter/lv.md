---
title: Figma Motion → Flutter jau ir klāt.
description: Figma Motion eksportē Animated SVG, un full_svg_flutter to renderē tieši Flutter vidē. Bez konvertēšanas uz Lottie, bez WebView, bez starpformāta.
---

Bez konvertēšanas uz Lottie. Bez WebView. Bez animācijas atveidošanas ar roku. Bez jebkāda animācijas starpformāta.

Figma Motion tagad var eksportēt animāciju tieši **Animated SVG** formātā.

Un full_svg_flutter var renderēt šo animēto SVG **tieši Flutter vidē**.

Tātad darba nodošana no dizainera izstrādātājam beidzot var izskatīties šādi:

**Dizainers**

Figma → Motion → Animēt → Eksportēt → **Animated SVG**

**Flutter izstrādātājs**

```dart
FSvgPicture.asset('assets/onboarding.svg');
```

Gatavs.

Tas arī viss.

Un, manuprāt, tā ir daudz lielāka lieta, nekā izskatās.

Gadiem ilgi ierastais ceļš, kā animācija nonāk mobilajā lietotnē, bija aptuveni šāds:

```flow
Figma
After Effects / spraudnis / cits animācijas rīks
Lottie JSON
vēl viena izpildvide
Flutter
```

Vai arī:

```flow
Figma Motion
eksportēt animācijas datus
manuāli sasaistīt Figma mezglus ar Flutter logrīkiem
atveidot ainas daļas kodā
```

Vai arī sliktākajā gadījumā:

```flow
animēts SVG
WebView 😐
```

Bet tagad **Animated SVG** rada pati Figma.

Tad kāpēc konvertēt pilnīgi derīgu vektoranimāciju citā formātā tikai tāpēc, lai to ievietotu Flutter lietotnē?

Ar full_svg_flutter lietotne izpildes laikā izmanto pašu .svg failu.

Pakotne jau atbalsta:

- **animēts SVG Flutter vidē**
- CSS animācijas ar @keyframes
- SMIL animācijas
- animētas transformācijas
- path morphing (formu morfēšana)
- gradienti un raksti
- maskas un apgriešanas ceļi (clip paths)
- SVG filtri
- teksts
- SVG animācijas, ko vada JavaScript
- SVGator eksporti
- atskaņot / pauzēt / pārtīt
- atskaņošanas ātruma regulēšana
- statisks un animēts SVG ar vienu un to pašu renderētāju
- bez konvertēšanas uz Lottie
- bez WebView

Un tas notiek īpaši interesantā brīdī:

Pašlaik Figma Motion eksportē **MP4, GIF, WebM un Animated SVG** formātos.

Figma norāda, ka iebūvētais **Lottie eksports parādīsies tikai vēlāk**.

Taču Flutter gadījumā mums tas nav obligāti jāgaida.

Animated SVG eksports jau tagad var būt tieši tas, ko dizainers nodod izstrādātājam.

---

## Dizaineri, laipni lūgti Flutter pasaulē. 💙

Veidojiet animāciju turpat, kur jau veidojat saskarni.

Eksportējiet Animated SVG.

Nosūtiet izstrādātājam **vienu** .svg failu.

Tas arī viss.

Un tagad – Flutter izstrādātājiem:

ja meklētājā esat ievadījuši **Figma Motion uz Flutter**, **Figma animācijas eksports uz Flutter**, **animēts SVG Flutter vidē**, **Flutter SVG animācija** vai **Lottie alternatīva Flutter lietotnēm** –

tieši šai darbplūsmai es veidoju full_svg_flutter.

```bash
flutter pub add full_svg_flutter
```

```dart
import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/figma_motion_animation.svg',
);
```

Gribu ar to iet vēl daudz tālāk.

Tāpēc, ja esat kustību dizainers un strādājat ar **Figma Motion**, atsūtiet man visnejaukāko Animated SVG failu, kādu vien esat eksportējis.

Sarežģītas maskas. Filtri. Morfēšana. Dīvainas transformācijas. Garas laika joslas.

**Mēģiniet to salauzt.**

Labāk es pats atradīšu renderētāja robežgadījumus, nekā jūs ar tiem saskarsieties produkcijā.

**full_svg_flutter**

- GitHub: [github.com/denisnadey/flutter_full_svg_support](https://github.com/denisnadey/flutter_full_svg_support)
- pub.dev: [pub.dev/packages/full_svg_flutter](https://pub.dev/packages/full_svg_flutter)

**Figma Motion → Animated SVG → Flutter.**

Iespējams, animācijas ceļš no dizaina līdz Flutter tikko kļuva daudz īsāks.

---
title: Ceļš Figma Motion → Flutter tikko kļuva daudz īsāks.
description: Figma Motion eksportē Animated SVG, un full_svg_flutter to renderē Flutter lietotnē. Dizainers veido animāciju, izstrādātājs saņem vienu .svg failu.
---

Un man šķiet, ka daudzas Flutter komandas to vēl nav pamanījušas.

Figma Motion var eksportēt animāciju Animated SVG formātā.

full_svg_flutter var renderēt šo Animated SVG tieši Flutter lietotnē.

- Bez konvertēšanas uz Lottie.
- Bez WebView.
- Bez animācijas atveidošanas Flutter kodā.
- Bez animācijas starpformāta.

Darbplūsma var būt burtiski šāda:

**Figma Motion → Eksportēt Animated SVG → Flutter**

Dizainers veido animāciju.
Izstrādātājs saņem vienu .svg failu.
Flutter to renderē bez starpniekiem.

Gadiem ilgi vaicājumi „Figma Motion uz Flutter”, „Figma animācijas eksports Flutter”, „animēts SVG Flutter” vai „Flutter SVG animācija” parasti noveda pie kārtējā konvertēšanas soļa.

- Lottie.
- Rive.
- JSON.
- Spraudnis.
- WebView.

Vai arī animāciju nācās atveidot ar roku.

Bet, ja sākotnējais resurss jau ir Animated SVG, kāpēc to vispār konvertēt?

Tieši šīs problēmas dēļ es izveidoju full_svg_flutter.
Pakotne atbalsta animētu SVG tieši Flutter vidē, tostarp SMIL, CSS animācijas, transformācijas, path morphing (formu morfēšanu), maskas, gradientus, filtrus, SVGator eksportus un atskaņošanas vadību.

Un tagad Figma Motion šo darbplūsmu padara daudz interesantāku.

Dizaineri, laipni lūgti Flutter pasaulē.

Uzrakstīju padziļinātu apskatu par to, kā darbojas ķēde Figma Motion → Animated SVG → Flutter, kāpēc tas ir svarīgi darba nodošanai no dizainera izstrādātājam un kurp tas viss varētu virzīties tālāk.

[Lasīt rakstu](post:figma-motion-to-flutter)

Un, ja strādājat ar Figma Motion, atsūtiet man sarežģītāko Animated SVG failu, kādu vien esat eksportējis.

Es patiešām gribu, lai jūs mēģinātu salauzt renderētāju.

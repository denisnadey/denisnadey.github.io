---
title: Izlaidu woff2 Flutter lietotnēm
description: Flutter klase FontLoader sagaida TTF vai OTF. woff2 dekodē .woff un .woff2 failus SFNT baitos un reģistrē tos Flutter standarta fontu apstrādes plūsmā.
---

Izlaidu woff2 Flutter lietotnēm, lai atrisinātu bieži sastopamu problēmu: kā strādāt ar fontiem, kas nav .ttf vai .otf formātā. Tādus fontus bieži piegādā kā .woff vai .woff2, īpaši tīmeklī.

Flutter klase FontLoader ir paredzēta nesaspiestiem SFNT fontiem, tas ir, TTF/OTF baitiem. Ja WOFF2 failu mēģina ielādēt tieši, rodas problēmas. Tāpēc izstrādāju pakotni, ar kuru Flutter lietotnēs var izmantot .woff un .woff2 fontu failus: tā dekodē tos SFNT baitos un reģistrē Flutter standarta fontu apstrādes plūsmā.

Pakotnes woff2 galvenās iespējas:

- WOFF1 un WOFF2 dekodēšana
- Fontu ielāde no resursiem (assets) un baitiem
- Apvalks ap Flutter FontLoader
- CSS @font-face parsēšana
- Atbalsts fontiem, kas iegulti kā data: URL
- Vairāku treknumu un stilu reģistrēšana vienā piegājienā
- Jūsu lietotnē nav vajadzīgs natīvs spraudņa kods

Pakotne izauga no mana darba pie animētu SVG renderēšanas, kur fonti bieži tiek iegulti ar CSS. Bez pienācīga WOFF/WOFF2 atbalsta renderēšana var neizdoties, pat ja SVG ir parsēts pareizi.

Ne katrai Flutter lietotnei tā būs vajadzīga, taču tā noderēs lietotnēm, kas darbojas ar ārēju saturu: SVG, HTML, EPUB, dokumentu priekšskatījumiem, dizaina rīku eksportiem, e-pasta vēstuļu renderēšanu vai bagātinātā teksta apstrādes plūsmām. Ar šo pakotni var iztikt bez kaitinoša konvertēšanas soļa.

Pakotne vēl ir agrīnā stadijā, taču galvenā funkcionalitāte jau ir ieviesta.

Apskatiet pakotni šeit: [pub.dev/packages/woff2](https://pub.dev/packages/woff2)

Priecāšos par atsauksmēm no Flutter izstrādātājiem, kuri strādājuši ar pielāgotiem fontiem, SVG un dokumentu renderēšanu vai lietotnēm ar bagātīgu tipogrāfiju.

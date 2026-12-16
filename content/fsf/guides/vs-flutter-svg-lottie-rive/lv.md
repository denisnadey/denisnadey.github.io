---
title: "full_svg_flutter pret flutter_svg, Lottie, Rive un WebView"
nav: Pieeju salīdzinājums
description: "Kā izvēlēties starp full_svg_flutter, flutter_svg, Lottie, Rive un WebView vektorgrafikai un animācijai Flutter lietotnē un kādi ir katras pieejas kompromisi."
---

Flutter ekosistēmā ir vairākas labas atbildes uz jautājumu „kā parādīt šo vektoranimāciju?”, un katra no tām ir laba citā ziņā. Šajā lapā tās godīgi salīdzinātas, lai jūs varētu izvēlēties to, kas atbilst jūsu resursam, nevis to, par kuru dzirdējāt pirmo.

## Īsā atbilde {#short-answer}

| Jums ir | Izmantojiet |
|---|---|
| Statiskas SVG ikonas un ilustrācijas | flutter_svg vai `SvgPicture` no full_svg_flutter, ja vajadzīgi bagātīgāki filtri, maskas un teksts |
| SVG faili, kas animēti ar SMIL, CSS vai skriptu | full_svg_flutter |
| SVGator eksporti | full_svg_flutter jebkurā eksporta režīmā |
| Animācijas, kas veidotas After Effects | Lottie |
| Interaktīvi tēli ar stāvokļu mašīnām, veidoti Rive | Rive |
| HTML saturs vai SVG, kam vajadzīgs pilns pārlūka DOM | WebView |

## flutter_svg {#flutter-svg}

Ekosistēmā visplašāk izmantotā SVG pakotne un ļoti laba izvēle statiskai grafikai. Tā kompilē SVG vector_graphics zīmēšanas komandās un var iepriekš kompilēt resursus būvēšanas laikā. Tā neatskaņo SMIL un CSS animācijas, un filtru un teksta atbalsts tajā ir daļējs – ikonām ar to pietiek, bet ilustrācijām tas kļūst par ierobežojumu.

## Lottie {#lottie}

Lottie atskaņo Bodymovin JSON, kas eksportēts no After Effects, tāpēc tā ir dabiska izvēle, ja kustību dizaineri strādā After Effects. Lottie nav SVG formāts: lai izmantotu esošu SVG, tas jākonvertē, un konvertētais fails kļūst par otru patiesības avotu, kas jātur sinhronā ar oriģinālu.

## Rive {#rive}

Rive nāk ar savu redaktoru, failu formātu un izpildvidi, kurā ir stāvokļu mašīnas un interaktivitāte, ko SVG nemaz necenšas piedāvāt. Rive spīd, ja animācija jau no paša sākuma veidota Rive vajadzībām. Tāpat kā Lottie gadījumā, esošais SVG ir jākonvertē, nevis vienkārši jāatskaņo.

## WebView {#webview}

WebView renderē SVG ar īstu pārlūka dzinēju, tāpēc precizitāte ir nevainojama. Cena ir viss pārējais: platformas skats, papildu atmiņa, lēnāka palaišana, ierobežota kompozīcija ar Flutter logrīkiem, atskaņošanas vadības trūkums Flutter līmenī un atsevišķa renderēšanas sistēma, kas jātestē un jāaizsargā. HTML saturam tas ir pareizais rīks, bet ielādes indikatoram – smagnēja izvēle.

## GIF, WebP un video {#raster}

Animācijas rasterizēšana vienmēr strādā, taču rezultāts nemērogojas līdz ar ekrāna pikseļu blīvumu, parasti ir daudz lielāks par SVG, to nevar pielāgot motīvam un, izņemot video, to nevar ne pārtīt, ne palēnināt.

## full_svg_flutter {#full-svg-flutter}

full_svg_flutter ir paredzēta gadījumam, kad resurss jau ir SVG un tam jāpaliek par SVG. Tā atskaņo SMIL, CSS keyframes, formu morfēšanu, kustības trajektorijas, filtrus, maskas, formatētu tekstu un SVGator JavaScript atskaņotāju uz paša Flutter audekla, piedāvā kontrolleri atskaņošanai, pauzei, pārtīšanai, ātrumam un virzienam un saglabā flutter_svg API statiskiem failiem.

Tā nav pārlūks. Skripti redz SVG DOM tiltu, nevis pilnu tīmekļa platformu, `<foreignObject>` saturs netiek renderēts, filtru aprēķini notiek sRGB, nevis linearRGB telpā, un tīmeklī skripti netiek izpildīti. No kurienes rodas šīs robežas, parāda sadaļa [Dzinēja uzbūve](guide:how-it-works).

## Vai tos var izmantot kopā? {#together}

Jā. Tipiskā lietotnē Rive var izmantot vienam interaktīvam talismanam, Lottie – animācijām, kas nāk no After Effects, bet full_svg_flutter – visam, kas pienāk SVG formātā, ieskaitot statiskās ikonas. Vienīgā pārklāšanās, no kuras jāizvairās, ir flutter_svg un full_svg_flutter importēšana vienā failā, jo abas pakotnes eksportē `SvgPicture`.

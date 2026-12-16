---
title: "FullSVG inspektors: animēta SVG atkļūdošana Flutter DevTools vidē"
nav: DevTools inspektors
description: "Pārbaudiet darbojošos SVG renderētājus Flutter DevTools ar paplašinājumu FullSVG: DOM koks, animēto atribūtu vērtības, atskaņošana, izcelšana un statistika."
---

Ja animēts SVG pārlūkā izskatās pareizi, bet lietotnē – nepareizi, jums jāredz, ko renderētājs patiesībā ir izdarījis. Sākot ar versiju 1.5.0, full_svg_flutter komplektā ir oficiāls Flutter DevTools paplašinājums FullSVG, kas pieslēdzas atkļūdošanas režīmā palaistai lietotnei un izpēta īstos renderētājus ekrānā: to pašu dokumentu, laika joslu un zīmētāju, kas zīmē jūsu kadrus.

```figure-devtools
FullSVG inspektora shēma: kreisajā pusē darbojošies renderētāji, vidū pēc pieprasījuma ielādēts DOM, labajā pusē izvēlētā mezgla neapstrādātie un animētie atribūti, apakšā atskaņošanas vadīklas.
```

## Kā to atvērt {#open}

1. Palaidiet lietotni atkļūdošanas režīmā.
2. Atveriet Flutter DevTools no savas IDE vai no `flutter run` izvades.
3. Kad tiek prasīts, iespējojiet DevTools paplašinājumus.
4. Izvēlieties paplašinājumu full_svg_flutter; tā panelis saucas FullSVG.

Nekas nav jāiestata. Lai pakotne reģistrētu savus servisa paplašinājumus (service extensions), logrīku kokā jābūt piemontētam vismaz vienam `FSvgPicture`, `SvgPicture` vai `AnimatedSvgPicture`. Pēc hot restart inspektors pieslēdzas no jauna.

## Instances {#instances}

Kreisajā panelī katrs darbojošais renderētājs ir redzams atsevišķi ar savu avotu, animācijas stāvokli un DOM mezglu skaitu, pat ja viens un tas pats resurss piemontēts divreiz. Instanču identifikatori, piemēram, `svg-1`, dzīvo tikpat ilgi kā renderētājs un nekad netiek ņemti no `hashCode`. Reģistrs glabā vājās atsauces un turklāt izmet renderētājus, tiklīdz tie tiek atbrīvoti, tāpēc DevTools nekad neuztur dzīvu jau aizvērtu maršrutu.

## DOM koks {#dom}

Vidējā panelī redzams dzīvais SVG DOM. Pakārtotie mezgli tiek ielādēti tikai tad, kad izvēršat rindu, tāpēc arī liels dokuments darbojas raiti. Izvēloties mezglu, redzat tā tagu, id, klases, atribūtu neapstrādātās un aprēķinātās vērtības, to, kuri atribūti tiek animēti tieši tagad, kā arī SMIL un CSS animācijas, kas uz to attiecas. Garas vērtības, piemēram, ceļa datus, joprojām var iezīmēt.

## Atskaņošana {#playback}

Animētam renderētājam rīkjosla vada paša renderētāja pulksteni: atskaņošana, pauze, palaišana no sākuma, pārtīšana uz jebkuru laiku un ātrums no 0,25× līdz 2×. Inspektors neveido otru laika joslu. Ja attēls piemontēts ar `autoPlay: false`, tā Ticker sāk darboties tikai tad, kad DevTools nospiežat atskaņošanu.

## Izcelšana {#highlight}

Izvēlētais mezgls palaistajā lietotnē tiek apvilkts pēc tā īstās renderēšanas ģeometrijas, un tā atribūti paliek neskarti. Apvilkums ir atkļūdošanas zīmēšanas gājiens, tāpēc tas var parādīties ekrānuzņēmumā, kas uzņemts, kamēr izcelšana ir aktīva.

## Statistika {#stats}

Statistikas sadaļa rāda vērtības, kas ir precīzas un kuras ir lēti nolasīt: DOM mezglus, animācijas, aktīvās animācijas, filtru primitīvus, maskas, gradientus, apgriešanas ceļus, to, vai dokumentā ir JavaScript, pašreizējo laiku un ilgumu. Parsēšanas un zīmēšanas laiku tā apzināti nerāda, jo renderētājs to nemēra.

## Ierobežojumi un laidiena būvējumi {#limits}

- Servisa paplašinājumiem vajadzīgs, lai galvenais izolāts darbotos, nevis būtu apturēts pārtraukumpunktā.
- Inspektors parāda, vai dokumentā ir JavaScript, taču nekad neizpilda kodu caur DevTools.
- Aprēķinātais CSS ar vērtību izcelsmi kaskādē, atsevišķu `<use>` instanču atlase un kadru laiki pagaidām nav pieejami.
- Reģistrācija atrodas `assert` iekšpusē, tāpēc laidiena un profilēšanas būvējumos tā tiek izmesta jau kompilācijas laikā: šie būvējumi nereģistrē renderētājus un nevāc datus inspektoram.

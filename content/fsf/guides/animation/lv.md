---
title: "Animēts SVG Flutter vidē: SMIL, CSS keyframes un atskaņošanas vadība"
nav: Animācija un atskaņošana
description: "Atskaņojiet SVG ar SMIL un CSS animācijām Flutter vidē ar FSvgPicture, bet ar AnimatedSvgController pauzējiet, pārtiniet, mainiet ātrumu, virzienu un skatus."
---

Flutter labi zīmē vektoru ceļus, taču animēts SVG ir kas vairāk par ceļiem: tam ir pašam sava laika josla. full_svg_flutter atskaņo šo laika joslu tieši tā, kā tā aprakstīta, neatkarīgi no tā, vai failā izmantoti SMIL elementi, CSS `@keyframes` vai skripts. Šajā ceļvedī aplūkota animētu failu atskaņošana un to vadība no Dart koda.

## Animēta faila atskaņošana {#play}

Izmantojiet to pašu logrīku, ko statiskiem failiem. `FSvgPicture` atrod animāciju un palaiž to:

```dart
FSvgPicture.asset(
  'assets/animations/spinner.svg',
  width: 64,
  height: 64,
  autoPlay: true,
  playbackRate: 1.0,
  initialTime: Duration.zero,
)
```

| Arguments | Ko tas dara |
|---|---|
| `autoPlay` | Palaiž animāciju, tiklīdz fails ir gatavs; pēc noklusējuma `true` |
| `playbackRate` | Ātruma reizinātājs: `0.5` ir puse no ātruma, `2.0` – divkāršs ātrums |
| `initialTime` | Sāk laika joslu no norādītās pozīcijas |
| `backgroundColor` | Zīmē fonu aiz animētā satura |

## SMIL animācija {#smil}

SMIL ir animācijas modelis, kas iebūvēts pašā SVG. Tādi elementi kā `<animate>` atrodas tās figūras iekšpusē, kuru tie maina, un to laika atribūti apraksta, kad un kā tas notiek:

```xml
<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
  <circle cx="20" cy="60" r="10" fill="#1649ff">
    <animate id="out" attributeName="cx" values="20;100"
             dur="1s" fill="freeze" calcMode="spline"
             keyTimes="0;1" keySplines="0.4 0 0.2 1"/>
    <animate attributeName="r" values="10;18;10"
             dur="0.6s" begin="out.end+0.2s"/>
  </circle>
</svg>
```

full_svg_flutter īsteno `<animate>`, `<animateTransform>`, `<animateMotion>` ar `<mpath>`, `<set>` un `<animateColor>`, kā arī visu ar tiem saistīto laika modeli: sākuma laikus ar nobīdi, syncbase atsauci vai notikumu, `dur`, `repeatCount`, `repeatDur`, `end` nobīdes, `fill="freeze"`, `keyTimes`, `keySplines`, `keyPoints`, visus `calcMode` režīmus un aditīvo un kumulatīvo animāciju. Kā tiek aprēķināta katra daļa, skaidro ceļvedis [Animācijas dzinēja uzbūve](guide:animation-engine).

## CSS animācija {#css-animation}

Daudzi rīki eksportē CSS, nevis SMIL. Arī noteikumi dokumenta `<style>` elementā tiek izpildīti:

```xml
<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
  <style>
    .spin { transform-origin: 60px 60px;
            animation: spin calc(var(--speed, 1) * 2s) linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); }
                      to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .spin { animation: none; } }
  </style>
  <rect class="spin" x="35" y="35" width="50" height="50" rx="8" fill="#c7f064"/>
</svg>
```

Tiek atbalstīti: `@keyframes` ar atsevišķu laika funkciju katram atslēgkadram un `steps()`, visas `animation-*` īpašības, tostarp `animation-direction`, `animation-fill-mode` un `animation-play-state`, 2D transformācijas un 3D transformācijas, kas reducētas līdz 2D matricai, `var()` un `calc()` animāciju vērtībās, kā arī noteikumi `@media` blokos. Dzinējs to visu pārvērš tajā pašā animācijas modelī, ko izmanto SMIL, tāpēc CSS un SMIL vienā failā darbojas pēc kopīga pulksteņa. Kopš versijas 1.6.0 `prefers-reduced-motion` seko platformas iestatījumam, piemēram, Reduce Motion iOS sistēmā vai Remove animations Android sistēmā, tāpēc faili, kas to ievēro (tādi kā DiceBear avatāri), paliek nekustīgi cilvēkiem, kuri lūguši mazāk kustību.

## Atskaņošanas vadība {#playback-control}

Pogām, slīdņiem vai pārtīšanai ar vilkšanu izmantojiet `AnimatedSvgPicture` ar `AnimatedSvgController`. Kontrolleris ir `ChangeNotifier`, tāpēc atbrīvojiet to kopā ar tā `State`:

```dart
class LoaderDemo extends StatefulWidget {
  const LoaderDemo({super.key});

  @override
  State<LoaderDemo> createState() => _LoaderDemoState();
}

class _LoaderDemoState extends State<LoaderDemo> {
  final controller = AnimatedSvgController();

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedSvgPicture.asset(
      'assets/animations/loader.svg',
      controller: controller,
      autoPlay: false,
    );
  }
}
```

| Izsaukums | Rezultāts |
|---|---|
| `pause()`, `resume()`, `togglePlayPause()` | Aptur pulksteni un palaiž to no jauna |
| `seek(Duration)` | Pārlec uz pozīciju laika joslā |
| `restart()` | Pārtin uz nulli un turpina atskaņošanu |
| `setPlaybackRate(double)` | Maina ātrumu, piemēram, `0.25` palēninātai kustībai |
| `reverse()`, `forward()`, `toggleDirection()` | Maina laika virzienu |
| `switchToView(String?)` | Parāda SVG `<view>`; `null` atgriež saknes viewBox |

Kontrolleris savu stāvokli atklāj īpašībās `isPaused`, `playbackRate`, `isReversed`, `availableViews` un `currentTimeMs` un paziņo klausītājiem, kad tas mainās, tāpēc atskaņošanas poga var pārbūvēt pati sevi:

```dart
controller.addListener(() => setState(() {}));
```

```figure-showreel
Izmēģiniet to pašu kontrollera modeli šeit. Pārlūks atskaņo vienu SVG failu, un katra poga pārvieto vienu kopīgu pulksteni, pēc kura tiek pārtītas SMIL un CSS animācijas – tieši tāpat, kā AnimatedSvgController vada renderētāju. Rinda zem pogām rāda atbilstošo Dart izsaukumu.
```

## SVG skati {#views}

SVG var definēt nosauktas skatvietas ar `<view id="detail" viewBox="…">`. Kontrolleris tās uzskaita un pārslēdz, un tas noder, ja vienai ilustrācijai ir vairāki kadrējumi:

```dart
print(controller.availableViews); // [intro, detail, outro]
controller.switchToView('detail');
controller.switchToView(null);    // back to the root viewBox
```

## Samazināta kustība {#reduced-motion}

CSS animācijas, kas ietvertas `@media (prefers-reduced-motion: no-preference)`, jau seko sistēmas iestatījumam. SMIL failiem pārbaudiet iestatījumu paši un sāciet ar apturētu animāciju:

```dart
FSvgPicture.asset(
  'assets/animations/hero.svg',
  autoPlay: !MediaQuery.disableAnimationsOf(context),
)
```

## Mijiedarbība un saites {#interaction}

Animēti SVG var reaģēt uz lietotāja darbībām. Trāpījumu pārbaude (hit testing) ņem vērā figūru, apvilkumu, teksta un `<use>` instanču reālo ģeometriju un ievēro `pointer-events`; CSS `:hover` un `:active` attiecas uz elementiem, kuriem ir `id`; savukārt SMIL var sākt animāciju pēc notikuma, piemēram, ar `begin="click"`. Saites dokumentā nonāk jūsu kodā caur `onLinkTap`:

```dart
AnimatedSvgPicture.asset(
  'assets/map.svg',
  onLinkTap: (link) => debugPrint('Tapped ${link.href}'),
)
```

## Ja animācija izskatās nepareizi {#debugging}

Vispirms atveriet to pašu failu pārlūkā un salīdziniet. Ja rezultāti atšķiras, [FullSVG DevTools inspektors](guide:devtools-inspector) parāda ekrānā redzamā renderētāja dzīvo DOM, animēto atribūtu vērtības un laika joslu, kā arī ļauj to pauzēt un pārtīt. Ja atšķirība ir dzinējā, [atveriet problēmas ziņojumu](https://github.com/denisnadey/flutter_full_svg_support/issues) un pievienojiet tam SVG failu.

---
title: "ანიმირებული SVG Flutter-ში: SMIL, CSS keyframes და დაკვრის მართვა"
nav: ანიმაცია და დაკვრა
description: "გაუშვით SMIL- და CSS-ანიმაციიანი SVG Flutter-ში FSvgPicture-ით, შემდეგ კი AnimatedSvgController-ით მართეთ პაუზა, გადახვევა, სიჩქარე, მიმართულება და ხედები."
---

Flutter ვექტორულ კონტურებს კარგად ხატავს, მაგრამ ანიმირებული SVG მხოლოდ კონტურები არ არის: მას საკუთარი დროის ღერძი აქვს. full_svg_flutter ამ დროის ღერძს ზუსტად ისე უკრავს, როგორც დაწერილია, იქნება ეს SMIL-ელემენტები, CSS `@keyframes` თუ სკრიპტი. ეს სახელმძღვანელო ანიმირებული ფაილების გაშვებასა და Dart-იდან მათ მართვას ეძღვნება.

## ანიმირებული ფაილის გაშვება {#play}

გამოიყენეთ იგივე ვიჯეტი, რაც სტატიკური ფაილებისთვის. `FSvgPicture` თავად პოულობს ანიმაციას და უშვებს მას:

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

| არგუმენტი | რას აკეთებს |
|---|---|
| `autoPlay` | ანიმაციას ფაილის მზადყოფნისთანავე უშვებს; ნაგულისხმევად `true` |
| `playbackRate` | სიჩქარის მამრავლი: `0.5` ნახევარი სიჩქარეა, `2.0` ორმაგი |
| `initialTime` | დროის ღერძს მითითებული პოზიციიდან იწყებს |
| `backgroundColor` | ანიმირებული კონტენტის უკან ფონს ხატავს |

## SMIL-ანიმაცია {#smil}

SMIL თავად SVG-ში ჩაშენებული ანიმაციის მოდელია. ისეთი ელემენტები, როგორიცაა `<animate>`, იმ ფიგურის შიგნით დგას, რომელსაც ცვლის, მათი დროის ატრიბუტები კი აღწერს, როდის და როგორ:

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

full_svg_flutter ახორციელებს `<animate>`-ს, `<animateTransform>`-ს, `<animateMotion>`-ს `<mpath>`-ით, `<set>`-სა და `<animateColor>`-ს, მათ გარშემო არსებულ დროის მოდელთან ერთად: დაწყება წანაცვლებით, syncbase-ითა და მოვლენით, `dur`, `repeatCount`, `repeatDur`, `end`-ის წანაცვლებები, `fill="freeze"`, `keyTimes`, `keySplines`, `keyPoints`, ყველა `calcMode`, ადიციური და კუმულაციური ანიმაცია. როგორ გამოითვლება თითოეული ნაწილი, ხსნის სტატია [ანიმაციის ძრავი შიგნიდან](guide:animation-engine).

## CSS-ანიმაცია {#css-animation}

ბევრი ინსტრუმენტი SMIL-ის ნაცვლად CSS-ს აექსპორტებს. დოკუმენტის `<style>` ელემენტში არსებული წესებიც სრულდება:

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

მხარდაჭერილია: `@keyframes` თითოეული keyframe-ის საკუთარი დროის ფუნქციებითა და `steps()`-ით, ყველა `animation-*` თვისება, მათ შორის `animation-direction`, `animation-fill-mode` და `animation-play-state`, 2D ტრანსფორმაციები და 2D მატრიცამდე დაყვანილი 3D ტრანსფორმაციები, `var()` და `calc()` ანიმაციის მნიშვნელობებში და `@media`-ს შიგნით არსებული წესები. ძრავი ამ ყველაფერს იმავე ანიმაციის მოდელად გარდაქმნის, რასაც SMIL იყენებს, ამიტომ ერთ ფაილში CSS და SMIL ერთ საათს იზიარებს. 1.6.0 ვერსიიდან `prefers-reduced-motion` პლატფორმის ისეთ პარამეტრს მიჰყვება, როგორიცაა iOS-ის „Reduce Motion“ ან Android-ის „Remove animations“, ამიტომ ფაილები, რომლებიც მას ითვალისწინებს, მაგალითად DiceBear-ის ავატარები, უძრავი რჩება მათთვის, ვინც მოძრაობის შემცირება მოითხოვა.

## დაკვრის მართვა {#playback-control}

ღილაკებისთვის, სლაიდერებისთვის ან დროის ღერძზე ხელით გადაადგილებისთვის გამოიყენეთ `AnimatedSvgPicture` `AnimatedSvgController`-თან ერთად. კონტროლერი `ChangeNotifier`-ია, ამიტომ ის თავის `State`-თან ერთად გაათავისუფლეთ:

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

| გამოძახება | შედეგი |
|---|---|
| `pause()`, `resume()`, `togglePlayPause()` | საათს აჩერებს და ხელახლა უშვებს |
| `seek(Duration)` | დროის ღერძზე მითითებულ პოზიციაზე გადადის |
| `restart()` | ნულზე გადაახვევს და დაკვრას აგრძელებს |
| `setPlaybackRate(double)` | სიჩქარეს ცვლის, მაგალითად `0.25` შენელებული ჩვენებისთვის |
| `reverse()`, `forward()`, `toggleDirection()` | დროის მიმართულებას ცვლის |
| `switchToView(String?)` | აჩვენებს SVG-ის `<view>`-ს; `null` ძირეულ viewBox-ს უბრუნდება |

კონტროლერი თავის მდგომარეობას `isPaused`-ის, `playbackRate`-ის, `isReversed`-ის, `availableViews`-ისა და `currentTimeMs`-ის სახით გადმოსცემს და მისი ცვლილებისას listener-ებს ატყობინებს, ამიტომ დაკვრის ღილაკს შეუძლია თავისით განახლდეს:

```dart
controller.addListener(() => setState(() {}));
```

```figure-showreel
სცადეთ იგივე კონტროლერის მოდელი აქვე. ბრაუზერი ერთ SVG ფაილს უკრავს, ყოველი ღილაკი კი ერთ საერთო საათს ამოძრავებს, რომელზეც SMIL- და CSS-ანიმაციები გადაიხვევა, ზუსტად ისე, როგორც AnimatedSvgController მართავს რენდერერს. ღილაკების ქვემოთ მოცემული სტრიქონი შესაბამის Dart-გამოძახებას აჩვენებს.
```

## SVG-ის ხედები {#views}

SVG-ს შეუძლია სახელდებული viewport-ები განსაზღვროს `<view id="detail" viewBox="…">`-ით. კონტროლერი მათ ჩამოთვლის და მათ შორის გადართავს, რაც მოსახერხებელია, როცა ერთ ილუსტრაციას რამდენიმე კადრირება აქვს:

```dart
print(controller.availableViews); // [intro, detail, outro]
controller.switchToView('detail');
controller.switchToView(null);    // back to the root viewBox
```

## შემცირებული მოძრაობა {#reduced-motion}

`@media (prefers-reduced-motion: no-preference)`-ში მოქცეული CSS-ანიმაციები სისტემის პარამეტრს უკვე მიჰყვება. SMIL-ფაილებისთვის პარამეტრი თავად შეამოწმეთ და დაკვრა პაუზის მდგომარეობიდან დაიწყეთ:

```dart
FSvgPicture.asset(
  'assets/animations/hero.svg',
  autoPlay: !MediaQuery.disableAnimationsOf(context),
)
```

## ინტერაქცია და ბმულები {#interaction}

ანიმირებულ SVG-ებს მომხმარებლის ქმედებებზე რეაგირება შეუძლია. Hit testing ფიგურების, stroke-ების, ტექსტისა და `<use>` ეგზემპლარების რეალურ გეომეტრიას მიჰყვება და `pointer-events`-ს ითვალისწინებს; CSS `:hover` და `:active` იმ ელემენტებზე მოქმედებს, რომლებსაც `id` აქვს; SMIL-ს კი შეუძლია ანიმაცია მოვლენაზე დაიწყოს, როგორც `begin="click"`-ში. დოკუმენტის შიგნით არსებული ბმულები თქვენს კოდამდე `onLinkTap`-ის გავლით აღწევს:

```dart
AnimatedSvgPicture.asset(
  'assets/map.svg',
  onLinkTap: (link) => debugPrint('Tapped ${link.href}'),
)
```

## როცა ანიმაცია არასწორად გამოიყურება {#debugging}

ჯერ იგივე ფაილი ბრაუზერში გახსენით და შეადარეთ. თუ შედეგები განსხვავდება, [FullSVG DevTools-ის ინსპექტორი](guide:devtools-inspector) აჩვენებს ეკრანზე მყოფი რენდერერის ცოცხალ DOM-ს, ატრიბუტების ანიმირებულ მნიშვნელობებსა და დროის ღერძს და საშუალებას გაძლევთ, დააპაუზოთ და გადაახვიოთ ის. თუ განსხვავება ძრავშია, [გახსენით issue](https://github.com/denisnadey/flutter_full_svg_support/issues) და მიამაგრეთ SVG.

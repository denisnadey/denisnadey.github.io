---
title: "მიგრაცია flutter_svg-იდან full_svg_flutter-ზე"
nav: მიგრაცია flutter_svg-იდან
description: "გადაიყვანეთ Flutter-აპლიკაცია flutter_svg-იდან full_svg_flutter-ზე: ერთი იმპორტი სტატიკური SVG-ისთვის, FSvgPicture ანიმირებულისთვის და რა იცვლება შიგნით."
---

flutter_svg Flutter-ში სტატიკური SVG-ის ჩვენების სტანდარტული გზაა, full_svg_flutter კი ისეა დაპროექტებული, რომ მასზე გადმოსვლას წუთები დასჭირდეს. სტატიკური გამოძახებების კოდი უცვლელი რჩება; ანიმირებული ფაილები ერთ ახალ ვიჯეტზე გადადის. ეს სახელმძღვანელო გადასვლის ნაბიჯებსა და იმ რამდენიმე საკითხს განიხილავს, რომელთა შემოწმებაც შემდეგ ღირს.

## რატომ ღირს მიგრაცია {#why}

როგორც წესი, მიგრაციას სამი მიზეზი განაპირობებს:

- **ანიმირებული SVG.** flutter_svg ანიმირებული ფაილის პირველ კადრს ხატავს და მის SMIL- და CSS-ანიმაციას უგულებელყოფს. full_svg_flutter მას უკრავს.
- **რენდერინგის სიზუსტე.** სტატიკურ ფაილებსაც იგივე ძრავი ხატავს, ამიტომ ხატულები და ილუსტრაციები იღებს ფილტრის 17-ვე პრიმიტივს, სიკაშკაშისა და ალფა-მასკებს, `textPath`-სა და ორმიმართულებიან ტექსტს.
- **ერთი პაკეტი ორივესთვის.** სტატიკური და ანიმირებული SVG ერთ დამოკიდებულებას, API-ების ერთ ოჯახსა და ერთ ქეშს იზიარებს.

## ნაბიჯი 1: შეცვალეთ დამოკიდებულება {#dependency}

```yaml
# Before
dependencies:
  flutter_svg: ^2.0.0

# After
dependencies:
  full_svg_flutter: ^1.6.1
```

flutter_svg შეგიძლიათ მთლიანად წაშალოთ: full_svg_flutter საკუთარ `SvgPicture`-ს აექსპორტებს იმავე API-ით.

## ნაბიჯი 2: შეცვალეთ იმპორტები {#imports}

```dart
// Before
import 'package:flutter_svg/flutter_svg.dart';

// After
import 'package:full_svg_flutter/full_svg_flutter.dart';
```

სტატიკური SVG-ისთვის ეს მთელი მიგრაციაა. ისეთი გამოძახებები, როგორიცაა `SvgPicture.asset`, `SvgPicture.network`, `SvgPicture.string` და `SvgPicture.memory`, ასევე `ColorMapper`, `SvgTheme` და ჩამტვირთველები, თავიანთ სიგნატურებს ინარჩუნებს.

## ნაბიჯი 3: ანიმირებული ფაილები გადაიყვანეთ FSvgPicture-ზე {#animated}

`SvgPicture` ჩანაფიქრით სტატიკური რჩება. სადაც ფაილი ანიმირებულია, გამოიყენეთ `FSvgPicture`, რომელიც ანიმაციას ამოიცნობს და უკრავს:

```dart
// Static: SvgPicture keeps working
SvgPicture.asset('assets/icon.svg')

// Animated: FSvgPicture plays SMIL, CSS and scripts
FSvgPicture.asset('assets/spinner.svg')
FSvgPicture.asset('assets/hero.svg', autoPlay: true, playbackRate: 1.0)
```

თუ არ ხართ დარწმუნებული, რომელი ფაილებია ანიმირებული, ყველგან `FSvgPicture` გამოიყენეთ: სტატიკური ფაილისთვის ეს დამატებით არაფერი ჯდება.

## ნაბიჯი 4: დაამატეთ დაკვრის მართვა, სადაც საჭიროა {#controller}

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

კონტროლერი `State.dispose`-ში გაათავისუფლეთ. კონტროლერის სრული API ჩამოთვლილია სტატიაში [ანიმაცია და დაკვრა](guide:animation).

## API-ს თავსებადობა {#api}

| flutter_svg | full_svg_flutter | სტატუსი |
|---|---|---|
| `SvgPicture.asset`, `.network`, `.string`, `.memory`, `.file` | `SvgPicture` იმავე კონსტრუქტორებით | იგივე სიგნატურები |
| `ColorMapper`, `SvgTheme` | `ColorMapper`, `SvgTheme` | იგივე |
| `SvgAssetLoader`, `SvgNetworkLoader`, `SvgFileLoader`, `SvgStringLoader` | იგივე ჩამტვირთველები | იგივე |
| `BytesLoader`-ის საკუთარი ქვეკლასები | `SvgPicture`-ს გადაეცემა, როგორც ადრე | თავსებადი |
| `renderingStrategy` | მიიღება | დატოვებულია თავსებადობისთვის, ეფექტი არ აქვს |
| ანიმაცია არ არის | `FSvgPicture`, `AnimatedSvgPicture`, `AnimatedSvgController` | ახალი |

## რა იცვლება შიგნით {#under-the-hood}

flutter_svg SVG-ს vector_graphics-ის ხატვის ბრძანებებად აკომპილირებს. full_svg_flutter vector_graphics-ს საერთოდ არ იყენებს: `SvgPicture` დოკუმენტს ძრავის საკუთარ DOM-ად პარსავს და ერთხელ ხატავს `RepaintBoundary`-ის შიგნით. აქედან ორი პრაქტიკული შედეგი გამომდინარეობს.

პირველი: რენდერინგი შეიძლება განსხვავდებოდეს იქ, სადაც flutter_svg მიახლოებით ხატავდა, ძირითადად ფილტრებში, მასკებსა და ტექსტში, ამიტომ სქრინშოტ-ტესტებს ან golden tests-ს შეიძლება ახალი საბაზისო სურათები დასჭირდეს. მეორე: `vector_graphics_compiler`-ით წინასწარ დაკომპილირებულ ფაილებს აქ ანალოგი არ აქვს; ასეტებად ორიგინალური `.svg` ფაილები დატოვეთ.

`SvgPicture`-ისთვის `svg.cache` კვლავ არსებობს: ეს ჩატვირთული ფაილების LRU-ქეშია, ნაგულისხმევად 100 ჩანაწერით.

## ხშირი კითხვები {#issues}

**მიგრაციის შემდეგ ჩემი სტატიკური SVG სხვანაირად გამოიყურება.** გახსენით იგივე ფაილი ბრაუზერში. თუ full_svg_flutter ბრაუზერისგან განსხვავებულად ხატავს, ეს ხარვეზია, რომელზეც ღირს [შეტყობინების გაგზავნა ფაილის მიმაგრებით](https://github.com/denisnadey/flutter_full_svg_support/issues).

**ჩემი ანიმირებული SVG მაინც არ მოძრაობს.** სავარაუდოდ, ის `SvgPicture`-ით იხატება, რომელიც ჩანაფიქრით სტატიკურია. გამოიყენეთ `FSvgPicture` ან `AnimatedSvgPicture`.

**შეუძლიათ flutter_svg-სა და full_svg_flutter-ს ერთ აპლიკაციაში თანაარსებობა?** შეუძლიათ, მაგრამ ორივე `SvgPicture`-ს აექსპორტებს, ამიტომ იმპორტის პრეფიქსი დაგჭირდებათ. სრული მიგრაცია უფრო მარტივია.

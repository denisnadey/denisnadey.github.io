---
title: "პირველი ნაბიჯები full_svg_flutter-ით: SVG-ის რენდერინგი Flutter-ში"
nav: პირველი ნაბიჯები
description: "დააყენეთ full_svg_flutter, დახატეთ სტატიკური თუ ანიმირებული SVG ასეტიდან, ქსელიდან, სტრიქონიდან, ბაიტებიდან, მიეცით ზომა, თემა და ეკრანის წამკითხველის წარწერა."
---

full_svg_flutter SVG ფაილებს პირდაპირ Flutter-ის შიგნით ხატავს: მკვეთრ სტატიკურ ხატულებსაც და სრულად ანიმირებულ სცენებსაც, ერთი და იმავე ვიჯეტით. ეს სახელმძღვანელო ცარიელი `pubspec.yaml`-იდან ეკრანზე გამოსახულ, თემაზე მორგებულ და ხელმისაწვდომ SVG-მდე მიგიყვანთ. ის 1.6.1 ვერსიისთვისაა დაწერილი, რომელსაც Flutter 3.32 ან უფრო ახალი ვერსია სჭირდება.

## ინსტალაცია {#install}

დაამატეთ პაკეტი ერთი ბრძანებით:

```bash
flutter pub add full_svg_flutter
```

ან თავად მიუთითეთ ის `pubspec.yaml`-ში:

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

პაკეტი დამოკიდებულია quickjs_engine-ზე, JavaScript-ძრავზე, რომელიც `<script>`-ის შემცველ SVG ფაილებს უშვებს. ეს Flutter-ის ჩვეულებრივი plugin-ია: `flutter run` და `flutter build` მის ნატიურ ხიდს თქვენს აპლიკაციასთან ერთად აკომპილირებს, ამიტომ CMake-ის, NDK-ს ან სხვა toolchain-ის ხელით დაყენება არ გჭირდებათ.

დაარეგისტრირეთ აპლიკაციასთან ერთად მიწოდებული SVG ფაილები ასეტებად:

```yaml
flutter:
  assets:
    - assets/icons/
    - assets/animations/logo.svg
```

## თქვენი პირველი SVG {#first-svg}

დააიმპორტეთ პაკეტი და დახატეთ ფაილი `FSvgPicture`-ით:

```dart
import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/animations/logo.svg',
  width: 210,
  semanticsLabel: 'Animated logo',
)
```

`FSvgPicture` ყოველდღიური გამოყენების ვიჯეტია. ის კითხულობს დოკუმენტს, ეძებს ანიმაციის ნიშნებს და ირჩევს რენდერერს: ხატულებისა და ილუსტრაციებისთვის სტატიკურ გზას, ხოლო როცა SMIL-ს, CSS-ანიმაციას ან სკრიპტს პოულობს, ანიმირებულ runtime-ს. კოდის ერთი და იგივე სტრიქონი ორივე სახის ფაილთან მუშაობს, ანიმაციის არგუმენტები კი სტატიკური ფაილის შემთხვევაში უბრალოდ იგნორირდება.

```figure-routing
FSvgPicture ანიმაციის ნიშნებს ერთხელ ეძებს, დოკუმენტის პარსინგისას. სტატიკური ფაილები SvgPicture-ს გადაეცემა, რომელიც ერთხელ ხატავს და შედეგს ქეშავს; ანიმირებული ფაილები კი AnimatedSvgPicture-ს, რომელიც დროის ღერძს ამუშავებს.
```

## რომელი ვიჯეტი გამოვიყენოთ {#widgets}

| სიტუაცია | ვიჯეტი | რატომ |
|---|---|---|
| არ იცით, ანიმირებულია თუ არა ფაილი | `FSvgPicture` | ამოიცნობს ანიმაციას და ირჩევს რენდერერს |
| სტატიკური ხატულები, ლოგოები და ილუსტრაციები | `SvgPicture` | flutter_svg-ის API, ერთხელ იხატება და ქეშირდება |
| დაკვრა, პაუზა, გადახვევა, სიჩქარე, უკუღმა დაკვრა ან ხედები | `AnimatedSvgPicture` | იღებს `AnimatedSvgController`-ს |
| სტატიკური კოდის მიგრაცია flutter_svg-იდან | `SvgPicture` | როგორც წესი, მხოლოდ იმპორტი იცვლება |
| SVGator-ის JS-ექსპორტი ან ჩაშენებული სკრიპტი | `FSvgPicture` | სკრიპტს პაკეტში შემავალ QuickJS-ძრავში უშვებს |

## ჩატვირთვა ნებისმიერი წყაროდან {#sources}

ყველა ვიჯეტს ერთი და იგივე ხუთი კონსტრუქტორი აქვს:

```dart
FSvgPicture.asset('assets/hero.svg')
FSvgPicture.network('https://example.com/hero.svg')
FSvgPicture.string(rawSvg)
FSvgPicture.memory(bytes)
FSvgPicture.file(file)
```

ქსელიდან მიღებულ SVG-ს შეუძლია ჩატვირთვისას დროებითი ვიჯეტი (placeholder) აჩვენოს, შეცდომისას კი სათადარიგო ვიჯეტი. ავტორიზებული მოთხოვნებისთვის ის HTTP-სათაურებსაც იღებს:

```dart
FSvgPicture.network(
  'https://example.com/hero.svg',
  headers: {'Authorization': 'Bearer $token'},
  placeholderBuilder: (context) => const CircularProgressIndicator(),
  errorBuilder: (context, error, stackTrace) => const Icon(Icons.broken_image),
)
```

`FSvgPicture.file` ნატიური პლატფორმებისთვისაა განკუთვნილი, რადგან ბრაუზერები `file://`-ზე წვდომას არ უშვებენ.

## ზომა და განლაგება {#layout}

SVG-ვიჯეტი ზომას სურათივით იღებს. მიეცით მას `width` და `height` ან მოათავსეთ ის სტაბილური ზომის ბლოკში და აირჩიეთ, როგორ ჩაჯდეს viewBox ამ ბლოკში:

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

`matchTextDirection` სურათს მარჯვნიდან მარცხნივ განლაგებაში სარკისებურად ასახავს. `allowDrawingOutsideViewBox` და `clipBehavior` განსაზღვრავს, შეიძლება თუ არა ნახატი viewBox-ის საზღვრებს გასცდეს.

## ფერები და თემები {#colors}

SVG-ის გადაღებვის სამი გზა არსებობს, ყველაზე უხეშიდან ყველაზე ზუსტამდე.

`colorFilter` ყოველ დახატულ პიქსელს შეფერავს, რაც ერთფეროვანი ხატულებისთვის გამოდგება:

```dart
FSvgPicture.asset(
  'assets/icons/bell.svg',
  colorFilter: const ColorFilter.mode(Colors.red, BlendMode.srcIn),
)
```

`SvgTheme` `currentColor`-ის მნიშვნელობას აწვდის, ამიტომ `fill="currentColor"`-ით დახატული ფაილები თქვენს თემას მიჰყვება:

```dart
FSvgPicture.asset(
  'assets/icons/check.svg',
  theme: const SvgTheme(currentColor: Colors.green),
)
```

`ColorMapper` წყაროს კონკრეტულ ფერებს ცვლის, ილუსტრაციის დანარჩენ ნაწილს კი ხელუხლებლად ტოვებს:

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

## ხელმისაწვდომობა {#accessibility}

შინაარსის მქონე SVG-ებს მიეცით `semanticsLabel`, დეკორატიული კი ეკრანის წამკითხველებს დაუმალეთ:

```dart
FSvgPicture.asset('assets/success.svg', semanticsLabel: 'Payment completed')
FSvgPicture.asset('assets/background-shape.svg', excludeFromSemantics: true)
```

ძრავი ასევე კითხულობს დოკუმენტის საკუთარ `<title>`-სა და `<desc>`-ს და Flutter-ის სემანტიკის ხეს მათ წარწერისა (label) და მინიშნების (hint) სახით გადასცემს.

## პლატფორმები {#platforms}

full_svg_flutter მუშაობს Android-ზე, iOS-ზე, macOS-ზე, Windows-ზე, Linux-სა და ვებზე, `flutter build web --wasm`-ის ჩათვლით. ყველაფერი ყველგან იხატება და ანიმირდება, ვებზე სამი გამონაკლისით: SVG-ის `<script>` გამოტოვებულია, `@font-face`-ით მითითებული შეკუმშული WOFF და WOFF2 შრიფტები არ დეკოდირდება, `file://` კი მიუწვდომელია. სხვა პლატფორმებზე სკრიპტები QuickJS-ში სრულდება; როგორ, ამას [SVGator და JavaScript](guide:svgator-and-javascript) ხსნის.

## წარმადობის საფუძვლები {#performance}

- აპლიკაციაში ჩადებული ფაილებისთვის ასეტები ამჯობინეთ: ჩატვირთვა პროგნოზირებადია და ქსელს არ საჭიროებს. `SvgPicture` ჩატვირთულ ფაილებს `svg.cache`-ში ინახავს. ეს LRU-ქეშია, ნაგულისხმევად 100 ჩანაწერით, და მისი ზომის შეცვლა ასე შეგიძლიათ: `svg.cache.maximumSize = 200;`.
- სტატიკური SVG-ები ერთხელ იხატება და repaint boundary-ში ინახება, ამიტომ ხელახლა მხოლოდ მაშინ იხატება, როცა მათი განლაგება იცვლება.
- დიდ SVG-ებს სტაბილური ზომა მიეცით `SizedBox`-ით ან `AspectRatio`-თი.
- ფილტრების გრძელი ჯაჭვები და ასობით ანიმირებული ელემენტი სუსტ მოწყობილობებზე კადრის დროს ხარჯავს, ამიტომ შეამოწმეთ ყველაზე ნელ მოწყობილობაზე, რომელსაც მხარს უჭერთ.

შემდეგი ნაბიჯი: [ანიმაცია და დაკვრის მართვა](guide:animation) ან [როგორ მუშაობს ძრავი](guide:how-it-works) შიგნიდან.

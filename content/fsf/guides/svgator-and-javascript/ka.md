---
title: "SVGator და JavaScript-ზე დაფუძნებული SVG Flutter-ში"
nav: SVGator და JavaScript
description: "SVGator-ის ექსპორტები Flutter-ში ორივე რეჟიმში, SMIL/CSS და JavaScript: როგორ უშვებს QuickJS-ის ხიდი SVG-სკრიპტებს, რა შეუძლიათ მათ და რა შეზღუდვები აქვთ."
---

SVGator ანიმირებული SVG-ის ერთ-ერთი ყველაზე პოპულარული ინსტრუმენტია, მისი ექსპორტები კი ორი სახისაა. full_svg_flutter ორივეს უკრავს, ასე რომ, დიზაინერს ანიმაციის ხელახლა ექსპორტი არ მოუწევს მხოლოდ იმიტომ, რომ ინსტრუმენტმა JavaScript აირჩია. ეს სახელმძღვანელო ორივე რეჟიმსა და მეორე რეჟიმის უკან მდგარ JavaScript-ხიდს ხსნის.

## ექსპორტის ორი სახე {#exports}

**SMIL- ან CSS-ექსპორტი.** ანიმაცია დეკლარაციულია და SVG-მარკაპშივე ცხოვრობს. ის პაკეტის ჩაშენებულ ანიმაციის ძრავზე მუშაობს ყველა პლატფორმაზე, ვების ჩათვლით.

**JavaScript-ექსპორტი.** ფაილი შეიცავს `<script>`-ს SVGator-ის ფლეერით, რომელიც DOM-ს ანიმაციის ყოველ კადრზე ანახლებს. SVGator-ის ბევრი შაბლონი ამ რეჟიმს იყენებს, რადგან ის უფრო მცირე ზომის ფაილებს იძლევა. Android-ზე, iOS-ზე, macOS-ზე, Windows-სა და Linux-ზე full_svg_flutter ამ ფლეერს უცვლელად უშვებს.

ორივე შემთხვევაში Flutter-ის კოდი ერთნაირია:

```dart
FSvgPicture.asset(
  'assets/svgator/character.svg',
  width: 300,
  height: 300,
)
```

## როგორ მუშაობს JavaScript-ხიდი {#bridge}

როცა დოკუმენტი ჩაშენებულ `<script>`-ს შეიცავს, ვიჯეტი [quickjs_engine](page:docs#quickjs-engine) პაკეტიდან QuickJS-NG-ის runtime-ს ქმნის. 1.6.1 ვერსია იყენებს quickjs_engine 0.2.0-ს QuickJS-NG 0.14.0-ით. სკრიპტების გარეშე დოკუმენტები ძრავს საერთოდ არ უშვებს და ამაში არაფერს იხდის.

Runtime-ის შიგნით polyfill განსაზღვრავს `document`-ს, `window`-სა და ელემენტების ობიექტებს `style`-ით, `classList`-ით, `textContent`-ით, `getBBox()`-ითა და `getCTM()`-ით. ყოველი გამოძახება, რომელიც რეალურ დოკუმენტამდე უნდა მივიდეს, Dart-ში შეტყობინებების დამმუშავებლის გავლით გადადის:

- `setAttribute` და სტილის ჩაწერები `SvgDocument`-ს ანახლებს, შემდეგი კადრი კი ხელახლა იხატება.
- `requestAnimationFrame`-ს Flutter-ის კადრების დამგეგმავი მართავს, ამიტომ სკრიპტით შექმნილი ანიმაცია vsync-თან სინქრონიზებულია; callback-ები `performance.now()`-ს იღებს.
- `setTimeout` და `setInterval` Dart-ის ტაიმერებზეა მიბმული, ინტერვალები კი 16 მწმ-სა და ერთ წუთს შორის შემოიფარგლება.
- `getTotalLength()` და `getPointAtLength()` რკალის რეალურ სიგრძეს კონტურის გეომეტრიიდან ითვლის. SVGator-ის ფლეერი მათ მრუდებზე მოძრაობისთვის ეყრდნობა.

```figure-js-bridge
QuickJS-ში გაშვებული სკრიპტი SVG-ს ხიდის გავლით სწვდება: ელემენტების ძებნა და ატრიბუტების ჩაწერა Dart-ის დოკუმენტისკენ მიდის, კადრების callback-ები, გეომეტრიის მოთხოვნები და მოვლენები კი უკან ბრუნდება. Painter-ი მხოლოდ Dart-ის მხარეს კითხულობს.
```

## რა აქვს სკრიპტს ხელმისაწვდომი {#api}

| ხელმისაწვდომია | შენიშვნები |
|---|---|
| `document.getElementById` | ელემენტები `id`-ით მოიძებნება |
| `setAttribute`, `getAttribute`, `style`, `classList`, `textContent` | ჩაწერები რენდერერამდე შემდეგ კადრზე აღწევს |
| `addEventListener` SVG-ელემენტებზე | `load`, `click` და საკუთარი მოვლენები |
| `requestAnimationFrame`, `setTimeout`, `setInterval` | მათ Flutter-ის დამგეგმავი და ტაიმერები მართავს |
| `getTotalLength`, `getPointAtLength`, `getBBox`, `getCTM` | რეალური გეომეტრია |
| `<script src="…">` | იტვირთება Dart-ის HTTP-კლიენტით და შემდეგ ლოკალურად სრულდება |

რა არ არის: `fetch` და `XMLHttpRequest`, `MutationObserver`, განლაგების API-ები, `window.location`, History, IndexedDB და WebGL. `matchMedia` ყოველთვის აბრუნებს, რომ დამთხვევა არ არის. `createElementNS`-ით შექმნილი ელემენტები სკრიპტისთვის არსებობს, მაგრამ არ იხატება. ჩაშენებულ `onclick` ატრიბუტებს `addEventListener` ამჯობინეთ.

## საკუთარი სკრიპტის დაწერა {#custom-scripts}

იმუშავებს ნებისმიერი სკრიპტი, რომელიც ელემენტებს id-ით პოულობს და ატრიბუტებს წერს, ასე რომ, პატარა ანიმაციების ხელით დაწერაც შეგიძლიათ:

```xml
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <circle id="dot" cx="50" cy="50" r="10" fill="hotpink"/>
  <script><![CDATA[
    let t = 0;
    function tick() {
      t += 0.05;
      document.getElementById('dot')
        .setAttribute('cx', 50 + Math.cos(t) * 30);
      requestAnimationFrame(tick);
    }
    tick();
  ]]></script>
</svg>
```

```dart
FSvgPicture.asset('assets/orbit.svg'); // the script just runs
```

## უსაფრთხოება და ვები {#security}

სკრიპტი SVG-ს მხოლოდ ხიდის გავლით ხედავს: მას არ შეუძლია თქვენი აპლიკაციის საცავის, პარამეტრების ან სხვა ვიჯეტების წაკითხვა. თუმცა ის UI isolate-ზე სრულდება დროისა და მეხსიერების ლიმიტის გარეშე, `<script src>`-ს კი ქსელური მოთხოვნების გაგზავნა შეუძლია. სკრიპტიან SVG-ს კოდივით მოეპყარით და სკრიპტიანი ფაილები მხოლოდ სანდო წყაროებიდან დახატეთ; მომხმარებლის მიერ ატვირთულ SVG-ში `<script>` ელემენტები რენდერინგამდე წაშალეთ.

ვებზე სკრიპტები გამოტოვებულია. QuickJS-ს `dart:ffi` სჭირდება, რომელიც ვებ-აწყობებს არ აქვს, SVG-სკრიპტების ბრაუზერის საკუთარ ძრავში გაშვება კი მათ გვერდის origin-ს მისცემდა, მისი cookie-ებით, საცავითა და DOM-ით. ფაილში დანარჩენი ყველაფერი კვლავ იხატება და ანიმირდება; SVGator-ის JavaScript-ექსპორტი თავის სტატიკურ მარკაპს აჩვენებს, ამიტომ ვებისთვის ექსპორტი SMIL- ან CSS-რეჟიმში გააკეთეთ. ყოველი გამოტოვება ერთხელ აისახება კონსოლში და trace-მოვლენის სახითაც:

```dart
AnimatedSvgPicture.asset(
  'assets/svgator/character.svg',
  onTrace: (event) => debugPrint('${event.category}: ${event.message}'),
)
```

## ნატიური აწყობის პრობლემების გადაჭრა {#troubleshooting}

| სიმპტომი | გამოსავალი |
|---|---|
| iOS: `Failed to lookup symbol 'jsNewRuntime'` | გამოიყენეთ quickjs_engine 0.1.6 ან უფრო ახალი ვერსია, ან Swift Package Manager |
| Linux: `'FLUTTER_PLUGIN_EXPORT' does not name a type` | გამოიყენეთ quickjs_engine 0.1.7 ან უფრო ახალი ვერსია |
| ვები: `dart:ffi` მიუწვდომელია | გამოიყენეთ full_svg_flutter 1.5.4 ან უფრო ახალი ვერსია |
| `flutter test` დესკტოპზე QuickJS-ის ბიბლიოთეკას ვერ ტვირთავს | `LIBQUICKJSC_TEST_PATH`-ში ნატიური ბიბლიოთეკის გზა მიუთითეთ |
| Google Play აპლიკაციას 16 KB ზომის გვერდების გამო უარყოფს | გამოიყენეთ quickjs_engine 0.1.3 ან უფრო ახალი ვერსია Android Gradle Plugin 8.5.1-თან ან უფრო ახალთან ერთად |

ყველა ეს პრობლემა მიმდინარე ვერსიებში გამოსწორებულია, ამიტომ, როგორც წესი, `flutter pub upgrade full_svg_flutter` საკმარისია.

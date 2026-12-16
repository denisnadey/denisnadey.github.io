---
title: "البدء مع full_svg_flutter: عرض SVG في Flutter"
nav: البدء
description: "ثبّت full_svg_flutter واعرض ملفات SVG الثابتة والمتحركة من الأصول والشبكة والسلاسل النصية والـ bytes، ثم اضبط حجمها وألوانها ووصفها لقارئات الشاشة."
---

يعرض full_svg_flutter ملفات SVG مباشرةً داخل Flutter: أيقونات ثابتة حادة الوضوح ومشاهد متحركة بالكامل، عبر الـ widget نفسه. يأخذك هذا الدليل من ملف `pubspec.yaml` فارغ إلى SVG معروض على الشاشة يتبع سمة تطبيقك ويدعم إمكانية الوصول. وقد كُتب للإصدار 1.6.1 الذي يتطلب Flutter 3.32 أو أحدث.

## التثبيت {#install}

أضف الحزمة بأمر واحد:

```bash
flutter pub add full_svg_flutter
```

أو صرّح بها بنفسك في `pubspec.yaml`:

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

تعتمد الحزمة على quickjs_engine، محرك JavaScript الذي يشغّل ملفات SVG التي تحتوي على `<script>`. وهو plugin عادي في Flutter: يجمّع `flutter run` و `flutter build` جسره الأصلي مع تطبيقك، فلا حاجة إلى تثبيت CMake أو NDK أو أي سلسلة أدوات أخرى يدوياً.

سجّل ملفات SVG التي يحملها تطبيقك بوصفها أصولاً (assets):

```yaml
flutter:
  assets:
    - assets/icons/
    - assets/animations/logo.svg
```

## أول ملف SVG {#first-svg}

استورد الحزمة واعرض ملفاً باستخدام `FSvgPicture`:

```dart
import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/animations/logo.svg',
  width: 210,
  semanticsLabel: 'Animated logo',
)
```

`FSvgPicture` هو الـ widget الذي ستستخدمه يومياً. فهو يقرأ المستند، ويبحث عن علامات الحركة، ثم يختار renderer: مسار العرض الثابت للأيقونات والرسوم التوضيحية، أو الـ runtime المتحرك عندما يجد SMIL أو حركة CSS أو script. يعمل السطر نفسه من الكود مع نوعَي الملفات، وتُتجاهَل معاملات الحركة ببساطة عندما يكون الملف ثابتاً.

```figure-routing
يبحث FSvgPicture عن علامات الحركة مرة واحدة، عند تحليل المستند. تذهب الملفات الثابتة إلى SvgPicture الذي يرسمها مرة واحدة ويخزّن النتيجة مؤقتاً، بينما تذهب الملفات المتحركة إلى AnimatedSvgPicture الذي يشغّل خطاً زمنياً.
```

## أي widget تختار؟ {#widgets}

| الحالة | الـ widget | السبب |
|---|---|---|
| لا تعرف إن كان الملف متحركاً | `FSvgPicture` | يكتشف الحركة ويختار الـ renderer |
| أيقونات وشعارات ورسوم توضيحية ثابتة | `SvgPicture` | واجهة flutter_svg نفسها، يُرسم مرة واحدة ويُخزَّن مؤقتاً |
| التشغيل أو الإيقاف المؤقت أو seek أو السرعة أو العكس أو الـ views | `AnimatedSvgPicture` | يقبل `AnimatedSvgController` |
| ترحيل كود ثابت من flutter_svg | `SvgPicture` | لا يتغير في الغالب إلا سطر import |
| تصدير JS من SVGator أو script مضمّن | `FSvgPicture` | يشغّل الـ script في محرك QuickJS المضمَّن في الحزمة |

## التحميل من أي مصدر {#sources}

يوفّر كل widget المُنشئات (constructors) الخمسة نفسها:

```dart
FSvgPicture.asset('assets/hero.svg')
FSvgPicture.network('https://example.com/hero.svg')
FSvgPicture.string(rawSvg)
FSvgPicture.memory(bytes)
FSvgPicture.file(file)
```

يمكن لملف SVG القادم من الشبكة أن يعرض عنصراً مؤقتاً (placeholder) أثناء التحميل وبديلاً عند الفشل، كما يقبل ترويسات (headers) للطلبات التي تتطلب مصادقة:

```dart
FSvgPicture.network(
  'https://example.com/hero.svg',
  headers: {'Authorization': 'Bearer $token'},
  placeholderBuilder: (context) => const CircularProgressIndicator(),
  errorBuilder: (context, error, stackTrace) => const Icon(Icons.broken_image),
)
```

`FSvgPicture.file` مخصص للمنصات الأصلية، لأن المتصفحات لا تسمح بالوصول عبر `file://`.

## الحجم والتخطيط {#layout}

يحدد الـ widget الخاص بـ SVG حجمه كما تفعل الصورة. أعطه `width` و `height`، أو ضعه في صندوق ثابت الحجم، واختر كيف يتلاءم الـ viewBox مع هذا الصندوق:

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

يعكس `matchTextDirection` الصورة أفقياً في التخطيطات من اليمين إلى اليسار. ويحدد `allowDrawingOutsideViewBox` و `clipBehavior` ما إذا كان الرسم يمكن أن يتجاوز حدود الـ viewBox.

## الألوان والسمات {#colors}

هناك ثلاث طرق لإعادة تلوين SVG، من أعمّها إلى أدقها.

يصبغ `colorFilter` كل بكسل مرسوم، وهذا يناسب الأيقونات أحادية اللون:

```dart
FSvgPicture.asset(
  'assets/icons/bell.svg',
  colorFilter: const ColorFilter.mode(Colors.red, BlendMode.srcIn),
)
```

يوفّر `SvgTheme` قيمة `currentColor`، فتتبع الملفات المرسومة بـ `fill="currentColor"` سمة تطبيقك:

```dart
FSvgPicture.asset(
  'assets/icons/check.svg',
  theme: const SvgTheme(currentColor: Colors.green),
)
```

يستبدل `ColorMapper` ألواناً محددة من المصدر ويترك بقية الرسم التوضيحي على حاله:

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

## إمكانية الوصول {#accessibility}

امنح ملفات SVG ذات المعنى قيمة `semanticsLabel`، وأخفِ الزخرفية منها عن قارئات الشاشة:

```dart
FSvgPicture.asset('assets/success.svg', semanticsLabel: 'Payment completed')
FSvgPicture.asset('assets/background-shape.svg', excludeFromSemantics: true)
```

ويقرأ المحرك أيضاً عنصرَي `<title>` و `<desc>` من المستند نفسه، ويقدّمهما لشجرة الدلالات (semantics tree) في Flutter بوصفهما label و hint.

## المنصات {#platforms}

يعمل full_svg_flutter على Android و iOS و macOS و Windows و Linux والويب، بما في ذلك `flutter build web --wasm`. كل شيء يُعرض ويتحرك على كل المنصات، مع ثلاثة استثناءات على الويب: يُتخطّى عنصر `<script>` في SVG، ولا يُفكّ ترميز خطوط WOFF و WOFF2 المضغوطة القادمة من `@font-face`، ولا يتوفر `file://`. أما على المنصات الأخرى فتعمل الـ scripts داخل QuickJS، ويشرح دليل [SVGator و JavaScript](guide:svgator-and-javascript) كيف يحدث ذلك.

## أساسيات الأداء {#performance}

- فضّل الأصول (assets) للملفات المرفقة بالتطبيق: فتحميلها متوقَّع ولا يحتاج إلى شبكة. ويحتفظ `SvgPicture` بالملفات المحمّلة في `svg.cache`، وهي ذاكرة تخزين مؤقت من نوع LRU تتسع افتراضياً لـ 100 عنصر، ويمكنك تغيير سعتها عبر `svg.cache.maximumSize = 200;`.
- تُرسم ملفات SVG الثابتة مرة واحدة وتُحفظ داخل repaint boundary، فلا يُعاد رسمها إلا عندما يتغير تخطيطها.
- امنح ملفات SVG الكبيرة حجماً ثابتاً باستخدام `SizedBox` أو `AspectRatio`.
- تستهلك سلاسل الفلاتر الطويلة ومئات العناصر المتحركة من زمن الإطار على الأجهزة الضعيفة، لذا اختبر على أبطأ جهاز تدعمه.

بعد ذلك، [حرّك ملفاتك وتحكّم في تشغيلها](guide:animation)، أو اقرأ [كيف يعمل المحرك](guide:how-it-works) من الداخل.

---
title: "الترحيل من flutter_svg إلى full_svg_flutter"
nav: الترحيل من flutter_svg
description: "انقل تطبيق Flutter من flutter_svg إلى full_svg_flutter: سطر import واحد لـ SVG الثابت، و FSvgPicture للملفات المتحركة، وما الذي يتغير في الداخل."
---

flutter_svg هو الطريقة المعتادة لعرض SVG الثابت في Flutter، وقد صُمّم full_svg_flutter بحيث لا يستغرق الانتقال منه سوى دقائق. تحتفظ مواضع الاستدعاء الثابتة بكودها، وتنتقل الملفات المتحركة إلى widget جديد واحد. يرافقك هذا الدليل خلال الانتقال، ويعرض الأمور القليلة التي تستحق التحقق منها بعده.

## لماذا الترحيل؟ {#why}

عادةً ما يبدأ الترحيل لأحد ثلاثة أسباب:

- **SVG المتحرك.** يعرض flutter_svg الإطار الأول من الملف المتحرك ويتجاهل حركات SMIL و CSS فيه، أما full_svg_flutter فيشغّلها.
- **دقة العرض.** المحرك نفسه يرسم الملفات الثابتة، فتحصل الأيقونات والرسوم التوضيحية على كل filter primitives وعددها 17، وأقنعة luminance و alpha، و `textPath`، والنصوص ثنائية الاتجاه.
- **حزمة واحدة للنوعين.** يتشارك SVG الثابت والمتحرك اعتمادية واحدة وعائلة API واحدة وذاكرة تخزين مؤقت واحدة.

## الخطوة 1: استبدل الاعتمادية {#dependency}

```yaml
# Before
dependencies:
  flutter_svg: ^2.0.0

# After
dependencies:
  full_svg_flutter: ^1.6.1
```

يمكنك إزالة flutter_svg بالكامل: فـ full_svg_flutter يصدّر `SvgPicture` خاصاً به بالـ API نفسها.

## الخطوة 2: غيّر أسطر import {#imports}

```dart
// Before
import 'package:flutter_svg/flutter_svg.dart';

// After
import 'package:full_svg_flutter/full_svg_flutter.dart';
```

بالنسبة إلى SVG الثابت، هذا هو الترحيل كله. فالاستدعاءات مثل `SvgPicture.asset` و `SvgPicture.network` و `SvgPicture.string` و `SvgPicture.memory`، ومعها `ColorMapper` و `SvgTheme` والـ loaders، تحتفظ بتواقيعها.

## الخطوة 3: انقل الملفات المتحركة إلى FSvgPicture {#animated}

يبقى `SvgPicture` ثابتاً بحكم تصميمه. وحيث يكون الملف متحركاً، استخدم `FSvgPicture` الذي يكتشف الحركة ويشغّلها:

```dart
// Static: SvgPicture keeps working
SvgPicture.asset('assets/icon.svg')

// Animated: FSvgPicture plays SMIL, CSS and scripts
FSvgPicture.asset('assets/spinner.svg')
FSvgPicture.asset('assets/hero.svg', autoPlay: true, playbackRate: 1.0)
```

إن لم تكن متأكداً من الملفات المتحركة، فاستخدم `FSvgPicture` في كل مكان: الملف الثابت لا يكلّف شيئاً إضافياً.

## الخطوة 4: أضف التحكم في التشغيل حيث يلزم {#controller}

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

تخلّص من المتحكم داخل `State.dispose`. ويسرد دليل [الحركة والتشغيل](guide:animation) واجهة API الكاملة للمتحكم.

## توافق API {#api}

| flutter_svg | full_svg_flutter | الحالة |
|---|---|---|
| `SvgPicture.asset`، `.network`، `.string`، `.memory`، `.file` | `SvgPicture` بالـ constructors نفسها | التواقيع نفسها |
| `ColorMapper`، `SvgTheme` | `ColorMapper`، `SvgTheme` | مطابق |
| `SvgAssetLoader`، `SvgNetworkLoader`، `SvgFileLoader`، `SvgStringLoader` | الـ loaders نفسها | مطابق |
| الأصناف الفرعية المخصصة من `BytesLoader` | تُمرَّر إلى `SvgPicture` كما في السابق | متوافق |
| `renderingStrategy` | مقبول | باقٍ للتوافق، بلا أي أثر |
| لا حركة | `FSvgPicture`، `AnimatedSvgPicture`، `AnimatedSvgController` | جديد |

## ما الذي يتغير في الداخل {#under-the-hood}

يجمّع flutter_svg ملفات SVG إلى أوامر رسم بصيغة vector_graphics. أما full_svg_flutter فلا يستخدم vector_graphics إطلاقاً: يحلّل `SvgPicture` المستند إلى الـ DOM الخاص بالمحرك ويرسمه مرة واحدة داخل `RepaintBoundary`. ويترتب على ذلك أثران عمليان.

أولاً، قد يختلف العرض في المواضع التي كانت نتائج flutter_svg فيها تقريبية، وأغلبها الفلاتر والأقنعة والنصوص، لذا قد تحتاج اختبارات لقطات الشاشة أو اختبارات golden إلى صور مرجعية جديدة. ثانياً، لا مقابل هنا للملفات المجمّعة مسبقاً بـ `vector_graphics_compiler`، فاحتفظ بملفات `.svg` الأصلية بوصفها أصولاً لتطبيقك.

ولا يزال `svg.cache` متاحاً لـ `SvgPicture`: ذاكرة تخزين مؤقت من نوع LRU للملفات المحمّلة، تتسع افتراضياً لـ 100 عنصر.

## أسئلة شائعة {#issues}

**يبدو ملف SVG الثابت مختلفاً بعد الترحيل.** افتح الملف نفسه في متصفح. إذا اختلف full_svg_flutter عن المتصفح، فهذا خطأ يستحق [الإبلاغ عنه مع إرفاق الملف](https://github.com/denisnadey/flutter_full_svg_support/issues).

**ملف SVG المتحرك لا يزال ساكناً.** الأرجح أنه يُعرض عبر `SvgPicture` الثابت بحكم تصميمه. استخدم `FSvgPicture` أو `AnimatedSvgPicture`.

**هل يمكن أن يجتمع flutter_svg و full_svg_flutter في تطبيق واحد؟** يمكن ذلك، لكن كليهما يصدّر `SvgPicture`، فستحتاج إلى بادئة import. والترحيل الكامل أبسط.

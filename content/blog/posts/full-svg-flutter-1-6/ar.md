---
title: "full_svg_flutter 1.6: دعم الويب و context-fill وحركات CSS داخل ‎@media"
description: "صار full_svg_flutter 1.6 يُبنى للويب ولـ Wasm، ويضيف context-fill من SVG 2، ويشغّل حركات CSS داخل ‎@media، وأصبح جاهزاً لـ Flutter 3.50."
---

طُرحت أربعة إصدارات من full_svg_flutter منذ 1.5.2، ومعها quickjs_engine 0.2.0 و woff2 0.1.1. اثنان منها يفتحان آفاقاً جديدة: فالحزمة صارت تُبنى للويب، ووصل دعم context paint من SVG 2. أما الاثنان الآخران فيضمنان أن يستمر البناء على كل المنصات، بما في ذلك Flutter 3.50. وإليك ما تغيّر.

## Flutter Web، مع Wasm ومن دونه (1.5.4)

عادت التطبيقات التي تستخدم full_svg_flutter تُبنى للويب، سواء بـ `flutter build web` أو بـ `flutter build web --wasm`. فمنذ وصول جسر JavaScript في الإصدار 1.1.0، كانت حزمة quickjs_engine، التي تحتاج إلى `dart:ffi`، تُستورد على كل المنصات، فكانت كل عمليات البناء للويب تفشل، ولم يكن pub.dev يُدرج Web بين المنصات المدعومة.

على الويب صارت عناصر `<script>` في SVG تُتخطّى. وكل ما عداها يُعرض ويتحرك كما كان: المحتوى الثابت، و SMIL، وحركات CSS، والفلاتر. ويُظهر تصدير JavaScript من SVGator ترميزه الثابت هناك، لذا صدّر بوضع SMIL أو CSS إذا كان لا بد أن تعمل الحركة على الويب.

تعمّدتُ ألا أشغّل هذه الـ scripts في محرك JavaScript الخاص بالمتصفح. فالجسر يحتاج إلى استدعاءات متزامنة ويستبدل `window` و `document`، ما يعني أنه سيضطر إلى مشاركة origin الصفحة المضيفة، وعندها يستطيع script في ملف SVG، كثيراً ما يُحمَّل من الشبكة، أن يقرأ cookies التطبيق ومساحة تخزينه والـ DOM الخاص به. أما على المنصات الأصلية فتبقى الـ scripts داخل الـ sandbox الخاص بـ QuickJS. وعند تخطّي أول script يُطبع سطر واحد في الـ console، وكل تخطٍّ يرسل trace event إلى `onTrace`.

## context-fill و context-stroke (1.6.0)

يتيح SVG 2 للـ marker أن يأخذ طلاءه من الشكل الذي يستخدمه. وصار بإمكان marker واحد لرأس سهم أن يطابق كل خط ينتهي به:

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
```

وداخل محتوى `<use>`، تأخذ الكلمتان المفتاحيتان نفساهما طلاء عنصر `<use>`. وتُحسم الألوان، بما فيها `currentColor`، على عنصر السياق، وخارج الـ markers و `<use>` تعني الكلمتان كلتاهما `none`، كما في المتصفحات. وقبل 1.6.0 كانتا تُعرضان باللون الأسود.

## حركات CSS داخل ‎@media (1.6.0)

كانت القواعد داخل كتل `@media` تُهمَل، فلم تكن تتحرك الصور الرمزية (avatars) من DiceBear ومولّدات أخرى تضع حركاتها داخل `@media (prefers-reduced-motion: no-preference)`. أما الآن فتُقيَّم أنواع الوسائط و `prefers-reduced-motion`، ويتطابق `reduce` عندما تطلب المنصة حركة أقل: Reduce Motion على iOS، و Remove animations على Android.

وأصلح الإصدار نفسه عدة تفاصيل في CSS:

- تعمل `var()` و `calc()` في قيم `animation`، فلم تعد `animation: spin calc(var(--speed, 1) * 3.8s) infinite` تُقرأ على أنها حركة مدتها صفر ثانية.
- صارت تصريحات `animation-*` القادمة من قواعد مختلفة للعنصر نفسه تتجمّع كما تتجمّع خصائص CSS الأخرى.
- صار `:has()` يفحص الأحفاد والأبناء والأشقاء بدلاً من أن يطابق كل عنصر.
- لم تعد التعليقات وقواعد at-rules من نوع statement، مثل `@import`، تبتلع القاعدة التي تليها.

## جاهز لـ Flutter 3.50 (1.6.1)

صار `package:flutter/material.dart` مُهمَلاً (deprecated) في Flutter 3.47 لصالح `package:material_ui`. ولم تكن الحزمة تحتاج يوماً إلا إلى `package:flutter/widgets.dart`، لذا صارت تستورده وحده، وستواصل العمل حين تخرج Material من إطار العمل، من دون أي اعتمادية جديدة ومن دون تغيير في إصدارات Flutter المدعومة. وانتقل المستودع نفسه إلى Flutter 3.50.3، ويعمل التطبيق التجريبي (example) على الإصدار الحالي من Flutter على كل المنصات، مع Swift Package Manager على iOS و macOS و Kotlin المدمج على Android. ويختبر CI الحزمة على Flutter 3.50.3 و 3.38.1.

## البناء على Linux (1.5.3)

كانت كل عمليات البناء على Linux تفشل بالخطأ «‎'FLUTTER_PLUGIN_EXPORT' does not name a type»، لأن ملف الترويسة (header) في الـ plugin الخاص بـ quickjs_engine كان يستخدم الماكرو من دون أن يعرّفه. ويعرّفه quickjs_engine 0.1.7 بالطريقة نفسها التي يعرّفه بها قالب الـ plugins في Flutter.

## quickjs_engine 0.2.0

صارت السلاسل النصية (strings) التي تبنيها الـ scripts بالوصل (concatenation) تصل إلى Dart. إذ يحتفظ QuickJS-NG بهذه السلاسل على هيئة ropes بوسم لم يكن جانب Dart يعرفه، لذا كانت قيمة مثل `'a' + 'b'.repeat(5000)` تعود على هيئة `null`.

وثمة تغيير واحد يكسر التوافق في الكود الذي يستدعي quickjs_engine مباشرةً: الأعداد الصحيحة تصل الآن بنوع `int`. فـ QuickJS-NG يخزّن الأعداد الناتجة عن `JSON.parse` والعمليات الحسابية بصيغة float64 حتى لو كانت صحيحة، لذا كان `JSON.parse('[1,2]')` يُرجع `[1.0, 2.0]`. وأي تحويل نوع مثل `as double` يجب أن يصبح `as num`. أما full_svg_flutter فيقرأ نتائج الـ scripts سلاسلَ نصية أو `num`، فلم يتغير عرض SVG.

## woff2 0.1.1

صارت [woff2](page:docs#woff2) مُدرجة على pub.dev بوصفها متوافقة مع Web. فقد صار فك ضغط zlib فيها خلف import شرطي، فلم يعد يجعل الحزمة، وكل حزمة تعتمد عليها، غير مدعومة على الويب. وعلى الويب، لا يزال WOFF1 غير المضغوط يُفكّ ترميزه، أما الخطوط المضغوطة فتفشل بسلاسة كما في السابق.

## الترقية

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

أو شغّل `flutter pub upgrade full_svg_flutter`. ولا تزال الحزمة تتطلب Flutter 3.32 أو أحدث.

## التوثيق على هذا الموقع

صار لـ full_svg_flutter قسم خاص به هنا، فيه أدلة وشروح معمّقة لطريقة عمل المحرك: خط المعالجة من الـ bytes إلى البكسلات، ونموذج التوقيت في SMIL، و path morphing، وخط معالجة الفلاتر، وجسر JavaScript، مع رسوم توضيحية حية بصيغة SVG. ابدأ من [النظرة العامة على full_svg_flutter](page:full-svg-flutter) أو انتقل مباشرةً إلى [كيف يعمل](guide:how-it-works).

## شكراً لكم

شكراً لـ ‎[@StillMisty](https://github.com/StillMisty) على تشخيص مشكلة البناء على Linux وإصلاحها، ولـ ‎[@DaAppLab](https://github.com/DaAppLab) على التحقق من الإصلاح، ولـ ‎[@rbozan](https://github.com/rbozan) على الإبلاغ عن مشكلة `@media` مع ملف SVG كامل، ولـ ‎[@Hedon-dev](https://github.com/Hedon-dev) على إصلاحات quickjs_engine واختباراتها.

سجل التغييرات الكامل: [pub.dev/packages/full_svg_flutter/changelog](https://pub.dev/packages/full_svg_flutter/changelog)

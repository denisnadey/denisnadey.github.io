---
title: "SVGator وملفات SVG المعتمدة على JavaScript في Flutter"
nav: SVGator و JavaScript
description: "شغّل تصديرات SVGator في Flutter بوضعيها، SMIL/CSS و JavaScript: كيف يشغّل جسر QuickJS الـ scripts في SVG، وما الذي تستطيع استخدامه، وما حدودها."
---

SVGator من أشهر أدوات SVG المتحرك، وتأتي تصديراته بنوعين. يشغّل full_svg_flutter كليهما، ما يعني أن المصمم لن يضطر إلى إعادة تصدير الحركة لمجرد أن الأداة اختارت JavaScript. يشرح هذا الدليل الوضعين، وجسر JavaScript الذي يقف خلف الثاني منهما.

## نوعان من التصدير {#exports}

**تصدير SMIL أو CSS.** الحركة هنا تصريحية وتعيش داخل ترميز SVG نفسه. وتعمل على محرك الحركة المدمج في الحزمة على كل المنصات، بما فيها الويب.

**تصدير JavaScript.** يحمل الملف عنصر `<script>` فيه مشغّل SVGator الذي يحدّث الـ DOM في كل إطار من إطارات الحركة. وتستخدم قوالب كثيرة في SVGator هذا الوضع لأنه ينتج ملفات أصغر. وعلى Android و iOS و macOS و Windows و Linux يشغّل full_svg_flutter هذا المشغّل كما هو.

وفي الحالتين، يبقى كود Flutter هو نفسه:

```dart
FSvgPicture.asset(
  'assets/svgator/character.svg',
  width: 300,
  height: 300,
)
```

## كيف يعمل جسر JavaScript {#bridge}

عندما يحتوي المستند على `<script>` مضمّن، ينشئ الـ widget بيئة runtime من QuickJS-NG عبر حزمة [quickjs_engine](page:docs#quickjs-engine). ويستخدم الإصدار 1.6.1 حزمة quickjs_engine 0.2.0 مع QuickJS-NG 0.14.0. أما المستندات الخالية من الـ scripts فلا تشغّل أي محرك ولا تدفع شيئاً مقابله.

داخل الـ runtime، يعرّف polyfill الكائنين `document` و `window` وكائنات العناصر مع `style` و `classList` و `textContent` و `getBBox()` و `getCTM()`. وكل استدعاء يحتاج إلى الوصول إلى المستند الحقيقي يعبر إلى Dart عبر معالج رسائل (message handler):

- تحدّث `setAttribute` والكتابة في الأنماط كائن `SvgDocument`، ويُعاد الرسم في الإطار التالي.
- يقود مجدول الإطارات في Flutter الدالة `requestAnimationFrame`، فتتزامن الحركة المبرمجة بالـ scripts مع vsync، وتتلقى الـ callbacks قيمة `performance.now()`.
- تقابل `setTimeout` و `setInterval` مؤقِّتات Dart، مع حصر الفواصل الزمنية بين 16 ملّي ثانية ودقيقة واحدة.
- تحسب `getTotalLength()` و `getPointAtLength()` طول القوس الفعلي من هندسة المسار، ويعتمد عليهما مشغّل SVGator في الحركة على المنحنيات.

```figure-js-bridge
يصل الـ script داخل QuickJS إلى SVG عبر الجسر: تنتقل عمليات البحث عن العناصر والكتابة في السمات إلى مستند Dart، بينما تعود في الاتجاه المعاكس callbacks الإطارات والاستعلامات الهندسية والأحداث. أما الـ painter فلا يقرأ إلا جانب Dart.
```

## ما الذي يستطيع الـ script استخدامه {#api}

| المتاح | ملاحظات |
|---|---|
| `document.getElementById` | يُعثر على العناصر عبر `id` |
| `setAttribute`، `getAttribute`، `style`، `classList`، `textContent` | تصل عمليات الكتابة إلى الـ renderer في الإطار التالي |
| `addEventListener` على عناصر SVG | `load` و `click` والأحداث المخصصة |
| `requestAnimationFrame`، `setTimeout`، `setInterval` | يقودها مجدول Flutter ومؤقِّتاته |
| `getTotalLength`، `getPointAtLength`، `getBBox`، `getCTM` | هندسة فعلية |
| `<script src="…">` | يُجلب عبر عميل HTTP في Dart ثم يُشغَّل محلياً |

ما ليس متاحاً: `fetch` و `XMLHttpRequest`، و `MutationObserver`، وواجهات API الخاصة بالتخطيط (layout)، و `window.location`، و History، و IndexedDB، و WebGL. وتُفيد `matchMedia` دائماً بعدم وجود تطابق. والعناصر التي تُنشأ عبر `createElementNS` موجودة بالنسبة إلى الـ script لكنها لا تُعرض. وفضّل `addEventListener` على سمات `onclick` المضمّنة.

## كتابة script خاص بك {#custom-scripts}

يعمل أي script يعثر على العناصر عبر الـ id ويكتب السمات، لذا يمكنك أيضاً كتابة حركات صغيرة بيدك:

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

## الأمان والويب {#security}

لا يرى الـ script ملف SVG إلا عبر الجسر: فلا يستطيع قراءة مساحة التخزين في تطبيقك ولا تفضيلاته ولا الـ widgets الأخرى. لكنه يعمل على الـ isolate الخاص بالواجهة (UI isolate) بلا حد للوقت أو الذاكرة، ويمكن لـ `<script src>` أن يرسل طلبات عبر الشبكة. لذا تعامل مع ملف SVG الذي يحتوي على scripts كما تتعامل مع الكود، ولا تعرض هذه الملفات إلا من مصادر تثق بها؛ أما ملفات SVG التي يرفعها المستخدمون فأزل منها عناصر `<script>` قبل عرضها.

على الويب تُتخطّى الـ scripts. فـ QuickJS يحتاج إلى `dart:ffi` غير المتوفر في عمليات البناء للويب، وتشغيل scripts ملفات SVG في محرك المتصفح نفسه سيمنحها origin الصفحة، بما فيه من cookies ومساحة تخزين و DOM. أما بقية محتوى الملف فتُعرض وتتحرك كالمعتاد، ويُظهر تصدير JavaScript من SVGator ترميزه الثابت فقط، لذا صدّر بوضع SMIL أو CSS إذا كان الملف موجهاً للويب. ويُبلَّغ عن كل تخطٍّ مرة واحدة في الـ console وفي صورة trace event:

```dart
AnimatedSvgPicture.asset(
  'assets/svgator/character.svg',
  onTrace: (event) => debugPrint('${event.category}: ${event.message}'),
)
```

## حل مشكلات البناء الأصلي {#troubleshooting}

| العَرَض | الحل |
|---|---|
| iOS: `Failed to lookup symbol 'jsNewRuntime'` | استخدم quickjs_engine 0.1.6 أو أحدث، أو Swift Package Manager |
| Linux: `'FLUTTER_PLUGIN_EXPORT' does not name a type` | استخدم quickjs_engine 0.1.7 أو أحدث |
| الويب: `dart:ffi` غير متوفر | استخدم full_svg_flutter 1.5.4 أو أحدث |
| لا يستطيع `flutter test` على سطح المكتب تحميل مكتبة QuickJS | وجّه `LIBQUICKJSC_TEST_PATH` إلى المكتبة الأصلية |
| يرفض Google Play التطبيق بسبب حجم الصفحة 16 KB | استخدم quickjs_engine 0.1.3 أو أحدث مع Android Gradle Plugin 8.5.1 أو أحدث |

كل هذه المشكلات مُصلحة في الإصدارات الحالية، لذا يكفي في الغالب تشغيل `flutter pub upgrade full_svg_flutter`.

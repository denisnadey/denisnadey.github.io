---
title: "SVG المتحرك في Flutter: SMIL و CSS keyframes والتحكم في التشغيل"
nav: الحركة والتشغيل
description: "شغّل ملفات SVG المتحركة بـ SMIL و CSS في Flutter عبر FSvgPicture، ثم أوقفها مؤقتاً وانتقل فيها وغيّر سرعتها واعكسها وبدّل الـ views عبر AnimatedSvgController."
---

يرسم Flutter المسارات المتجهية جيداً، لكن ملف SVG المتحرك أكثر من مجرد مسارات: فهو يحمل خطه الزمني الخاص. ويشغّل full_svg_flutter هذا الخط الزمني كما كُتب، سواء استخدم الملف عناصر SMIL أو `@keyframes` في CSS أو script. يتناول هذا الدليل تشغيل الملفات المتحركة والتحكم فيها من Dart.

## تشغيل ملف متحرك {#play}

استخدم الـ widget نفسه الذي تستخدمه للملفات الثابتة. يعثر `FSvgPicture` على الحركة ويبدؤها:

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

| المعامل | ما يفعله |
|---|---|
| `autoPlay` | يبدأ الحركة فور جاهزية الملف، وقيمته الافتراضية `true` |
| `playbackRate` | مُضاعِف السرعة: `0.5` نصف السرعة، و `2.0` ضعفها |
| `initialTime` | يبدأ الخط الزمني من موضع محدد |
| `backgroundColor` | يرسم خلفية خلف المحتوى المتحرك |

## حركة SMIL {#smil}

SMIL هو نموذج الحركة المدمج في SVG نفسه. توضع عناصر مثل `<animate>` داخل الشكل الذي تغيّره، وتصف سمات التوقيت فيها متى يحدث التغيير وكيف:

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

يطبّق full_svg_flutter العناصر `<animate>` و `<animateTransform>` و `<animateMotion>` مع `<mpath>` و `<set>` و `<animateColor>`، إلى جانب نموذج التوقيت المحيط بها: البدايات بإزاحة زمنية وبـ syncbase وبالأحداث، و `dur` و `repeatCount` و `repeatDur` وإزاحات `end` و `fill="freeze"` و `keyTimes` و `keySplines` و `keyPoints` وكل قيم `calcMode`، والحركة الإضافية (additive) والتراكمية (cumulative). ويشرح دليل [داخل محرك الحركة](guide:animation-engine) كيف يُحسب كل جزء من ذلك.

## حركة CSS {#css-animation}

تُصدّر أدوات كثيرة CSS بدلاً من SMIL. والقواعد الموجودة في عنصر `<style>` داخل المستند تعمل أيضاً:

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

المدعوم: `@keyframes` مع دالة توقيت لكل keyframe و `steps()`، وكل خصائص `animation-*` بما فيها `animation-direction` و `animation-fill-mode` و `animation-play-state`، والتحويلات ثنائية الأبعاد، والتحويلات ثلاثية الأبعاد بعد تسطيحها إلى مصفوفة ثنائية الأبعاد، و `var()` و `calc()` داخل قيم الحركة، والقواعد داخل `@media`. يحوّل المحرك ذلك كله إلى نموذج الحركة نفسه الذي يستخدمه SMIL، فتتشارك CSS و SMIL في الملف الواحد ساعة واحدة. ومنذ الإصدار 1.6.0 صار `prefers-reduced-motion` يتبع إعداد المنصة، مثل Reduce Motion على iOS أو Remove animations على Android، فتبقى الملفات التي تحترمه، كالصور الرمزية (avatars) من DiceBear، ساكنةً لمن طلبوا حركة أقل.

## التحكم في التشغيل {#playback-control}

للأزرار أو أشرطة التمرير (sliders) أو التنقل اليدوي في الحركة (scrubbing)، استخدم `AnimatedSvgPicture` مع `AnimatedSvgController`. والمتحكم من نوع `ChangeNotifier`، لذا تخلّص منه (dispose) مع الـ `State` الخاص به:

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

| الاستدعاء | الأثر |
|---|---|
| `pause()`، `resume()`، `togglePlayPause()` | يوقف الساعة ويعيد تشغيلها |
| `seek(Duration)` | ينتقل إلى موضع على الخط الزمني |
| `restart()` | ينتقل إلى الصفر ويستأنف التشغيل |
| `setPlaybackRate(double)` | يغيّر السرعة، مثلاً `0.25` للحركة البطيئة |
| `reverse()`، `forward()`، `toggleDirection()` | يغيّر اتجاه الزمن |
| `switchToView(String?)` | يعرض `<view>` من SVG، و `null` يعيد إلى الـ viewBox الجذري |

يعرض المتحكم حالته عبر `isPaused` و `playbackRate` و `isReversed` و `availableViews` و `currentTimeMs`، ويُخطر المستمعين (listeners) عند تغيّر هذه الحالة، فيستطيع زر التشغيل أن يعيد بناء نفسه:

```dart
controller.addListener(() => setState(() {}));
```

```figure-showreel
جرّب نموذج التحكم نفسه هنا. يشغّل المتصفح ملف SVG واحداً، وكل زر يحرّك ساعة مشتركة واحدة تُضبط عليها حركات SMIL و CSS، تماماً كما يقود AnimatedSvgController الـ renderer. ويعرض السطر الموجود أسفل الأزرار استدعاء Dart المقابل.
```

## الـ views في SVG {#views}

يمكن لملف SVG أن يعرّف منافذ عرض مسمّاة عبر `<view id="detail" viewBox="…">`. يسرد المتحكم هذه المنافذ ويبدّل بينها، وهذا مفيد حين يكون لرسم توضيحي واحد عدة تأطيرات:

```dart
print(controller.availableViews); // [intro, detail, outro]
controller.switchToView('detail');
controller.switchToView(null);    // back to the root viewBox
```

## تقليل الحركة {#reduced-motion}

حركات CSS الموضوعة داخل `@media (prefers-reduced-motion: no-preference)` تتبع إعداد النظام من تلقاء نفسها. أما في ملفات SMIL فتحقّق من الإعداد بنفسك وابدأ والحركة متوقفة:

```dart
FSvgPicture.asset(
  'assets/animations/hero.svg',
  autoPlay: !MediaQuery.disableAnimationsOf(context),
)
```

## التفاعل والروابط {#interaction}

يمكن لملفات SVG المتحركة أن تتفاعل مع المستخدم. يتبع hit testing الهندسة الفعلية للأشكال والحدود (strokes) والنصوص ونسخ `<use>`، ويحترم `pointer-events`؛ وتنطبق `:hover` و `:active` في CSS على العناصر التي لها `id`؛ ويمكن لـ SMIL أن يبدأ حركة عند وقوع حدث، كما في `begin="click"`. أما الروابط داخل المستند فتصل إلى كودك عبر `onLinkTap`:

```dart
AnimatedSvgPicture.asset(
  'assets/map.svg',
  onLinkTap: (link) => debugPrint('Tapped ${link.href}'),
)
```

## عندما تبدو الحركة خاطئة {#debugging}

افتح الملف نفسه في متصفح أولاً وقارن. إذا اختلفت النتيجتان، فإن [أداة الفحص FullSVG في DevTools](guide:devtools-inspector) تعرض الـ DOM الحي وقيم السمات المتحركة والخط الزمني للـ renderer المعروض على الشاشة، وتتيح لك إيقافه مؤقتاً والانتقال فيه (seek). وإذا كان الاختلاف في المحرك، [فافتح issue وأرفق به ملف SVG](https://github.com/denisnadey/flutter_full_svg_support/issues).

---
title: "quickjs_engine 0.1.6: Swift Package Manager un Android Gradle Plugin 9"
description: quickjs_engine 0.1.6 atbalsta Swift Package Manager (iOS, macOS) un Android Gradle Plugin 9, kā arī salabo iOS CocoaPods tiltu, kas neielādējās.
---

Pakotne quickjs_engine sniedz Flutter vienu modernu JavaScript dzinēju – QuickJS-NG – platformās Android, iOS, macOS, Linux un Windows. Turklāt tā izpilda SVGator eksportus un iegultos skriptus full_svg_flutter renderētājā. Šī otrā uzdevuma dēļ natīvā būvējuma kļūmes uzreiz duras acīs: ja tilts neielādējas, animētie SVG pārstāj kustēties.

Versijas no 0.1.4 līdz 0.1.6 ir pilnībā veltītas natīvajam slānim. Lūk, ko izlabo katra no tām.

## Swift Package Manager platformās iOS un macOS (0.1.6)

Flutter pārceļ iOS un macOS spraudņus no CocoaPods uz Swift Package Manager. Līdz šim laidienam pakotne quickjs_engine bija iekļauta sarakstā „The following plugins do not support Swift Package Manager”, un tās dēļ Flutter atgriezās pie CocoaPods.

Laidienā 0.1.6 ir Swift Package Manager manifesti abām platformām – iOS un macOS. Tilts ir iegults kā neliels dinamisks framework, tāpēc tā eksportētie simboli saglabājas arī pēc `flutter build ipa` un macOS arhivēšanas. Viens un tas pats manifests darbojas gan ar Flutter 3.38, kurā nav ģenerētās `FlutterFramework` pakotnes, gan ar 3.41 un jaunākām versijām.

Jaunākajos stabilajos Flutter laidienos Swift Package Manager ir ieslēgts pēc noklusējuma. Vecākos laidienos, sākot ar Flutter 3.35, ieslēdziet to katram projektam atsevišķi:

```yaml
flutter:
  config:
    enable-swift-package-manager: true
```

Ja izmantojat Flutter 3.32–3.34, ieslēdziet to nevis projektam, bet visai Flutter instalācijai:

```bash
flutter config --enable-swift-package-manager
```

Paldies [@DomingoMG](https://github.com/DomingoMG) par problēmas ziņojumu [#55](https://github.com/denisnadey/flutter_full_svg_support/issues/55).

## CocoaPods tilts, kas tiešām eksportē tiltu (0.1.6)

Ja jūsu iOS lietotne izmanto CocoaPods, šis labojums ir pats svarīgākais. CocoaPods bez jebkāda brīdinājuma ignorēja podspec failā norādīto pirmkodu no `../native/cxx`, tāpēc CocoaPods pakotnes framework neeksportēja nevienu FFI tilta funkciju. Versijās līdz 0.1.5 ieskaitot katrs `evaluate()` izsaukums iOS platformā beidzās ar kļūdu:

```text
Failed to lookup symbol 'jsNewRuntime'
```

Tagad CocoaPods pakotne šo pirmkodu kompilē. Ja jūsu Podfile pakotnes saista statiski, README failā atradīsiet īsu Podfile apiešanas risinājumu: Dart atrod tiltu, izmantojot `DynamicLibrary.process()`, tāpēc pakotnei jāpaliek dinamiskam framework.

## Android Gradle Plugin 9 (0.1.6)

Spraudnis vairs neizmanto Kotlin Gradle Plugin, jo spraudņa klase tagad ir rakstīta Java valodā. Lietotnes ar Android Gradle Plugin 9 var uzbūvēt gan ar ieslēgtu, gan ar izslēgtu iebūvēto Kotlin – būvējums vairs neapstājas ar kļūdu „The 'org.jetbrains.kotlin.android' plugin is no longer required” un nebrīdina, ka spraudnis izmanto KGP. `compileSdk` pārņem lietotnes `flutter.compileSdkVersion` vērtību, un spraudnis tiek kompilēts ar Java 17.

Paldies [@sufiyansayyed](https://github.com/sufiyansayyed) par problēmas ziņojumu [#52](https://github.com/denisnadey/flutter_full_svg_support/issues/52) un sākotnējo migrāciju [#53](https://github.com/denisnadey/flutter_full_svg_support/pull/53).

## Sīkāki labojumi versijā 0.1.6

- `QuickJsRuntime2(memoryLimit: ...)` ar pozitīvu limitu vairs neizmet kļūdu „Failed to lookup symbol 'jsSetMemoryLimit'”. Tilts tagad eksportē šo funkciju visās platformās.
- Optimizētie iOS un macOS būvējumi definē `NDEBUG` tāpat kā CMake laidiena būvējumi pārējās platformās, tāpēc QuickJS assert pārbaudes un atkļūdošanas kods tajos vairs nenonāk.

## Windows un universālie macOS būvējumi (0.1.4, 0.1.5)

- **0.1.4** salabo Windows būvējumus. Flutter manifests tagad deklarē eksportēto C API spraudņa klasi, tāpēc ģenerētie spraudņu reģistrētāji izsauc `QuickjsEnginePluginCApiRegisterWithRegistrar`, nevis trūkstošu simbolu. Paldies [@dariyooo](https://github.com/dariyooo) par problēmas ziņojumu un labojumu [#36](https://github.com/denisnadey/flutter_full_svg_support/pull/36).
- **0.1.5** padara iepriekš uzbūvēto macOS tiltu universālu – tajā ir gan `arm64`, gan `x86_64` daļa – un būvē to ar skaidri norādītu minimālo macOS versiju (deployment target). Paldies [@OrPudding](https://github.com/OrPudding) par labojumu [#40](https://github.com/denisnadey/flutter_full_svg_support/pull/40).

## CI, kas to visu sargā

Lielākā daļa šo problēmu parādās tikai tad, ja laidiena būvējumu veido no nulles ar konkrētu rīkķēdi, tāpēc tagad CI būvē tieši tā:

- Android Gradle Plugin 9 uzdevums, kas jaunākajā stabilajā Flutter versijā būvē tikko izveidotu lietotni gan ar ieslēgtu, gan ar izslēgtu iebūvēto Kotlin;
- Swift Package Manager darbplūsma, kas ar Flutter 3.38.1, 3.41.6 un 3.47.4 būvē lietotni iOS simulatoram, iOS arhīvu un macOS lietotni laidiena režīmā, pārbauda, vai tilts eksportē visas savas funkcijas un katru simbolu, ko meklē Dart puse, un palaiž macOS lietotni;
- pārbaude, kas sargā CocoaPods iOS pakotnes eksportētos simbolus, kā arī darbplūsmas, kas no nulles veido Windows un macOS laidiena būvējumus.

## Atjaunināšana

```yaml
dependencies:
  quickjs_engine: ^0.1.6
```

Ja izmantojat full_svg_flutter, atjauniniet to līdz versijai 1.5.2, kurai nepieciešama quickjs_engine ^0.1.6. Par visu pārējo, kas tur mainījies, lasiet [full_svg_flutter 1.5 laidiena piezīmēs](post:full-svg-flutter-1-5).

Pilns izmaiņu žurnāls: [pub.dev/packages/quickjs_engine/changelog](https://pub.dev/packages/quickjs_engine/changelog)

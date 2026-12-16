---
title: "Миграция с flutter_svg на full_svg_flutter"
nav: Миграция с flutter_svg
description: "Переведите Flutter-приложение с flutter_svg на full_svg_flutter: один импорт для статического SVG, FSvgPicture для анимированных файлов и что меняется внутри."
---

flutter_svg — стандартный способ показать статический SVG во Flutter, и full_svg_flutter сделан так, чтобы переезд с него занимал минуты. Статические места вызова сохраняют свой код, а анимированные файлы переходят на один новый виджет. В этом руководстве описан сам переезд и несколько вещей, которые стоит проверить после него.

## Зачем переезжать {#why}

Обычно всё начинается с одной из трёх причин:

- **Анимированный SVG.** flutter_svg рендерит первый кадр анимированного файла и игнорирует его SMIL- и CSS-анимацию. full_svg_flutter её проигрывает.
- **Точность рендеринга.** Тот же движок рисует и статические файлы, поэтому иконкам и иллюстрациям достаются все 17 примитивов фильтров, маски по яркости и по альфе, `textPath` и двунаправленный текст.
- **Один пакет на оба случая.** У статического и анимированного SVG одна зависимость, одно семейство API и один кэш.

## Шаг 1: замените зависимость {#dependency}

```yaml
# Before
dependencies:
  flutter_svg: ^2.0.0

# After
dependencies:
  full_svg_flutter: ^1.6.1
```

flutter_svg можно удалить целиком: full_svg_flutter экспортирует собственный `SvgPicture` с тем же API.

## Шаг 2: поменяйте импорты {#imports}

```dart
// Before
import 'package:flutter_svg/flutter_svg.dart';

// After
import 'package:full_svg_flutter/full_svg_flutter.dart';
```

Для статического SVG на этом миграция заканчивается. Вызовы `SvgPicture.asset`, `SvgPicture.network`, `SvgPicture.string` и `SvgPicture.memory`, а также `ColorMapper`, `SvgTheme` и загрузчики сохраняют свои сигнатуры.

## Шаг 3: переведите анимированные файлы на FSvgPicture {#animated}

`SvgPicture` намеренно остаётся статическим. Там, где файл анимирован, используйте `FSvgPicture`, который распознаёт анимацию и проигрывает её:

```dart
// Static: SvgPicture keeps working
SvgPicture.asset('assets/icon.svg')

// Animated: FSvgPicture plays SMIL, CSS and scripts
FSvgPicture.asset('assets/spinner.svg')
FSvgPicture.asset('assets/hero.svg', autoPlay: true, playbackRate: 1.0)
```

Если не уверены, какие файлы анимированы, используйте `FSvgPicture` везде: статический файл ничего лишнего не стоит.

## Шаг 4: добавьте управление воспроизведением там, где оно нужно {#controller}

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

Освобождайте контроллер в `State.dispose`. Полный API контроллера приведён в руководстве [Анимация и воспроизведение](guide:animation).

## Совместимость API {#api}

| flutter_svg | full_svg_flutter | Статус |
|---|---|---|
| `SvgPicture.asset`, `.network`, `.string`, `.memory`, `.file` | `SvgPicture` с теми же конструкторами | Те же сигнатуры |
| `ColorMapper`, `SvgTheme` | `ColorMapper`, `SvgTheme` | Без изменений |
| `SvgAssetLoader`, `SvgNetworkLoader`, `SvgFileLoader`, `SvgStringLoader` | Те же загрузчики | Без изменений |
| Собственные подклассы `BytesLoader` | Передаются в `SvgPicture`, как и раньше | Совместимо |
| `renderingStrategy` | Принимается | Оставлен для совместимости, ни на что не влияет |
| Анимации нет | `FSvgPicture`, `AnimatedSvgPicture`, `AnimatedSvgController` | Новое |

## Что меняется под капотом {#under-the-hood}

flutter_svg компилирует SVG в команды отрисовки vector_graphics. full_svg_flutter vector_graphics не использует вообще: `SvgPicture` разбирает документ в собственный DOM движка и рисует его один раз внутри `RepaintBoundary`. Из этого следуют два практических последствия.

Во-первых, рендеринг может отличаться там, где flutter_svg рисовал приблизительно (в основном это фильтры, маски и текст), поэтому скриншот-тестам и golden-тестам могут понадобиться новые эталоны. Во-вторых, у файлов, предкомпилированных через `vector_graphics_compiler`, здесь нет аналога, так что держите в ассетах исходные файлы `.svg`.

`svg.cache` для `SvgPicture` никуда не делся: это LRU-кэш загруженных файлов, по умолчанию на 100 записей.

## Частые вопросы {#issues}

**После миграции статический SVG выглядит иначе.** Откройте тот же файл в браузере. Если full_svg_flutter расходится с браузером, это баг, о котором стоит [сообщить, приложив файл](https://github.com/denisnadey/flutter_full_svg_support/issues).

**Анимированный SVG всё равно не двигается.** Скорее всего, он рендерится через `SvgPicture`, который статический по замыслу. Используйте `FSvgPicture` или `AnimatedSvgPicture`.

**Могут ли flutter_svg и full_svg_flutter жить в одном приложении?** Могут, но оба экспортируют `SvgPicture`, так что понадобится префикс импорта. Проще мигрировать полностью.

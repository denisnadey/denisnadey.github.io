---
title: "Начало работы с full_svg_flutter: рендеринг SVG во Flutter"
nav: Начало работы
description: "Установите full_svg_flutter, отрисуйте статический и анимированный SVG из ассетов, сети, строк и байтов, затем задайте размер, тему и подпись для скринридеров."
---

full_svg_flutter рендерит SVG-файлы прямо во Flutter: и чёткие статические иконки, и полноценные анимированные сцены, причём одним и тем же виджетом. Это руководство проведёт вас от пустого `pubspec.yaml` до SVG на экране, который следует теме и доступен для скринридеров. Оно написано для версии 1.6.1, которой нужен Flutter 3.32 или новее.

## Установка {#install}

Добавьте пакет одной командой:

```bash
flutter pub add full_svg_flutter
```

Или пропишите его в `pubspec.yaml` вручную:

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Пакет зависит от quickjs_engine — JavaScript-движка, на котором работают SVG-файлы с `<script>`. Это обычный Flutter-плагин: `flutter run` и `flutter build` компилируют его нативный мост вместе с приложением, так что ставить вручную CMake, NDK или другой тулчейн не нужно.

Объявите SVG-файлы, которые поставляете с приложением, как ассеты:

```yaml
flutter:
  assets:
    - assets/icons/
    - assets/animations/logo.svg
```

## Первый SVG {#first-svg}

Импортируйте пакет и отрисуйте файл через `FSvgPicture`:

```dart
import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/animations/logo.svg',
  width: 210,
  semanticsLabel: 'Animated logo',
)
```

`FSvgPicture` — виджет на каждый день. Он читает документ, ищет признаки анимации и выбирает рендерер: статический для иконок и иллюстраций или анимационный рантайм, если нашёл SMIL, CSS-анимацию или скрипт. Одна и та же строка кода работает с обоими видами файлов, а аргументы анимации для статического файла просто игнорируются.

```figure-routing
FSvgPicture ищет признаки анимации один раз, при разборе документа. Статические файлы уходят в SvgPicture, который рисует один раз и кэширует результат, а анимированные — в AnimatedSvgPicture, который запускает таймлайн.
```

## Какой виджет выбрать {#widgets}

| Ситуация | Виджет | Почему |
|---|---|---|
| Вы не знаете, анимирован ли файл | `FSvgPicture` | Сам распознаёт анимацию и выбирает рендерер |
| Статические иконки, логотипы и иллюстрации | `SvgPicture` | API flutter_svg, рисуется один раз и кэшируется |
| Запуск, пауза, перемотка, скорость, обратное воспроизведение или виды | `AnimatedSvgPicture` | Принимает `AnimatedSvgController` |
| Миграция статического кода с flutter_svg | `SvgPicture` | Обычно меняется только импорт |
| JS-экспорт SVGator или встроенный скрипт | `FSvgPicture` | Выполняет скрипт во встроенном движке QuickJS |

## Загрузка из любого источника {#sources}

У каждого виджета одни и те же пять конструкторов:

```dart
FSvgPicture.asset('assets/hero.svg')
FSvgPicture.network('https://example.com/hero.svg')
FSvgPicture.string(rawSvg)
FSvgPicture.memory(bytes)
FSvgPicture.file(file)
```

Сетевой SVG умеет показывать заглушку, пока грузится, и запасной вариант, если загрузка не удалась, а ещё принимает заголовки для запросов с авторизацией:

```dart
FSvgPicture.network(
  'https://example.com/hero.svg',
  headers: {'Authorization': 'Bearer $token'},
  placeholderBuilder: (context) => const CircularProgressIndicator(),
  errorBuilder: (context, error, stackTrace) => const Icon(Icons.broken_image),
)
```

`FSvgPicture.file` рассчитан на нативные платформы: браузеры не дают доступа к `file://`.

## Размер и компоновка {#layout}

SVG-виджет определяет свой размер так же, как изображение. Задайте ему `width` и `height` или поместите в контейнер стабильного размера и выберите, как viewBox впишется в этот контейнер:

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

`matchTextDirection` зеркально отражает картинку в интерфейсах с направлением справа налево. `allowDrawingOutsideViewBox` и `clipBehavior` определяют, может ли отрисовка выходить за пределы viewBox.

## Цвета и темы {#colors}

Перекрасить SVG можно тремя способами, от самого грубого до самого точного.

`colorFilter` тонирует каждый отрисованный пиксель, что подходит для одноцветных иконок:

```dart
FSvgPicture.asset(
  'assets/icons/bell.svg',
  colorFilter: const ColorFilter.mode(Colors.red, BlendMode.srcIn),
)
```

`SvgTheme` задаёт `currentColor`, поэтому файлы, нарисованные с `fill="currentColor"`, следуют вашей теме:

```dart
FSvgPicture.asset(
  'assets/icons/check.svg',
  theme: const SvgTheme(currentColor: Colors.green),
)
```

`ColorMapper` подменяет конкретные исходные цвета, а остальную иллюстрацию не трогает:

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

## Доступность {#accessibility}

Значимым SVG задайте `semanticsLabel`, а декоративные скройте от скринридеров:

```dart
FSvgPicture.asset('assets/success.svg', semanticsLabel: 'Payment completed')
FSvgPicture.asset('assets/background-shape.svg', excludeFromSemantics: true)
```

Кроме того, движок читает собственные `<title>` и `<desc>` документа и передаёт их в дерево семантики Flutter как label и hint.

## Платформы {#platforms}

full_svg_flutter работает на Android, iOS, macOS, Windows, Linux и в вебе, включая `flutter build web --wasm`. Всё рендерится и анимируется везде, но в вебе есть три исключения: `<script>` в SVG пропускается, сжатые шрифты WOFF и WOFF2 из `@font-face` не декодируются, а `file://` недоступен. На остальных платформах скрипты выполняются в QuickJS; как именно, рассказывает руководство [SVGator и JavaScript](guide:svgator-and-javascript).

## Основы производительности {#performance}

- Файлы, которые идут вместе с приложением, держите в ассетах: загрузка предсказуема и не требует сети. `SvgPicture` хранит загруженные файлы в `svg.cache`. Это LRU-кэш, по умолчанию на 100 записей, и его размер можно изменить через `svg.cache.maximumSize = 200;`.
- Статические SVG рисуются один раз и живут внутри RepaintBoundary, поэтому перерисовываются, только когда меняется их компоновка.
- Задавайте большим SVG стабильный размер через `SizedBox` или `AspectRatio`.
- Длинные цепочки фильтров и сотни анимированных элементов съедают время кадра на слабых устройствах, поэтому тестируйте на самом медленном устройстве, которое поддерживаете.

Дальше читайте про [анимацию и управление воспроизведением](guide:animation) или о том, [как движок устроен внутри](guide:how-it-works).

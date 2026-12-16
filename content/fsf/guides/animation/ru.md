---
title: "Анимированный SVG во Flutter: SMIL, CSS и управление воспроизведением"
nav: Анимация и воспроизведение
description: "SVG с SMIL- и CSS-анимацией во Flutter: FSvgPicture его проигрывает, а AnimatedSvgController ставит на паузу, перематывает, меняет скорость, направление и вид."
---

Flutter хорошо рисует векторные пути, но анимированный SVG — это больше, чем пути: у него есть собственный таймлайн. full_svg_flutter проигрывает этот таймлайн так, как он записан в файле, будь то элементы SMIL, CSS `@keyframes` или скрипт. В этом руководстве разберём, как проигрывать анимированные файлы и управлять ими из Dart.

## Запуск анимированного файла {#play}

Используйте тот же виджет, что и для статических файлов. `FSvgPicture` сам найдёт анимацию и запустит её:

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

| Аргумент | Что делает |
|---|---|
| `autoPlay` | Запускает анимацию, как только файл готов; по умолчанию `true` |
| `playbackRate` | Множитель скорости: `0.5` — вдвое медленнее, `2.0` — вдвое быстрее |
| `initialTime` | Начинает таймлайн с заданной позиции |
| `backgroundColor` | Рисует фон под анимированным содержимым |

## SMIL-анимация {#smil}

SMIL — модель анимации, встроенная в сам SVG. Элементы вроде `<animate>` вкладываются в фигуру, которую меняют, а их атрибуты тайминга описывают, когда и как она меняется:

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

full_svg_flutter реализует `<animate>`, `<animateTransform>`, `<animateMotion>` с `<mpath>`, `<set>` и `<animateColor>` вместе со всей моделью таймингов вокруг них: старт по смещению, по syncbase и по событию, `dur`, `repeatCount`, `repeatDur`, смещения в `end`, `fill="freeze"`, `keyTimes`, `keySplines`, `keyPoints`, все режимы `calcMode`, а также аддитивную и накопительную анимацию. Как вычисляется каждая из этих частей, объясняет разбор [Внутри движка анимации](guide:animation-engine).

## CSS-анимация {#css-animation}

Многие инструменты экспортируют CSS вместо SMIL. Правила из элемента `<style>` документа тоже работают:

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

Поддерживаются: `@keyframes` с функциями плавности для отдельных ключевых кадров и `steps()`; все свойства `animation-*`, включая `animation-direction`, `animation-fill-mode` и `animation-play-state`; 2D-трансформации, а также 3D-трансформации, сведённые к 2D-матрице; `var()` и `calc()` в значениях анимаций; правила внутри `@media`. Движок переводит всё это в ту же модель анимации, что и SMIL, поэтому CSS и SMIL в одном файле идут по одним часам. С версии 1.6.0 `prefers-reduced-motion` следует системной настройке, например уменьшению движения на iOS или отключению анимации на Android. Поэтому файлы, которые её учитывают, вроде аватаров DiceBear, остаются неподвижными у тех, кто попросил меньше движения.

## Управление воспроизведением {#playback-control}

Для кнопок, слайдеров и ручной перемотки используйте `AnimatedSvgPicture` с `AnimatedSvgController`. Контроллер — это `ChangeNotifier`, поэтому освобождайте его вместе с `State`, которому он принадлежит:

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

| Вызов | Что делает |
|---|---|
| `pause()`, `resume()`, `togglePlayPause()` | Останавливает и снова запускает часы |
| `seek(Duration)` | Переходит к позиции на таймлайне |
| `restart()` | Перематывает в ноль и продолжает воспроизведение |
| `setPlaybackRate(double)` | Меняет скорость, например `0.25` для замедленного воспроизведения |
| `reverse()`, `forward()`, `toggleDirection()` | Меняет направление времени |
| `switchToView(String?)` | Показывает SVG `<view>`; `null` возвращает к корневому viewBox |

Состояние контроллера доступно через `isPaused`, `playbackRate`, `isReversed`, `availableViews` и `currentTimeMs`. Когда оно меняется, контроллер оповещает слушателей, так что кнопка воспроизведения может перестраиваться сама:

```dart
controller.addListener(() => setState(() {}));
```

```figure-showreel
Попробуйте ту же модель контроллера прямо здесь. Браузер проигрывает один SVG-файл, а каждая кнопка двигает одни общие часы, к которым перематываются SMIL- и CSS-анимации. Точно так же AnimatedSvgController управляет рендерером. Строка под кнопками показывает соответствующий вызов на Dart.
```

## SVG-виды {#views}

SVG может объявлять именованные вьюпорты через `<view id="detail" viewBox="…">`. Контроллер перечисляет их и переключается между ними. Это удобно, когда у одной иллюстрации несколько вариантов кадрирования:

```dart
print(controller.availableViews); // [intro, detail, outro]
controller.switchToView('detail');
controller.switchToView(null);    // back to the root viewBox
```

## Уменьшение движения {#reduced-motion}

CSS-анимации, обёрнутые в `@media (prefers-reduced-motion: no-preference)`, уже следуют системной настройке. Для SMIL-файлов проверьте настройку сами и запускайте анимацию на паузе:

```dart
FSvgPicture.asset(
  'assets/animations/hero.svg',
  autoPlay: !MediaQuery.disableAnimationsOf(context),
)
```

## Интерактив и ссылки {#interaction}

Анимированные SVG умеют реагировать на пользователя. Хит-тестинг идёт по реальной геометрии фигур, обводок, текста и экземпляров `<use>` и учитывает `pointer-events`; CSS `:hover` и `:active` применяются к элементам с `id`; а SMIL может запустить анимацию по событию, как в `begin="click"`. Ссылки внутри документа приходят в ваш код через `onLinkTap`:

```dart
AnimatedSvgPicture.asset(
  'assets/map.svg',
  onLinkTap: (link) => debugPrint('Tapped ${link.href}'),
)
```

## Если анимация выглядит не так {#debugging}

Сначала откройте тот же файл в браузере и сравните. Если результаты расходятся, [инспектор FullSVG для DevTools](guide:devtools-inspector) покажет живой DOM, анимированные значения атрибутов и таймлайн рендерера, который сейчас на экране, а ещё позволит поставить его на паузу и перемотать. Если разница в движке, [заведите issue](https://github.com/denisnadey/flutter_full_svg_support/issues) и приложите к нему SVG.

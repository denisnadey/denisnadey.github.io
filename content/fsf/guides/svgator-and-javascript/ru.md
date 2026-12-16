---
title: "SVGator и SVG с JavaScript во Flutter"
nav: SVGator и JavaScript
description: "Проигрывайте экспорты SVGator во Flutter в обоих режимах, SMIL/CSS и JavaScript: как мост QuickJS выполняет скрипты SVG, что им доступно и где их ограничения."
---

SVGator — один из самых популярных инструментов для анимированного SVG, и экспортирует он в двух вариантах. full_svg_flutter проигрывает оба, так что дизайнеру не придётся переэкспортировать анимацию только потому, что инструмент выбрал JavaScript. В этом руководстве разберём оба режима и JavaScript-мост, на котором держится второй.

## Два вида экспорта {#exports}

**Экспорт в SMIL или CSS.** Анимация декларативная и живёт прямо в разметке SVG. Её проигрывает встроенный движок анимации пакета на всех платформах, включая веб.

**Экспорт в JavaScript.** В файле лежит `<script>` с плеером SVGator, который обновляет DOM на каждом кадре анимации. Этот режим используют многие шаблоны SVGator, потому что файлы получаются меньше. На Android, iOS, macOS, Windows и Linux full_svg_flutter запускает этот плеер как есть.

В обоих случаях код на Flutter один и тот же:

```dart
FSvgPicture.asset(
  'assets/svgator/character.svg',
  width: 300,
  height: 300,
)
```

## Как устроен JavaScript-мост {#bridge}

Если в документе есть встроенный `<script>`, виджет создаёт рантайм QuickJS-NG из пакета [quickjs_engine](page:docs#quickjs-engine). Версия 1.6.1 использует quickjs_engine 0.2.0 с QuickJS-NG 0.14.0. Документы без скриптов движок вообще не запускают и ничего за него не платят.

Внутри рантайма полифил определяет `document`, `window` и объекты элементов, у которых есть `style`, `classList`, `textContent`, `getBBox()` и `getCTM()`. Каждый вызов, которому нужно добраться до настоящего документа, переходит в Dart через обработчик сообщений:

- `setAttribute` и запись стилей обновляют `SvgDocument`, и на следующем кадре картинка перерисовывается.
- `requestAnimationFrame` работает от планировщика кадров Flutter, поэтому скриптовая анимация синхронизирована с vsync; колбэки получают `performance.now()`.
- `setTimeout` и `setInterval` отображаются на таймеры Dart, а интервалы ограничены диапазоном от 16 мс до одной минуты.
- `getTotalLength()` и `getPointAtLength()` вычисляют настоящую длину дуги по геометрии пути. На них опирается плеер SVGator, когда ведёт объекты по кривым.

```figure-js-bridge
Скрипт в QuickJS добирается до SVG через мост: поиск элементов и запись атрибутов уходят в документ на стороне Dart, а колбэки кадров, запросы геометрии и события идут обратно. Пейнтер читает только сторону Dart.
```

## Что доступно скрипту {#api}

| Доступно | Примечания |
|---|---|
| `document.getElementById` | Элементы ищутся по `id` |
| `setAttribute`, `getAttribute`, `style`, `classList`, `textContent` | Запись доходит до рендерера на следующем кадре |
| `addEventListener` на SVG-элементах | `load`, `click` и пользовательские события |
| `requestAnimationFrame`, `setTimeout`, `setInterval` | Работают от планировщика и таймеров Flutter |
| `getTotalLength`, `getPointAtLength`, `getBBox`, `getCTM` | Настоящая геометрия |
| `<script src="…">` | Загружается HTTP-клиентом Dart и выполняется локально |

Чего нет: `fetch` и `XMLHttpRequest`, `MutationObserver`, API раскладки, `window.location`, History, IndexedDB и WebGL. `matchMedia` всегда сообщает, что совпадения нет. Элементы, созданные через `createElementNS`, существуют для скрипта, но не рендерятся. Вместо инлайн-атрибутов `onclick` лучше использовать `addEventListener`.

## Свой скрипт {#custom-scripts}

Работает любой скрипт, который находит элементы по id и пишет атрибуты, так что небольшие анимации можно написать и вручную:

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

## Безопасность и веб {#security}

Скрипт видит SVG только через мост: он не может прочитать хранилище вашего приложения, его настройки или другие виджеты. Но выполняется он в UI-изоляте без ограничений по времени и памяти, а `<script src>` может делать сетевые запросы. Относитесь к SVG со скриптами как к коду и рендерите такие файлы только из доверенных источников, а из SVG, которые загружают пользователи, удаляйте элементы `<script>` перед рендерингом.

В вебе скрипты пропускаются. QuickJS нужен `dart:ffi`, которого в веб-сборках нет, а запуск скриптов SVG в собственном движке браузера отдал бы им origin страницы вместе с её cookie, хранилищем и DOM. Всё остальное в файле по-прежнему рендерится и анимируется. JavaScript-экспорт SVGator показывает свою статическую разметку, так что для веба экспортируйте в режиме SMIL или CSS. О каждом пропуске движок один раз сообщает в консоли и отправляет событие трассировки:

```dart
AnimatedSvgPicture.asset(
  'assets/svgator/character.svg',
  onTrace: (event) => debugPrint('${event.category}: ${event.message}'),
)
```

## Проблемы с нативной сборкой {#troubleshooting}

| Симптом | Что сделать |
|---|---|
| iOS: `Failed to lookup symbol 'jsNewRuntime'` | Используйте quickjs_engine 0.1.6 или новее либо Swift Package Manager |
| Linux: `'FLUTTER_PLUGIN_EXPORT' does not name a type` | Используйте quickjs_engine 0.1.7 или новее |
| Веб: `dart:ffi` недоступен | Используйте full_svg_flutter 1.5.4 или новее |
| `flutter test` на десктопе не может загрузить библиотеку QuickJS | Укажите путь к нативной библиотеке в `LIBQUICKJSC_TEST_PATH` |
| Google Play отклоняет сборку из-за размера страницы 16 КБ | Используйте quickjs_engine 0.1.3 или новее с Android Gradle Plugin 8.5.1 или новее |

Всё это исправлено в актуальных версиях, так что обычно достаточно `flutter pub upgrade full_svg_flutter`.

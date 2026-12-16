---
title: "SVGator e SVG com JavaScript no Flutter"
nav: SVGator e JavaScript
description: "Reproduza exportações do SVGator no Flutter nos dois modos, SMIL/CSS e JavaScript: como a ponte QuickJS roda scripts SVG, o que eles podem usar e seus limites."
---

O SVGator é uma das ferramentas mais populares para SVG animado e exporta animações em dois modos. O full_svg_flutter reproduz os dois, então um designer não precisa exportar a animação de novo só porque a ferramenta escolheu JavaScript. Este guia explica os dois modos e a ponte JavaScript por trás do segundo.

## Dois tipos de exportação {#exports}

**Exportação SMIL ou CSS.** A animação é declarativa e fica no próprio markup do SVG. Ela roda no motor de animação embutido do pacote em todas as plataformas, inclusive na web.

**Exportação JavaScript.** O arquivo traz um `<script>` com o player do SVGator, que atualiza o DOM a cada frame da animação. Muitos templates do SVGator usam esse modo porque ele gera arquivos menores. No Android, iOS, macOS, Windows e Linux, o full_svg_flutter roda esse player do jeito que ele é.

Em qualquer um dos casos, o código Flutter é o mesmo:

```dart
FSvgPicture.asset(
  'assets/svgator/character.svg',
  width: 300,
  height: 300,
)
```

## Como funciona a ponte JavaScript {#bridge}

Quando um documento contém `<script>` inline, o widget cria um runtime QuickJS-NG do pacote [quickjs_engine](page:docs#quickjs-engine). A versão 1.6.1 usa o quickjs_engine 0.2.0 com o QuickJS-NG 0.14.0. Documentos sem scripts nunca iniciam um motor e não pagam nada por isso.

Dentro do runtime, um polyfill define `document`, `window` e objetos de elemento com `style`, `classList`, `textContent`, `getBBox()` e `getCTM()`. Cada chamada que precisa chegar ao documento real atravessa para o Dart por um handler de mensagens:

- `setAttribute` e as escritas de estilo atualizam o `SvgDocument`, e o próximo frame repinta.
- `requestAnimationFrame` é comandado pelo frame scheduler do Flutter, então a animação feita por script fica sincronizada com o vsync; os callbacks recebem `performance.now()`.
- `setTimeout` e `setInterval` viram timers do Dart, com intervalos limitados entre 16 ms e um minuto.
- `getTotalLength()` e `getPointAtLength()` calculam o comprimento de arco real a partir da geometria do path. O player do SVGator depende deles para o movimento ao longo de curvas.

```figure-js-bridge
Um script no QuickJS chega ao SVG pela ponte: buscas de elementos e escritas de atributos vão para o documento Dart, enquanto callbacks de frame, consultas de geometria e eventos fazem o caminho de volta. O painter só lê o lado Dart.
```

## O que um script pode usar {#api}

| Disponível | Observações |
|---|---|
| `document.getElementById` | Os elementos são encontrados pelo `id` |
| `setAttribute`, `getAttribute`, `style`, `classList`, `textContent` | As escritas chegam ao renderizador no próximo frame |
| `addEventListener` em elementos SVG | `load`, `click` e eventos customizados |
| `requestAnimationFrame`, `setTimeout`, `setInterval` | Comandados pelo scheduler e pelos timers do Flutter |
| `getTotalLength`, `getPointAtLength`, `getBBox`, `getCTM` | Geometria real |
| `<script src="…">` | Baixado com o cliente HTTP do Dart e depois executado localmente |

O que não existe: `fetch` e `XMLHttpRequest`, `MutationObserver`, APIs de layout, `window.location`, History, IndexedDB e WebGL. `matchMedia` sempre informa que nada corresponde. Elementos criados com `createElementNS` existem para o script, mas não são renderizados. Prefira `addEventListener` a atributos `onclick` inline.

## Escrevendo o seu próprio script {#custom-scripts}

Qualquer script que encontra elementos pelo id e escreve atributos funciona, então você também pode escrever pequenas animações à mão:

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

## Segurança e a web {#security}

Um script só enxerga o SVG pela ponte: ele não consegue ler o armazenamento, as preferências nem os outros widgets do seu app. Por outro lado, ele roda no isolate de UI sem limite de tempo nem de memória, e `<script src>` pode fazer requisições de rede. Trate um SVG com script como código e renderize arquivos com script só de fontes confiáveis; em SVGs enviados por usuários, remova os elementos `<script>` antes de renderizar.

Na web, os scripts são ignorados. O QuickJS precisa de `dart:ffi`, que os builds web não têm, e rodar scripts SVG no próprio motor do navegador daria a eles a origem da página, com os cookies, o armazenamento e o DOM dela. Todo o resto do arquivo continua renderizando e animando; uma exportação JavaScript do SVGator mostra só o markup estático, então, para a web, exporte no modo SMIL ou CSS. Cada script ignorado é informado uma vez no console e também como evento de trace:

```dart
AnimatedSvgPicture.asset(
  'assets/svgator/character.svg',
  onTrace: (event) => debugPrint('${event.category}: ${event.message}'),
)
```

## Problemas em builds nativos {#troubleshooting}

| Sintoma | Solução |
|---|---|
| iOS: `Failed to lookup symbol 'jsNewRuntime'` | Use o quickjs_engine 0.1.6 ou mais recente, ou o Swift Package Manager |
| Linux: `'FLUTTER_PLUGIN_EXPORT' does not name a type` | Use o quickjs_engine 0.1.7 ou mais recente |
| Web: `dart:ffi` não está disponível | Use o full_svg_flutter 1.5.4 ou mais recente |
| `flutter test` no desktop não consegue carregar a biblioteca do QuickJS | Aponte `LIBQUICKJSC_TEST_PATH` para a biblioteca nativa |
| O Google Play recusa o app pelo tamanho de página de 16 KB | Use o quickjs_engine 0.1.3 ou mais recente com o Android Gradle Plugin 8.5.1 ou mais recente |

Tudo isso já está corrigido nas versões atuais, então `flutter pub upgrade full_svg_flutter` costuma bastar.

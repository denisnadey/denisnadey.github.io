---
title: "full_svg_flutter 1.6: suporte à web, context-fill e animações CSS em @media"
description: "O full_svg_flutter 1.6 compila para a web e Wasm, adiciona o context-fill do SVG 2, reproduz animações CSS dentro de @media e está pronto para o Flutter 3.50."
---

Desde a 1.5.2, saíram quatro releases do full_svg_flutter, junto com o quickjs_engine 0.2.0 e o woff2 0.1.1. Duas delas abrem novas frentes: o pacote agora compila para a web, e chegou a pintura de contexto do SVG 2. As outras duas garantem que ele continue compilando em todo lugar, inclusive no Flutter 3.50. Veja o que mudou.

## Flutter Web, com e sem Wasm (1.5.4)

Apps que usam o full_svg_flutter voltaram a compilar para a web, com `flutter build web` e com `flutter build web --wasm`. Desde que a ponte JavaScript chegou, na 1.1.0, o quickjs_engine, que precisa de `dart:ffi`, era importado em todas as plataformas, então todo build web falhava e o pub.dev não listava a Web entre as plataformas suportadas.

Na web, os elementos `<script>` do SVG agora são ignorados. Todo o resto renderiza e anima como antes: conteúdo estático, SMIL, animações CSS e filtros. Lá, uma exportação JavaScript do SVGator mostra só o markup estático, então exporte no modo SMIL ou CSS se a animação precisar rodar na web.

Decidi, de propósito, não rodar esses scripts no próprio motor JavaScript do navegador. A ponte precisa de chamadas síncronas e substitui `window` e `document`, então teria de compartilhar a origem da página hospedeira, e um script SVG, muitas vezes carregado da rede, poderia ler os cookies, o armazenamento e o DOM do app. Nas plataformas nativas, os scripts continuam dentro da sandbox do QuickJS. O primeiro script ignorado imprime uma linha no console, e cada script ignorado envia um evento de trace para o `onTrace`.

## context-fill e context-stroke (1.6.0)

O SVG 2 permite que um marcador herde a pintura da forma que o usa. Agora um único marcador de ponta de seta pode combinar com todas as linhas que ele termina:

```xml
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" fill="context-stroke"/>
</marker>
```

Dentro do conteúdo de um `<use>`, as mesmas palavras-chave herdam a pintura do elemento `<use>`. As cores, inclusive `currentColor`, são resolvidas no elemento de contexto, e, fora de marcadores e de `<use>`, as duas palavras-chave valem `none`, como nos navegadores. Antes da 1.6.0, elas saíam pretas.

## Animações CSS dentro de @media (1.6.0)

As regras dentro de blocos `@media` eram descartadas, então avatares do DiceBear e de outros geradores que envolvem as animações em `@media (prefers-reduced-motion: no-preference)` ficavam parados. Agora os tipos de mídia e o `prefers-reduced-motion` são avaliados, e `reduce` passa a valer quando a plataforma pede menos movimento: Reduzir Movimento no iOS, Remover animações no Android.

A mesma release corrigiu vários detalhes de CSS:

- `var()` e `calc()` funcionam em valores de `animation`, então `animation: spin calc(var(--speed, 1) * 3.8s) infinite` não é mais lido como uma animação de zero segundos.
- Declarações `animation-*` de regras diferentes para o mesmo elemento se combinam como as outras propriedades CSS.
- `:has()` verifica descendentes, filhos e irmãos em vez de selecionar todos os elementos.
- Comentários e at-rules sem bloco, como `@import`, não engolem mais a regra que vem logo depois.

## Pronto para o Flutter 3.50 (1.6.1)

O Flutter 3.47 marcou `package:flutter/material.dart` como obsoleto em favor de `package:material_ui`. O pacote nunca precisou de nada além de `package:flutter/widgets.dart`, então agora importa só isso e continua funcionando quando o Material sair do framework, sem nenhuma dependência nova e sem mudar as versões do Flutter suportadas. O próprio repositório passou para o Flutter 3.50.3, e o app de exemplo roda no Flutter atual em todas as plataformas, com Swift Package Manager no iOS e no macOS e Kotlin integrado no Android. O CI testa o pacote no Flutter 3.50.3 e no 3.38.1.

## Builds no Linux (1.5.3)

Todo build no Linux falhava com “'FLUTTER_PLUGIN_EXPORT' does not name a type”, porque o header do plugin quickjs_engine usava a macro sem defini-la. O quickjs_engine 0.1.7 define a macro do mesmo jeito que o template de plugin do Flutter.

## quickjs_engine 0.2.0

Strings que os scripts montam por concatenação agora chegam ao Dart. O QuickJS-NG guarda essas strings como ropes, com uma tag que o lado Dart não conhecia, então um valor como `'a' + 'b'.repeat(5000)` voltava como `null`.

Há uma mudança incompatível para código que chama o quickjs_engine diretamente: números inteiros agora chegam como `int`. O QuickJS-NG guarda números vindos de `JSON.parse` e de operações aritméticas como float64 mesmo quando são inteiros, então `JSON.parse('[1,2]')` retornava `[1.0, 2.0]`. Um cast como `as double` precisa virar `as num`. O full_svg_flutter lê os resultados dos scripts como strings ou `num`, então a renderização de SVG não muda.

## woff2 0.1.1

O [woff2](page:docs#woff2) agora aparece como compatível com a Web no pub.dev. A decodificação zlib dele fica atrás de um import condicional, então ela deixou de marcar o pacote, e todos os pacotes que dependem dele, como incompatíveis com a web. Na web, o WOFF1 sem compressão continua sendo decodificado, e as fontes comprimidas falham de forma controlada, como antes.

## Como atualizar

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

Ou rode `flutter pub upgrade full_svg_flutter`. O pacote continua exigindo Flutter 3.32 ou superior.

## Documentação neste site

O full_svg_flutter agora tem uma seção própria aqui, com guias e análises aprofundadas de como o motor funciona: o pipeline dos bytes aos pixels, o modelo de timing do SMIL, o path morphing, o pipeline de filtros e a ponte JavaScript, com ilustrações em SVG ao vivo. Comece pela [visão geral do full_svg_flutter](page:full-svg-flutter) ou vá direto para [como ele funciona](guide:how-it-works).

## Obrigado

Obrigado a [@StillMisty](https://github.com/StillMisty) por diagnosticar e corrigir o build no Linux e a [@DaAppLab](https://github.com/DaAppLab) por confirmar a correção, a [@rbozan](https://github.com/rbozan) por relatar o problema do `@media` com um SVG completo e a [@Hedon-dev](https://github.com/Hedon-dev) pelas correções e pelos testes no quickjs_engine.

Changelog completo: [pub.dev/packages/full_svg_flutter/changelog](https://pub.dev/packages/full_svg_flutter/changelog)

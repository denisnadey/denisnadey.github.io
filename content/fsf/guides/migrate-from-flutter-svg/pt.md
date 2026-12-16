---
title: "Como migrar do flutter_svg para o full_svg_flutter"
nav: Migrar do flutter_svg
description: "Leve um app Flutter do flutter_svg para o full_svg_flutter: um import para SVG estático, FSvgPicture para arquivos animados e o que muda por baixo dos panos."
---

O flutter_svg é o jeito padrão de mostrar SVG estático no Flutter, e o full_svg_flutter foi pensado para que sair dele leve minutos. O código que usa SVG estático continua como está; os arquivos animados passam para um único widget novo. Este guia mostra a migração passo a passo e as poucas coisas que vale conferir depois.

## Por que migrar {#why}

Normalmente, a migração começa por um destes três motivos:

- **SVG animado.** O flutter_svg renderiza o primeiro frame de um arquivo animado e ignora as animações SMIL e CSS dele. O full_svg_flutter reproduz a animação.
- **Fidelidade de renderização.** O mesmo motor desenha os arquivos estáticos, então ícones e ilustrações ganham todas as 17 primitivas de filtro, máscaras de luminância e alfa, `textPath` e texto bidirecional.
- **Um pacote para os dois casos.** SVG estático e animado compartilham uma dependência, uma família de APIs e um cache.

## Passo 1: troque a dependência {#dependency}

```yaml
# Before
dependencies:
  flutter_svg: ^2.0.0

# After
dependencies:
  full_svg_flutter: ^1.6.1
```

Você pode remover o flutter_svg por completo: o full_svg_flutter exporta o próprio `SvgPicture`, com a mesma API.

## Passo 2: mude os imports {#imports}

```dart
// Before
import 'package:flutter_svg/flutter_svg.dart';

// After
import 'package:full_svg_flutter/full_svg_flutter.dart';
```

Para SVG estático, a migração é só isso. Chamadas como `SvgPicture.asset`, `SvgPicture.network`, `SvgPicture.string` e `SvgPicture.memory`, assim como `ColorMapper`, `SvgTheme` e os loaders, mantêm as mesmas assinaturas.

## Passo 3: passe os arquivos animados para o FSvgPicture {#animated}

O `SvgPicture` continua estático por design. Onde o arquivo for animado, use o `FSvgPicture`, que detecta a animação e a reproduz:

```dart
// Static: SvgPicture keeps working
SvgPicture.asset('assets/icon.svg')

// Animated: FSvgPicture plays SMIL, CSS and scripts
FSvgPicture.asset('assets/spinner.svg')
FSvgPicture.asset('assets/hero.svg', autoPlay: true, playbackRate: 1.0)
```

Se você não tem certeza de quais arquivos são animados, use o `FSvgPicture` em todo lugar: um arquivo estático não custa nada a mais.

## Passo 4: adicione controle de reprodução onde precisar {#controller}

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

Faça o dispose do controller em `State.dispose`. O guia [Animação e reprodução](guide:animation) lista a API completa do controller.

## Compatibilidade da API {#api}

| flutter_svg | full_svg_flutter | Situação |
|---|---|---|
| `SvgPicture.asset`, `.network`, `.string`, `.memory`, `.file` | `SvgPicture` com os mesmos construtores | Mesmas assinaturas |
| `ColorMapper`, `SvgTheme` | `ColorMapper`, `SvgTheme` | Iguais |
| `SvgAssetLoader`, `SvgNetworkLoader`, `SvgFileLoader`, `SvgStringLoader` | Os mesmos loaders | Iguais |
| Subclasses próprias de `BytesLoader` | Passadas ao `SvgPicture` como antes | Compatíveis |
| `renderingStrategy` | Aceito | Mantido por compatibilidade, sem efeito |
| Sem animação | `FSvgPicture`, `AnimatedSvgPicture`, `AnimatedSvgController` | Novos |

## O que muda por baixo dos panos {#under-the-hood}

O flutter_svg compila o SVG em comandos de desenho do vector_graphics. O full_svg_flutter não usa o vector_graphics em momento algum: o `SvgPicture` faz o parsing do documento para o DOM próprio do motor e o pinta uma única vez dentro de um `RepaintBoundary`. Isso tem dois efeitos práticos.

Primeiro, a renderização pode mudar onde o flutter_svg era aproximado, principalmente em filtros, máscaras e texto, então testes de screenshot ou golden tests podem precisar de novas imagens de referência. Segundo, arquivos pré-compilados com o `vector_graphics_compiler` não têm equivalente aqui; mantenha os arquivos `.svg` originais como assets.

O `svg.cache` continua lá para o `SvgPicture`: um cache LRU de arquivos carregados, com 100 entradas por padrão.

## Dúvidas comuns {#issues}

**Meu SVG estático ficou diferente depois da migração.** Abra o mesmo arquivo em um navegador. Se o full_svg_flutter divergir do navegador, é um bug que vale [reportar com o arquivo anexado](https://github.com/denisnadey/flutter_full_svg_support/issues).

**Meu SVG animado continua parado.** Provavelmente ele está sendo renderizado com o `SvgPicture`, que é estático por design. Use o `FSvgPicture` ou o `AnimatedSvgPicture`.

**O flutter_svg e o full_svg_flutter podem conviver no mesmo app?** Podem, mas os dois exportam `SvgPicture`, então você precisaria de um prefixo no import. Migrar por completo é mais simples.

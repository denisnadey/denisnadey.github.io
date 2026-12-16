---
title: "Primeiros passos com o full_svg_flutter: renderize SVG no Flutter"
nav: Primeiros passos
description: "Instale o full_svg_flutter, renderize SVG estático e animado de assets, rede, strings e bytes e ajuste tamanho, tema e rótulo para leitores de tela."
---

O full_svg_flutter renderiza arquivos SVG direto dentro do Flutter: ícones estáticos nítidos e cenas totalmente animadas, com o mesmo widget. Este guia leva você de um `pubspec.yaml` vazio até um SVG na tela, acessível e integrado ao tema. Ele foi escrito para a versão 1.6.1, que exige Flutter 3.32 ou superior.

## Instalação {#install}

Adicione o pacote com um único comando:

```bash
flutter pub add full_svg_flutter
```

Ou declare-o você mesmo no `pubspec.yaml`:

```yaml
dependencies:
  full_svg_flutter: ^1.6.1
```

O pacote depende do quickjs_engine, o motor JavaScript que executa arquivos SVG com `<script>`. Ele é um plugin Flutter comum: `flutter run` e `flutter build` compilam a ponte nativa dele junto com o seu app, então não há CMake, NDK nem outra toolchain para instalar manualmente.

Registre como assets os arquivos SVG que vão junto com o app:

```yaml
flutter:
  assets:
    - assets/icons/
    - assets/animations/logo.svg
```

## Seu primeiro SVG {#first-svg}

Importe o pacote e renderize um arquivo com o `FSvgPicture`:

```dart
import 'package:full_svg_flutter/full_svg_flutter.dart';

FSvgPicture.asset(
  'assets/animations/logo.svg',
  width: 210,
  semanticsLabel: 'Animated logo',
)
```

O `FSvgPicture` é o widget do dia a dia. Ele lê o documento, procura marcadores de animação e escolhe um renderizador: o caminho estático para ícones e ilustrações, o runtime animado quando encontra SMIL, animação CSS ou um script. A mesma linha de código serve para os dois tipos de arquivo, e os argumentos de animação são simplesmente ignorados quando o arquivo é estático.

```figure-routing
O FSvgPicture procura marcadores de animação uma única vez, durante o parsing do documento. Arquivos estáticos vão para o SvgPicture, que pinta uma vez e guarda o resultado em cache; arquivos animados vão para o AnimatedSvgPicture, que roda uma linha do tempo.
```

## Qual widget usar {#widgets}

| Situação | Widget | Por quê |
|---|---|---|
| Você não sabe se o arquivo é animado | `FSvgPicture` | Detecta a animação e escolhe o renderizador |
| Ícones, logos e ilustrações estáticos | `SvgPicture` | A API do flutter_svg; pinta uma vez e guarda em cache |
| Reprodução, pausa, seek, velocidade, inversão ou views | `AnimatedSvgPicture` | Aceita um `AnimatedSvgController` |
| Migração de código estático do flutter_svg | `SvgPicture` | Normalmente só o import muda |
| Uma exportação JS do SVGator ou um script inline | `FSvgPicture` | Executa o script no motor QuickJS embarcado |

## Carregue de qualquer lugar {#sources}

Todos os widgets oferecem os mesmos cinco construtores:

```dart
FSvgPicture.asset('assets/hero.svg')
FSvgPicture.network('https://example.com/hero.svg')
FSvgPicture.string(rawSvg)
FSvgPicture.memory(bytes)
FSvgPicture.file(file)
```

Um SVG vindo da rede pode mostrar um placeholder enquanto carrega e um fallback quando falha, e aceita headers para requisições autenticadas:

```dart
FSvgPicture.network(
  'https://example.com/hero.svg',
  headers: {'Authorization': 'Bearer $token'},
  placeholderBuilder: (context) => const CircularProgressIndicator(),
  errorBuilder: (context, error, stackTrace) => const Icon(Icons.broken_image),
)
```

O `FSvgPicture.file` é voltado para plataformas nativas, porque os navegadores não permitem acesso via `file://`.

## Tamanho e layout {#layout}

Um widget SVG se dimensiona como uma imagem. Defina `width` e `height`, ou coloque-o em uma caixa de tamanho estável, e escolha como o viewBox se encaixa nessa caixa:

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

`matchTextDirection` espelha a imagem em layouts da direita para a esquerda. `allowDrawingOutsideViewBox` e `clipBehavior` decidem se a pintura pode vazar para fora do viewBox.

## Cores e temas {#colors}

Há três formas de mudar as cores de um SVG, da mais bruta à mais precisa.

`colorFilter` tinge todo pixel pintado, o que funciona bem para ícones de uma cor só:

```dart
FSvgPicture.asset(
  'assets/icons/bell.svg',
  colorFilter: const ColorFilter.mode(Colors.red, BlendMode.srcIn),
)
```

`SvgTheme` fornece o `currentColor`, então arquivos desenhados com `fill="currentColor"` acompanham o seu tema:

```dart
FSvgPicture.asset(
  'assets/icons/check.svg',
  theme: const SvgTheme(currentColor: Colors.green),
)
```

`ColorMapper` troca cores específicas do arquivo de origem e deixa o resto da ilustração intacto:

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

## Acessibilidade {#accessibility}

Dê um `semanticsLabel` aos SVGs que transmitem informação e esconda os decorativos dos leitores de tela:

```dart
FSvgPicture.asset('assets/success.svg', semanticsLabel: 'Payment completed')
FSvgPicture.asset('assets/background-shape.svg', excludeFromSemantics: true)
```

O motor também lê o `<title>` e o `<desc>` do próprio documento e os expõe na árvore de semântica do Flutter como rótulo e dica.

## Plataformas {#platforms}

O full_svg_flutter roda no Android, iOS, macOS, Windows, Linux e na web, inclusive com `flutter build web --wasm`. Tudo renderiza e anima em todas as plataformas, com três exceções na web: o `<script>` do SVG é ignorado, fontes WOFF e WOFF2 comprimidas declaradas em `@font-face` não são decodificadas e `file://` não está disponível. Nas outras plataformas, os scripts rodam no QuickJS; o guia [SVGator e JavaScript](guide:svgator-and-javascript) explica como.

## O básico de performance {#performance}

- Prefira assets para arquivos que vão junto com o app: o carregamento é previsível e não depende de rede. O `SvgPicture` mantém os arquivos carregados no `svg.cache`, um cache LRU com 100 entradas por padrão, que você pode redimensionar com `svg.cache.maximumSize = 200;`.
- SVGs estáticos são pintados uma vez e mantidos em um repaint boundary, então só são repintados quando o layout deles muda.
- Dê a SVGs grandes um tamanho estável com `SizedBox` ou `AspectRatio`.
- Cadeias longas de filtros e centenas de elementos animados custam tempo de frame em aparelhos mais modestos, então teste no aparelho mais lento que você suporta.

Em seguida, [anime e controle a reprodução](guide:animation) ou leia [como o motor funciona](guide:how-it-works) por dentro.

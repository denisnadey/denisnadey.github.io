---
title: "full_svg_flutter a confronto con flutter_svg, Lottie, Rive e WebView"
nav: Confronto tra approcci
description: "Come scegliere tra full_svg_flutter, flutter_svg, Lottie, Rive e una WebView per grafica vettoriale e animazioni in Flutter, con i trade-off di ognuno."
---

Flutter offre diverse buone risposte alla domanda «come mostro questa animazione vettoriale?», e ognuna eccelle in cose diverse. Questa pagina le mette a confronto con onestà, così puoi scegliere quella adatta all'asset che hai, non la prima di cui hai sentito parlare.

## La risposta breve {#short-answer}

| Cosa hai | Cosa usare |
|---|---|
| Icone e illustrazioni SVG statiche | flutter_svg, oppure `SvgPicture` di full_svg_flutter per filtri, maschere e testo più completi |
| File SVG animati con SMIL, CSS o uno script | full_svg_flutter |
| Export SVGator | full_svg_flutter, in entrambe le modalità di export |
| Animazioni create in After Effects | Lottie |
| Personaggi interattivi con state machine, creati in Rive | Rive |
| Contenuti HTML, o SVG che richiedono il DOM completo del browser | Una WebView |

## flutter_svg {#flutter-svg}

Il package SVG più diffuso dell'ecosistema, e un'ottima scelta per la grafica statica. Compila l'SVG in comandi di disegno vector_graphics e può precompilare gli asset in fase di build. Non riproduce animazioni SMIL o CSS, e il suo supporto per filtri e testo è parziale: va bene per le icone, ma è limitante per le illustrazioni.

## Lottie {#lottie}

Lottie riproduce il JSON Bodymovin esportato da After Effects, quindi è la scelta naturale quando i motion designer lavorano in After Effects. Non è un formato SVG: usare un SVG esistente significa convertirlo, e il file convertito diventa una seconda fonte di verità da tenere allineata all'originale.

## Rive {#rive}

Rive ha un proprio editor, un proprio formato di file e un proprio runtime, con state machine e un'interattività che SVG non cerca di offrire. Dà il meglio quando un'animazione viene progettata per Rive fin dall'inizio. Come per Lottie, un SVG esistente va convertito, non riprodotto.

## WebView {#webview}

Una WebView renderizza l'SVG con un vero motore da browser, quindi la fedeltà è perfetta. Il costo è tutto ciò che sta intorno: una platform view, memoria in più, un avvio più lento, una composizione limitata con i widget Flutter, nessun controllo della riproduzione lato Flutter e un sistema di rendering separato da testare e mettere in sicurezza. È lo strumento giusto per l'HTML, e uno strumento pesante per un loader.

## GIF, WebP e video {#raster}

Rasterizzare un'animazione funziona sempre, ma il risultato non scala con la densità dello schermo, di solito pesa molto più dell'SVG, non si adatta al tema e, a parte il video, non permette né seek né rallentamenti.

## full_svg_flutter {#full-svg-flutter}

full_svg_flutter è pensato per il caso in cui l'asset è già un SVG e deve restare tale. Riproduce SMIL, keyframe CSS, path morphing, motion path, filtri, maschere, rich text e il player JavaScript di SVGator dentro il canvas di Flutter, con un controller per play, pausa, seek, velocità e direzione, e mantiene l'API di flutter_svg per i file statici.

Non è un browser. Gli script vedono un bridge verso il DOM SVG e non una piattaforma web completa, il contenuto di `<foreignObject>` non viene renderizzato, i calcoli dei filtri avvengono in sRGB e non in linearRGB, e sul web gli script non girano. [Dentro il motore](guide:how-it-works) mostra da dove nascono questi limiti.

## Possono convivere? {#together}

Sì. Un'app tipica potrebbe usare Rive per una mascotte interattiva, Lottie per le animazioni che nascono in After Effects e full_svg_flutter per tutto ciò che arriva come SVG, icone statiche comprese. L'unica sovrapposizione da evitare è importare flutter_svg e full_svg_flutter nello stesso file, perché entrambi esportano `SvgPicture`.

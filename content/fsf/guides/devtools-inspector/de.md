---
title: "FullSVG-Inspector: animiertes SVG in Flutter DevTools debuggen"
nav: DevTools-Inspector
description: "Laufende SVG-Renderer mit der FullSVG-Erweiterung in Flutter DevTools untersuchen: DOM-Baum, animierte Attributwerte, Wiedergabe, Hervorhebung und Statistiken."
---

Wenn ein animiertes SVG im Browser richtig aussieht, in Ihrer App aber falsch, müssen Sie sehen, was der Renderer tatsächlich gemacht hat. Seit Version 1.5.0 bringt full_svg_flutter mit FullSVG eine offizielle Erweiterung für Flutter DevTools mit. Sie verbindet sich mit einer laufenden Debug-App und untersucht die echten Renderer auf dem Bildschirm: dasselbe Dokument, dieselbe Timeline und denselben Painter, die Ihre Frames zeichnen.

```figure-devtools
Schema des FullSVG-Inspectors: links die laufenden Renderer, in der Mitte das bei Bedarf geladene DOM, rechts die rohen und animierten Attribute des ausgewählten Knotens und unten die Playback-Steuerung.
```

## Inspector öffnen {#open}

1. Starten Sie Ihre App im Debug-Modus.
2. Öffnen Sie Flutter DevTools in Ihrer IDE oder über die Ausgabe von `flutter run`.
3. Aktivieren Sie die DevTools-Erweiterungen, wenn Sie dazu aufgefordert werden.
4. Wählen Sie die Erweiterung full_svg_flutter aus; ihr Panel trägt den Titel FullSVG.

Konfigurieren müssen Sie nichts. Es muss mindestens ein `FSvgPicture`, `SvgPicture` oder `AnimatedSvgPicture` gemountet sein, damit das Paket seine Service Extensions registriert. Nach einem Hot Restart verbindet sich der Inspector neu.

## Instanzen {#instances}

Der linke Bereich führt jeden laufenden Renderer einzeln auf, auch wenn dasselbe Asset zweimal gemountet ist, jeweils mit Quelle, Animationszustand und Anzahl der DOM-Knoten. Instanz-IDs wie `svg-1` leben so lange wie der Renderer und stammen nie aus `hashCode`. Die Registry hält schwache Referenzen und meldet Renderer außerdem ab, sobald sie freigegeben werden. DevTools hält also nie eine geschlossene Route am Leben.

## Das DOM {#dom}

Der mittlere Bereich zeigt das Live-DOM des SVG. Kindknoten werden erst geladen, wenn Sie eine Zeile aufklappen, damit auch ein großes Dokument flüssig bedienbar bleibt. Wählen Sie einen Knoten aus, sehen Sie Tag, id, Klassen, rohe und aufgelöste Attributwerte, welche Attribute gerade animiert werden und welche SMIL- und CSS-Animationen auf ihn wirken. Lange Werte wie Pfaddaten bleiben markierbar.

## Wiedergabe {#playback}

Bei einem animierten Renderer steuert die Toolbar dessen eigene Uhr: Abspielen, Pausieren, Neustarten, Springen zu einem beliebigen Zeitpunkt und Geschwindigkeiten von 0,25× bis 2×. Der Inspector legt keine zweite Timeline an. Wurde das Bild mit `autoPlay: false` gemountet, startet sein Ticker erst, wenn Sie in DevTools auf Abspielen klicken.

## Hervorhebung {#highlight}

Ein ausgewählter Knoten wird in der laufenden App umrandet, anhand seiner echten Render-Geometrie und ohne seine Attribute anzufassen. Die Umrandung entsteht in einem Debug-Zeichendurchgang und kann deshalb auf einem Screenshot landen, den Sie aufnehmen, während sie aktiv ist.

## Statistiken {#stats}

Der Statistikbereich zeigt Werte, die exakt und günstig auszulesen sind: DOM-Knoten, Animationen, aktive Animationen, Filterprimitive, Masken, Verläufe, Clip-Pfade, ob das Dokument JavaScript enthält, die aktuelle Zeit und die Dauer. Parse- oder Paint-Zeiten zeigt er bewusst nicht an, weil der Renderer sie nicht misst.

## Grenzen und Release-Builds {#limits}

- Service Extensions setzen voraus, dass das Haupt-Isolate läuft und nicht an einem Breakpoint angehalten ist.
- Der Inspector zeigt an, ob ein Dokument JavaScript enthält, wertet über DevTools aber nie Code aus.
- Berechnetes CSS mit der Herkunft der Werte in der Kaskade, die Auswahl einzelner `<use>`-Instanzen und Frame-Timings sind noch nicht verfügbar.
- Die Registrierung steht in einem `assert`, deshalb wird sie in Release- und Profile-Builds wegkompiliert: Diese Builds registrieren keine Renderer und sammeln keine Inspector-Daten.

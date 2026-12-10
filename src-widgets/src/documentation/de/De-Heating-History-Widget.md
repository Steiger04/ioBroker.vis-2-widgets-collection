# Verlauf

<img src="../img/collection-heating-history.png" alt="Verlauf" height="150">

## Beschreibung

Der Verlauf zeigt, wie sich eine Heizzone verhalten hat: die Ist-Temperatur als Linie, den Sollwert als gestrichelte Stufe und die Ventilöffnung als Balken, heute oder über 7 Tage. Die Werte kommen aus der Aufzeichnung eines History-Adapters von ioBroker.

Gebunden wird eine Heizzone über die Ist-Temperatur mit Vorfüllen. Das Widget liest nur; es schreibt weder in die Datenpunkte noch in die Aufzeichnung.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer**, wie alle Heizungs-Widgets.
- **Aufzeichnung:** Ist, Soll und Ventile brauchen eine Aufzeichnung in einem History-Adapter, siehe [Aufzeichnung einschalten](#aufzeichnung-einschalten).
- **Palette:** Gruppe „Widget-Sammlung · Heizung“, technischer Name des Sets `vis-2-widgets-collection-heating`.
- **Überblick:** Alle Heizungs-Widgets, die unterstützte Gerätetechnik und ein Schnellstart stehen auf [Heizungs-Widgets](De-Heating-Overview.md).
- **Startgröße:** 696 × 384 px (kleinste Fläche der Start-Anordnung mit ungekürztem Kartenkopf in jeder Oberflächensprache plus Standard-Rahmen, Standard-Inhaltsabstand und Reserve für den größten [Eckeneinzug](De-Theme-Studio.md#eckeneinzug)), unabhängig von der Breite der View. Damit startet das Widget in Voll (siehe [Größenstufen](#größenstufen)). Im Raster-Layout belegt es die ganze Breite seiner Sektion.
- **Ohne gebundene Ist-Temperatur** zeigt das Widget den Hinweis „Ist binden“.

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in zwei Gruppen: der Bindung (Datenpunkte, Bezeichnung, Unterzeile, Ventile) und der Gruppe „Verlauf“ mit den Widget-Werten (`ansicht`, `inhaltsabstand`).

## Binden und Vorfüllen

| Feld                   | Bedeutung                            | Werttyp | Wertezuordnung |
| ---------------------- | ------------------------------------ | ------- | -------------- |
| `ist`                  | Ist-Temperatur (Haupt-Bedeutung)     | Zahl    | –              |
| `soll`                 | Sollwert                             | Zahl    | –              |
| `ventil1`, `ventil2` … | Ventilöffnung, als Mittel gezeichnet | Zahl    | –              |

Wählst du im Editor die Ist-Temperatur, füllt das Widget Sollwert, Bezeichnung und Unterzeile aus dem Gerät vor, nach den Regeln des Raumthermostats (nur leere Felder, nur beim Pick im Editor), siehe [Binden und Vorfüllen](De-Heating-Thermostat-Widget.md#binden-und-vorfüllen). Die Ventile stehen als Liste darunter wie beim Raumthermostat (siehe [Ventile](De-Heating-Thermostat-Widget.md#ventile)), gespeichert als `ventil1`, `ventil2` … samt Objekt und `ventilAnzahl`. Anders als dort bietet die Liste keinen Ventilzustand an: Der Verlauf zeichnet nur die Ventilöffnung.

## Aufzeichnung einschalten

Der Verlauf liest nur, was ein History-Adapter (z. B. History, SQL oder InfluxDB) zu einem Datenpunkt aufgezeichnet hat:

- **Einschalten:** In der Objektansicht von ioBroker beim Datenpunkt über das Zahnrad die Aufzeichnung einer History-Instanz aktivieren. Das speichert sie in `common.custom` des Objekts.
- **Welche Instanz:** die erste in `common.custom` eingetragene. Das Widget liest sie bei jedem Abruf aus dem aktuellen Objekt, nicht aus dem beim Pick gespeicherten; eine später eingeschaltete Aufzeichnung wirkt also ohne neuen Pick.
- **Ohne Aufzeichnung** fragt das Widget den Datenpunkt gar nicht ab: Ohne Aufzeichnung für Ist steht statt des Diagramms „Aufzeichnung für Ist einschalten“; ein Soll oder Ventil ohne Aufzeichnung fehlt im Diagramm, und die Legende sagt „Soll: keine Aufzeichnung“.
- **Bindung zuerst:** Du kannst Datenpunkte binden, bevor ihre Aufzeichnung läuft; sie erscheinen, sobald Werte da sind.

## Widget-Werte

- **Ansicht** `ansicht`: `voll` (Standard) erlaubt alle Größenstufen, `einfach` begrenzt auf Einfach, siehe [Ansicht](#ansicht).
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): in Voll und Einfach ganz, in der Kachel halb, im Mini-Dialog ganz, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#widget-werte).

Achsen, Farben und Verdichtung haben keine Felder.

## Anzeige

### Kartenkopf

- **Name:** die Bezeichnung, ohne sie der Typname „Verlauf“.
- **Zweite Zeile:** die Unterzeile und, sobald Ist gemeldet ist, „Ist jetzt 21,3 °C“.
- **Segment** „Heute“ / „7 Tage“ daneben: Es startet bei Heute und wird nie gespeichert.

### Abruf

- **Zeitraum:** Heute liest von Mitternacht (Ortszeit) bis jetzt, die Achse reicht bis zur nächsten Mitternacht. 7 Tage liest sechs volle Tage plus heute.
- **Verdichtung:** Ist und Ventile als Mittel je Schritt, bei Heute 5 min, bei 7 Tagen 1 h. Das Widget holt dafür die Rohwerte (höchstens 20 000 je Reihe) und mittelt selbst; ein Platzhalter, den ein Gerät noch nicht gemeldet hat (Qualität 0x20), zählt nicht. Mehrere Ventile werden je Schritt gemittelt.
- **Sollwert:** als Stufenkurve aus seinen Änderungen; der letzte Wert vor dem Zeitraum beginnt die erste Stufe am Anfang.
- **Neu abgerufen** wird beim Wechsel des Zeitraums, um Mitternacht und alle 10 min, solange die Seite sichtbar ist; wird sie wieder sichtbar, sofort, wenn der letzte Abruf älter ist. Dazwischen folgt das Ende jeder Reihe den abonnierten Live-Werten.
- **Nicht erreichbar:** Scheitert ein Abruf oder antwortet er 12 s lang nicht, steht statt des Diagramms „Verlauf nicht erreichbar“, bis der nächste Abruf gelingt.

### Diagramm

- **Ist** als Linie in der Textfarbe des Widgets, **Soll** als gestrichelte Stufe im Bedienakzent, **Ventil** als Balken im Strichton der Neutralstufe (mindestens 3:1 auf der Karte) auf einer eigenen Achse von 0 bis 100 %, jeder so breit wie sein Schritt. Die Ventilachse gibt es nur mit Ventilreihe.
- **Temperaturachse:** aus den Daten in ganzen Kelvin, mit einem Raster je Kelvin.
- **Zeitachse:** Heute von Mitternacht bis Mitternacht, 7 Tage mit einer Spalte je Tag.
- Eine Reihe ohne Aufzeichnung entfällt.

### Legende und Zeiger

Über dem Diagramm steht je gebundener Reihe ihr Name (Ist, Soll, Ventil) und ihr Wert. Zeigst du mit der Maus oder tippst ins Diagramm, nennt die Legende die Werte an dieser Stelle; ein Tipp außerhalb hebt den Zeiger auf, dann zeigt sie die neuesten Werte. Einen Tooltip gibt es nicht.

## Größenstufen

Das Widget wählt seine Anordnung nach der gemessenen Inhaltsfläche, also nach Rahmen und Inhaltsabstand, wie der [Raumthermostat](De-Heating-Thermostat-Widget.md#größenstufen): keine Schrift unter 11 px, Maßstab höchstens 2,0. Die Achsenbeschriftung bleibt bei 11 px, wo der Maßstab sie kleiner machte.

### Stufen und Anordnungen

| Stufe   | gilt ab Inhaltsfläche | Inhalt                                                                                  |
| ------- | --------------------- | --------------------------------------------------------------------------------------- |
| Voll    | 615 × 257 px          | Kopfzeile mit Kartenkopf und Segment, die Legende in einer Zeile, das Diagramm          |
| Einfach | 230 × 77 px           | Name mit „Ist jetzt“ und der Ist-Temperatur, darunter die heutige Ist-Kurve ohne Achsen |
| Mini    | darunter              | Kachel: die Ist-Temperatur, Fußzeile „Ist jetzt“                                        |

- **Voll:** Das Diagramm wächst mit dem Maßstab und füllt darüber die Höhe, die die übrigen Teile lassen.
- **Einfach und Kachel:** Ein Tipp öffnet den Mini-Dialog mit Voll aus demselben Abruf. Schließen setzt den Zeitraum auf Heute zurück.
- **Startgröße:** 696 × 384 px ergeben im Standard-Rahmen eine Inhaltsfläche von 648 × 296 px, also Voll.

### Ansicht

`ansicht` begrenzt die Stufe nach oben: Mit `einfach` zeigt das Widget nie Voll, auch wenn die Fläche reicht. Die Begrenzung hebt nie an; ein kleines Widget bleibt Mini. Im Mini-Dialog gilt sie nicht.

### Rahmen und Größenstufe

Es zählt die Fläche nach dem Rahmen und dem Inhaltsabstand, ohne Ausgleich, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#rahmen-und-größenstufe).

## Mini-Dialog

Der Mini-Dialog zeigt Voll: Titelzeile mit dem Typnamen „Verlauf“ und Schließen-Knopf, Größe 672 × 360 px (die Startgröße ohne den Standard-Inhaltsabstand) innerhalb des Bildschirms, ohne `ansicht`-Begrenzung. Kachel und Einfach öffnen denselben Dialog; im Dialog öffnet Einfach nichts. Jedes Schließen setzt den Zeitraum auf Heute zurück, und der Fokus kehrt zu dem zurück, was den Dialog geöffnet hat. Schließen, Theme und Eckeneinzug sonst wie beim [Mini-Dialog des Raumthermostats](De-Heating-Thermostat-Widget.md#mini-dialog).

## Farben

Der Verlauf hat keine eigenen Farbfelder; er folgt der Farbregel der Heizungs-Widgets, siehe [Farben](De-Heating-Thermostat-Widget.md#farben) beim Raumthermostat:

- **Textfarbe des Widgets:** die Ist-Linie und die Werte der Legende.
- **Bedienakzent:** die Soll-Stufe, das gewählte Segment und das Symbol im Kartenkopf.
- **Neutralstufe:** Raster, Achsenbeschriftung, die Namen der Legende und die Ventilbalken im Strichton, mindestens 3:1 auf der Karte und ohne den Farbton der Ist-Linie.
- Keine neue Palettenrolle, keine Warnfarbe.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Kein Header und Kein Footer blenden nie den Kartenkopf aus.

## KI-Assistent

Den Verlauf findet der KI-Assistent von vis-2 im Set `vis-2-widgets-collection-heating`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#heizungs-widgets) beschrieben. Beispiel-Prompts:

- „Leg im Set `vis-2-widgets-collection-heating` einen Verlauf für das Bad an.“
- „Lege in der View ‚Heizung‘ einen Verlauf aus dem Set `vis-2-widgets-collection-heating` für das Wohnzimmer an, mit Sollwert und Ventil.“

Laut seinem Leitfaden setzt der Assistent `ist`, `soll` und die Ventile selbst, auch für Datenpunkte, deren Aufzeichnung noch nicht läuft, lässt Wertezuordnungen leer und schreibt den Raumnamen in `bezeichnung`. Die Aufzeichnung schaltet er nicht ein.

## Annahmen

- **Startgröße:** Dass 696 × 384 px Voll zeigen, ist aus den Teilgrößen berechnet und per Test gesichert, nicht gemessen.
- **Datenmenge:** Das Widget holt höchstens 20 000 Werte je Reihe. Welcher Teil bei dichterer Aufzeichnung fehlt, hängt vom History-Adapter ab und ist nicht geprüft.

## Verwandte Seiten

- [Raumthermostat](De-Heating-Thermostat-Widget.md) — Bindung und Farben der Heizzone
- [Boost und Urlaub](De-Heating-Boost-Holiday-Widget.md) — Übersteuerungen derselben Heizzone
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

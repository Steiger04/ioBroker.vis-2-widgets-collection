# Sonne & Mond

<img src="../img/collection-datetime-sun-moon.png" alt="Sonne & Mond" height="150">

## Beschreibung

Das Widget zeigt den Mond als echtes Bild mit seiner Phase, seinen Zyklus mit den nächsten Vollmonden oder die Sonne über deinem Haus. Die Werte rechnet es selbst, aus Standort, Datum und Uhrzeit; es braucht keinen Adapter und keinen Datenpunkt.

Frisch eingefügt braucht es keine Einstellung: Es zeigt den Mond über dem Standort aus ioBroker, zur Uhrzeit des Geräts. Es liest nur und schreibt keine Datenpunkte.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Zeit & Datum“, technischer Name des Sets `vis-2-widgets-collection-datetime`.
- **Startgröße:** 512 × 272 px. Darin ist Platz für den Mond mit allen Kennzeilen.
- **Für Mondaufgang, Monduntergang und den Kompass:** ein Standort, aus den Systemeinstellungen von ioBroker oder am Widget.
- **Überblick:** Alle Zeit-&-Datum-Widgets, die passenden Adapter und ein Schnellstart stehen auf [Zeit-&-Datum-Widgets](De-DateTime-Overview.md).

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in vier Gruppen: „Sonne und Mond“, „Uhrzeit“, „Standort“ und „Darstellung“. Ein Feld erscheint, sobald es etwas bewirken kann: Die Hausdrehung gibt es nur beim Sonnenkompass. Fehlt ein Wert oder hat etwas keinen Platz, nennt eine Hinweisbox in der Gruppe den Grund.

## Sonne und Mond

| Feld                      | Standard | Beschreibung                                                                                                  |
| ------------------------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| Darstellung `darstellung` | `mond`   | `mond` = Mond; `mondzyklus` = Mondzyklus; `kompass` = Sonnenkompass                                           |
| Hausdrehung `hausDrehung` | 180      | Nur beim Sonnenkompass. Wohin die Vorderseite des Hauses zeigt, in Grad im Uhrzeigersinn ab Norden, 0 bis 359 |

Die Darstellung wählst du, nicht die Größe: Keine Größe macht aus dem Mond einen Kompass oder umgekehrt.

### Mond

- **Mondbild:** der Mond als Kugel mit Meeren, Kratern am Terminator und, bei schmalen Sicheln, dem Erdschein auf der dunklen Seite. Auf der Südhalbkugel steht das Bild auf dem Kopf, so wie der Mond dort am Himmel steht. Bis das Bild gerechnet ist, steht eine gezeichnete Sichel.
- **Phase:** der Name der Phase des Tages, etwa „Abnehmender Halbmond“.
- **Licht und Alter:** etwa „49 % beleuchtet · Tag 23 von 29,5“.
- **Mondaufgang und Monduntergang** des Tages, mit Pfeil nach oben und unten. Es steht der nächste, der heute noch kommt, sonst der letzte. Geht der Mond an einem Tag nicht auf oder nicht unter, steht „Kein Mondaufgang“ bzw. „Kein Monduntergang“; in hohen Breiten auch „Den ganzen Tag über dem Horizont“ oder „Den ganzen Tag unter dem Horizont“.
- **Nächster Neumond und Vollmond:** mit Datum im Datumsformat des Widgets, der frühere zuerst.

### Mondzyklus

![Mondzyklus und Sonnenkompass](../img/collection-datetime-sun-moon-views.png)

- **Bogen:** neun kleine Mondbilder von Neumond über Vollmond zurück zum Neumond. Ein Ring markiert die heutige Stelle, genau nach der Phase des Augenblicks. Darin steht der Mond von heute, größer als die anderen; die kleinen Monde neben ihm weichen ihm aus.
- **Kopfzeile:** der Name der Phase und das Alter, etwa „Tag 23 von 29,5“.
- **Die vier nächsten Hauptphasen:** Neumond, zunehmender Halbmond, Vollmond und abnehmender Halbmond, je mit kurzem Datum und Uhrzeit in der Zeitzone und im Stundenformat des Widgets, in einer oder zwei Spalten.
- **Leiste:** In einem flachen Widget wird der Bogen zur schmalen Leiste mit Phasenname und Alter darüber, ohne Hauptphasen.

### Sonnenkompass

- **Diagramm aus der Vogelschau:** Der Rand ist der Horizont, die Mitte steht senkrecht über dir, Norden ist oben. Ringe markieren 30° und 60° Höhe, die Buchstaben N, O, S und W stehen am Rand, wo sie groß genug sind.
- **Tagesbahn:** die Bahn der Sonne über den Tag, mit Aufgang (gefüllter Punkt) und Untergang (offener Punkt) am Horizont. Die Bahn trägt die Farbe des Sonnenlichts: glutrot am Horizont, oben golden. Die Sonne steht an ihrem Ort; unter dem Horizont als offener Kreis am Rand.
- **Bahnen des Jahres:** feine Linien dahinter, von der Wintersonnenwende bis zur Sommersonnenwende. So siehst du, wo die Sonne heute im Jahr steht.
- **Licht und Schatten:** Von der Sonne fällt Licht auf das Haus, dahinter liegt sein Schatten, lang bei tiefer und kurz bei hoher Sonne. Beides zeigt die Richtung, kein Maß.
- **Haus:** in der Mitte, gedreht nach der Hausdrehung, mit einer kurzen Marke an der Vorderseite. Fassaden mit Sonne sind gelb und kräftig. Eine Fassade hat Sonne, solange die Sonne über dem Horizont steht und weniger als 90° neben der Richtung liegt, in die die Fassade zeigt.
- **Kennzeilen:** wo die Sonne steht („Sonne im Süden“ oder „Sonne unter dem Horizont“), Höhe und Azimut („47,5° hoch · Azimut 199°“), die besonnten Seiten und Sonnenaufgang und -untergang mit ihrer Richtung, etwa „06:35 (78°)“. Geht die Sonne nicht auf oder nicht unter, steht „Polarnacht“ oder „Polartag“, die Bahn hat dann keinen Auf- oder Untergang bzw. fehlt.
- **Hausdrehung:** 180 heißt, die Vorderseite zeigt nach Süden, 90 nach Osten, 270 nach Westen. Die Seiten heißen nach der Himmelsrichtung, in die sie zeigen, in acht Stufen, etwa „Südostseite“.

## Uhrzeit

| Feld                               | Standard  | Beschreibung                                                                                                                                                                 |
| ---------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 12 oder 24 Stunden `stundenformat` | `sprache` | `sprache` = Wie in der Sprache üblich: Englisch mit AM und PM, alle anderen Sprachen mit 24 Stunden; `h24` = 24 Stunden; `h12` = 12 Stunden                                  |
| Datumsformat `datumsformat`        | `lang`    | Für Voll- und Neumond und, wo es eine Kurzform gibt, gekürzt für die Hauptphasen. Wie beim Tagesblick, siehe [Datumsformat](De-DateTime-Day-View-Widget.md#datumsformat)     |
| Eigenes Muster `datumsmuster`      | -         | Nur beim Datumsformat „Eigenes Muster“, siehe [Eigenes Muster](De-DateTime-Day-View-Widget.md#eigenes-muster)                                                                |
| Zeitzone `zeitzone`                | -         | Leer gilt die Zeitzone des Geräts. Siehe [Zeitzone](De-DateTime-Day-View-Widget.md#zeitzone)                                                                                 |
| Uhrzeit von `zeitquelle`           | `geraet`  | `geraet` = diesem Gerät, `server` = dem ioBroker-Server, für Tablets, deren Uhr falsch geht. Siehe [Uhrzeit des Servers](De-DateTime-Day-View-Widget.md#uhrzeit-des-servers) |

Das Widget zeigt keine Uhrzeit des Augenblicks, nur die Zeiten von Mond und Sonne. Ein Datum steht immer da, es lässt sich nicht abschalten.

## Standort

| Feld                         | Standard | Beschreibung                   |
| ---------------------------- | -------- | ------------------------------ |
| Breitengrad `standortBreite` | -        | Grad, auch mit Komma: `52,52`  |
| Längengrad `standortLaenge`  | -        | Grad, auch mit Komma: `13,405` |

- **Standort:** Ohne eigene Werte gilt der Standort aus den Systemeinstellungen von ioBroker. Unter „Geltender Standort“ steht, welcher gilt.
- **Ohne Standort** zeigt der Mond Phase, Bild, Licht, Alter und die nächsten Phasen, aber keinen Auf- und Untergang; das Bild steht dann wie auf der Nordhalbkugel. Das Panel nennt, was fehlt. Der Mondzyklus braucht keinen Standort. Der Sonnenkompass zeigt ohne Standort nur einen Strich, weil ein Diagramm ohne Ort falsch wäre.
- **Mond für einen anderen Ort:** Der Standort ändert die Uhrzeit nicht. Wähle dazu auch die Zeitzone.

## Darstellung

- **Ansicht** `ansicht`: `voll` (Voll, Standard) erlaubt alle Größenstufen, `einfach` (Einfach) begrenzt auf Einfach, auch wenn mehr Platz ist.
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): Abstand zwischen Kartenrand und Inhalt, 0 bis 4, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#widget-werte).

## Größenstufen

Das Widget ordnet seinen Inhalt nach seiner Fläche an und zeigt erst möglichst viel, dann das Bild möglichst groß: breit mit den Kennzeilen links und dem Bild rechts, hoch mit dem Bild oben. Die Größe hängt an Fläche, Einstellungen und Schrift, nie an der Phase des Tages.

| Stufe   | Mond                                       | Mondzyklus                                 | Sonnenkompass                                 |
| ------- | ------------------------------------------ | ------------------------------------------ | --------------------------------------------- |
| Voll    | Bild mit allen Kennzeilen                  | Bogen mit Kopfzeile und vier Hauptphasen   | Diagramm mit allen Kennzeilen                 |
| Einfach | Bild mit den Kennzeilen, die passen        | Bogen oder Leiste mit Phasenname und Alter | Diagramm mit Richtung und Höhe, wo sie passen |
| Mini    | Kachel mit kleinem Mondbild und Phasenname | wie beim Mond                              | Kachel mit kleinem Diagramm und Richtung      |

**Was zuerst entfällt, Mond:** der spätere von Neu- und Vollmond, dann der frühere, dann Auf- und Untergang, dann Licht und Alter. Den Phasennamen verliert erst die Kachel. Das Bild entfällt nie, es wird nur kleiner.

**Was zuerst entfällt, Mondzyklus:** die späteren zwei Hauptphasen, dann alle vier; danach wird der Bogen zur Leiste, die erst den Phasennamen, dann das Alter abgibt. Bogen und Leiste bleiben immer.

**Was zuerst entfällt, Sonnenkompass:** Sonnenaufgang und -untergang, dann die besonnten Seiten, dann Höhe und Azimut. Die Richtung der Sonne entfällt nur in der Kachel.

## Mini-Dialog

Zeigt das Widget weniger, als eingestellt ist, öffnet ein Tipp irgendwo auf die Karte den Mini-Dialog mit der vollen Darstellung, ebenso Enter oder Leertaste. Zeigt das Widget schon alles, gibt es keinen Tipp. Der Sonnenkompass ohne Standort hat keinen Tipp.

Im Editor fängt vis-2 die Klicks ab; dort öffnest du den Dialog an einem gesperrten Widget, sonst in der Laufzeit-Ansicht.

## Mondbild und Mondkarte

Alle Monde der Zeit-&-Datum-Widgets, auch das Mondzeichen im [Tagesblick](De-DateTime-Day-View-Widget.md#mondzeichen) und die Mondtage im [Kalender](De-DateTime-Calendar-Widget.md#mondtage), entstehen aus derselben Mondkarte. Das Widget rechnet jedes Bild einmal je Größe und Phase und merkt es sich; neu gezeichnet wird nur, wenn sich die Phase sichtbar ändert. Kleine Monde kommen aus einer verkleinerten Karte. Die große Karte wird erst geladen, wenn ein großes Bild sie braucht. Alle Karten liegen im Widget; aus dem Netz lädt es nichts.

**Herkunft der Mondkarte:** NASA's Scientific Visualization Studio, „CGI Moon Kit“ (Visualisierung 4720), Farbkarte `lroc_color_poles_1k` und Höhenkarte `ldem_3_8bit`, nach Daten des Lunar Reconnaissance Orbiter: [svs.gsfc.nasa.gov/4720](https://svs.gsfc.nasa.gov/4720).

## Farben

Das Widget hat keine eigenen Farbfelder. Schrift und Farben kommen aus dem Theme, siehe [Theme-Studio](De-Theme-Studio.md), oder aus den Textfeldern des Widgets. Fest sind das Mondbild mit seiner dunklen Nachtseite und die Farben des Sonnenlichts an Bahn, Sonne und besonnten Fassaden. Die Marke im Mondzyklus trägt die Farben der Jetzt-Marke der Familie.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Das Widget hat keinen eigenen Namen im Inhalt; dafür ist die Kopfzeile des Rahmens da.

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-datetime`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#zeit-und-datum-widgets) beschrieben. Sein Leitfaden sagt ihm:

- Das Widget braucht keinen Datenpunkt. Ohne Angaben zeigt es den Mond über dem Standort aus ioBroker zur Uhrzeit des Geräts. Er setzt nur, was du verlangst.
- `darstellung` ist `mond` (Standard), `mondzyklus` für den Bogen mit den nächsten Hauptphasen oder `kompass` für die Sonne über dem Haus.
- `hausDrehung` gilt nur beim Kompass: wohin die Vorderseite des Hauses zeigt, in Grad im Uhrzeigersinn ab Norden; ohne Angabe 180, Süden.
- Ein Mond oder Kompass für einen anderen Ort braucht die Zeitzone und beide Koordinaten, weil die Uhrzeit den Koordinaten nicht folgt. Ohne Standort entfallen Mondaufgang und -untergang, und der Kompass zeigt nur einen Strich.
- `zeitquelle` `server` ist für ein Tablet, dessen Uhr falsch geht.
- Er fügt es in der Startgröße 512 × 272 px ein. Kopf- und Fußzeile, Inhaltsabstand und die Rahmenfelder setzt er nur, wenn du sie für dieses Widget ausdrücklich verlangst; sonst folgt der Rahmen dem Theme. Wer den Rahmen aller Widgets meint, sagt „im Theme“.

Beispiel-Prompts:

- „Setz einen Mond aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View.“
- „Setz den Mondzyklus mit den nächsten Vollmonden aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View.“
- „Setz einen Sonnenkompass aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View. Die Vorderseite meines Hauses zeigt nach Südosten.“
- „Setz einen Mond für Sydney aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, mit 24 Stunden.“
- „Setz einen Mondzyklus aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View. Die Daten sollen wie ‚08-Sept‘ aussehen. Den Rahmen lass so, wie er im Theme steht.“

Beim dritten Prompt soll der Assistent die Hausdrehung 135 setzen.

## Bekannte Grenzen

- **Genauigkeit:** Das Widget rechnet selbst. Hauptphasen stimmen auf etwa 2 Minuten, Mondaufgang und -untergang auf etwa 3 Minuten, die Richtung der Sonne auf etwa ein halbes Grad, gemessen gegen das U.S. Naval Observatory.
- **Mondalter:** Das Alter folgt der Beleuchtung, nicht der Zeit seit dem letzten Neumond. Beides kann bis zu einem halben Tag auseinanderliegen.
- **Phasenname:** Er gilt für den ganzen Tag, wie beim Mondzeichen im Tagesblick; Licht, Alter und die Marke im Mondzyklus folgen dem Augenblick.
- **Hausdrehung:** Das Haus ist ein Quadrat. Berge, Nachbarhäuser und Bäume kennt das Widget nicht; eine Fassade hat Sonne, sobald die Sonne über dem Horizont steht.
- **Abkürzungen** von Monaten und Wochentagen kommen aus dem Browser und können sich je Browser unterscheiden.
- **Ohne Collection-Theme** erreicht Text nur rund 4:1 Kontrast, wie bei allen Widgets der Sammlung. Im [Theme-Studio](De-Theme-Studio.md) wählst du kräftigere Farben.

## Verwandte Seiten

- [Uhr und Tagesblick](De-DateTime-Day-View-Widget.md) — Datumsformat, Zeitzone, Uhrzeit des Servers, Mondzeichen und Horizont
- [Tagesring](De-DateTime-Day-Ring-Widget.md) — der Tag in Lichtphasen
- [Kalender](De-DateTime-Calendar-Widget.md) — Mondtage im Monatsblatt
- [Home](De-Home.md) — Common-Einstellungen und Widget-Rahmen
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

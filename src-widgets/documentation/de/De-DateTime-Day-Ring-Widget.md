# Tagesring

<img src="../img/collection-datetime-day-ring.png" alt="Tagesring" height="150">

## Beschreibung

Das Widget zeigt den Tag als 24-Stunden-Ring: Tag und Nacht in Himmelsfarben, eine Marke für jetzt, deine heutigen Termine als Bögen und in der Mitte Uhrzeit, Datum und Sonnenzeiten. Wer lieber eine Analoguhr will, stellt es auf das Zifferblatt um; wer Licht für Szenen oder Fotos plant, auf die Lichtphasen. Es passt in eine kleine Kachel ebenso wie auf ein ganzes Wandtablet.

Frisch eingefügt braucht es keine Einstellung: Es zeigt den Ring mit Uhrzeit und Datum des Geräts, Tag und Nacht nach dem Standort aus ioBroker. Termine zeigt es erst, wenn du eine Terminliste wählst. Es liest nur und schreibt keine Datenpunkte.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Zeit & Datum“, technischer Name des Sets `vis-2-widgets-collection-datetime`.
- **Startgröße:** 352 × 472 px. Darin ist Platz für alles, auch für drei Termine in der Legende. Ohne Terminliste ist sie gleich groß.
- **Für Termine:** ein Adapter wie ical oder ein eigenes Skript, wie beim [Tagesblick](De-DateTime-Day-View-Widget.md#termine-aus-ical).
- **Überblick:** Alle Zeit-&-Datum-Widgets, die passenden Adapter und ein Schnellstart stehen auf [Zeit-&-Datum-Widgets](De-DateTime-Overview.md).

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in fünf Gruppen: „Ring oder Zifferblatt“, „Uhr und Datum“, „Sonne“, „Termine“ und „Darstellung“. Ein Feld erscheint, sobald es etwas bewirken kann: Beim Zifferblatt verschwinden „Sonne“ und „Termine“ ganz, bei den Lichtphasen „Termine“, die Sonnenzeiten und das Datum. Fehlt ein Wert oder hat etwas keinen Platz, nennt eine Hinweisbox in der Gruppe den Grund.

## Ring oder Zifferblatt

| Feld                      | Standard | Beschreibung                                                                                                                                              |
| ------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Darstellung `darstellung` | `ring`   | `ring` = 24-Stunden-Ring; `zifferblatt` = Zifferblatt, eine Analoguhr mit Zeigern; `lichtphasen` = Lichtphasen, siehe [Die Lichtphasen](#die-lichtphasen) |
| Ziffern `ziffern`         | `vier`   | Nur beim Zifferblatt. `keine` = Keine; `vier` = 12, 3, 6, 9; `alle` = Alle                                                                                |

Die Darstellung wählst du, nicht die Größe: Keine Größe macht aus dem Ring ein Zifferblatt, Lichtphasen oder umgekehrt, auch eine kleine Kachel nicht.

### Der 24-Stunden-Ring

- **Achse:** Mittag steht oben, Mitternacht unten, die Zeit läuft im Uhrzeigersinn. Vier Stundenzahlen innen zeigen 00, 06, 12 und 18 Uhr, bei 12 Stunden „12 6 12 6“ mit AM und PM.
- **Tag und Nacht:** Der Ring färbt sich nach der Höhe der Sonne über den Tag in Himmelsfarben, von der Nacht mit ein paar Sternen über Morgen- und Abendrot bis zum Tag. Ohne Standort bleibt er neutral.
- **Jetzt-Marke:** Sie wandert jede Minute weiter: tagsüber als Sonne im Licht der Stunde, tief am Horizont rötlich, nachts als kleines kühles Licht. Ohne Standort ist sie ein heller Punkt.
- **Termine:** Jeder Termin von heute ist ein Bogen außen am Ring, von Beginn bis Ende, mit einem Punkt am Beginn. Darunter oder daneben steht die Legende mit Zeit und Titel.
- **Mitte:** Uhrzeit, Datum und Sonnenaufgang und -untergang. Kein Countdown, keine Tageslänge, keine Kalenderwoche, kein Mond.

### Das Zifferblatt

![Zifferblatt mit allen Ziffern und Sekundenzeiger](../img/collection-datetime-day-ring-dial.png)

- **Zeiger:** Stunden- und Minutenzeiger sind immer da. Der Minutenzeiger springt jede Minute auf den nächsten Strich, der Stundenzeiger rückt jede Minute ein Stück weiter. Mit „Sekunden“ springt ein Sekundenzeiger jede Sekunde; er trägt den Bedienakzent des Themes oder, wenn du am Widget eine Schriftfarbe einstellst, diese.
- **Blatt:** 60 Striche, die zwölf Stundenstriche länger und kräftiger, dazu die gewählten Ziffern. Das Blatt hat immer 12 Stunden, auch bei „24 Stunden“; das Stundenformat gilt hier nur beim Vorlesen.
- **Datum:** klein unter der Mitte, abschaltbar. Eine digitale Uhrzeit gibt es nicht.
- **Nichts vom Tag:** Das Zifferblatt zeigt keinen Himmel, keine Termine, keine Legende, keine Sonnenzeiten und keine Jetzt-Marke. Es liest auch weder Standort noch Terminliste. Wer den Tag sehen will, wählt den Ring.

### Die Lichtphasen

- **Ring:** der Tag in sechs Lichtphasen nach der Höhe der Sonne, in festen Farben: Tag (über 6°), Goldene Stunde (6° bis −4°), Blaue Stunde (bis −6°), Nautische Dämmerung (bis −12°), Astronomische Dämmerung (bis −18°) und Nacht. Achse, Stundenzahlen und Jetzt-Marke wie beim 24-Stunden-Ring.
- **Mitte:** Uhrzeit und die aktuelle Lichtphase mit ihrem Farbpunkt, an der Stelle der Sonnenzeiten; kein Datum.
- **Darunter:** die nächsten drei Wechsel mit Uhrzeit, etwa „19:02 Blaue Stunde“, auch über Mitternacht bis zum Ende des nächsten Tages. Gibt es bis dahin keinen Wechsel, steht „Kein Wechsel vor übermorgen“.
- **Hohe Breiten:** Fehlt eine Phase, etwa die Nacht im Hochsommer, oder reicht eine über Mitternacht, zeigt der Ring das ohne falsche Wechsel.
- **Keine Termine** und keine Sonnenzeiten; Ring, Mitte und Liste lesen dieselbe Rechnung und passen immer zusammen.
- **Ohne Standort** fehlen die Phasen am Ring, und das Panel sagt „Ohne Standort nicht zu sehen: Lichtphasen am Ring.“

## Uhr und Datum

| Feld                                    | Standard  | Beschreibung                                                                                                                                                                        |
| --------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sekunden `sekundenZeigen`               | aus       | Beim Ring Sekunden klein neben der Uhrzeit, beim Zifferblatt ein Sekundenzeiger                                                                                                     |
| Doppelpunkt blinkt `doppelpunktBlinken` | aus       | Der Doppelpunkt zwischen Stunden und Minuten blinkt, beim Ring und bei den Lichtphasen. Beim Zifferblatt ausgeblendet                                                               |
| Blinktempo `blinktempo`                 | `normal`  | Nur mit „Doppelpunkt blinkt“. `ruhig` = Ruhig, je 1 s an und aus; `normal` = Normal, je ½ s; `schnell` = Schnell, je ¼ s. Ist am Gerät weniger Bewegung eingestellt, steht er still |
| 12 oder 24 Stunden `stundenformat`      | `sprache` | `sprache` = Wie in der Sprache üblich: Englisch mit AM und PM, alle anderen Sprachen mit 24 Stunden; `h24` = 24 Stunden; `h12` = 12 Stunden                                         |
| Datum `datumZeigen`                     | an        | Datum in der Ringmitte bzw. unter der Mitte des Zifferblatts; nicht bei den Lichtphasen                                                                                             |
| Datumsformat `datumsformat`             | `lang`    | Wie beim Tagesblick, siehe [Datumsformat](De-DateTime-Day-View-Widget.md#datumsformat). Bei wenig Platz steht die Kurzform                                                          |
| Eigenes Muster `datumsmuster`           | -         | Nur beim Datumsformat „Eigenes Muster“, siehe [Eigenes Muster](De-DateTime-Day-View-Widget.md#eigenes-muster)                                                                       |
| Zeitzone `zeitzone`                     | -         | Leer gilt die Zeitzone des Geräts. Siehe [Zeitzone](De-DateTime-Day-View-Widget.md#zeitzone)                                                                                        |
| Uhrzeit von `zeitquelle`                | `geraet`  | `geraet` = diesem Gerät, `server` = dem ioBroker-Server, für Tablets, deren Uhr falsch geht. Siehe [Uhrzeit des Servers](De-DateTime-Day-View-Widget.md#uhrzeit-des-servers)        |

Kennt der Browser die Zeitzone nicht oder ist die Uhrzeit des Servers noch nicht da, steht beim Ring „––:––“ ohne Jetzt-Marke, Datum, Sonnenzeiten und Termine; das Zifferblatt zeigt dann nur Striche und Ziffern, ohne Zeiger und Datum.

## Sonne

Nur beim Ring und bei den Lichtphasen; die Sonnenzeiten nur beim Ring.

| Feld                              | Standard | Beschreibung                                                                 |
| --------------------------------- | -------- | ---------------------------------------------------------------------------- |
| Sonnenzeiten `sonnenzeitenZeigen` | an       | Sonnenaufgang und -untergang in der Ringmitte. Aus bleibt der Himmel am Ring |
| Breitengrad `standortBreite`      | -        | Grad, auch mit Komma: `52,52`                                                |
| Längengrad `standortLaenge`       | -        | Grad, auch mit Komma: `13,405`                                               |

- **Standort:** Ohne eigene Werte gilt der Standort aus den Systemeinstellungen von ioBroker. Unter „Geltender Standort“ steht, welcher gilt. Tag und Nacht am Ring folgen dem Standort, auch ohne Sonnenzeiten.
- **Ohne Standort** bleibt der Ring neutral, Zahlen, Marke und Termine bleiben. Steht in ioBroker kein Standort, entfällt die Sonnenzeile ganz. Ist der Standort am Widget ungültig, steht „–“.
- **Ring für einen anderen Ort:** Der Standort ändert die Uhrzeit nicht. Wähle dazu auch die Zeitzone.
- **Polartag und Polarnacht:** Geht die Sonne nicht auf oder nicht unter, steht das Wort statt der Zeiten. Gibt es an einem Tag zwei Auf- oder Untergänge, steht der nächste.
- **Abweichung:** Das Widget rechnet selbst. Die Zeiten können 1 bis 2 Minuten von denen des JavaScript-Adapters abweichen.

## Termine

Nur beim Ring.

| Feld                                       | Standard | Beschreibung                                                                                                                           |
| ------------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Terminliste `termine`                      | -        | Datenpunkt mit der Liste, z. B. `ical.0.data.table`, oder eine [eigene Liste](De-DateTime-Day-View-Widget.md#termine-aus-einem-skript) |
| Höchstens so viele Termine `termineAnzahl` | 3        | 1 bis 10, für Bögen und Legende gemeinsam                                                                                              |
| Legende `legendeZeigen`                    | an       | Zeit und Titel der Termine; aus bleiben die Bögen am Ring                                                                              |

### Was der Ring zeigt

- **Nur heute, nur mit Uhrzeit:** Der Ring zeigt Termine von heute, die laufen oder noch kommen. Ganztägiges, Morgiges und Feiertage zeigt er nicht. Ein Termin, der seit gestern läuft, beginnt am Ring um Mitternacht.
- **Bögen:** von Beginn bis Ende, an Mitternacht abgeschnitten; Überlappungen liegen übereinander. Ein Termin ohne Ende ist nur ein Punkt. Ein Bogen verschwindet zur Minute seines Endes, ein Punkt eine Minute nach dem Beginn.
- **Legende:** erst, was heute noch beginnt, dann, was läuft, mit „14:30“ oder „bis 15:30“ und dem Titel. Der Titel wird gekürzt, die Zeit nie.
- **Privates:** Ring und Legende zeigen alle Termine der Quelle, auch als privat markierte. Wähle für ein Wandtablet einen passenden Kalender.
- **„Heute steht nichts an“** steht in der Legende, wenn heute nichts mehr kommt. **„Termine unbekannt“** steht da, wenn die Liste fehlt, nicht lesbar oder veraltet ist; dann bleibt die Spur leer, und das Panel nennt den Grund.

## Darstellung

- **Ansicht** `ansicht`: `voll` (Voll, Standard) erlaubt alle Größenstufen, `einfach` (Einfach) begrenzt auf Einfach: Der Ring kürzt die Legende auf eine Zeile, das Zifferblatt lässt das Datum weg.
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): Abstand zwischen Kartenrand und Inhalt, 0 bis 4, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#widget-werte).

## Größenstufen

Das Widget ordnet seinen Inhalt nach seiner Fläche an und zeigt erst möglichst viel, dann den Kreis möglichst groß. Die Größe hängt an Fläche, Einstellungen und Schrift, nie an den Terminen des Tages und nie am Laden.

- **Ring:** hoch mit der Legende darunter, breit mit der Legende rechts, in einem flachen Streifen ein kleiner Ring mit Uhrzeit, Datum, Sonnenzeiten und Legende daneben.
- **Zifferblatt:** immer mittig.
- **Lichtphasen:** wie der Ring; die aktuelle Lichtphase nimmt den Platz der Sonnenzeiten, die nächsten Wechsel nehmen den Platz der Legendenzeilen und entfallen wie sie.

| Stufe   | Ring                                                                          | Zifferblatt               |
| ------- | ----------------------------------------------------------------------------- | ------------------------- |
| Voll    | alles Eingestellte; wird es eng, weniger Legendenzeilen                       | mit Datum                 |
| Einfach | Ring, Uhrzeit, Datum; Sonnenzeiten und die erste Legendenzeile, wo sie passen | ohne Datum                |
| Mini    | Kachel mit Ring, Marke und Uhrzeit; Datum und Bögen, wo sie passen            | nur in sehr kleinen Boxen |

**Was zuerst entfällt, Ring:** Legendenzeilen bis auf eine, Stundenzahlen (schon vorher, wenn sie kleiner als 11 px würden), Sonnenzeiten, die letzte Legendenzeile, Datum (vorher seine Kurzform), Bögen, Sekunden. Ring, Jetzt-Marke und Uhrzeit bleiben immer.

**Was zuerst entfällt, Zifferblatt:** von allen Ziffern auf vier, dann keine, dann die Minutenstriche, dann das Datum (vorher seine Kurzform). Stunden- und Minutenzeiger, Stundenstriche und ein eingestellter Sekundenzeiger bleiben immer.

## Mini-Dialog

Zeigt das Widget weniger, als eingestellt ist, öffnet ein Tipp irgendwo auf die Karte den Mini-Dialog mit allem, ebenso Enter oder Leertaste. Ein kleines Symbol neben dem Datum zeigt das an, wo Platz dafür ist. Was dort nicht hineinpasst, erreichst du durch Scrollen. Zeigt das Widget schon alles, gibt es keinen Tipp; fehlen nur Stundenzahlen, Ziffern oder Minutenstriche, auch nicht. Auf einzelne Bögen oder Marken gibt es keinen Tipp.

Im Editor fängt vis-2 die Klicks ab; dort öffnest du den Dialog an einem gesperrten Widget, sonst in der Laufzeit-Ansicht.

## Farben

Das Widget hat keine eigenen Farbfelder. Schrift und Farben kommen aus dem Theme, siehe [Theme-Studio](De-Theme-Studio.md), oder aus den Textfeldern des Widgets. Nur die Himmelsfarben am Ring, die Farben der Lichtphasen und das Licht der Jetzt-Marke sind fest; in der Mitte und in der Liste steht vor jedem Phasennamen ein Farbpunkt. Kein Text liegt auf dem Himmel: Mitte, Stundenzahlen und Bögen stehen auf der Karte.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Das Widget hat keinen eigenen Namen im Inhalt; dafür ist die Kopfzeile des Rahmens da.

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-datetime`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#zeit-und-datum-widgets) beschrieben. Sein Leitfaden sagt ihm:

- Das Widget braucht keinen Datenpunkt. Ohne Angaben zeigt es den Ring mit Uhrzeit und Datum des Geräts. Er setzt nur, was du verlangst.
- Wer eine Analoguhr will, bekommt das Zifferblatt (`darstellung` `zifferblatt`). Die Ziffern gelten nur beim Zifferblatt; Sekunden sind beim Ring Ziffern, beim Zifferblatt ein Sekundenzeiger.
- Sonne, Standort und Termine gehören nur zum Ring; das Zifferblatt zeigt nichts vom Tag. Die Lichtphasen (`darstellung` `lichtphasen`) zeigen den Tag in sechs benannten Phasen mit den nächsten Wechseln, ohne Termine, und brauchen einen Standort. Ein Ring für einen anderen Ort braucht die Zeitzone und beide Koordinaten, weil die Uhrzeit den Koordinaten nicht folgt.
- `zeitquelle` `server` ist für ein Tablet, dessen Uhr falsch geht.
- Termine sind privat: Eine Terminliste wählt er nur, wenn du sagst, woher die Termine kommen, als Datenpunkt oder Adapter. Sonst fügt er das Widget ohne Termine ein und fragt nach.
- Er fügt es in der Startgröße 352 × 472 px ein. Kopf- und Fußzeile, Inhaltsabstand und die Rahmenfelder setzt er nur, wenn du sie für dieses Widget ausdrücklich verlangst; sonst folgt der Rahmen dem Theme. Wer den Rahmen aller Widgets meint, sagt „im Theme“.

Beispiel-Prompts:

- „Setz einen Tagesring mit meinen Terminen aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View.“
- „Setz eine Analoguhr aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View.“
- „Setz einen Tagesring aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, mit meinen nächsten fünf Terminen aus dem Adapter ical.“
- „Setz eine Analoguhr mit allen Ziffern und Sekundenzeiger aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View. Das Tablet geht falsch, nimm die Uhrzeit vom Server.“
- „Setz einen Tagesring für Tokio aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, mit 24 Stunden. Den Rahmen lass so, wie er im Theme steht.“

Beim ersten Prompt bleibt die Terminliste leer, weil keine Quelle genannt ist, und der Assistent soll nachfragen.

## Bekannte Grenzen

- **Umstelltage:** Der Ring geht nach der Uhrzeit. An Umstelltagen steht 12 Uhr trotzdem oben, eine übersprungene Stunde zeigt nichts, und die Jetzt-Marke springt einmal im Jahr eine Stunde zurück.
- **Uhrzeit des Servers über Reverse-Proxy oder Cloud:** nicht geprüft. Antwortet dort ein anderer Rechner für den ioBroker-Server, gilt dessen Uhr.
- **Termine von 00:00 bis 00:00** hält ical für ganztägig; der Ring zeigt sie deshalb nicht.
- **Abkürzungen** von Monaten und Wochentagen kommen aus dem Browser und können sich je Browser unterscheiden.
- **Ohne Collection-Theme** erreicht Text nur rund 4:1 Kontrast, wie bei allen Widgets der Sammlung. Im [Theme-Studio](De-Theme-Studio.md) wählst du kräftigere Farben.

## Verwandte Seiten

- [Uhr und Tagesblick](De-DateTime-Day-View-Widget.md) — Datumsformat, Zeitzone, Uhrzeit des Servers und Terminlisten im Detail
- [Home](De-Home.md) — Common-Einstellungen und Widget-Rahmen
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

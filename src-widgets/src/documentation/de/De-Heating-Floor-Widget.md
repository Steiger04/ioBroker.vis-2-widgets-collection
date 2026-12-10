# Fußbodenheizung

<img src="../img/collection-heating-floor.png" alt="Fußbodenheizung" height="150">

## Beschreibung

Die Fußbodenheizung zeigt einen Verteiler mit seinen Heizkreisen und die Heizzonen, die sie heizen. Jeder Kreis steht als Balken mit seiner Ventilöffnung in Kreisnummer-Reihenfolge, offene Kreise gefüllt, nicht belegte gestrichelt. Darunter liegen die Heizzonen als Knöpfe; die gewählte Heizzone hebt ihre Kreise hervor und zeigt in einer Detailleiste Ist, Ventil im Mittel und den Sollwert mit ±. Von dort öffnest du den vollen [Raumthermostat](De-Heating-Thermostat-Widget.md) dieser Heizzone im Eintrags-Dialog.

Die Kreise sind nur Anzeige: Die Fußbodenheizung schreibt nie in einen Kreis, auch wenn dessen Datenpunkt schreibbar ist, denn ein Schreiben übersteuerte die Regelung des Aktors. Geschrieben wird nur der Sollwert-Geber der jeweiligen Heizzone. Die Heizzonen bindest du wie in der [Raumübersicht](De-Heating-Room-Overview-Widget.md), die Kreise in einer eigenen Kreisliste.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer**, wie alle Heizungs-Widgets.
- **Palette:** Gruppe „Widget-Sammlung · Heizung“, technischer Name des Sets `vis-2-widgets-collection-heating`.
- **Überblick:** Alle Heizungs-Widgets, die unterstützte Gerätetechnik und ein Schnellstart stehen auf [Heizungs-Widgets](De-Heating-Overview.md).
- **Startgröße:** 1040 × 432 px (kleinste Fläche der Start-Anordnung mit ungekürztem Kartenkopf in jeder Oberflächensprache plus Standard-Rahmen, Standard-Inhaltsabstand und Reserve für den größten [Eckeneinzug](De-Theme-Studio.md#eckeneinzug)), unabhängig von der Breite der View. Mit zwölf Kreisen und vier Heizzonen startet das Widget damit in jeder Oberflächensprache in der vollen Anordnung (siehe [Größenstufen](#größenstufen)). Im Raster-Layout belegt es die ganze Breite seiner Sektion; die Zeilenzahl folgt aus der Starthöhe.
- **Ohne Kreise** zeigt das Widget den Hinweis „Heizkreise hinzufügen“, auch wenn schon Heizzonen angelegt sind.

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in zwei Gruppen: der Bindung (Bezeichnung und Unterzeile des Widgets, die Liste der Heizzonen mit dem Detail des gewählten Eintrags, die Kreisliste) und der Gruppe „Fußbodenheizung“ mit den Widget-Werten (`komfort`, `absenk`, `ansicht`, `inhaltsabstand`).

## Heizzonen

Die Heizzonen sind Einträge des Listen-Editors, genau wie in der Raumübersicht: Hinzufügen, Mehrfach-Pick der Sollwert-Datenpunkte, Klonen, Entfernen und Verschieben, darunter das Detail des gewählten Eintrags mit Vorfüllen, Wertezuordnung, Bezeichnung und Unterzeile. Gespeichert wird jede Heizzone n mit ihrer Nummer vor jedem Suffix (`soll1`, `soll1Object`, `bezeichnung1` …), gezählt in `eintragAnzahl`. Siehe [Listen-Editor](De-Heating-Room-Overview-Widget.md#listen-editor) der Raumübersicht.

- **Keine Ventile im Detail:** Welche Kreise eine Heizzone heizt, legst du in der Kreisliste fest, nicht im Detail der Heizzone.
- **Umnummerieren:** Entfernst oder verschiebst du eine Heizzone, folgt der Zonenbezug jedes Kreises. Die Kreise einer entfernten Heizzone werden „Nicht belegt“. Klonen kopiert eine Heizzone ohne Kreise.
- **Reihenfolge:** Die Reihenfolge der Liste ist die Reihenfolge der Zonen-Knöpfe.

## Kreisliste

Das Feld **Heizkreise** listet alle Kreise des Verteilers. Die Reihenfolge ist die Kreisnummer: Der erste Eintrag ist Kreis 1. Je Kreis stehen zwei Zeilen:

- **Kreisnummer, Ventil-Pick, Hoch, Runter und Entfernen:** Der Pick wählt den Datenpunkt der Ventilöffnung, z. B. `LEVEL` eines Fußbodenaktors; Hoch und Runter ändern die Kreisnummer.
- **Bezeichnung und Zone:** Die Bezeichnung ist frei, leer heißt der Kreis „Kreis m“. Die Zonenwahl bietet zuerst „Nicht belegt“, dann die Heizzonen mit ihrer Bezeichnung bzw. „Heizzone n“.
- **Ventilzustand:** optional der Datenpunkt, an dem das Ventil des Kreises Justiert, Adaption läuft oder Störung meldet, beim HmIP-FALMOT `VALVE_STATE` im Kreiskanal; gebunden darunter seine Wertezuordnung, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#ventile). Der Pick der Ventilöffnung füllt ihn aus demselben Kanal vor.

Darunter stehen **Heizkreis hinzufügen** und der **Mehrfach-Pick** der Kreise: Er hängt mehrere Ventil-Datenpunkte auf einmal als neue Kreise an, in natürlicher ID-Reihenfolge (bei einem zwölfkanaligen Aktor Kanal 1 bis 12), und speichert je Kreis den Datenpunkt samt Objekt, wie ein Pick von Hand. Zone und Bezeichnung bleiben leer; vorgefüllt wird nur der Ventilzustand jedes neuen Kreises, wenn sein Kanal genau einen passenden Datenpunkt hat. Was über 99 Kreise hinausginge, entfällt.

Gespeichert werden die Kreise als flache Ventilliste: `ventil{m}` samt `ventil{m}Object`, die Heizzone in `ventil{m}Zone` (fehlt bei „Nicht belegt“), die Bezeichnung in `ventil{m}Bezeichnung`, der Ventilzustand in `ventilZustand{m}` samt Objekt und Wertezuordnung und die Anzahl in `ventilAnzahl`. Verschieben und Entfernen nehmen Bezeichnung, Zone und Ventilzustand mit. Eine Heizzone kann beliebig viele Kreise haben, auch nicht benachbarte wie Kreis 8 und 12. Ein Zonenbezug auf eine Heizzone, die es nicht gibt, gilt als „Nicht belegt“.

Sind mehrere Fußbodenheizungen mit verschiedenen Kreislisten ausgewählt (Anzahl oder ein Schlüssel eines Kreises samt Zone und Bezeichnung), sind alle Aktionen, Ventil-Pick, Bezeichnung und Zonenwahl gesperrt; eine Hinweisbox nennt den Grund. Für die Liste der Heizzonen gilt dasselbe wie in der [Raumübersicht](De-Heating-Room-Overview-Widget.md#mehrere-widgets).

## Widget-Werte

Die Widget-Werte gelten für alle Heizzonen und auch in deren Eintrags-Dialog, wie in der [Raumübersicht](De-Heating-Room-Overview-Widget.md#widget-werte):

- **Komforttemperatur** `komfort` (Standard 21) und **Absenktemperatur** `absenk` (Standard 17) für die Pills im Eintrags-Dialog.
- **Ansicht** `ansicht`: `voll` (Standard) oder `einfach`, siehe [Ansicht](#ansicht).
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5), in Voll und Einfach ganz, in der Kachel halb, im Mini-Dialog und im Eintrags-Dialog ganz.

## Anzeige

### Kartenkopf

- **Name:** die Bezeichnung des Widgets, ohne sie der Typname „Fußbodenheizung“.
- **Zweite Zeile** (nur in Voll, mit dem Symbol des Typs): die Unterzeile des Widgets und „12 Heizkreise · 8 belegt“. Belegt ist ein Kreis mit einer vorhandenen Heizzone.
- **Chip „k von b Kreisen offen“:** k zählt die belegten Kreise, die eine Öffnung über 0 gemeldet haben, b die belegten Kreise. Er ist eine Zahl, kein Zustand: neutral ohne Kapsel, auch bei k > 0. Solange kein belegter Kreis einen Wert gemeldet hat, entfällt er.
- **Meldungs-Chip** „n Meldungen“ wie in der Raumübersicht, sobald eine Heizzone eine Meldung hat.

### Kreise

Die Balken stehen in Kreisnummer-Reihenfolge, über jedem der Wert in %, darunter „Kreis N“ oder seine Bezeichnung.

- **Belegt und gemeldet:** Der Balken füllt sich von unten nach der Öffnung, ein offener Kreis in der Textfarbe des Widgets wie der Wert darüber, ein geschlossener bleibt leer mit „0 %“.
- **Noch nicht gemeldet:** „–“ über einem leeren Balken, nie 0 %.
- **Nicht belegt:** gestrichelt mit „–“, auch wenn der Datenpunkt einen Wert meldet.
- **Ohne Ventil-Datenpunkt:** „–“.
- **Hervorhebung:** Die Kreise der gewählten Heizzone erscheinen voll, alle übrigen gedämpft, auch die nicht belegten. Eine Heizzone ohne Kreise dämpft alle Balken.
- **Ventilzustand:** Meldet das Ventil eines Kreises Störung oder Adaption, trägt sein Balken oben ein Warndreieck in der Tönung der Meldung, benannt „Kreis 3 gestört“ bzw. „Kreis 3: Ventil-Adaption läuft“, auch an einem nicht belegten Kreis. Bei einem belegten Kreis wird es zudem eine Meldung seiner Heizzone: Warndreieck am Zonen-Knopf, Hinweiszeile im Eintrags-Dialog, gezählt im Meldungs-Chip.

### Heizzonen und Detailleiste

- **Zonen-Knöpfe** in der Reihenfolge der Liste, umbrechend und alle gleich breit; sie stehen nicht unter ihren Kreisen. Jeder zeigt Name, Ist und bei einer Meldung das Warndreieck; ein langer Name endet mit Auslassung. Der gewählte Knopf trägt den Bedienakzent.
- **Wählen:** Ein Druck auf einen Knopf wählt die Heizzone. Die Wahl ist reiner Ansichtszustand und wird nicht gespeichert: Anfangs ist die erste Heizzone gewählt, ebenso nach dem Entfernen der gewählten.
- **Detailleiste** der gewählten Heizzone in einer Zeile: Name, ihre Kreise („Kreis 5“, „Kreise 8 und 12“, „Kreise 1, 2, 3“), Ist, Ventil im Mittel ihrer Kreise, ± mit dem Sollwert und das Öffnen-Symbol für den Eintrags-Dialog. Ohne gebundenes Ventil fehlt das Ventil-Mittel, solange keines gemeldet hat, zeigt es „–“. Wird es eng, kürzt zuerst der Name.

## Bedienen

- **±** in der Detailleiste schreiben nur den Sollwert der gewählten Heizzone (`soll{n}`), mit Schritt und Grenzen des Datenpunkts wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#bedienen); gesperrt, solange der Sollwert nicht gemeldet ist, ohne gebundenen Sollwert „–“ und keine ±.
- **Öffnen-Symbol** am Ende der Detailleiste, in Einfach ein Tipp auf die Zeile einer Heizzone: öffnet den Eintrags-Dialog.
- Lesen, Anzeigen, Wählen und Öffnen schreiben nie Widget-Daten. Einen Kreis schreibt die Fußbodenheizung nie.

## Eintrags-Dialog

Der Eintrags-Dialog zeigt den vollen Inhalt des Raumthermostats für die Heizzone, wie in der Raumübersicht beschrieben (siehe [Eintrags-Dialog](De-Heating-Room-Overview-Widget.md#eintrags-dialog)): 416 × 664 px, Titel „Raumthermostat“, der Inhaltsabstand und die Widget-Werte der Fußbodenheizung, Fokus zurück zum Öffnen-Symbol bzw. zur Zeile. Aus dem Mini-Dialog der Fußbodenheizung geöffnet, legt er sich darüber; mehr als zwei Ebenen gibt es nicht.

## Größenstufen

Das Widget wählt seine Anordnung nach der gemessenen Inhaltsfläche, also nach Rahmen und Inhaltsabstand, nicht nach dem Größenmodus des Hosts. Es gelten die Familienregeln: ± nie unter 40 px, keine Schrift unter 11 px, Maßstab höchstens 2,0.

### Stufen und Anordnungen

| Stufe   | Anordnung   | gilt, solange                                                                           | Inhalt                                                                                        |
| ------- | ----------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Voll    | Verteiler   | Balken, alle Reihen der Zonen-Knöpfe und die Detailleiste beim kleinsten Maßstab passen | Kartenkopf mit Symbol und zweiter Zeile, Balkenreihe, Zonen-Knöpfe, Detailleiste              |
| Einfach | Zonenzeilen | Kartenkopf als Zeile und eine Zonenzeile beim kleinsten Maßstab passen                  | Kartenkopf als Zeile (Name und Chips), darunter je Heizzone eine Zeile in einem Scrollbereich |
| Mini    | Kachel      | darunter                                                                                | „k von b“, Fußzeile „Heizkreise offen“, Warndreieck bei einer Meldung                         |

- **Voll:** Jeder Balken ist so breit, wie die längste Standard-Beschriftung („Kreis 12“) in der Sprache von vis-2 braucht; eine eigene Bezeichnung endet mit Auslassung. Die Balken füllen die Höhe, die die übrigen Teile lassen. Das Widget zeichnet beim größten Maßstab, den seine Fläche erlaubt.
- **Zonenzeile:** Name (mit Warndreieck bei einer Meldung), ein waagerechter Balken des Ventil-Mittels in der Textfarbe des Widgets und das Mittel in %, „–“ ohne Meldung oder ohne Ventil. Keine ±; ein Tipp oder Enter bzw. Leertaste öffnet den Eintrags-Dialog. Passen alle Zeilen, wachsen sie mit dem Maßstab, sonst scrollen sie beim kleinsten Maßstab.
- **Kachel:** „k von b“ offene Kreise, ohne gemeldeten Kreis „– von b“; die Fußzeile erscheint, wo sie 11 px behält. Die ganze Kachel ist ein Knopf und öffnet den Mini-Dialog.
- **Beispiele** (Inhaltsfläche nach Rahmen und Standard-Inhaltsabstand): Zwölf Kreise und vier Heizzonen zeigen Voll ab etwa 715 × 307 px mit der Beschriftung „Kreis 12“, mit „Circuit 12“ (Englisch) ab etwa 873 px Breite; acht Heizzonen brauchen eine zweite Reihe Zonen-Knöpfe und etwa 47 px mehr Höhe. Einfach gilt ab etwa 170 × 61 px; jeder Chip im Kartenkopf verbreitert diese Schwelle um seine Textlänge. Die Startgröße ergibt 992 × 344 px und damit Voll, auch mit der längsten Beschriftung „Circuito 12“ (Spanisch, Italienisch, Portugiesisch, ab etwa 952 px).

### Ansicht

`ansicht` begrenzt die Stufe nach oben: Mit `einfach` zeigt das Widget nie Voll, auch wenn die Fläche reicht. Die Begrenzung hebt nie an; ein kleines Widget bleibt Mini. Im Mini-Dialog gilt sie nicht.

### Rahmen und Größenstufe

Es zählt die Fläche nach dem Rahmen und dem Inhaltsabstand, ohne Ausgleich. Ein großes Padding, Kopf- oder Fußzeilentexte, eine Rahmenvorgabe aus dem [Theme-Studio](De-Theme-Studio.md#sektion-widget-rahmen), ein großer Inhaltsabstand oder große Ecken können das Widget deshalb eine Stufe tiefer setzen, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#rahmen-und-größenstufe).

## Mini-Dialog

In der Stufe Mini öffnen Tippen, Enter oder Leertaste auf der Kachel den Mini-Dialog mit der vollen Ansicht: Titelzeile mit dem Typnamen „Fußbodenheizung“ und Schließen-Knopf, Größe 1016 × 408 px (die Startgröße ohne den Standard-Inhaltsabstand) innerhalb des Bildschirms. Im Dialog gilt die Regel nach der gemessenen Fläche ohne `ansicht`-Begrenzung und nie unter Einfach. Das Öffnen-Symbol im Mini-Dialog öffnet den Eintrags-Dialog darüber. Schließen, Theme und Eckeneinzug wie beim [Mini-Dialog des Raumthermostats](De-Heating-Thermostat-Widget.md#mini-dialog).

## Farben

Die Fußbodenheizung hat keine eigenen Farbfelder; sie folgt der Farbregel der Heizungs-Widgets, siehe die Farbtabelle unter [Farben](De-Heating-Thermostat-Widget.md#farben) beim Raumthermostat. In ihren eigenen Teilen heißt das:

- **Bedienakzent** (Primärfarbe): die ±, der gewählte Zonen-Knopf und das Symbol im Kartenkopf.
- **Textfarbe des Widgets:** Namen, Ist, Soll, die %-Werte und die Füllung der Balken — die Öffnung eines Ventils ist ein Messwert, keine Färbung. Auf der Spur wird sie bei Bedarf aufgehellt bzw. abgedunkelt, bis sie sich mit mindestens 3:1 abhebt.
- **Neutralstufe:** Beschriftungen, der gestrichelte nicht belegte Kreis, das Öffnen-Symbol der Detailleiste und der Kachel.
- **Erhöhte Fläche** (siehe [Farben](De-Heating-Thermostat-Widget.md#farben) beim Raumthermostat): die Zonen-Knöpfe, die Detailleiste, die Spur der Kreisbalken und die Balken der Zonenzeilen heben sich durch einen Farbton ab, nicht durch einen Rand. Nur der ruhende Zonen-Knopf trägt dazu eine Haarlinie; der gewählte behält Rand und Tönung im Bedienakzent, über seiner Fläche gemischt, ebenso die runden ± der Detailleiste.
- **Keine Färbung heizt:** Füllungen, Zonenzeilen-Balken und der Chip „k von b Kreisen offen“ tragen keine Zustandsfarbe, die Warnfarbe kommt nicht vor; Meldungen in der Fehlerfarbe mit Warndreieck.
- **Keine Punkte.** Zonen-Knöpfe und Detailleiste sind keine Collection-Flächen; ihre Ecken folgen der Regel der Pills des Raumthermostats.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Kein Header und Kein Footer blenden nie den Kartenkopf aus.

## KI-Assistent

Die Fußbodenheizung findet der KI-Assistent von vis-2 im Set `vis-2-widgets-collection-heating`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#heizungs-widgets) beschrieben. Beispiel-Prompts:

- „Leg im Set `vis-2-widgets-collection-heating` eine Fußbodenheizung für den Verteiler im Obergeschoss an.“
- „Lege eine Fußbodenheizung aus dem Set `vis-2-widgets-collection-heating` mit den zwölf Kreisen des Fußbodenaktors im OG an; Kreis 8 und 12 heizen das Schlafzimmer, Kreis 3 das Bad.“
- „Benenne in der Fußbodenheizung aus dem Set `vis-2-widgets-collection-heating` Kreis 12 in ‚Schlafzimmer Fenster‘ um.“

Laut seinem Leitfaden legt der Assistent die Heizzonen als nummerierte Einträge an wie in der Raumübersicht, die Kreise in Kreisreihenfolge als `ventil1`, `ventil2` … mit `ventilAnzahl`, die Heizzone jedes Kreises in `ventil{m}Zone` (weggelassen heißt nicht belegt) und eine Kreisbezeichnung in `ventil{m}Bezeichnung`. Wertezuordnungen, Kopf- und Fußzeile lässt er leer; das Widget liest die fehlenden Objekte und Zuordnungen der Heizzonen 1 bis `eintragAnzahl` selbst und schreibt nichts in die Widget-Daten.

## Annahmen

Folgende Angaben sind berechnet oder aus Quellen geschlossen, aber noch nicht im laufenden vis-2 gemessen:

- **Startgröße:** Dass 1040 × 432 px mit zwölf Kreisen und vier Heizzonen in allen Oberflächensprachen Voll zeigt, ist aus den Teilgrößen berechnet und per Test gesichert, nicht gemessen.
- **Textbreiten:** Die Größenregel schätzt Textbreiten (0,6 em je Zeichen). In Sprachen mit längeren Beschriftungen kürzt die Detailleiste den Namen der Heizzone früher.
- **Raster-Layout:** Voll braucht mit zwölf Kreisen mehr Breite, als eine Sektionsspalte (320–500 px) bietet. Breiter wird das Widget nur in einer Sektion, die mehrere Sektionsspalten überspannt; in einer einspaltigen Sektion zeigt es Einfach. Das folgt aus dem Quelltext von vis-2.
- **Bearbeitungsdauer:** Eine Bearbeitung im Panel soll auch bei neun Heizzonen und zwölf Kreisen höchstens etwa 2 s dauern.
- **Dialog-Stapel:** Fokusfalle, Escape und Fokus-Rückgabe des Eintrags-Dialogs über dem Mini-Dialog sind in der Testumgebung geprüft, nicht im Browser.
- **Mehrfach-Pick der Kreise:** Die natürliche ID-Reihenfolge trifft beim HmIP-FALMOT die Kreisnummer; bei anderen Aktoren nicht unbedingt. Hoch und Runter korrigieren sie.

## Verwandte Seiten

- [Raumübersicht](De-Heating-Room-Overview-Widget.md) — Listen-Editor, Mehrfach-Pick und Eintrags-Dialog
- [Raumthermostat](De-Heating-Thermostat-Widget.md) — Bindung, Wertezuordnung, Status und Farben einer Heizzone
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

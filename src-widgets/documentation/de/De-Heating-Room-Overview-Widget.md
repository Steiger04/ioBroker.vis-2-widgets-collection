# Raumübersicht

<img src="../img/collection-heating-room-overview.png" alt="Raumübersicht" height="150">

## Beschreibung

Die Raumübersicht zeigt alle Heizzonen eines Hauses in einem Widget: je Heizzone eine Karte mit Name, Status-Chip, Kurzzeile, Ist-Temperatur, Luftfeuchte und dem Sollwert mit ±. Der Kartenkopf fasst zusammen, wie viele Heizzonen es gibt, wie viele davon heizen und wie viele eine Meldung haben. Ein Tipp auf eine Karte öffnet den vollen [Raumthermostat](De-Heating-Thermostat-Widget.md) dieser Heizzone im Eintrags-Dialog.

Jede Heizzone ist ein Eintrag einer Liste, die du im Attributpanel anlegst. Ein Eintrag bindet dieselben Bedeutungen wie der Raumthermostat, mit Vorfüllen und Wertezuordnung. Geschrieben wird nur der Sollwert-Geber der jeweiligen Heizzone, nie ein Ventil und nie hausweit.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer**, wie alle Heizungs-Widgets.
- **Palette:** Gruppe „Widget-Sammlung · Heizung“, technischer Name des Sets `vis-2-widgets-collection-heating`.
- **Überblick:** Alle Heizungs-Widgets, die unterstützte Gerätetechnik und ein Schnellstart stehen auf [Heizungs-Widgets](De-Heating-Overview.md).
- **Startgröße:** 872 × 528 px (kleinste Fläche der Start-Anordnung mit ungekürztem Kartenkopf in jeder Oberflächensprache plus Standard-Rahmen, Standard-Inhaltsabstand und Reserve für den größten [Eckeneinzug](De-Theme-Studio.md#eckeneinzug)), unabhängig von der Breite der View. Mit bis zu sechs Heizzonen startet das Widget damit in der vollen Anordnung, sechs Heizzonen stehen in drei Spalten, auch mit den längsten Chips aller Oberflächensprachen (siehe [Größenstufen](#größenstufen)). Im Raster-Layout belegt es die ganze Breite seiner Sektion; die Zeilenzahl folgt aus der Starthöhe.
- **Ohne Einträge** zeigt das Widget den Hinweis „Heizzonen hinzufügen“.

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in zwei Gruppen: der Bindung (Bezeichnung und Unterzeile des Widgets, die Liste der Heizzonen mit dem Detail des gewählten Eintrags und dessen Ventilen) und der Gruppe „Raumübersicht“ mit den Widget-Werten (`komfort`, `absenk`, `ansicht`, `inhaltsabstand`).

## Listen-Editor

### Liste der Heizzonen

Das Feld **Heizzonen** zeigt oben eine Werkzeugleiste und darunter je Eintrag eine Zeile „Nummer · Bezeichnung“; ohne Bezeichnung heißt der Eintrag „Heizzone n“. Ein Klick oder ↑/↓ in der Liste wählt einen Eintrag; die Auswahl gilt nur im Panel und schreibt keine Widget-Daten. Die Werkzeugleiste bietet:

- **Hinzufügen:** ein leerer Eintrag am Ende.
- **Mehrfach-Pick:** mehrere Sollwert-Datenpunkte auf einmal, je einer ein vorgefüllter Eintrag (siehe [Mehrfach-Pick](#mehrfach-pick)).
- **Klonen:** kopiert Bindung, Wertezuordnungen, Bezeichnung und Unterzeile des gewählten Eintrags direkt hinter ihn, ohne seine Ventile.
- **Entfernen:** löscht den gewählten Eintrag.
- **Hoch und Runter:** verschieben den gewählten Eintrag um einen Platz; die Reihenfolge der Liste ist die Reihenfolge der Karten.

Jede Aktion ist ein Schritt der Bearbeitungshistorie. Danach ist der neue, geklonte oder verschobene Eintrag gewählt, nach dem Entfernen der folgende (sonst der vorige). Gespeichert wird jeder Eintrag n mit seiner Nummer vor jedem Suffix: `soll1`, `soll1Object`, `betriebsart1Zuordnung`, `bezeichnung1` … für den ersten, `soll2` … für den zweiten; die Anzahl steht in `eintragAnzahl`, höchstens 99. Entfernen, Klonen und Verschieben **nummerieren** alle späteren Einträge um, und der Zonenbezug der Ventile (`ventil{m}Zone`) folgt ihnen. Die Felder ohne Nummer (`soll`, `ist` …) bleiben leer; sie sind nur deklariert, damit vis-2 die nummerierten Datenpunkte abonniert.

### Mehrfach-Pick

Der Knopf öffnet einen eigenen ID-Dialog mit Mehrfachauswahl. Er zeigt nur Datenpunkte, deren Typ zum Sollwert passt (Zahl), ohne Filter nach Rolle. Jeder gewählte Datenpunkt wird ein neuer Eintrag am Ende der Liste, in natürlicher ID-Reihenfolge (Ziffernfolgen nach ihrem Wert, `…:2` vor `…:10`); doppelte IDs fallen weg. Jeder neue Eintrag wird vorgefüllt wie beim Pick des Sollwerts (siehe [Detail eines Eintrags](#detail-eines-eintrags)), alle zusammen als ein Schritt der Bearbeitungshistorie. Danach ist der erste neue Eintrag gewählt. Bestehende Einträge bleiben unberührt; was über die Grenze von 99 Einträgen hinausginge, entfällt. Abbrechen schreibt nichts.

### Detail eines Eintrags

Unter der Liste steht das Detail des gewählten Eintrags. Es ist dieselbe Bindung wie beim Raumthermostat, nur für Eintrag n: die Datenpunkt-Felder der Bedeutungen, unter jeder Bedeutung ihre Wertezuordnung (ohne eigenes Label „Zuordnung“) sowie Bezeichnung und Unterzeile des Eintrags.

- **Vorfüllen:** Wählst du den Sollwert eines Eintrags, füllt das Widget die übrigen Bedeutungen dieses Eintrags samt Wertezuordnung aus dem Gerät vor, nur leere Felder und nur beim Pick im Editor. Die Regeln (Rollen-Weg, Hinweistabelle, Mehrdeutigkeit, Bezeichnung aus dem Raum, Unterzeile aus dem Gerät) sind die des Raumthermostats, siehe [Binden und Vorfüllen](De-Heating-Thermostat-Widget.md#binden-und-vorfüllen).
- **Mehrdeutige Datenpunkte:** Bleibt ein Feld leer, weil mehrere Datenpunkte passen, nennt eine Hinweisbox unter dem Sollwert des Eintrags die Kandidaten, auch nach einem Mehrfach-Pick (siehe [Mehrdeutige Datenpunkte](De-Heating-Thermostat-Widget.md#mehrdeutige-datenpunkte)).
- **Wertezuordnung:** Zeilen, „Nicht vorhanden“, „Wert umkehren“, Einheit und Zeitformat wie beim Raumthermostat, gespeichert in `<bedeutung>{n}Zuordnung`, etwa `betriebsart3Zuordnung`. Siehe [Wertezuordnung](De-Heating-Thermostat-Widget.md#wertezuordnung).
- **Bezeichnung** `bezeichnung{n}` ist der Name der Karte, **Unterzeile** `unterzeile{n}` die zweite Zeile im Eintrags-Dialog. Die Felder `bezeichnung` und `unterzeile` ohne Nummer benennen das Widget selbst.

### Ventile im Detail

Unter dem Detail stehen die Ventile des gewählten Eintrags: **Ventil hinzufügen** legt ein Ventil an, das zu diesem Eintrag gehört, je Ventil wählst du den Datenpunkt der Ventilöffnung, ein Knopf je Zeile entfernt es. Gespeichert wird die flache Ventilliste des Raumthermostats, `ventil1`, `ventil2` … samt Objekt und `ventilAnzahl`, dazu je Ventil die Eintragsnummer in `ventil{m}Zone`. Je Ventil gibt es optional den Ventilzustand `ventilZustand{m}` samt Objekt und Wertezuordnung, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#ventile); der Pick der Ventilöffnung füllt ihn aus demselben Kanal vor, sonst werden Ventile nie vorgefüllt. „Heizt“ und die Zusammenfassung zählen nur gemeldete Ventile.

Entfernst du einen Eintrag, verlieren seine Ventile den Zonenbezug. Sie erscheinen dann in keinem Detail mehr und zählen in keiner Heizzone, bleiben aber in der Ventilliste gespeichert. Solange es solche Ventile gibt (ohne Zonenbezug oder mit einem, der keinen Eintrag nennt), stehen sie unter der Liste der Heizzonen mit einer Hinweisbox, je Ventil sein Datenpunkt und ein Knopf, der es entfernt.

### Mehrere Widgets

Sind mehrere Raumübersichten ausgewählt, deren Listen sich unterscheiden (Anzahl, ein Schlüssel eines Eintrags oder ein Zonenbezug), sind alle Aktionen der Liste, die Felder des Details und die Ventile gesperrt; eine Hinweisbox nennt den Grund. Die Auswahl eines Eintrags bleibt möglich. Bei gleichen Listen gilt jede Aktion für alle ausgewählten Widgets.

## Widget-Werte

Die Widget-Werte gelten für alle Heizzonen und auch in deren Eintrags-Dialog:

- **Komforttemperatur** `komfort` (Standard 21) und **Absenktemperatur** `absenk` (Standard 17) schreiben die Pills Komfort und Absenk im Eintrags-Dialog, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#widget-werte).
- **Ansicht** `ansicht`: `voll` (Standard) erlaubt alle Größenstufen, `einfach` begrenzt auf Einfach, siehe [Ansicht](#ansicht).
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): Abstand zwischen Kartenrand und Inhalt in Abstandseinheiten des Themes (0–4), in Voll und Einfach ganz, in der Kachel halb, im Mini-Dialog und im Eintrags-Dialog ganz. Mit Eckradius im Theme gilt je Seite das Größere aus Inhaltsabstand und [Eckeneinzug](De-Theme-Studio.md#eckeneinzug).

## Anzeige

### Kartenkopf

- **Name:** die Bezeichnung des Widgets, ohne sie der Typname „Raumübersicht“.
- **Zweite Zeile** (nur in Voll, mit dem Symbol des Typs): die Unterzeile des Widgets und die Zusammenfassung „6 Heizzonen · 3 heizen“. „heizen“ zählt Heizzonen, deren Ventil-Mittel über 0 liegt; solange kein Ventil einen Wert gemeldet hat, entfällt dieser Teil.
- **Meldungs-Chip** „1 Meldung“ bzw. „n Meldungen“: n zählt die Heizzonen mit einer Meldung. Er ist gefüllt, sobald eine Heizzone eine Störung hat („Nicht erreichbar“), sonst getönt (Hinweis, z. B. „Batterie schwach“). Ohne Meldung gibt es keinen Chip.

### Einträge

Jede Karte liest ihre Heizzone wie der Raumthermostat:

- **Name und Status-Chip:** der Name ist `bezeichnung{n}`, sonst „Heizzone n“. Der Chip folgt dem Vorrang des Raumthermostats, siehe [Status-Chip](De-Heating-Thermostat-Widget.md#status-chip): „Heizt“ nur aus einem gemeldeten Ventil über 0, mit Ventil bei 0 „Hält“.
- **Kurzzeile:** die [Hinweiszeile](De-Heating-Thermostat-Widget.md#hinweiszeile) des Raumthermostats in Kurzform, mit demselben Vorrang. Eine schwache Batterie heißt dort „Batterie schwach“ und steht als Hinweis mit Dreieck in der Zeile, der Chip bleibt. Ein Ventil der Heizzone, dessen Zustand Störung oder Adaption meldet, steht dort als Störung „Ventil gestört“ bzw. „Ventil-Adaption läuft“; auch dann bleibt der Chip, und die Heizzone zählt im Meldungs-Chip. Im ruhigen Fall steht „Betriebsart · Ventil x %“, z. B. „Auto · Ventil 35 %“; ein ungebundener Teil entfällt, ein gebundener ohne Meldung zeigt „–“.
- **Werte:** die Ist-Temperatur groß mit Einheit, die Luftfeuchte, wenn gebunden, und die Soll-Leiste: eine leicht abgehobene Fläche über die Kartenbreite, − und + als Zeichen im Bedienakzent an ihren Enden, dazwischen „Sollwert“ samt Wert.
- **Noch nicht gemeldet:** Ein gebundener Wert ohne Meldung zeigt „–“. Ein Eintrag ohne gebundenen Sollwert zeigt in der Soll-Leiste „–“ und keine ±.
- **Nicht erreichbar:** Die Werte der Karte erscheinen gedimmt, die Karte bleibt bedienbar, die Kurzzeile nennt den Zeitpunkt („Kein Funkkontakt seit 13:52“).

## Bedienen

- **±** schreiben nur den Sollwert der eigenen Heizzone (`soll{n}`), mit Schritt und Grenzen des Datenpunkts wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#bedienen). Solange der Sollwert nicht gemeldet ist, sind sie gesperrt; ohne schreibbaren Sollwert fehlen sie. Mehrere schnelle Drücke ergeben einen Schreibvorgang.
- **Tipp auf die Karte** außerhalb der ±, oder Enter bzw. Leertaste auf der fokussierten Karte, öffnet den Eintrags-Dialog. Ein Tipp auf ± öffnet ihn nie, auch nicht auf ein gesperrtes ±.
- Lesen, Anzeigen und Öffnen schreiben nie Widget-Daten. Ein Ventil schreibt die Raumübersicht nie.

## Eintrags-Dialog

Der Eintrags-Dialog zeigt den vollen Inhalt des Raumthermostats für die getippte Heizzone, mit Ring, Pills, Betriebsart, Boost und Messwerten; er bedient alles, was der Raumthermostat bedient, und schreibt dabei nur in die Datenpunkte dieser Heizzone.

- **Aufbau:** eine Titelzeile mit dem Typnamen „Raumthermostat“ und einem Schließen-Knopf; für Screenreader trägt der Dialog die Bezeichnung des Eintrags als Namen. Die Unterzeile des Eintrags steht im Kartenkopf des Inhalts.
- **Größe und Regeln:** wie der [Mini-Dialog des Raumthermostats](De-Heating-Thermostat-Widget.md#mini-dialog), 416 × 664 px, mit dem Inhaltsabstand der Raumübersicht und ihren Widget-Werten `komfort` und `absenk`; `ansicht` gilt im Dialog nicht.
- **Schließen:** Schließen-Knopf, Escape oder Tippen auf den Hintergrund; der Fokus kehrt zur Karte zurück.
- **Stapel:** Öffnest du die Karte im Mini-Dialog der Raumübersicht, legt sich der Eintrags-Dialog darüber. Escape schließt nur den oberen; danach bist du wieder in der Übersicht im Mini-Dialog, der Fokus auf der Karte. Mehr als zwei Ebenen gibt es nicht.
- **Im Editor:** Die Bearbeitungsfläche von vis-2 fängt Klicks ab; den Dialog öffnest du im Editor an einem gesperrten Widget, sonst in der Laufzeit-Ansicht.

## Größenstufen

Das Widget wählt seine Anordnung nach der gemessenen Inhaltsfläche, also nach Rahmen und Inhaltsabstand, nicht nach dem Größenmodus des Hosts. Es gelten die Familienregeln des Raumthermostats: ± nie unter 40 px (die Tasten der Soll-Leiste treffen mindestens 44 px), keine Schrift unter 11 px, Maßstab höchstens 2,0.

### Stufen und Anordnungen

| Stufe   | Anordnung       | gilt, solange                                                 | Inhalt                                                                                               |
| ------- | --------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Voll    | Kartenraster    | alle Einträge ohne Scrollen beim kleinsten Maßstab passen     | Kartenkopf mit Symbol, Name, zweiter Zeile und Meldungs-Chip; Karten in 1–3 Spalten                  |
| Einfach | kompakte Karten | Kartenkopf und eine Kartenreihe beim kleinsten Maßstab passen | Kartenkopf als Zeile (Name und Chip), darunter kompakte Karten in 1–3 Spalten in einem Scrollbereich |
| Mini    | Kachel          | darunter                                                      | „k von n“ (heizen), Fußzeile „n Meldungen“ bzw. „Heizzonen heizen“, Warndreieck bei einer Meldung    |

- **Kompakte Karte:** Name mit Status-Chip, bei einer Meldung statt des Chips das Warndreieck (Störung gefüllt, Hinweis getönt); darunter Ist und Soll, keine ±. Ein Tipp öffnet den Eintrags-Dialog.
- **Kachel:** Ohne gemeldetes Ventil zeigt sie „– von n“. Die ganze Kachel ist ein Knopf und öffnet den Mini-Dialog (siehe [Mini-Dialog](#mini-dialog)).
- **Beispiele** (Inhaltsfläche nach Rahmen und Standard-Inhaltsabstand): Sechs Einträge zeigen Voll mit drei Spalten ab 761 × 401 px, mit zwei Spalten (drei Reihen) ab 504 px Breite. Einfach gilt ab 224 × 118 px; drei kompakte Spalten brauchen 693 px Breite, zwei 458 px. Die Startgröße ergibt 824 × 440 px: sechs Einträge in drei Spalten, Maßstab etwa 1,12. **Ab dem siebten Eintrag** passen bei der Startgröße nicht mehr alle Karten ohne Scrollen; das Widget zeigt Einfach, bis du es vergrößerst.

### Maßstab und Spalten

In Voll prüft das Widget 1, 2 und 3 Spalten (nie mehr Spalten als Einträge) und nimmt die Spaltenzahl, die den größten Maßstab erlaubt; bei Gleichstand die größere. Die Karten wachsen dann mit dem Maßstab und teilen sich die Höhe, die der Kartenkopf lässt; Kartenkopf, Kopfzeile der Karte und Kurzzeile wachsen gedämpft. In Einfach entscheidet zuerst der Inhalt: die meisten Spalten, die beim kleinsten Maßstab passen, dann der größte Maßstab dafür. Übergänge entfallen, wenn das System reduzierte Bewegung verlangt.

### Ansicht

`ansicht` begrenzt die Stufe nach oben: Mit `einfach` zeigt das Widget nie Voll, auch wenn die Fläche reicht. Die Begrenzung hebt nie an; ein kleines Widget bleibt Mini. Im Mini-Dialog gilt sie nicht.

### Rahmen und Größenstufe

Es zählt die Fläche nach dem Rahmen und dem Inhaltsabstand, ohne Ausgleich. Ein großes Padding, Kopf- oder Fußzeilentexte, eine Rahmenvorgabe aus dem [Theme-Studio](De-Theme-Studio.md#sektion-widget-rahmen), ein großer Inhaltsabstand oder große Ecken können das Widget deshalb eine Stufe tiefer setzen, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#rahmen-und-größenstufe). Vergrößere dann das Widget oder verringere Padding, Inhaltsabstand bzw. Eckradius.

## Mini-Dialog

In der Stufe Mini öffnen Tippen, Enter oder Leertaste auf der Kachel den Mini-Dialog mit der vollen Übersicht: Titelzeile mit dem Typnamen „Raumübersicht“ und Schließen-Knopf, Größe 848 × 504 px (die Startgröße ohne den Standard-Inhaltsabstand) innerhalb des Bildschirms. Im Dialog gilt die Regel nach der gemessenen Fläche ohne `ansicht`-Begrenzung und nie unter Einfach. Eine Karte im Mini-Dialog öffnet ihren Eintrags-Dialog darüber (siehe [Eintrags-Dialog](#eintrags-dialog)). Schließen, Theme und Eckeneinzug wie beim [Mini-Dialog des Raumthermostats](De-Heating-Thermostat-Widget.md#mini-dialog).

## Farben

Die Raumübersicht hat keine eigenen Farbfelder; sie folgt der Farbregel der Heizungs-Widgets, siehe die Farbtabelle unter [Farben](De-Heating-Thermostat-Widget.md#farben) beim Raumthermostat. In ihren eigenen Teilen heißt das:

- **Bedienakzent** (Primärfarbe): die ± und das Symbol im Kartenkopf. Das Öffnen-Symbol der Kachel bleibt gedämpft.
- **Textfarbe des Widgets:** Namen, Ist, Soll und Luftfeuchte.
- **Neutralstufe:** Beschriftungen wie „Sollwert“, die ruhige Kurzzeile und neutrale Chips ohne Kapsel.
- **Erhöhte Fläche** (siehe [Farben](De-Heating-Thermostat-Widget.md#farben) beim Raumthermostat): Jede Karte, voll wie kompakt, hebt sich durch einen Farbton mit einer feinen Haarlinie ab, nicht durch einen kräftigen Rand; die Soll-Leiste liegt als zweite, noch etwas stärker abgehobene Fläche darauf. Chips und Kurzzeile auf einer Karte werden über deren Fläche gemischt und lesen sich nie dunkler als sie.
- **Färbungen nur für Zustände:** „Heizt“ und „Boost“ als neutrale Kapsel ohne eigenen Farbton, „Fenster offen“ in der Infofarbe, Störung und Hinweis in der Fehlerfarbe (Meldungs-Chip, Kurzzeile, Warndreieck).
- **Keine Punkte** und kein Zustand am Kartenrand, auch nicht bei offenem Fenster. Die Karten sind keine Collection-Flächen; ihre Ecken folgen der Regel der Pills des Raumthermostats.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Kein Header und Kein Footer blenden nie den Kartenkopf aus.

## KI-Assistent

Die Raumübersicht findet der KI-Assistent von vis-2 im Set `vis-2-widgets-collection-heating`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#heizungs-widgets) beschrieben. Beispiel-Prompts:

- „Leg im Set `vis-2-widgets-collection-heating` eine Raumübersicht für Bad, Büro und Küche an.“
- „Lege in der View ‚Heizung‘ eine Raumübersicht aus dem Set `vis-2-widgets-collection-heating` mit allen Wandthermostaten im Erdgeschoss an.“
- „Ergänze in der Raumübersicht aus dem Set `vis-2-widgets-collection-heating` das Schlafzimmer als weitere Heizzone.“

Laut seinem Leitfaden legt der Assistent jede Heizzone als nummerierten Eintrag an (`soll1`, `ist1` …, Anzahl in `eintragAnzahl`), schreibt Namen in `bezeichnung1`, `bezeichnung2` …, die Ventile mit ihrer Heizzone in `ventil{m}Zone`, lässt die Wertezuordnungen leer und Kopf- und Fußzeile leer, solange du sie nicht verlangst. Das Vorfüllen läuft dabei nicht; der Assistent setzt jeden Datenpunkt selbst. Fehlen Objekt oder Wertezuordnung einer gebundenen Bedeutung, liest das Widget sie für die Einträge 1 bis `eintragAnzahl` selbst, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#vom-ki-assistenten-eingefügte-widgets), und schreibt nichts in die Widget-Daten.

## Annahmen

Folgende Angaben sind berechnet oder aus Quellen geschlossen, aber noch nicht im laufenden vis-2 gemessen:

- **Startgröße:** Dass 872 × 528 px mit sechs Heizzonen Voll in drei Spalten zeigt, ist aus den Teilgrößen berechnet und per Test gesichert, nicht gemessen.
- **Raster-Layout:** Breiter als eine Sektionsspalte (320–500 px) wird das Widget nur in einer Sektion, die mehrere Sektionsspalten überspannt. In einer einspaltigen Sektion zeigt es Einfach mit einer Spalte. Das folgt aus dem Quelltext von vis-2.
- **Bearbeitungsdauer:** Eine Bearbeitung im Panel soll auch bei neun Heizzonen höchstens etwa 2 s dauern.
- **Dialog-Stapel:** Fokusfalle, Escape und Fokus-Rückgabe des Eintrags-Dialogs über dem Mini-Dialog sind in der Testumgebung geprüft, nicht im Browser.
- **Mehrfach-Pick:** Die natürliche ID-Reihenfolge trifft bei Wandthermostaten nicht unbedingt deine Hausordnung; Hoch und Runter korrigieren sie.

## Verwandte Seiten

- [Raumthermostat](De-Heating-Thermostat-Widget.md) — Bindung, Wertezuordnung, Status und Farben einer Heizzone
- [Fußbodenheizung](De-Heating-Floor-Widget.md) — Verteiler mit Heizkreisen und denselben Heizzonen
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

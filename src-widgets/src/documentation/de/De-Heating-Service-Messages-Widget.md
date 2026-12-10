# Servicemeldungen

<img src="../img/collection-heating-service-messages.png" alt="Servicemeldungen" height="150">

## Beschreibung

Die Servicemeldungen sammeln die aktiven Meldungen vieler Geräte in einer Liste: Störungen zuerst, darin die neueste oben, dann die Hinweise. Jede Zeile nennt die Meldung, das Gerät mit seiner Unterzeile und seit wann sie gilt. Ein Tipp auf eine Zeile öffnet den vollen [Gerätestatus](De-Heating-Device-Status-Widget.md) dieses Geräts im Eintrags-Dialog.

Jedes Gerät ist ein Eintrag einer Liste, die du im Attributpanel anlegst, mit denselben Bedeutungen wie der Gerätestatus. Das Widget zeigt nur an; geschrieben wird nur, wenn du mit eingeschaltetem [Homematic-Zusatz](#homematic-zusatz) eine Servicemeldung quittierst.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer**, wie alle Heizungs-Widgets.
- **Palette:** Gruppe „Widget-Sammlung · Heizung“, technischer Name des Sets `vis-2-widgets-collection-heating`.
- **Überblick:** Alle Heizungs-Widgets, die unterstützte Gerätetechnik und ein Schnellstart stehen auf [Heizungs-Widgets](De-Heating-Overview.md).
- **Startgröße:** 520 × 480 px (kleinste Fläche der Start-Anordnung mit ungekürztem Kartenkopf in jeder Oberflächensprache plus Standard-Rahmen, Standard-Inhaltsabstand und Reserve für den größten [Eckeneinzug](De-Theme-Studio.md#eckeneinzug)), unabhängig von der Breite der View. Damit startet das Widget in Voll (siehe [Größenstufen](#größenstufen)). Im Raster-Layout belegt es eine Sektionsspalte.
- **Ohne Einträge** und mit ausgeschaltetem Zusatz zeigt das Widget den Hinweis „Geräte hinzufügen oder Servicemeldungen der Zentrale einschalten“.

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in drei Gruppen: der Bindung (Bezeichnung und Unterzeile des Widgets, die Liste der Geräte mit dem Detail des gewählten Eintrags und dessen Ventilen, der Duty Cycle der Zentrale), dem „Homematic-Zusatz“ (Schalter und Suchbereich) und der Gruppe „Servicemeldungen“ mit den Widget-Werten (`ansicht`, `inhaltsabstand`, `geraeteOhneMeldung`).

## Listen-Editor

### Liste der Geräte

Das Feld **Geräte** ist der Listen-Editor der [Raumübersicht](De-Heating-Room-Overview-Widget.md#listen-editor) mit Geräten statt Heizzonen: Hinzufügen, Mehrfach-Pick, Klonen, Entfernen, Hoch und Runter, je Aktion ein Schritt der Bearbeitungshistorie. Ohne Bezeichnung heißt ein Eintrag „Gerät n“. Die Reihenfolge der Liste ordnet gleichzeitige Meldungen, sonst nichts.

Gespeichert wird jedes Gerät n mit seiner Nummer vor jedem Suffix: `erreichbarkeit1`, `erreichbarkeit1Object`, `batterieSchwach1Zuordnung`, `bezeichnung1` … für das erste, `erreichbarkeit2` … für das zweite; die Anzahl steht in `eintragAnzahl`, höchstens 99. Entfernen, Klonen und Verschieben nummerieren alle späteren Einträge um, und der Gerätebezug der Ventile (`ventil{m}Zone`) folgt ihnen. Die Felder ohne Nummer bleiben leer.

### Mehrfach-Pick

Der Mehrfach-Pick wählt mehrere Erreichbarkeits-Datenpunkte auf einmal; jeder wird ein neuer Eintrag am Ende, in natürlicher ID-Reihenfolge, und wird vorgefüllt wie beim Pick der Erreichbarkeit im Detail. Die übrigen Regeln stehen unter [Mehrfach-Pick](De-Heating-Room-Overview-Widget.md#mehrfach-pick) der Raumübersicht.

### Detail eines Eintrags

Das Detail ist die Bindung des [Gerätestatus](De-Heating-Device-Status-Widget.md#binden-und-vorfüllen) für Eintrag n: die Erreichbarkeit als Haupt-Bedeutung, deren Pick das ganze Gerät samt Wertezuordnungen, Bezeichnung und Unterzeile vorfüllt (nur leere Felder, nur beim Pick im Editor), dann die Wartungs-Bedeutungen mit ihren Wertezuordnungen, gespeichert in `<bedeutung>{n}Zuordnung`. **Bezeichnung** `bezeichnung{n}` ist der Name des Geräts in seinen Zeilen, **Unterzeile** `unterzeile{n}` steht in seinen Zeilen hinter dem Namen und ist die zweite Zeile im Eintrags-Dialog. So bleiben zwei Geräte eines Raums unterscheidbar: Der Pick füllt den Raum als Bezeichnung und den Gerätenamen als Unterzeile vor. Ohne Bezeichnung nennen die Zeilen den Namen des Geräteobjekts über der Erreichbarkeit, ohne ihn „Gerät n“.

### Ventile im Detail

Unter dem Detail stehen die Ventile des gewählten Geräts wie in der Raumübersicht (siehe [Ventile im Detail](De-Heating-Room-Overview-Widget.md#ventile-im-detail)): je Ventil die Ventilöffnung `ventil{m}` und optional der Ventilzustand `ventilZustand{m}` samt Wertezuordnung, der Gerätebezug in `ventil{m}Zone`, die Anzahl in `ventilAnzahl`. Der Pick der Ventilöffnung füllt den Ventilzustand aus demselben Kanal vor. Ein gestörtes Ventil oder eine laufende Adaption wird eine Meldung des Geräts.

### Duty Cycle der Zentrale

Unter der Liste steht das Feld **Duty Cycle der Zentrale** `dutyCycleZentrale`: ein Datenpunkt des Widgets, nicht eines Geräts, ohne Nummer. Gebunden zeigt die Fußzeile „12 % Duty Cycle der Zentrale“, bis zur ersten Meldung „–“ statt des Werts. Das Feld wird nie vorgefüllt.

### Mehrere Widgets

Sind mehrere Servicemeldungen mit verschiedenen Listen ausgewählt, sind Aktionen, Detail und Ventile gesperrt wie in der [Raumübersicht](De-Heating-Room-Overview-Widget.md#mehrere-widgets).

## Homematic-Zusatz

Die Gruppe **Homematic-Zusatz** hat den Schalter **Servicemeldungen der Zentrale** (`servicemeldungenZentrale`, Standard aus) und, nur bei eingeschaltetem Schalter, das Textfeld **Suchbereich** (`suchbereich`, ohne Vorgabe). Eine Hinweisbox sagt, dass Quittieren an die Zentrale schreibt und ein leerer Suchbereich alle Homematic-Instanzen meint.

- **Was gelesen wird:** Datenpunkte, deren Name auf `_ALARM` endet und deren Werteliste genau 0, 1 und 2 hat, unter dem Suchbereich (dem Anfang einer Objekt-ID, z. B. `hm-rpc.1.`), leer unter allen `hm-rpc`-Instanzen. Gelistet werden offene (1) und quittierte (2) Meldungen; „seit“ ist ihre letzte Änderung.
- **Gerät:** Eine Servicemeldung gehört zum ersten Gerät der Liste, unter dessen Gerät einer seiner gebundenen Datenpunkte liegt, und wird mit dessen Meldungen zusammengelegt wie im [Gerätestatus](De-Heating-Device-Status-Widget.md#homematic-zusatz): eine Zeile je Ursache.
- **Fremde Geräte:** Servicemeldungen von Geräten, die nicht in der Liste stehen, bekommen eigene Zeilen mit dem Namen des Geräts aus der Zentrale. Sie lassen sich quittieren, öffnen aber keinen Eintrags-Dialog.
- **Quittieren:** Jede Zeile mit offener Servicemeldung endet mit „Quittieren“; der Knopf schreibt sofort, ohne Rückfrage, den Wert 2 mit `ack: false` in genau diesen `_ALARM`-Datenpunkt. Die Zeile bleibt gedämpft mit „Quittiert“ stehen, bis die Zentrale sie nicht mehr meldet.
- **Alle quittieren:** Solange eine Servicemeldung offen ist, steht in der Fußzeile „Alle quittieren“; der Knopf quittiert jede offene Servicemeldung der Liste.
- **Zentrale nicht erreichbar:** Antwortet die Suche 12 s lang nicht, steht über der Liste „Servicemeldungen der Zentrale nicht erreichbar“ statt „Keine Meldungen“.

**Achtung:** Quittieren schreibt an die echte Zentrale. Schalte den Zusatz nur ein, wenn das gewollt ist, und grenze den Suchbereich bei mehreren Zentralen ein.

## Widget-Werte

- **Ansicht** `ansicht`: `voll` (Standard) erlaubt alle Größenstufen, `einfach` begrenzt auf Einfach, siehe [Ansicht](#ansicht).
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): in Voll und Einfach ganz, in der Kachel halb, im Mini-Dialog und im Eintrags-Dialog ganz, wie beim [Gerätestatus](De-Heating-Device-Status-Widget.md#widget-werte).
- **Geräte ohne Meldung zeigen** `geraeteOhneMeldung` (Standard aus): Voll und der Mini-Dialog listen die Geräte der Liste, die keine Zeile haben, unter den Meldungen, siehe [Zeilen](#zeilen).

## Anzeige

### Kartenkopf

- **Name:** die Bezeichnung des Widgets, ohne sie der Typname „Servicemeldungen“.
- **Zweite Zeile** (nur in Voll, mit dem Symbol des Typs): die Unterzeile und „4 Meldungen an 3 Geräten“, fremde Geräte mitgezählt; ohne Meldung „5 Geräte · keine Meldungen“.
- **Meldungs-Chip** „1 Meldung“ bzw. „n Meldungen“: n zählt die Zeilen, gefüllt bei einer Störung, sonst getönt. Ohne Meldung gibt es keinen Chip.

### Zeilen

- **Eine Zeile je Gerät und Ursache:** jede aktive Meldung jedes Geräts nach der Meldungs-Regel des [Gerätestatus](De-Heating-Device-Status-Widget.md#meldungsbox); ein ruhiges Gerät hat keine Zeile.
- **Inhalt:** ein rundes Symbol mit Warndreieck in der Tönung der Meldung (Störung gefüllt, Hinweis getönt), der Text der Meldung und darunter „Gerät · seit“, etwa „Bad · seit 24.11., 21:40“; mit Unterzeile „Büro · Wandthermostat · seit 24.11., 21:40“. Zu lange Texte enden mit Auslassungszeichen.
- **Reihenfolge:** Störungen vor Hinweisen, darin die neueste zuerst; eine Meldung ohne bekannten Zeitpunkt steht am Ende ihrer Stufe. Bei Gleichstand gelten die Reihenfolge der Liste und der Vorrang der Ursachen.
- **Ohne Zeile** steht „Keine Meldungen“.
- **Geräte ohne Meldung zeigen:** Voll und der Mini-Dialog listen unter den Meldungen, abgesetzt unter „Geräte ohne Meldung“, die Geräte der Liste, die keine Zeile haben, in ihrer Reihenfolge; ohne Meldung steht diese Liste allein statt „Keine Meldungen“. Zeilen fremder Geräte und quittierte Servicemeldungen des Homematic-Zusatzes blenden sie nicht aus. Die Geräte stehen gedämpft wie eine Gruppe des Gerätestatus: auf einer Erhöhten Fläche, je Gerät der Name und darunter die Unterzeile, getrennt durch die Haarlinie, am Ende ein Pfeil. Ein Tipp öffnet den Gerätestatus des Geräts im Eintrags-Dialog. Einfach und die Kachel zeigen sie nicht.
- **Fußzeile:** der Duty Cycle der Zentrale, wenn gebunden, und „Alle quittieren“ mit dem Zusatz.

Gezählt wird aus den gemeldeten Werten, gespeichert wird nichts.

## Eintrags-Dialog

Ein Tipp auf die Zeile eines Geräts der Liste, oder Enter bzw. Leertaste auf der fokussierten Zeile, öffnet den Gerätestatus dieses Eintrags im Eintrags-Dialog: Titelzeile mit dem Typnamen „Gerätestatus“ und Schließen-Knopf, Größe 536 × 800 px wie der Mini-Dialog des Gerätestatus, mit dem Inhaltsabstand der Servicemeldungen. Er zeigt den vollen Inhalt des [Gerätestatus](De-Heating-Device-Status-Widget.md#anzeige) für dieses Gerät mit denselben Zeilen wie die Liste daneben, mit dem Zusatz also die Servicemeldungen aus dem Suchbereich der Servicemeldungen samt „Quittieren“; der Dialog sucht nichts eigenes. Dialog-Label und Kartenkopf nennen das Gerät wie seine Zeile: Bezeichnung, sonst Name des Geräteobjekts, sonst „Gerät n“. Schließen, Stapel über dem Mini-Dialog und das Verhalten im Editor wie beim [Eintrags-Dialog der Raumübersicht](De-Heating-Room-Overview-Widget.md#eintrags-dialog). „Quittieren“ und „Quittiert“ öffnen ihn nie.

## Größenstufen

Das Widget wählt seine Anordnung nach der gemessenen Inhaltsfläche, also nach Rahmen und Inhaltsabstand, wie der [Raumthermostat](De-Heating-Thermostat-Widget.md#größenstufen): keine Schrift unter 11 px, Maßstab höchstens 2,0.

### Stufen und Anordnungen

| Stufe   | gilt ab Inhaltsfläche | Inhalt                                                                                        |
| ------- | --------------------- | --------------------------------------------------------------------------------------------- |
| Voll    | 271 × 230 px          | Kartenkopf mit Symbol, zweiter Zeile und Chip, die Liste in einem Scrollbereich, die Fußzeile |
| Einfach | 218 × 123 px          | Kartenkopf als Zeile (Name und Chip), die erste Zeile und „und n weitere“                     |
| Mini    | darunter              | Kachel: die Zahl der Meldungen, Fußzeile „Meldungen“ in der Tönung der schwersten             |

- **Platz statt Zählung:** Die Stufe rechnet mit einer festen Reserve an Zeilen, nie mit den aktuellen Meldungen. Voll gilt, solange zwei Zeilen passen, und wählt den Maßstab für vier; mehr Zeilen scrollen, weniger lassen Platz. Eine kommende oder gehende Meldung ändert also weder Stufe noch Maßstab.
- **Mit dem Zusatz** reserviert jede Zeile Platz für „Quittieren“, und die Fußzeile erscheint; Voll braucht dann etwas mehr Breite.
- **Kachel:** Die ganze Kachel ist ein Knopf und öffnet den Mini-Dialog.
- **Startgröße:** 520 × 480 px ergeben im Standard-Rahmen eine Inhaltsfläche von 472 × 392 px, also Voll, auch mit „Quittieren“ des Zusatzes.

### Ansicht

`ansicht` begrenzt die Stufe nach oben: Mit `einfach` zeigt das Widget nie Voll, auch wenn die Fläche reicht. Die Begrenzung hebt nie an; ein kleines Widget bleibt Mini. Im Mini-Dialog gilt sie nicht.

### Rahmen und Größenstufe

Es zählt die Fläche nach dem Rahmen und dem Inhaltsabstand, ohne Ausgleich, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#rahmen-und-größenstufe).

## Mini-Dialog

In der Stufe Mini öffnen Tippen, Enter oder Leertaste auf der Kachel den Mini-Dialog mit der vollen Liste: Titelzeile mit dem Typnamen „Servicemeldungen“ und Schließen-Knopf, Größe 496 × 456 px (die Startgröße ohne den Standard-Inhaltsabstand) innerhalb des Bildschirms, ohne `ansicht`-Begrenzung und nie unter Einfach. Eine Zeile im Mini-Dialog öffnet ihren Eintrags-Dialog darüber. Schließen, Theme und Eckeneinzug wie beim [Mini-Dialog des Raumthermostats](De-Heating-Thermostat-Widget.md#mini-dialog).

## Farben

Die Servicemeldungen haben keine eigenen Farbfelder; sie folgen der Farbregel der Heizungs-Widgets, siehe [Farben](De-Heating-Thermostat-Widget.md#farben) beim Raumthermostat:

- **Störung und Hinweis** in der Fehlerfarbe: das runde Symbol der Zeile, der Meldungs-Chip und die Fußzeile der Kachel; quittierte Zeilen gedämpft.
- **Textfarbe des Widgets:** der Text der Meldung und der Name.
- **Neutralstufe:** die Zeile „Gerät · seit“, „Quittiert“, „Keine Meldungen“ und die Geräte ohne Meldung.
- **Bedienakzent:** das Symbol im Kartenkopf, „Quittieren“ und „Alle quittieren“.
- **Keine Punkte**, kein Zustandsrand und keine Warnfarbe.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Kein Header und Kein Footer blenden nie den Kartenkopf aus.

## KI-Assistent

Die Servicemeldungen findet der KI-Assistent von vis-2 im Set `vis-2-widgets-collection-heating`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#heizungs-widgets) beschrieben. Beispiel-Prompts:

- „Leg im Set `vis-2-widgets-collection-heating` Servicemeldungen für alle Heizkörperthermostate im Haus an.“
- „Lege in der View ‚Wartung‘ Servicemeldungen aus dem Set `vis-2-widgets-collection-heating` mit dem Badthermostat und dem Fußbodenaktor im OG an, dazu den Duty Cycle der Zentrale.“

Laut seinem Leitfaden legt der Assistent jedes Gerät als nummerierten Eintrag an (`erreichbarkeit1`, `batterieSchwach1` …, Anzahl in `eintragAnzahl`), Namen in `bezeichnung1`, `bezeichnung2` …, die Ventile mit ihrem Gerät in `ventil{m}Zone` und ihre Zustände in `ventilZustand{m}`, den Duty Cycle der Zentrale ohne Nummer in `dutyCycleZentrale`. Wertezuordnungen, Kopf- und Fußzeile lässt er leer; das Widget liest die fehlenden Objekte und Zuordnungen der Einträge 1 bis `eintragAnzahl` selbst. Den Homematic-Zusatz schaltet er nur ein, wenn du die Servicemeldungen der Zentrale verlangst; den Suchbereich setzt er nur, wenn du ihn nennst.

## Annahmen

Folgende Angaben sind berechnet oder aus Quellen geschlossen, aber noch nicht im laufenden vis-2 oder an einer Zentrale beobachtet:

- **Startgröße:** Dass 520 × 480 px Voll zeigen, ist aus den Teilgrößen berechnet und per Test gesichert, nicht gemessen.
- **Quittieren:** Dass der Wert 2 mit `ack: false` die Servicemeldung in der Zentrale quittiert, ist nicht an einer Zentrale geprüft.
- **Mehrfach-Pick:** Die natürliche ID-Reihenfolge trifft nicht unbedingt deine Hausordnung; Hoch und Runter korrigieren sie.

## Verwandte Seiten

- [Gerätestatus](De-Heating-Device-Status-Widget.md) — ein Gerät mit allen Zustandszeilen, auch im Eintrags-Dialog
- [Raumübersicht](De-Heating-Room-Overview-Widget.md) — Listen-Editor, Eintrags-Dialog und Mehrfach-Pick der Familie
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

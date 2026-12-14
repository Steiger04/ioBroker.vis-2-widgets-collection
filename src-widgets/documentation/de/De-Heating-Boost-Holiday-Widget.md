# Boost und Urlaub

<img src="../img/collection-heating-boost-holiday.png" alt="Boost und Urlaub" height="150">

## Beschreibung

Boost und Urlaub bündelt die beiden zeitlich begrenzten Übersteuerungen einer Heizzone auf zwei abgehobenen Flächen: links den Boost mit Ring, Dauer-Pills und „Boost starten“, rechts den Urlaub mit Schalter, Von und Bis, Pills für das Ende und der Urlaubstemperatur. Darüber stehen Kartenkopf und Hinweiszeile wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md).

Gebunden wird eine Heizzone wie beim Raumthermostat, über den Sollwert mit Vorfüllen, dazu drei weitere Bedeutungen. Geschrieben wird nur, was du startest oder einschaltest, immer in fester Reihenfolge.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer**, wie alle Heizungs-Widgets.
- **Palette:** Gruppe „Widget-Sammlung · Heizung“, technischer Name des Sets `vis-2-widgets-collection-heating`.
- **Überblick:** Alle Heizungs-Widgets, die unterstützte Gerätetechnik und ein Schnellstart stehen auf [Heizungs-Widgets](De-Heating-Overview.md).
- **Startgröße:** 872 × 520 px, unabhängig von der Breite der View: Im Standard-Rahmen zeigt das Widget dort Voll mit beiden Flächen nebeneinander, ungekürztem Kartenkopf und ungekürzten Dauer-Pills in jeder Oberflächensprache, auch unter dem größten [Eckeneinzug](De-Theme-Studio.md#eckeneinzug) der Theme-Ecken (siehe [Größenstufen](#größenstufen)). Im Raster-Layout belegt es die ganze Breite seiner Sektion.
- **Ohne gebundenen Sollwert** zeigt das Widget den Hinweis „Heizzone binden“.

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in zwei Gruppen: der Bindung (Datenpunkte, Wertezuordnungen, Bezeichnung, Unterzeile, Ventile) und der Gruppe „Boost und Urlaub“ mit den Widget-Werten (`komfort`, `absenk`, `ansicht`, `inhaltsabstand`).

## Binden und Vorfüllen

Die Bindung ist die des Raumthermostats mit dem Sollwert `soll` als Haupt-Bedeutung: Sein Pick füllt die übrigen Bedeutungen des Geräts samt Wertezuordnung vor, dazu Bezeichnung und Unterzeile, nur leere Felder und nur beim Pick im Editor. Bedeutungen, Rollen-Weg, Hinweistabelle, Wertezuordnung und Ventile siehe [Binden und Vorfüllen](De-Heating-Thermostat-Widget.md#binden-und-vorfüllen) und [Wertezuordnung](De-Heating-Thermostat-Widget.md#wertezuordnung) beim Raumthermostat. Dazu kommen drei Bedeutungen:

| Feld               | Bedeutung                              | Werttyp        | Wertezuordnung |
| ------------------ | -------------------------------------- | -------------- | -------------- |
| `boostDauer`       | Boost-Dauer, vor dem Start geschrieben | Zahl           | Einheit        |
| `urlaubBeginn`     | Beginn des Urlaubs                     | Zahl oder Text | Zeitformat     |
| `urlaubTemperatur` | Temperatur während des Urlaubs         | Zahl           | –              |

- **Boost-Dauer:** Die Einheit (Sekunden oder Minuten) setzt du in der Wertezuordnung. Die Hinweistabelle kennt keine Boost-Dauer: Bei HmIP ist die Boost-Dauer ein Geräteparameter, kein Datenpunkt. Die Boost-Dauer bindest du deshalb von Hand, wenn dein Gerät sie als schreibbaren Datenpunkt hat.
- **Urlaubsbeginn:** Zeitformat wie beim Urlaubsende (Zeitstempel, ISO 8601 oder ein Muster). Die Hinweistabelle ordnet `PARTY_TIME_START` im Klimakanal eines HmIP-Wandthermostats zu, mit dem Muster `YYYY_MM_DD HH:mm`.
- **Urlaubstemperatur:** Die Hinweistabelle ordnet `PARTY_SET_POINT_TEMPERATURE` zu. Bei HmIP ist dieser Datenpunkt nur lesbar; dann schreibt das Widget die Urlaubstemperatur als Sollwert (siehe [Schreibfolge](#schreibfolge)).

## Widget-Werte

- **Komforttemperatur** `komfort` (Standard 21) und **Absenktemperatur** `absenk` (Standard 17): Die Urlaubstemperatur eines neuen Urlaubs beginnt bei `absenk`.
- **Ansicht** `ansicht`: `voll` (Standard) erlaubt alle Größenstufen, `einfach` begrenzt auf Einfach, siehe [Ansicht](#ansicht).
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): in Voll und Einfach ganz, in der Kachel halb, im Mini-Dialog ganz, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#widget-werte).

## Anzeige

### Kartenkopf und Hinweiszeile

- **Name:** die Bezeichnung, ohne sie der Typname „Boost und Urlaub“; darunter die Unterzeile.
- **Chip:** nach dem [Status-Chip](De-Heating-Thermostat-Widget.md#status-chip) des Raumthermostats. „Boost“ steht als neutrale Kapsel, „Urlaub“ neutral ohne Kapsel. Ein geplanter Urlaub ändert den Chip noch nicht.
- **Hinweiszeile:** die [Hinweiszeile](De-Heating-Thermostat-Widget.md#hinweiszeile) des Raumthermostats.

### Boost

- **Ring:** Läuft ein Boost mit bekannter Restzeit, zeigt der Ring die Restzeit und den verbleibenden Anteil; zwischen zwei Meldungen zählt er selbst herunter. Ohne bekannte Restzeit ist er voll und nennt „Boost“. Ohne laufenden Boost bleibt die Spur leer und zeigt die Dauer, die ein Start nähme, sonst „–“.
- **Dauer-Pills** 5, 10, 15 und 30 min gibt es nur mit schreibbarer, gebundener Boost-Dauer samt Einheit. Jede schreibt ihre Minuten in dieser Einheit; eine Pill, deren Gerätewert außerhalb der Grenzen der Boost-Dauer liegt, entfällt. Die gemeldete Dauer wählt ihre Pill vor; die Wahl wird nie gespeichert. Ohne Pills steht dort „Dauer wie am Gerät eingestellt“. Während der Boost läuft oder geschrieben wird, sind die Pills gesperrt.
- **Knopf:** „Boost starten“ schreibt die Dauer der gewählten Pill (falls eine gewählt ist), dann Boost = an. „Boost beenden“ schreibt wie beim Raumthermostat „Boost beenden“, wenn gebunden, sonst Boost = aus. Ohne schreibbares Ziel fehlt der Knopf, die Fläche zeigt nur an.

### Urlaub

- **Schalter:** an, solange ein Urlaub läuft oder geplant ist (der gemeldete Beginn liegt noch vor dir). Kann er gerade nicht umgeschaltet werden, ist er gesperrt und der Grund steht daneben.
- **Statuszeile:** „Geplant ab Fr., 27.11., 14:00 bis So., 29.11., 18:00“ bzw. „Läuft bis So., 29.11., 18:00“, sonst keine.
- **Von** gibt es nur mit schreibbarem Urlaubsbeginn samt Zeitformat; ohne ihn beginnt der Urlaub sofort. **Bis** ist Pflicht. Beide sind Datums- und Zeitfelder; Monats- und Wochentagsnamen und die Texte der Auswahl folgen der Sprache von vis-2, ebenso die 12- oder 24-Stunden-Uhr. Im Mini-Dialog öffnet sich die mobile Form, sonst die Form je nach Gerät.
- **Pills** „Wochenende“, „1 Woche“ und „2 Wochen“ setzen Bis auf 2, 7 bzw. 14 Tage nach dem Beginn (ohne Von nach jetzt); die Pill, die zu Bis passt, steht im Bedienakzent.
- **Temperatur** auf einer Stepper-Leiste mit − und +.
- **Entwurf:** Solange der Urlaub aus ist, schreiben Von, Bis, Pills und Temperatur nichts; sie bilden einen Entwurf, den erst der Schalter schreibt. Läuft oder ist ein Urlaub geplant, füllen seine gemeldeten Werte den Entwurf.

### Prüfungen

Der Schalter bleibt gesperrt, solange eine Prüfung nicht erfüllt ist, und nennt den Grund:

- ohne Bis: „Wähle, wann der Urlaub endet“;
- Bis weniger als 1 Stunde nach dem Beginn: „Der Urlaub muss mindestens 1 Stunde nach dem Beginn enden“;
- Von mehr als 5 Minuten in der Vergangenheit: „Der Beginn liegt in der Vergangenheit“ (Geräte verwerfen Zeiten hinter sich).

### Schreibfolge

Einschalten schreibt der Reihe nach, jeden Schritt erst nach dem vorigen:

1. Urlaubsbeginn (nur mit schreibbarem Beginn), im gespeicherten Zeitformat
2. Urlaubsende, im gespeicherten Zeitformat
3. Urlaubstemperatur, wenn schreibbar
4. der Auslöser: Urlaub = an, wenn schreibbar; sonst die erste schreibbare Betriebsart („Betriebsart setzen“, dann „Betriebsart“), die Urlaub zuordnet. Bei HmIP kennt `CONTROL_MODE` nur Auto und Manuell, der Urlaub startet über `SET_POINT_MODE` = 2.
5. ohne schreibbare Urlaubstemperatur zuletzt der Sollwert mit der Urlaubstemperatur: Bei HmIP übernimmt das Gerät den Sollwert als Urlaubstemperatur, solange die Betriebsart Urlaub meldet.

- **Ändern:** Änderst du Bis, die Temperatur oder den Beginn eines geplanten Urlaubs, schreibt das Widget sofort die ganze Folge erneut. Der Beginn eines laufenden Urlaubs bleibt.
- **Ausschalten:** Urlaub = aus, wenn schreibbar, sonst zurück auf Auto (sonst Manuell) über die Betriebsart, wie der Raumthermostat einen Urlaub beendet. Das verwirft auch einen geplanten Urlaub.
- **Gesperrt während des Schreibens:** Boost und Urlaub teilen einen Schreibweg. Solange eine Folge läuft, sind alle Bedienelemente beider Flächen gesperrt.

### Nur Anzeige

Planbar ist ein Urlaub nur mit schreibbarem Urlaubsende samt Zeitformat und einem Auslöser. Fehlt eines davon, zeigt die Fläche nur Schalter und Statuszeile, und eine Hinweisbox im Panel unter der Urlaubstemperatur sagt: „Der Urlaub wird hier nur angezeigt: Planen braucht ein schreibbares Urlaubsende mit Zeitformat und einen schreibbaren Urlaub oder eine Betriebsart, die Urlaub annimmt.“

## Größenstufen

Das Widget wählt seine Anordnung nach der gemessenen Inhaltsfläche, also nach Rahmen und Inhaltsabstand, wie der [Raumthermostat](De-Heating-Thermostat-Widget.md#größenstufen): ± nie unter 40 px (die Tasten treffen mindestens 44 px), keine Schrift unter 11 px, Maßstab höchstens 2,0.

### Stufen und Anordnungen

| Stufe   | Anordnung     | gilt ab Inhaltsfläche | Inhalt                                                                             |
| ------- | ------------- | --------------------- | ---------------------------------------------------------------------------------- |
| Voll    | nebeneinander | 785 × 396 px          | Kartenkopf, Hinweiszeile, Boost links, Urlaub rechts                               |
| Voll    | gestapelt     | 426 × 664 px          | Kartenkopf, Hinweiszeile, Boost oben, Urlaub darunter, beide über die ganze Breite |
| Einfach | Zeilen        | 293 × 123 px          | Kartenkopf als Zeile (Name und Chip), eine Zeile Boost und eine Zeile Urlaub       |
| Mini    | Kachel        | darunter              | die laufende Übersteuerung, sonst „Kein Boost, kein Urlaub“                        |

- **Anordnung:** Passen beide Voll-Anordnungen, zeichnet die mit dem größeren Maßstab, bei Gleichstand nebeneinander.
- **Einfach:** Die Zeile Boost zeigt den Text des Rings und den Knopf; „Boost starten“ startet mit der gewählten bzw. gemeldeten Dauer, sonst mit der des Geräts. Die Zeile Urlaub zeigt die Statuszeile und „Urlaub beenden“; ohne aktiven Urlaub öffnet „Urlaub planen“ Voll im Mini-Dialog, weil die Daten nicht in eine Zeile passen.
- **Kachel:** Boost vor Urlaub, wie der Status-Chip sie ordnet; ein geplanter Urlaub steht in ihrer Fußzeile. Ein Tipp öffnet den Mini-Dialog.
- **Startgröße:** 872 × 520 px ergeben im Standard-Rahmen eine Inhaltsfläche von 824 × 432 px, genug für Voll nebeneinander mit allen Bedeutungen gebunden. Auch unter dem größten Eckeneinzug (alle Theme-Ecken 96 px, vis-2-Radius 0) bleiben 791 × 399 px, also Voll; ohne diese Reserve fiele das Widget mit den Theme-Ecken 96/0 auf Einfach, weil Voll nebeneinander schon beim kleinsten Maßstab 785 × 396 px braucht. Die Boost-Fläche ist dabei so breit, dass ihre vier Dauer-Pills in der längsten Oberflächensprache („30 Min.“) ungekürzt stehen, mindestens 300 px mal Maßstab. Gestapelt braucht im Standard-Rahmen etwa 480 × 752 px Widgetgröße.

### Ansicht

`ansicht` begrenzt die Stufe nach oben: Mit `einfach` zeigt das Widget nie Voll, auch wenn die Fläche reicht. Die Begrenzung hebt nie an; ein kleines Widget bleibt Mini. Im Mini-Dialog gilt sie nicht.

### Rahmen und Größenstufe

Es zählt die Fläche nach dem Rahmen und dem Inhaltsabstand, ohne Ausgleich, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#rahmen-und-größenstufe). Schalter und Datumsfelder behalten die Größe des Themes, gleich bei welchem Maßstab.

## Mini-Dialog

In der Stufe Mini und mit „Urlaub planen“ in Einfach öffnet sich der Mini-Dialog mit dem vollen Inhalt: Titelzeile mit dem Typnamen „Boost und Urlaub“ und Schließen-Knopf, Größe 848 × 496 px innerhalb des Bildschirms, ohne `ansicht`-Begrenzung und nie unter Einfach. Kachel und „Urlaub planen“ öffnen denselben Dialog; zeigt er Einfach, bietet er kein „Urlaub planen“. Beim Schließen kehrt der Fokus zu dem zurück, was den Dialog geöffnet hat. Schließen, Theme und Eckeneinzug sonst wie beim [Mini-Dialog des Raumthermostats](De-Heating-Thermostat-Widget.md#mini-dialog).

## Farben

Boost und Urlaub hat keine eigenen Farbfelder; es folgt der Farbregel der Heizungs-Widgets, siehe [Farben](De-Heating-Thermostat-Widget.md#farben) beim Raumthermostat:

- **Bedienakzent:** die gewählten Pills, die Knöpfe, der Schalter, − und + der Stepper-Leiste und das Symbol im Kartenkopf.
- **Textfarbe des Widgets:** Ring, Werte und Temperatur.
- **Neutralstufe:** Beschriftungen wie „Von“ und „Bis“, die Statuszeile und „Dauer wie am Gerät eingestellt“; als Linie der erhöhten Fläche der Rand der ruhenden Dauer-Pills und der Felder Von und Bis.
- **Erhöhte Fläche:** Boost und Urlaub liegen je als abgehobene Fläche auf der Karte, die Stepper-Leiste als zweite Ebene darauf.
- **Zustände:** „Boost“ als neutrale Kapsel, „Urlaub“ neutral ohne Kapsel; Störung und Hinweis in der Hinweiszeile in der Fehlerfarbe. Keine Punkte, keine Warnfarbe.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Kein Header und Kein Footer blenden nie den Kartenkopf aus.

## KI-Assistent

Boost und Urlaub findet der KI-Assistent von vis-2 im Set `vis-2-widgets-collection-heating`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#heizungs-widgets) beschrieben. Beispiel-Prompts:

- „Leg im Set `vis-2-widgets-collection-heating` Boost und Urlaub für das Wohnzimmer an.“
- „Lege in der View ‚Heizung‘ Boost und Urlaub aus dem Set `vis-2-widgets-collection-heating` für das Wandthermostat im Bad an, mit Boost-Dauer und Urlaubsbeginn.“

Laut seinem Leitfaden setzt der Assistent die Datenpunkte der Bedeutungen selbst, auch `boostDauer`, `urlaubBeginn` und `urlaubTemperatur`, lässt die Wertezuordnungen leer und schreibt den Raumnamen in `bezeichnung`. An `boostDauer` bindet er nur eine echte Boost-Dauer, nie die Dauer eines zeitbegrenzten Sollwerts (bei HmIP `DURATION_VALUE`); ohne eine solche bleibt `boostDauer` leer. Das Widget liest Objekte und Zuordnungen selbst, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#vom-ki-assistenten-eingefügte-widgets). Einheiten und Zeitformate erkennt es nur bei Geräten der Hinweistabelle; bei anderen setzt du sie im Editor. Ohne Einheit der Boost-Dauer gibt es keine Dauer-Pills, und ein Boost startet mit der Dauer des Geräts.

## Annahmen

Folgende Angaben sind berechnet oder aus Quellen geschlossen, aber noch nicht am Gerät beobachtet:

- **Urlaub bei HmIP:** Dass das Gerät nach `SET_POINT_MODE` = 2 den zuletzt geschriebenen Sollwert als Urlaubstemperatur übernimmt, ist aus den Quellen geschlossen, nicht am Gerät beobachtet.
- **Startgröße:** Dass 872 × 520 px Voll zeigen, auch unter dem größten Eckeneinzug, ist aus den Teilgrößen berechnet und per Test gesichert, nicht gemessen.

## Verwandte Seiten

- [Raumthermostat](De-Heating-Thermostat-Widget.md) — Bindung, Wertezuordnung, Status-Chip und Boost der Heizzone
- [Verlauf](De-Heating-History-Widget.md) — Ist, Soll und Ventil derselben Heizzone aus der Aufzeichnung
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

# Gerätestatus

<img src="../img/collection-heating-device-status.png" alt="Gerätestatus" height="150">

## Beschreibung

Der Gerätestatus zeigt ein Gerät mit seinem Zustand: oben die Meldungen, die gerade aktiv sind, darunter Zustandszeilen in zwei Gruppen, „Funk und Energie“ und „Ventil und Gerät“. Du siehst auf einen Blick, ob ein Thermostat erreichbar ist, wie gut sein Funk ist, ob die Batterie reicht, ob er seine Konfiguration übernommen hat und ob ein Ventil seine Adaption schafft.

Das Widget zeigt nur an. Es kennt keine Gerätetechnik und liest wie der [Raumthermostat](De-Heating-Thermostat-Widget.md) die gespeicherten Bindungen und Wertezuordnungen. Eine Zeile erscheint nur, wenn ihre Bedeutung gebunden ist. Geschrieben wird nur, wenn du mit eingeschaltetem [Homematic-Zusatz](#homematic-zusatz) eine Servicemeldung quittierst.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer**, wie alle Heizungs-Widgets.
- **Palette:** Gruppe „Widget-Sammlung · Heizung“, technischer Name des Sets `vis-2-widgets-collection-heating`.
- **Überblick:** Alle Heizungs-Widgets, die unterstützte Gerätetechnik und ein Schnellstart stehen auf [Heizungs-Widgets](De-Heating-Overview.md).
- **Startgröße:** 560 × 824 px (kleinste Fläche der Start-Anordnung mit ungekürztem Kartenkopf in jeder Oberflächensprache plus Standard-Rahmen, Standard-Inhaltsabstand und Reserve für den größten [Eckeneinzug](De-Theme-Studio.md#eckeneinzug)), unabhängig von der Breite der View. Damit startet das Widget in Voll, auch mit allen Meldungen, „Quittieren“ und der nicht erreichbaren Zentrale (siehe [Größenstufen](#größenstufen)). Im Raster-Layout belegt es eine Sektionsspalte.
- **Ohne gebundene Erreichbarkeit** zeigt das Widget den Hinweis „Gerät binden“.

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in drei Gruppen: der Bindung (Datenpunkte, Wertezuordnungen, Bezeichnung, Unterzeile, Ventile), dem „Homematic-Zusatz“ (Servicemeldungen der Zentrale) und der Gruppe „Gerätestatus“ mit den Widget-Werten (`ansicht`, `inhaltsabstand`).

## Binden und Vorfüllen

### Die Bedeutungen

Gebunden wird ein Gerät über seine Bedeutungen. Haupt-Bedeutung ist die Erreichbarkeit `erreichbarkeit`, alle übrigen sind optional. Eine ungebundene Bedeutung entfällt in der Anzeige, auch ihre Zeile.

| Feld                                 | Bedeutung                                          | Werttyp  | Wertezuordnung |
| ------------------------------------ | -------------------------------------------------- | -------- | -------------- |
| `erreichbarkeit`                     | Erreichbarkeit des Geräts (Haupt-Bedeutung)        | beliebig | ja             |
| `funkausfallFrueher`                 | Früherer Funkausfall                               | beliebig | ja             |
| `funkGeraet`                         | Funkpegel am Gerät, in dBm                         | Zahl     | –              |
| `funkZentrale`                       | Funkpegel an der Zentrale, in dBm                  | Zahl     | –              |
| `dutyCycle`                          | Duty Cycle des Geräts (Sendezeit-Grenze)           | beliebig | ja             |
| `batterieSchwach`                    | Batterie schwach                                   | beliebig | ja             |
| `batteriestand`                      | Batteriestand                                      | Zahl     | –              |
| `konfigurationAusstehend`            | Konfiguration ausstehend                           | beliebig | ja             |
| `firmware`                           | Firmware-Update                                    | beliebig | ja             |
| `frostschutz`                        | Frostschutz                                        | beliebig | ja             |
| `fehlercode`                         | Fehlercode                                         | Zahl     | ja             |
| `ventil1`, `ventil2` …               | Ventilöffnung, siehe [Ventile](#ventile)           | Zahl     | –              |
| `ventilZustand1`, `ventilZustand2` … | Ventilzustand je Ventil, siehe [Ventile](#ventile) | beliebig | ja             |

Gespeichert wird jede Bedeutung wie beim Raumthermostat mit ihrem Objekt (`<bedeutung>Object`) und, wo feste Werte gelten, ihrer Wertezuordnung (`<bedeutung>Zuordnung`).

### Vorfüllen über die Erreichbarkeit

Wählst du im Editor den Datenpunkt der Erreichbarkeit, füllt das Widget die übrigen Bedeutungen des Geräts samt Wertezuordnung vor, dazu Bezeichnung (Raum) und Unterzeile (Gerätename). Es gelten die Regeln des Raumthermostats — nur leere Felder, nur beim Pick im Editor, Rollen-Weg vor Hinweistabelle, ein mehrdeutiges Feld bleibt leer und eine Hinweisbox nennt die Kandidaten —, siehe [Binden und Vorfüllen](De-Heating-Thermostat-Widget.md#binden-und-vorfüllen). Wählst du eine einzelne andere Bedeutung, füllt ihr Pick nur ihre eigene Wertezuordnung vor.

Der Rollen-Weg erkennt die Erreichbarkeit (`indicator.reachable`, `indicator.unreach`, `indicator.maintenance.unreach`), „Batterie schwach“ (`indicator.lowbat`, `indicator.maintenance.lowbat`) und den Batteriestand (`value.battery`, `value.voltage` neben „Batterie schwach“). Für die übrigen Wartungs-Bedeutungen gibt es keine Standardrolle; sie findet nur die Hinweistabelle. Sie vergleicht Datenpunktname und Kanaltyp; für die Wartung kennt sie den Wartungskanal `MAINTENANCE` (Kanal 0 jedes Homematic-Geräts):

| Datenpunkt       | Bedeutung                 | Zuordnung                         |
| ---------------- | ------------------------- | --------------------------------- |
| `CONFIG_PENDING` | `konfigurationAusstehend` | Ausstehend `true`, OK `false`     |
| `RSSI_DEVICE`    | `funkGeraet`              | –                                 |
| `RSSI_PEER`      | `funkZentrale`            | –                                 |
| `DUTY_CYCLE`     | `dutyCycle`               | Erreicht `true`, OK `false`       |
| `UPDATE_PENDING` | `firmware`                | Verfügbar `true`, Aktuell `false` |
| `ERROR_CODE`     | `fehlercode`              | Keiner `0` (Vorgabe)              |
| `STICKY_UNREACH` | `funkausfallFrueher`      | Ja `true`, Nein `false`           |

Dazu `FROST_PROTECTION` → `frostschutz` (Aktiv `true`, Aus `false`) im Klimakanal eines HmIP-Wandthermostats (`HEATING_CLIMATECONTROL_TRANSCEIVER`) und in jedem Kreiskanal eines HmIP-Fußbodenaktors (`CLIMATECONTROL_FLOOR_TRANSCEIVER`). Beim Fußbodenaktor gibt es ihn je Kreis; das Feld bleibt dann leer, und die Hinweisbox nennt die Kandidaten. Ein Gerät ohne Homematic-Namen bindest du von Hand; eine Bedeutung mit generischer Rolle wie `indicator` bekommt keine Zuordnung und zeigt ihren Rohwert, bis du die Zuordnung im Panel setzt.

### Ventile

Die Ventile stehen als kleine Liste unter den Bedeutungen, wie beim Raumthermostat: **Ventil hinzufügen** legt ein Ventil an, je Ventil wählst du den Datenpunkt der Ventilöffnung und optional den des Ventilzustands. Gespeichert werden `ventil1`, `ventil2` … samt Objekt, die Anzahl `ventilAnzahl` und je Ventil `ventilZustand{m}` samt Objekt und Wertezuordnung. Einen Zonenbezug gibt es hier nicht: Alle Ventile gehören zum Gerät. Wählst du die Ventilöffnung, füllt das Widget den Ventilzustand aus demselben Kanal vor, wenn dort genau ein passender Datenpunkt steht (siehe [Ventile](De-Heating-Thermostat-Widget.md#ventile) beim Raumthermostat). Den Ventilteil gibt es nur bei Geräten mit Ventilen.

## Wertezuordnung

Zeilen, „Nicht vorhanden“, „Wert umkehren“ und die Hinweisbox ohne erkannte Zuordnung funktionieren wie beim Raumthermostat, siehe [Wertezuordnung](De-Heating-Thermostat-Widget.md#wertezuordnung). Die neuen Bedeutungen haben diese neutralen Werte:

| Bedeutung                 | neutrale Werte                    | Zusatz                                          |
| ------------------------- | --------------------------------- | ----------------------------------------------- |
| `konfigurationAusstehend` | Ausstehend, OK                    | –                                               |
| `dutyCycle`               | Erreicht, OK                      | –                                               |
| `firmware`                | Verfügbar, Aktuell                | –                                               |
| `frostschutz`             | Aktiv, Aus                        | –                                               |
| `fehlercode`              | Keiner                            | Vorgabe `0`; jeder andere Wert ist eine Störung |
| `funkausfallFrueher`      | Ja, Nein                          | –                                               |
| `ventilZustand{m}`        | Justiert, Adaption läuft, Störung | –                                               |

Gespeichert werden die Schlüssel `ausstehend`, `ok`, `erreicht`, `verfuegbar`, `aktuell`, `aktiv`, `aus`, `keiner`, `ja`, `nein`, `justiert`, `adaption` und `stoerung`. Fehlercodes unterscheiden sich je Gerät: Benannt ist nur „Keiner“; findet der Pick keine Zuordnung, speichert er „Keiner“ = `0`.

## Homematic-Zusatz

Die Gruppe **Homematic-Zusatz** hat einen Schalter **Servicemeldungen der Zentrale** (`servicemeldungenZentrale`, Standard aus). Eingeschaltet liest das Widget die Servicemeldungen, die die Homematic-Zentrale zu diesem Gerät führt, und legt sie mit seinen eigenen Meldungen zusammen. Eine Hinweisbox sagt, dass Quittieren an die Zentrale schreibt.

- **Welches Gerät:** Das Widget sucht unter der ID der Erreichbarkeit ohne Kanal und Datenpunkt (z. B. `hm-rpc.1.000A0000000B01.`) nach Datenpunkten, deren Name auf `_ALARM` endet und deren Werteliste genau 0, 1 und 2 hat, einmal beim Einbinden. Zum Gerät gehört eine Servicemeldung, wenn einer seiner gebundenen Datenpunkte unter ihrem Gerät liegt, nicht nur die Erreichbarkeit. Ist die Erreichbarkeit nicht gebunden, liest der Zusatz nichts; eine Hinweisbox im Panel bittet dann, sie zu binden.
- **Zusammenlegen:** Eine Servicemeldung, deren ID die gebundene ID plus `_ALARM` ist, gehört zur Meldung derselben Ursache: „Nicht erreichbar“ und `UNREACH_ALARM` sind eine Zeile, „seit“ ist das frühere der beiden. Servicemeldungen ohne gebundene Bedeutung bekommen eigene Zeilen mit einem Text aus ihrem Namen (`UNREACH`, `STICKY_UNREACH`, `LOW_BAT` bzw. `LOWBAT`, `CONFIG_PENDING`, `UPDATE_PENDING` übersetzt, sonst der Datenpunktname ohne `_ALARM`), getönt nach der Ursache ihres Namens, sonst als Hinweis.
- **Quittieren:** Jede Zeile mit Servicemeldung hat den Knopf „Quittieren“. Er schreibt sofort, ohne Rückfrage, den Wert 2 mit `ack: false` in diesen `_ALARM`-Datenpunkt. Meldet die Zentrale 2, bleibt die Zeile gedämpft mit „Quittiert“ stehen, bis die Ursache weg ist.
- **Zentrale nicht erreichbar:** Antwortet die Suche 12 s lang nicht, sagt die Meldungsbox „Servicemeldungen der Zentrale nicht erreichbar“ statt „Alles in Ordnung“.

**Achtung:** Quittieren schreibt an die echte Zentrale. Schalte den Zusatz nur ein, wenn das gewollt ist.

## Widget-Werte

- **Ansicht** `ansicht`: `voll` (Standard) erlaubt alle Größenstufen, `einfach` begrenzt auf Einfach, siehe [Ansicht](#ansicht).
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): Abstand zwischen Kartenrand und Inhalt in Abstandseinheiten des Themes (0–4), in Voll und Einfach ganz, in der Kachel halb, im Mini-Dialog ganz. Mit Eckradius im Theme gilt je Seite das Größere aus Inhaltsabstand und [Eckeneinzug](De-Theme-Studio.md#eckeneinzug).

## Anzeige

### Kartenkopf

- **Name:** die Bezeichnung, ohne sie der Name des Geräts (das nächste Objekt vom Typ Gerät über dem Datenpunkt der Erreichbarkeit), ohne Gerät der Typname „Gerätestatus“.
- **Zweite Zeile:** die Unterzeile.
- **Chip** der schwersten Meldung mit ihrem Kurztext, etwa „Ventil gestört“: gefüllt bei einer Störung, getönt bei einem Hinweis. Ohne Meldung gibt es keinen Chip.

### Meldungsbox

Unter dem Kartenkopf steht je aktiver Meldung eine Fläche in ihrer Tönung (Störung gefüllt, Hinweis getönt) mit Warndreieck, Text und „Seit 09:00“ (heute nur die Uhrzeit, sonst Tag, Monat und Uhrzeit). Ohne Meldung steht dort ruhig „Alles in Ordnung“ mit Häkchen.

| Stufe   | Meldung                                                | Kurztext im Chip           |
| ------- | ------------------------------------------------------ | -------------------------- |
| Störung | „Kein Funkkontakt“ (Erreichbarkeit)                    | „Nicht erreichbar“         |
| Störung | „Ventil gestört“ (ein Ventilzustand Störung)           | „Ventil gestört“           |
| Störung | „Ventil-Adaption läuft“ (ein Ventilzustand Adaption)   | „Ventil-Adaption“          |
| Störung | „Fehlercode 3“ (jeder Fehlercode außer „Keiner“)       | „Fehler 3“                 |
| Hinweis | „Batterie schwach, bald wechseln“                      | „Batterie schwach“         |
| Hinweis | „Konfiguration noch nicht übernommen, Gerät aufwecken“ | „Konfiguration ausstehend“ |
| Hinweis | „Duty-Cycle-Grenze erreicht, Senden pausiert“ (Gerät)  | „Duty Cycle erreicht“      |

Die Reihenfolge der Tabelle ist der Vorrang. Ventilstörung und Adaption sind je eine Meldung, gleich wie viele Ventile sie haben; „seit“ ist dann das früheste. Ein Fehlercode erscheint mit der Beschriftung seiner Werteliste, sonst als Zahl. Eine Meldung entsteht nur aus einem gemeldeten Wert mit Zuordnung; ein Wert ohne Zuordnung oder ein noch nicht gemeldeter macht keine.

### Zustandszeilen

- **Funk und Energie:** Erreichbarkeit, Früherer Funkausfall, Funk am Gerät, Funk an der Zentrale, Duty Cycle, Batterie.
- **Ventil und Gerät:** je Ventil eine Zeile „Ventil m“ mit Öffnung und Zustand (der Zustand nur, wenn gebunden), dann Frostschutz, Konfiguration, Firmware-Update, Fehlercode.
- **Werte:** Funk in dBm mit Einheit; die Batterie als Batteriestand mit der Einheit des Datenpunkts, ohne Batteriestand „Schwach“ bzw. „OK“; Zuordnungswerte übersetzt, ein Gerätewert ohne Zuordnung mit der Beschriftung seiner Werteliste, sonst als Rohwert; ein noch nicht gemeldeter Wert „–“.
- **Tönung:** Ein Wert, der eine Meldung macht, steht als Kapsel in deren Tönung, etwa „Störung“ am Ventil oder „Ausstehend“ an der Konfiguration; die Batterie ist getönt, solange „Batterie schwach“ schwach meldet. Alle übrigen Werte stehen in der Textfarbe des Widgets.
- **Nicht erreichbar:** Die Gruppen erscheinen gedimmt; Kartenkopf und Meldungsbox bleiben voll lesbar.

Passen nicht alle Zeilen, scrollen die Gruppen, etwa bei einem Fußbodenaktor mit zwölf Ventilen.

## Größenstufen

Das Widget wählt seine Anordnung nach der gemessenen Inhaltsfläche, also nach Rahmen und Inhaltsabstand, wie der [Raumthermostat](De-Heating-Thermostat-Widget.md#größenstufen): keine Schrift unter 11 px, Maßstab höchstens 2,0.

### Stufen und Anordnungen

| Stufe   | gilt ab Inhaltsfläche | Inhalt                                                                                                              |
| ------- | --------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Voll    | 280 × 303 px          | Kartenkopf mit Symbol, Meldungsbox, die Gruppen; mindestens die erste Gruppe mit vier Zeilen, der Rest scrollt      |
| Einfach | 221 × 110 px          | Kartenkopf als Zeile (Name und Chip), eine Zeile (erste Meldung oder „Alles in Ordnung“), Batterie, Funk und Ventil |
| Mini    | darunter              | Kachel: Kurztext der schwersten Meldung mit Warndreieck und „Seit …“, ruhig „OK“                                    |

- **Einfach:** Batterie wie in Voll, Funk ist der Funk am Gerät, Ventil das Mittel der gemeldeten Ventilöffnungen, getönt nach dem schwersten Ventilzustand. Ein ungebundener Wert entfällt.
- **Voll:** Der Maßstab ist der größte, bei dem der ganze Inhalt passt, nie kleiner als der kleinste; dann scrollen die Gruppen. Trägt eine Meldung „Quittieren“ (Zusatz), braucht Voll etwas mehr Breite.
- **Startgröße:** 560 × 824 px ergeben im Standard-Rahmen eine Inhaltsfläche von 512 × 736 px, also Voll.

### Ansicht

`ansicht` begrenzt die Stufe nach oben: Mit `einfach` zeigt das Widget nie Voll, auch wenn die Fläche reicht. Die Begrenzung hebt nie an; ein kleines Widget bleibt Mini. Im Mini-Dialog gilt sie nicht.

### Rahmen und Größenstufe

Es zählt die Fläche nach dem Rahmen und dem Inhaltsabstand, ohne Ausgleich. Ein großes Padding, Kopf- oder Fußzeilentexte, eine Rahmenvorgabe aus dem [Theme-Studio](De-Theme-Studio.md#sektion-widget-rahmen), ein großer Inhaltsabstand oder große Ecken können das Widget deshalb eine Stufe tiefer setzen, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#rahmen-und-größenstufe).

## Mini-Dialog

In der Stufe Mini öffnen Tippen, Enter oder Leertaste auf der Kachel den Mini-Dialog mit dem vollen Gerätestatus: Titelzeile mit dem Typnamen „Gerätestatus“ und Schließen-Knopf, Größe 536 × 800 px (die Startgröße ohne den Standard-Inhaltsabstand) innerhalb des Bildschirms. Im Dialog gilt die Regel nach der gemessenen Fläche ohne `ansicht`-Begrenzung und nie unter Einfach. Schließen, Theme und Eckeneinzug wie beim [Mini-Dialog des Raumthermostats](De-Heating-Thermostat-Widget.md#mini-dialog). Derselbe Inhalt erscheint im Eintrags-Dialog der [Servicemeldungen](De-Heating-Service-Messages-Widget.md#eintrags-dialog).

## Farben

Der Gerätestatus hat keine eigenen Farbfelder; er folgt der Farbregel der Heizungs-Widgets, siehe die Farbtabelle unter [Farben](De-Heating-Thermostat-Widget.md#farben) beim Raumthermostat. In seinen eigenen Teilen heißt das:

- **Störung und Hinweis** in der Fehlerfarbe: gefüllt mit Warndreieck bei einer Störung, getönt bei einem Hinweis (Chip, Meldungsbox, Zeilenwerte); quittierte Zeilen gedämpft mit „Quittiert“.
- **Textfarbe des Widgets:** Name und die Werte der Zeilen ohne Meldung.
- **Neutralstufe:** Gruppentitel, Beschriftungen der Zeilen und die ruhige Box „Alles in Ordnung“.
- **Erhöhte Fläche:** Die Gruppen liegen als abgehobene Flächen auf der Karte, die Zeilen getrennt durch feine Linien.
- **Bedienakzent:** das Symbol im Kartenkopf und der Knopf „Quittieren“.
- **Keine Punkte**, kein Zustandsrand und keine Warnfarbe.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Kein Header und Kein Footer blenden nie den Kartenkopf aus.

## KI-Assistent

Den Gerätestatus findet der KI-Assistent von vis-2 im Set `vis-2-widgets-collection-heating`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#heizungs-widgets) beschrieben. Beispiel-Prompts:

- „Leg im Set `vis-2-widgets-collection-heating` einen Gerätestatus für das Thermostat im Bad an.“
- „Lege in der View ‚Wartung‘ einen Gerätestatus aus dem Set `vis-2-widgets-collection-heating` für den Fußbodenaktor im Obergeschoss an, mit allen zwölf Ventilen.“

Laut seinem Leitfaden setzt der Assistent nur die Datenpunkte, die das Gerät hat, die Ventilzustände in `ventilZustand1`, `ventilZustand2` … neben dem Ventil gleicher Nummer, und lässt die Wertezuordnungen leer; das Widget liest Objekte und Zuordnungen selbst, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#vom-ki-assistenten-eingefügte-widgets). Den Homematic-Zusatz schaltet er nur ein, wenn du die Servicemeldungen der Zentrale verlangst.

## Annahmen

Folgende Angaben sind berechnet oder aus Quellen geschlossen, aber noch nicht im laufenden vis-2 oder am Gerät beobachtet:

- **Startgröße:** Dass 560 × 824 px Voll zeigen, ist aus den Teilgrößen berechnet und per Test gesichert, nicht gemessen.
- **`ERROR_CODE` und `STICKY_UNREACH`** als Namen der Hinweistabelle sind an keiner Anlage belegt; `RSSI_DEVICE` und `RSSI_PEER` sind nach ihrem Namen zugeordnet.
- **Quittieren:** Dass der Wert 2 mit `ack: false` die Servicemeldung in der Zentrale quittiert und welche Meldungen danach verschwinden, ist nicht an einer Zentrale geprüft.

## Verwandte Seiten

- [Servicemeldungen](De-Heating-Service-Messages-Widget.md) — alle Meldungen mehrerer Geräte in einer Liste
- [Raumthermostat](De-Heating-Thermostat-Widget.md) — Bindung, Wertezuordnung, Farben und Mini-Dialog der Familie
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

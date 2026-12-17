# Weltzeit

<img src="../img/collection-datetime-world-clock.png" alt="Weltzeit" height="150">

## Beschreibung

Das Widget zeigt die Uhrzeit an mehreren Orten der Welt, je Ort eine Zeile mit Name und Uhrzeit. Darunter stehen der Zeitunterschied, wenn nötig das Wort für einen anderen Tag, und eine schmale Tagesleiste mit Tag und Nacht. Wo es Nacht ist, steht die Uhrzeit ruhiger.

Frisch eingefügt braucht es keine Einstellung: Es zeigt einen Ort, die Uhrzeit des Geräts mit dem Namen seiner Stadt. Es braucht keinen Datenpunkt, liest nur und schreibt nichts.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Zeit & Datum“, technischer Name des Sets `vis-2-widgets-collection-datetime`.
- **Startgröße:** 344 × 360 px. Darin ist Platz für vier Orte mit Unterzeile und Tagesleiste.
- **Überblick:** Alle Zeit-&-Datum-Widgets, die passenden Adapter und ein Schnellstart stehen auf [Zeit-&-Datum-Widgets](De-DateTime-Overview.md).

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in drei Gruppen: „Orte“, „Uhrzeit“ und „Darstellung“. Fehlt ein Wert oder hat etwas keinen Platz, nennt eine Hinweisbox in der Gruppe den Grund.

## Orte

| Feld                               | Standard | Beschreibung                                                                                              |
| ---------------------------------- | -------- | --------------------------------------------------------------------------------------------------------- |
| Tagesleiste `tagesleisteZeigen`    | an       | Unter jedem Ort ein Band mit Tag und Nacht über seinen Kalendertag, siehe [Tag und Nacht](#tag-und-nacht) |
| Unterzeile `unterzeileZeigen`      | an       | Unter jedem Namen der Zeitunterschied und, wenn nötig, das Wort für den Tag                               |
| Nachts abdunkeln `nachtsAbdunkeln` | an       | Wo es Nacht ist, steht die Uhrzeit in der ruhigeren Neutralstufe; Name und Unterzeile bleiben             |
| Orte `ortAnzahl`                   | 1        | Die Liste der Orte, 0 bis 99                                                                              |

### Die Liste im Panel

Das Listenfeld fügt Orte hinzu, klont, löscht und verschiebt sie; die Reihenfolge im Panel ist die der Zeilen. Jede Listenzeile zeigt oben den Namen, der gilt, und darunter die Zeitzone des Orts oder „Wie das Widget (Europe/Berlin)“. Darunter stehen die Felder des gewählten Orts.

- **Unbekannte Zone:** Kennt der Browser die Zeitzone eines Orts nicht, nennt eine Hinweisbox direkt unter der Liste den Ort, z. B. „Ort 3 (Oma): Die Zeitzone „America/Toronto2“ kennt dieser Browser nicht.“ Seine Zeile zeigt den Namen und „–“ statt der Uhrzeit.
- **Ohne Hauptort:** Die Hinweisbox am Ende der Gruppe nennt Orte, deren Zone keinen Hauptort hat, z. B. „Ohne Hauptort der Zone kein Tag und keine Nacht: Ort 3 (UTC).“, solange Tagesleiste oder Abdunkeln an sind.
- **Mehrere Widgets gewählt:** Haben sie verschiedene Listen, sperrt das Listenfeld seine Knöpfe und sagt es.

### Name und Zeitzone eines Orts

Ort n speichert `bezeichnung1` und `zeitzone1`, `bezeichnung2` und `zeitzone2` usw.

| Feld                 | Standard | Beschreibung                                                                                               |
| -------------------- | -------- | ---------------------------------------------------------------------------------------------------------- |
| Name `bezeichnung1`  | -        | Leer gilt die Stadt der Zeitzone; das Feld zeigt sie als Platzhalter                                       |
| Zeitzone `zeitzone1` | -        | Der volle Name einer Zeitzone wie `Asia/Tokyo`. Leer zeigt der Ort die Zeitzone des Widgets. Nicht bindbar |

- **Name aus der Zone:** Der Stadtteil des Zonennamens, `_` als Leerzeichen: `America/New_York` heißt „New York“. Eine umbenannte Zone heißt nach ihrem neuen Namen (`Asia/Calcutta` heißt „Kolkata“), eine Zone ohne Stadt (`UTC`, `Etc/GMT+5`) nach ihrem Namen.
- **Englisch:** Die Städte stehen englisch und werden nicht übersetzt: „Vienna“, nicht „Wien“. Wer einen anderen Namen will, schreibt ihn ins Feld „Name“.
- **Zone:** Das Feld sucht in allen Zeitzonen, die der Browser kennt. Anders als die Zeitzone des Widgets lässt sich die Zone eines Orts nicht binden. Ein neuer Ort hat keine Zone.
- Gespeichert wird beim Einfügen nur `ortAnzahl` 1: ein Ort ohne Name und Zone, die eigene Zeit mit dem Namen der eigenen Stadt. Auf einem Tablet in einer anderen Zeitzone zeigt er dessen Zeit.

## Keine Heimatzeile

Jeder Ort ist eine Zeile wie die anderen; es gibt keine hervorgehobene Zeile für zu Hause. Bezug ist die Zeitzone des Widgets (`zeitzone` in der Gruppe „Uhrzeit“, leer die des Geräts):

- **Zeitunterschied:** gegen die Zeitzone des Widgets, auf die Minute, mit Vorzeichen: „+7 Std.“, „−6 Std.“, „+4 Std. 30 Min.“. Bei gleicher Zeit steht nichts.
- **Tag:** Liegt der Ort an einem anderen Kalendertag, steht „morgen“, „gestern“, „übermorgen“ oder „vorgestern“ dabei: „+8 Std. · morgen“. Kein Wochentag, kein Datum.
- **Eigene Zeit:** Ein Ort ohne eigene Zone zeigt die Zeitzone des Widgets; seine Unterzeile bleibt leer und behält ihren Platz.

Wer die eigene Zeit oben will, lässt bei Ort 1 die Zone leer. Die Reihenfolge ist die der Liste.

## Tag und Nacht

Tag und Nacht eines Orts kommen aus dem Stand der Sonne am **Hauptort** seiner Zeitzone, nicht aus einem Standort und nicht aus festen Zeiten. Es gibt deshalb keinen Standort einzustellen.

- **Tagesleiste:** ein schmales Band in den Himmelsfarben über den Kalendertag des Orts, von Mitternacht bis Mitternacht in seiner Zone, mit der Jetzt-Marke: tagsüber die Sonne im Licht der Stunde, nachts ein kühles Licht. Keine Zahlen, keine Striche.
- **Nachts abdunkeln:** Steht die Sonne am Hauptort unter dem Horizont, steht die Uhrzeit ruhiger. Bei Polartag nie, bei Polarnacht immer.
- **Ohne Hauptort:** `UTC`, `Etc/*`, feste Versätze und Zonen, die neuer sind als die Tabelle, haben keinen Hauptort. Die Tagesleiste zeigt dann eine neutrale Spur mit Jetzt-Marke, abgedunkelt wird nie.
- **Ort ohne eigene Zone:** Er nimmt den Hauptort der Zeitzone des Widgets, nie den Standort aus ioBroker.

### Der Hauptort der Zone

Jede Zeitzone ist nach einem Ort benannt, ihrem Hauptort: `Europe/Berlin` nach Berlin, `Asia/Shanghai` nach Shanghai. Das Widget kennt seine Koordinaten aus einer eingebauten Tabelle der Zeitzonen-Datenbank (`zone.tab`, Public Domain) mit 418 Zonen und 19 alten Namen.

In großen Zonen liegt der Hauptort weit vom Ort entfernt. Kashgar im Westen Chinas geht nach der Zone `Asia/Shanghai`, dort geht die Sonne aber rund drei Stunden später auf und unter als in Shanghai. Tagesleiste und Abdunkeln zeigen für Kashgar trotzdem Tag und Nacht von Shanghai. Dasselbe gilt in kleinerem Maß für jede weite Zone.

## Uhrzeit

| Feld                                    | Standard  | Beschreibung                                                                                                                                                                        |
| --------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Doppelpunkt blinkt `doppelpunktBlinken` | aus       | Der Doppelpunkt zwischen Stunden und Minuten blinkt, in allen Zeilen zugleich                                                                                                       |
| Blinktempo `blinktempo`                 | `normal`  | Nur mit „Doppelpunkt blinkt“. `ruhig` = Ruhig, je 1 s an und aus; `normal` = Normal, je ½ s; `schnell` = Schnell, je ¼ s. Ist am Gerät weniger Bewegung eingestellt, steht er still |
| 12 oder 24 Stunden `stundenformat`      | `sprache` | `sprache` = Wie in der Sprache üblich: Englisch mit AM und PM, alle anderen Sprachen mit 24 Stunden; `h24` = 24 Stunden; `h12` = 12 Stunden                                         |
| Zeitzone `zeitzone`                     | -         | Bezug für Zeitunterschied und „heute“; Orte ohne eigene Zone zeigen sie. Leer gilt die Zeitzone des Geräts. Siehe [Zeitzone](De-DateTime-Day-View-Widget.md#zeitzone)               |
| Uhrzeit von `zeitquelle`                | `geraet`  | `geraet` = diesem Gerät, `server` = dem ioBroker-Server, für Tablets, deren Uhr falsch geht. Siehe [Uhrzeit des Servers](De-DateTime-Day-View-Widget.md#uhrzeit-des-servers)        |

Das Widget zeigt keine Sekunden und kein Datum. Kennt der Browser die Zeitzone des Widgets nicht, zeigen Orte ohne eigene Zone keine Uhrzeit und kein Ort einen Zeitunterschied; Orte mit eigener Zone behalten ihre Uhrzeit. Ist die Uhrzeit des Servers noch nicht da, zeigt das Widget keine. Das Panel sagt beides.

## Darstellung

- **Ansicht** `ansicht`: `voll` (Voll, Standard) erlaubt alle Größenstufen, `einfach` (Einfach) zeigt nur Name und Uhrzeit jedes Orts, ohne Unterzeile und Tagesleiste.
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): Abstand zwischen Kartenrand und Inhalt, 0 bis 4, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#widget-werte).

## Größenstufen

Das Widget ordnet die Orte nach seiner Fläche an und zeigt erst möglichst viel, dann die Uhrzeiten möglichst groß. Gerechnet wird mit allen Orten der Liste, der breitesten Uhrzeit und der längsten Unterzeile; die Größe springt deshalb nie mit der Uhrzeit oder dem Tag.

- **Liste:** liegende Zeilen in einer oder mehreren Spalten, Name über Unterzeile, rechts die Uhrzeit, darunter die Tagesleiste.
- **Raster:** stehende Zeilen in Reihen, Name, Uhrzeit, Unterzeile und Tagesleiste untereinander. Ein Feld von 320 px Breite erreicht Voll, notfalls als Raster in einer Spalte.

| Stufe   | Inhalt                                                                     |
| ------- | -------------------------------------------------------------------------- |
| Voll    | alles Eingestellte                                                         |
| Einfach | ohne Tagesleiste, dann ohne Unterzeile, dann Orte von hinten bis auf einen |
| Mini    | Kachel mit dem ersten Ort, Name über Uhrzeit                               |

**Was zuerst entfällt:** Tagesleiste, Unterzeile, Orte von hinten. Die Uhrzeit jeder gezeigten Zeile und das Abdunkeln bleiben immer. Auf der Kachel wird der Name kleiner und entfällt zuletzt, die Uhrzeit nie.

## Mini-Dialog

Zeigt das Widget weniger, als eingestellt ist, öffnet ein Tipp irgendwo auf die Karte den Mini-Dialog mit allen Orten, ebenso Enter oder Leertaste. Auf der Kachel zeigt ein kleines Symbol neben dem Namen das an. Was dort nicht hineinpasst, erreichst du durch Scrollen. Es zählen fehlende Orte, Unterzeilen, Tagesleisten und der Name auf der Kachel. Auf einzelne Zeilen gibt es keinen Tipp.

Im Editor fängt vis-2 die Klicks ab; dort öffnest du den Dialog an einem gesperrten Widget, sonst in der Laufzeit-Ansicht.

## Farben

Das Widget hat keine eigenen Farbfelder. Schrift und Farben kommen aus dem Theme, siehe [Theme-Studio](De-Theme-Studio.md), oder aus den Textfeldern des Widgets. Nur die Himmelsfarben der Tagesleiste sind fest. Kein Text liegt auf dem Himmel.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Das Widget hat keinen eigenen Namen im Inhalt; dafür ist die Kopfzeile des Rahmens da.

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-datetime`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#zeit-und-datum-widgets) beschrieben. Sein Leitfaden sagt ihm:

- Das Widget braucht keinen Datenpunkt. Ohne Angaben zeigt es einen Ort, die Uhrzeit des Geräts mit dem Namen seiner Stadt. Er setzt nur, was du verlangst.
- `ortAnzahl` zählt die Orte; Ort n speichert `bezeichnung{n}` und `zeitzone{n}`, ohne Lücken. Die Zone ist der volle Name einer Zeitzone wie `Asia/Tokyo`, nie ein Datenpunkt; leer zeigt der Ort die Zeitzone des Widgets. Einen Namen setzt er nur, wenn du den Ort anders nennst; sonst gilt die Stadt der Zone, englisch.
- Es gibt keine Heimatzeile: Jeder Ort ist eine Zeile wie die anderen, Zeitunterschied und Tag unter jedem Namen zählen ab `zeitzone`, der Zeitzone des Widgets.
- Tag und Nacht folgen dem Hauptort der Zone; es gibt keinen Standort, und eine Zone ohne Hauptort wie UTC zeigt nie Nacht.
- Das Widget zeigt keine Sekunden und kein Datum.
- `zeitquelle` `server` ist für ein Tablet, dessen Uhr falsch geht.
- Er fügt es in der Startgröße 344 × 360 px ein. Kopf- und Fußzeile, Inhaltsabstand und die Rahmenfelder setzt er nur, wenn du sie für dieses Widget ausdrücklich verlangst; sonst folgt der Rahmen dem Theme. Wer den Rahmen aller Widgets meint, sagt „im Theme“.

Beispiel-Prompts:

- „Setz eine Weltzeit aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, mit meiner Uhrzeit, Tokio und New York.“
- „Setz eine Weltzeit aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, nur mit Tokio, London und Sydney.“
- „Setz eine Weltzeit aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, mit meiner Uhrzeit und der von Oma in Toronto, als ‚Oma‘ beschriftet.“
- „Setz eine Weltzeit mit Tokio aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, ohne Tagesleiste und mit 24 Stunden. Das Tablet geht falsch, nimm die Uhrzeit vom Server.“
- „Setz eine Weltzeit mit Kathmandu aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, mit Sekunden. Den Rahmen lass so, wie er im Theme steht.“

Beim ersten Prompt bleibt Ort 1 ohne Zone und Namen: Er zeigt die eigene Zeit. Beim letzten Prompt soll der Assistent sagen, dass die Weltzeit keine Sekunden zeigt, statt ein Feld zu erfinden.

## Bekannte Grenzen

- **Hauptort:** In großen Zonen liegt der Hauptort Stunden neben dem Ort, Tag und Nacht der Tagesleiste dann ebenso, etwa für Kashgar in der Zone von Shanghai rund drei Stunden.
- **Städtenamen** stehen englisch und werden nicht übersetzt.
- **Alte Zonennamen:** Manche Zonen haben einen alten und einen neuen Namen, etwa `Asia/Calcutta` und `Asia/Kolkata`. Welchen ein Browser in seiner Liste führt, unterscheidet sich je Browser. Der Ort heißt in jedem Fall nach dem neuen Namen.
- **Abkürzungen** wie „Std.“ und „Min.“ kommen aus dem Browser und können sich je Browser unterscheiden.
- **Uhrzeit des Servers über Reverse-Proxy oder Cloud:** nicht geprüft. Antwortet dort ein anderer Rechner für den ioBroker-Server, gilt dessen Uhr.
- **Ohne Collection-Theme** erreicht Text nur rund 4:1 Kontrast, wie bei allen Widgets der Sammlung. Im [Theme-Studio](De-Theme-Studio.md) wählst du kräftigere Farben.

## Verwandte Seiten

- [Uhr und Tagesblick](De-DateTime-Day-View-Widget.md) — Zeitzone und Uhrzeit des Servers im Detail
- [Zeitpunkte](De-DateTime-Points-Widget.md) — wie lange etwas noch dauert oder her ist
- [Home](De-Home.md) — Common-Einstellungen und Widget-Rahmen
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

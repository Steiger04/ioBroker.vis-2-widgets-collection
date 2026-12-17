# Kalender

<img src="../img/collection-datetime-calendar.png" alt="Kalender" height="150">

## Beschreibung

Das Widget zeigt einen Monat als Blatt, mit den Feiertagen und einer Marke unter jedem Tag, an dem Termine liegen. Darunter oder daneben stehen die Tagesdetails eines Tages: welcher Feiertag er ist und was an ihm ansteht. Ein Tipp auf einen Tag zeigt seine Termine; ist ein Datum gebunden, speichert der Tipp den Tag dort.

Frisch eingefügt braucht es keine Einstellung und zeigt den heutigen Monat. Termine zeigt es erst, wenn du eine Terminliste wählst. Schreiben kann es nur in einen Datenpunkt, das Datum, das du bindest, und nur, wenn jemand einen Tag antippt.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Zeit & Datum“, technischer Name des Sets `vis-2-widgets-collection-datetime`.
- **Startgröße:** 360 × 488 px. Darin ist Platz für das Blatt mit Kalenderwochen, den Feiertag und drei Terminzeilen.
- **Für Termine:** ein Adapter wie ical oder ein eigenes Skript, für Feiertage der Adapter feiertage oder ein Feiertagskalender in ical.
- **Zum Speichern:** ein beschreibbarer Datenpunkt, etwa unter `0_userdata.0` oder einer, den ein Skript liest.
- **Überblick:** Alle Zeit-&-Datum-Widgets, die passenden Adapter und ein Schnellstart stehen auf [Zeit-&-Datum-Widgets](De-DateTime-Overview.md).

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in vier Gruppen: „Monatsblatt“, „Uhrzeit“, „Termine und Feiertage“ und „Darstellung“. Ein Feld erscheint, sobald es etwas bewirken kann. Fehlt ein Wert oder hat etwas keinen Platz, nennt eine Hinweisbox in der Gruppe den Grund.

## Monatsblatt

| Feld                                         | Standard | Beschreibung                                                                                    |
| -------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------- |
| Datum `datum`                                | -        | Datenpunkt, in den ein Tipp den Tag schreibt. Siehe [Ein Datum speichern](#ein-datum-speichern) |
| Form `datumForm`                             | nach Typ | Wie der Tag im Datenpunkt steht; nur mit Datum. Siehe [Formen](#formen)                         |
| Vergangenheit sperren `vergangenheitSperren` | aus      | Tage vor heute sind nicht wählbar; nur mit beschreibbarem Datum                                 |
| Nur Anzeige `onlyDisplay`                    | aus      | Ein Tipp zeigt den Tag nur an und schreibt nichts; nur mit beschreibbarem Datum                 |
| Kalenderwoche `kalenderwocheZeigen`          | aus      | Spalte mit der Kalenderwoche nach ISO vor jeder Woche                                           |
| Mondtage `mondtageZeigen`                    | aus      | Der Mond in jeder Tageszelle, siehe [Mondtage](#mondtage)                                       |

### Das Blatt

- **Sechs Wochen** zeigt das Blatt immer, ab dem Wochenbeginn. Die Woche beginnt wie in den Systemeinstellungen von ioBroker, ohne Angabe dort wie in der Sprache üblich: auf Englisch und Portugiesisch am Sonntag, sonst am Montag. Tage der Nachbarmonate sind zu sehen, aber nicht antippbar.
- **Markierungen:** Heute trägt einen Ring, das gespeicherte Datum eine gefüllte Scheibe. Wochenende und Feiertage stehen in der ruhigeren Schrift, ein Feiertag sieht aus wie ein Sonntag. Ein kurzer Strich unter der Zahl heißt: An diesem Tag liegen Termine.
- **Blättern:** mit den Pfeilen rechts über dem Blatt, auf Touch-Geräten auch durch Wischen. Zeigt das Blatt einen anderen Monat, führt „Heute“ zurück. Nach zwei Minuten ohne Eingabe kehrt es von selbst zum heutigen Monat zurück, ebenso beim Schließen des Mini-Dialogs.
- **Tastatur:** Die Pfeile, „Heute“ und das Blatt sind je ein Tabulator-Stopp. Im Blatt gehen die Pfeiltasten einen Tag oder eine Woche weiter, auch über den Monatsrand; Pos1 und Ende springen zum Anfang und Ende der Woche, Bild auf und Bild ab blättern einen Monat, mit Umschalt ein Jahr. Enter und Leertaste wirken wie ein Tipp.

### Mondtage

- **Mond in jeder Zelle:** Über der Tageszahl steht der Mond als kleines Mondbild, in seiner Phase um 21 Uhr in der Zeitzone des Widgets, so wie er am Abend zu sehen ist. Er kommt aus derselben Mondkarte wie bei [Sonne & Mond](De-DateTime-Sun-Moon-Widget.md#mondbild-und-mondkarte); bis das Bild gerechnet ist, steht eine gezeichnete Sichel.
- **Voll- und Neumond** tragen einen dünnen Ring in der Farbe der Tageszahl; er macht auch den dunklen Neumond sichtbar.
- **Tagesdetails:** Fällt eine Hauptphase auf den gezeigten Tag, nennt die Kopfzeile sie mit Uhrzeit, etwa „Vollmond 18:49“; auch zunehmender und abnehmender Halbmond. Vorgelesen werden in der Zelle Voll- und Neumond.
- **Südhalbkugel:** Liegt der Standort des ioBroker-Systems südlich des Äquators, stehen die Monde auf dem Kopf; ohne Standort wie im Norden. Einen eigenen Standort hat der Kalender nicht.
- **Fremde und gesperrte Tage** zeigen ihren Mond zurückgenommen wie ihre Zahl.
- **Wenig Platz:** Die Zellen werden mit Mondtagen höher. Reicht der Platz nicht, entfallen die Monde zuerst, vor Terminzeilen und Kalenderwochen, und das Panel nennt den Grund; der Mini-Dialog zeigt sie.

### Ein Datum speichern

- **Ohne Datum** zeigt ein Tipp nur, was an dem Tag ansteht. Der Tag bekommt eine getönte Scheibe; nach zwei Minuten ohne Eingabe zeigen die Tagesdetails wieder heute.
- **Mit beschreibbarem Datum heißt Ansehen Wählen:** Jeder Tipp schreibt den Tag sofort in den Datenpunkt, auch wenn es derselbe Tag ist, und zeigt seine Termine. Wer nur nachsehen will, was an einem Tag ansteht, bindet kein Datum oder setzt „Nur Anzeige“. Nach zwei Minuten ohne Eingabe zeigen die Tagesdetails wieder den gespeicherten Tag.
- **Datum von außen:** Schreibt ein Skript ein anderes Datum, zeigt das Blatt es als neue Scheibe, und die Tagesdetails zeigen diesen Tag. Das Blatt blättert dafür nicht.
- **Kein Löschen:** Ein gespeichertes Datum lässt sich am Widget nicht löschen, nur durch einen anderen Tag ersetzen. Leeren ist Sache eines Skripts.
- **Vergangenheit sperren** macht die Tage vor heute inaktiv. Ein schon gespeichertes Datum in der Vergangenheit bleibt gefüllt.

### Formen

Die Form legt fest, wie der Tag im Datenpunkt steht. Wählst du den Datenpunkt aus, stellt der Editor sie nach seinem Typ ein; ändern kannst du sie im Feld „Form“.

| Form           | Für den 12. September 2026            | Typ des Datenpunkts | Vorbelegung beim Auswählen |
| -------------- | ------------------------------------- | ------------------- | -------------------------- |
| `YYYY-MM-DD`   | `2026-09-12`                          | Text oder gemischt  | bei jedem Typ außer Zahl   |
| `DD.MM.YYYY`   | `12.09.2026`                          | Text oder gemischt  | -                          |
| `tag`          | `1789164000000`                       | Zahl oder gemischt  | bei Zahl                   |
| eigenes Muster | etwa `DD/MM/YYYY` ergibt `12/09/2026` | Text oder gemischt  | -                          |

- **`tag`** ist die Mitternacht des Tages in der Zeitzone des Widgets, in Millisekunden; das Beispiel gilt für Berlin.
- **Eigenes Muster:** aus `YYYY`, `MM` und `DD` mit Zeichen dazwischen, ohne Uhrzeit.
- **Passt die Form nicht zum Typ**, etwa `tag` an einem Text-Datenpunkt, schreibt das Widget nichts, die Kopfzeile sagt „Wahl unlesbar“, und das Panel nennt den Grund.

### Wann das Widget schreibt

- **Nur, wenn jemand es bedient:** Ein Tipp auf einen Tag schreibt sofort, mit `ack: false`. Beim Laden, beim Einfügen, per Timer oder bei einem leeren Datenpunkt schreibt das Widget nie, und es setzt keinen Startwert.
- **„Nicht gespeichert“:** Lehnt ioBroker den Wert ab oder meldet der Datenpunkt binnen 5 Sekunden keinen neuen Wert zurück, zeigt das Widget wieder den gemeldeten Tag, und die Kopfzeile der Tagesdetails sagt „Nicht gespeichert“. Das bleibt bis zur nächsten Bedienung am Widget oder bis ein neuer Wert gemeldet wird. Von selbst versucht es nichts noch einmal; ein neuer Tipp schreibt neu. Ohne Verbindung zum Server geht es ebenso.
- **Ungültige Werte werden nie überschrieben:** Steht im Datenpunkt etwas, das sich in der Form nicht lesen lässt, sagt die Kopfzeile „Wahl unlesbar“, und das Widget lässt den Wert stehen. Erst ein Tipp auf einen Tag ersetzt ihn.
- **Ohne Wert,** solange der Datenpunkt leer ist oder noch keinen Wert hat, ist kein Tag gefüllt, und die Tagesdetails zeigen heute. Das ist kein Fehler.
- **Nicht beschreibbare States:** Sagt der Datenpunkt, dass er nicht beschreibbar ist, zeigt ein Tipp den Tag nur an, und das Panel sagt „Nicht beschreibbar, nur angezeigt: Datum.“ Das gespeicherte Datum bleibt gefüllt sichtbar.
- **Nur Anzeige** sperrt das Schreiben auch an einem beschreibbaren Datenpunkt, ohne Hinweis im Panel. Das Feld erscheint erst, wenn ein beschreibbares Datum gebunden ist.
- **Ohne bekannte Zeitzone** sind bei der Form `tag` alle Tage gesperrt, und die Kopfzeile sagt „Zeitzone unbekannt“; mit einem Muster bleibt das Blatt bedienbar.
- **Im Editor** fängt vis-2 die Klicks ab. Geschrieben wird nur an einem gesperrten Widget oder in der Laufzeit-Ansicht.

## Uhrzeit

| Feld                               | Standard  | Beschreibung                                                                                                                                                                 |
| ---------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 12 oder 24 Stunden `stundenformat` | `sprache` | `sprache` = Wie in der Sprache üblich, `h24` = 24 Stunden, `h12` = 12 Stunden. Gilt für die Uhrzeiten der Termine; nur mit Terminliste                                       |
| Zeitzone `zeitzone`                | -         | Leer gilt die Zeitzone des Geräts. Sie bestimmt, welcher Tag heute ist, auf welche Tage Termine fallen und welche Mitternacht die Form `tag` meint                           |
| Uhrzeit von `zeitquelle`           | `geraet`  | `geraet` = diesem Gerät, `server` = dem ioBroker-Server, für Tablets, deren Uhr falsch geht. Siehe [Uhrzeit des Servers](De-DateTime-Day-View-Widget.md#uhrzeit-des-servers) |

Kennt der Browser die Zeitzone nicht, zeigt das Blatt kein Heute, und die Kopfzeile zeigt „–“, bis ein Tag angetippt wird oder ein gespeichertes Datum gilt. Ebenso, solange bei „Uhrzeit von“ der ioBroker-Server noch keine Uhrzeit genannt hat; Tage der Form `tag` bleiben dann wählbar. Ohne Heute sperrt „Vergangenheit sperren“ nichts.

## Termine und Feiertage

| Feld                                       | Standard | Beschreibung                                                                                                                     |
| ------------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Terminliste `termine`                      | -        | Datenpunkt mit der Liste, z. B. `ical.0.data.table`                                                                              |
| Höchstens so viele Termine `termineAnzahl` | 3        | Zeilen der Tagesdetails, 1 bis 10                                                                                                |
| Feiertagskalender `feiertagskalender`      | -        | Kalendername (`_calName`) in der Terminliste, dessen Einträge hier Feiertage sind. Siehe [Feiertagskalender](#feiertagskalender) |
| Nächster Feiertag: Name `feiertagName`     | -        | Datenpunkt, z. B. `feiertage.0.next.name`                                                                                        |
| Nächster Feiertag: Datum `feiertagDatum`   | -        | Datenpunkt, z. B. `feiertage.0.next.date`                                                                                        |
| Heutiger Feiertag `feiertagHeute`          | -        | Datenpunkt, z. B. `feiertage.0.today.name`                                                                                       |

Ohne Terminliste nennt eine Hinweisbox, woher Termine und Feiertage kommen. Die Liste liest das Widget wie der Tagesblick; was ein Skript schreiben muss, steht unter [Termine aus einem Skript](De-DateTime-Day-View-Widget.md#termine-aus-einem-skript). Das Widget zeigt alle Termine der Quelle, auch als privat markierte; wähle für ein Wandtablet einen passenden Kalender.

### Tagesdetails

- **Welcher Tag:** heute, der zuletzt angetippte Tag oder, mit gebundenem Datum, der gespeicherte. Nach zwei Minuten ohne Eingabe kehren sie zu heute bzw. zum gespeicherten Tag zurück.
- **Kopfzeile:** der Tag in Worten, etwa „Mittwoch, 9. Dezember“, das Jahr nur außerhalb des laufenden Jahres, dazu der Feiertag und, mit Mondtagen, die Hauptphase des Tages. Gibt es mehr Termine als Zeilen, nennt sie die Anzahl, etwa „· 5 Termine“. Hier stehen auch „Nicht gespeichert“, „Wahl unlesbar“ und „Zeitzone unbekannt“.
- **Zeilen:** Platz für so viele Termine wie eingestellt, auch an leeren Tagen; ganztägige zuerst, dann nach Beginn. Was vorbei ist, steht in der ruhigeren Schrift.
- **Ohne Terminliste und Feiertag** bleibt nur die Kopfzeile.

| Lage am gezeigten Tag                           | Zeitangabe                                                         |
| ----------------------------------------------- | ------------------------------------------------------------------ |
| beginnt an diesem Tag, mit Uhrzeit              | „14:30“                                                            |
| begann vorher, endet an diesem Tag              | „bis 15:30“                                                        |
| ganztägig, nur dieser Tag oder sein letzter Tag | „ganztägig“                                                        |
| geht über diesen Tag hinaus                     | „bis Do“; endet er erst in 7 Tagen oder später „bis Do., 10. Dez.“ |

### Nichts geplant oder Termine unbekannt

- **Reichweite:** Das Widget kennt Termine von heute, oder vom frühesten Tag der Liste, bis zum letzten Tag, auf dem ein Eintrag liegt.
- **„Nichts geplant“** steht an einem leeren Tag innerhalb der Reichweite.
- **„Termine unbekannt“** steht an einem leeren Tag außerhalb, etwa nach dem letzten Tag, den ical liefert, oder an vergangenen Tagen. Geht der gezeigte Monat über die Reichweite hinaus, nennt das Panel den letzten Tag der Liste.
- **Veraltete Liste:** Ist die Liste nicht lesbar oder seit 24 Stunden nicht geschrieben, heißt jeder leere Tag „Termine unbekannt“. Ein Skript schreibt sie deshalb mindestens täglich.
- **Marken:** Jeder Termin der Liste bekommt auf jedem seiner Tage eine Marke, auch an vergangenen Tagen, an Tagen der Nachbarmonate und bei mehrtägigen Terminen. Das Widget lässt keinen Termin von selbst ablaufen.

### Termine aus ical

Wähle als Terminliste `ical.0.data.table`. Wie weit der Kalender Termine kennt, stellst du in der ical-Instanz ein:

- **`daysPreview`**, die Tage voraus: ab Werk 7. Für einen ganzen Monat stellst du mindestens 31 ein; 92 decken den laufenden und die zwei folgenden Monate.
- **`daysPast`**, die Tage zurück: ab Werk 0. Vergangene Tage zeigen ihre Termine nur, wenn du hier Tage einstellst; sonst heißen sie „Termine unbekannt“. Termine von heute, die schon vorbei sind, nimmt ical beim nächsten Lauf aus der Liste.

### Feiertagskalender

Hast du in ical einen Feiertagskalender abonniert, trägst du seinen Namen unter „Feiertagskalender“ ein, genau so, wie er in der Liste im Feld `_calName` steht. Das Feld schlägt die Kalendernamen der Liste vor, nicht aber bei mehreren markierten Widgets.

- **Seine Einträge** sehen aus wie ein Sonntag, tragen ihren Namen in der Kopfzeile und beim Vorlesen, bekommen keine Marke und zählen nicht als Termine. Ein Tag trägt einen Namen; nennen ihn Feiertagsfelder und Feiertagskalender, gilt der aus den Feiertagsfeldern.
- **Umbenennung:** Benennst du den Kalender in ical um, findet das Widget den Namen nicht mehr, und seine Einträge werden wieder Termine. Ein Hinweis erscheint dafür nicht; trag den neuen Namen ein.
- **Kein Treffer** ist kein Fehler: Bei sieben Tagen ical liegt oft kein Feiertag in der Liste.
- **Tagesblick und Tagesring:** Der [Tagesblick](De-DateTime-Day-View-Widget.md#feiertag) hat dasselbe Feld. Der Tagesring zeigt keine ganztägigen Einträge, also auch keine Feiertage.

### Feiertag

Wähle bei „Nächster Feiertag: Name“ den Datenpunkt `feiertage.0.next.name`; die beiden anderen Felder füllt der Editor dann aus, soweit sie leer sind. Der heutige und der nächste Feiertag erscheinen im Blatt und in der Kopfzeile. Der Adapter feiertage liefert nur heute bis übermorgen und den nächsten Feiertag, und Namen nur auf Deutsch, Englisch und Russisch; für alle Feiertage eines Monats nimm einen Feiertagskalender in ical.

## Darstellung

- **Ansicht** `ansicht`: `voll` (Voll, Standard) erlaubt alle Größenstufen, `einfach` (Einfach) begrenzt auf Einfach, auch wenn mehr Platz ist: das Monatsblatt mit der Kopfzeile der Tagesdetails. Ein Tipp auf einen Tag wirkt dort weiter; den ganzen Kalender zeigt der Mini-Dialog.
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): Abstand zwischen Kartenrand und Inhalt, 0 bis 4, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#widget-werte).

## Größenstufen

Das Widget ordnet seinen Inhalt nach seiner Fläche an und zeigt erst möglichst viel, dann das Blatt möglichst groß. Ist es breiter als hoch, stehen die Tagesdetails rechts neben dem Blatt, sonst darunter. Die Größe hängt an Fläche, Einstellungen und Schrift, nie am Monat, an den Terminen oder am gespeicherten Datum.

| Stufe   | Inhalt                                                                                                           |
| ------- | ---------------------------------------------------------------------------------------------------------------- |
| Voll    | Blatt, Kalenderwochen, Tagesdetails mit allen Zeilen; wird es eng, weniger Zeilen                                |
| Einfach | Blatt, weiter antippbar, mit der Kopfzeile der Tagesdetails; Kalenderwochen und eine Zeile, wo sie passen        |
| Mini    | Kachel mit dem Tag als Text: Monat, Tageszahl und Wochentag, dazu Feiertag und Anzahl der Termine, wo sie passen |

**Was zuerst entfällt:** die Mondtage, die Terminzeilen bis auf eine, die Kalenderwochen, die letzte Terminzeile. Passt das Blatt in seiner kleinsten Größe nicht mehr, wird das Widget zur Kachel. Sie zeigt den gespeicherten Tag, ohne Datum heute.

## Mini-Dialog

Zeigt das Widget weniger, als eingestellt ist, steht in der Kopfzeile der Knopf „Kalender öffnen“. Er öffnet den Mini-Dialog mit dem ganzen Kalender und allen Zeilen; auch dort speichert ein Tipp den Tag. Die Kachel öffnet den Dialog mit einem Tipp irgendwo darauf, ebenso Enter oder Leertaste. Zeigt das Widget schon alles, gibt es weder Knopf noch Dialog.

Im Editor fängt vis-2 die Klicks ab; dort öffnest du den Dialog an einem gesperrten Widget, sonst in der Laufzeit-Ansicht.

## Farben

Das Widget hat keine eigenen Farbfelder. Schrift und Farben kommen aus dem Theme, siehe [Theme-Studio](De-Theme-Studio.md), oder aus den Textfeldern des Widgets. Pfeile, „Heute“ und die Scheibe des gespeicherten Datums tragen den Bedienakzent des Themes. Fest ist nur das Mondbild der Mondtage. „Nicht gespeichert“, „Wahl unlesbar“ und „Zeitzone unbekannt“ stehen in der Fehlerfarbe.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Das Widget hat keinen eigenen Namen im Inhalt; dafür ist die Kopfzeile des Rahmens da.

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-datetime`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#zeit-und-datum-widgets) beschrieben. Sein Leitfaden sagt ihm:

- Er setzt nur, was du verlangst. Ohne Datenpunkt zeigt der Kalender den heutigen Monat des Geräts.
- `datum` ist der Datenpunkt, den das Widget schreibt, sobald jemand einen Tag antippt. Er setzt ihn nur, wenn du diesen Datenpunkt nennst, und nur an States, die gestellt werden sollen, etwa unter `0_userdata` oder von einem Skript, nie an Geräte-States, die etwas anderes bedeuten. Ohne `datum` zeigt ein Tipp den Tag nur an.
- Das Datum steht im Datenpunkt, nicht im Widget; einstellen kann der Assistent es nicht. Einen Tag wählst du am Widget.
- Die Form `datumForm` darf er weglassen: Das Widget liest sie dann aus dem Typ des Datenpunkts, wie das Auswählen im Editor sie eingestellt hätte. Er setzt sie nur, wenn du ein Format nennst.
- `vergangenheitSperren`, `onlyDisplay`, `kalenderwocheZeigen` und `mondtageZeigen` setzt er nur auf Wunsch; die ersten beiden wirken nur mit beschreibbarem Datum.
- Termine sind privat: `termine` setzt er nur, wenn du sagst, woher sie kommen, als Datenpunkt oder Adapter. Sonst fügt er den Kalender ohne Termine ein und fragt, welche Liste er zeigen soll.
- `feiertagskalender` ist der Kalendername genau so, wie die Liste ihn in `_calName` schreibt. Wünschst du Feiertage aus dem Adapter feiertage, setzt er alle drei Feiertagsfelder.
- Geht die Uhr des Geräts falsch, setzt er `zeitquelle` `server`.
- `ansicht` `einfach` zeigt das Monatsblatt mit der Kopfzeile der Tagesdetails, dazu die Kalenderwochen, wenn eingestellt, und die erste Zeile, wo sie passen; ein Tipp auf einen Tag wirkt dort weiter, und den ganzen Kalender öffnet der Mini-Dialog.
- Er fügt ihn in der Startgröße 360 × 488 px ein. Kopf- und Fußzeile, Inhaltsabstand und die Rahmenfelder setzt er nur, wenn du sie für dieses Widget ausdrücklich verlangst; sonst folgt der Rahmen dem Theme. Wer den Rahmen aller Widgets meint, sagt „im Theme“.

Beispiel-Prompts:

- „Setz einen Kalender mit meinen Terminen aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View.“
- „Setz einen Kalender aus dem Widget-Set `vis-2-widgets-collection-datetime` mit den Terminen aus ical.0 auf die View, fünf Termine je Tag.“
- „Setz einen Kalender aus dem Widget-Set `vis-2-widgets-collection-datetime` mit ical.0.data.table auf die View; die Einträge des Kalenders ‚Feiertage‘ darin sind Feiertage.“
- „Setz einen Kalender aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, der den angetippten Tag in 0_userdata.0.kalender.datum speichert, mit Kalenderwochen; Tage in der Vergangenheit sollen nicht wählbar sein.“
- „Setz einen schlichten Kalender aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, nur das Monatsblatt. Den Rahmen lass so, wie er im Theme steht.“

Laut seinem Leitfaden wählt der Assistent nur dann eine Terminliste, wenn du sagst, woher die Termine kommen. Beim ersten Prompt bleibt die Liste deshalb leer, und er soll nachfragen. Den Tag selbst wählst du danach am Widget.

## Bekannte Grenzen

- **Reichweite:** Der Kalender zeigt Termine nur so weit, wie die Terminquelle sie liefert; ical ab Werk 7 Tage, vergangene Tage nur mit `daysPast`. Siehe [Termine aus ical](#termine-aus-ical).
- **Feiertagskalender** hängen am Namen. Nach einer Umbenennung in ical werden ihre Feiertage wieder Termine.
- **Zeitzone der Form `tag`:** Sie meint die Mitternacht in der Zeitzone des Widgets. Ein Skript auf einem Server in anderer Zeitzone liest daraus womöglich einen anderen Tag; `YYYY-MM-DD` vermeidet das.
- **Rückmeldung:** Schreibt binnen 5 Sekunden nach einem Tipp jemand anderes den Datenpunkt, zählt das als Bestätigung; das Blatt zeigt ohnehin den gemeldeten Wert. Geht nach einem Wiederverbinden das Abo verloren, hieße ein Tipp „Nicht gespeichert“.
- **Kein Löschen** eines gespeicherten Datums und keine leere Form am Widget; das ist Sache eines Skripts.
- **Ganztägige Termine** liegen einen Tag daneben, wenn der ioBroker-Server in der Zeitzone von Kiritimati, Midway, Niue oder Pago Pago steht.
- **Termine von 00:00 bis 00:00** hält ical für ganztägig; das Widget kann sie nicht unterscheiden.
- **Abkürzungen** von Monaten und Wochentagen kommen aus dem Browser und können sich je Browser unterscheiden.
- **Ohne Collection-Theme** erreicht Text nur rund 4:1 Kontrast, wie bei allen Widgets der Sammlung. Im [Theme-Studio](De-Theme-Studio.md) wählst du kräftigere Farben.

## Verwandte Seiten

- [Adapter und Formate](De-DateTime-Adapters.md) — welcher Adapter zu welchem Widget passt
- [Home](De-Home.md) — Common-Einstellungen und Widget-Rahmen
- [Uhr und Tagesblick](De-DateTime-Day-View-Widget.md) — Terminliste aus einem Skript, Uhrzeit des Servers
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

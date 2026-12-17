# Zeitpunkte

<img src="../img/collection-datetime-points.png" alt="Zeitpunkte" height="150">

## Beschreibung

Das Widget zeigt eine Liste von Einträgen. Jeder liest einen Datenpunkt und zeigt, wie lange etwas noch dauert oder wie lange es her ist: wann die Papiertonne abgeholt wird, wie lange die Waschmaschine noch läuft, wann die Sonne untergeht, seit wann ein Fenster offen ist, wann der Urlaub aus dem Kalender beginnt. Der Abstand zählt jede Minute selbst weiter, auch wenn der Datenpunkt sich nicht ändert.

Frisch eingefügt hat es keine Einträge und sagt „Keine Einträge“. Wählst du für einen Eintrag einen Datenpunkt, stellt das Widget nach dem Objekt ein, wie es ihn liest. Es liest nur und schreibt keine Datenpunkte.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Zeit & Datum“, technischer Name des Sets `vis-2-widgets-collection-datetime`.
- **Startgröße:** 560 × 320 px. Darin ist Platz für fünf Einträge mit Symbol, Unterzeile, Fortschritt und Warnschwelle in einer Spalte.
- **Für Einträge:** Datenpunkte mit einem Zeitpunkt, einer Restdauer oder einem Wert, dessen letzte Änderung zählt, z. B. aus trashschedule, dem javascript-Adapter (Astro-Zeiten) oder einem Haushaltsgerät, oder eine Terminliste aus ical.
- **Überblick:** Alle Zeit-&-Datum-Widgets, die passenden Adapter und ein Schnellstart stehen auf [Zeit-&-Datum-Widgets](De-DateTime-Overview.md).

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in drei Gruppen: „Einträge“, „Uhrzeit“ und „Darstellung“. Ein Feld eines Eintrags erscheint, sobald es etwas bewirken kann. Fehlt ein Wert oder hat etwas keinen Platz, nennt eine Hinweisbox in der Gruppe den Grund.

## Einträge

| Feld                          | Standard | Beschreibung                                                                     |
| ----------------------------- | -------- | -------------------------------------------------------------------------------- |
| Reihenfolge `reihenfolge`     | `fest`   | `fest` = Wie in der Liste; `zeit` = Nach Zeit, siehe [Reihenfolge](#reihenfolge) |
| Unterzeile `unterzeileZeigen` | an       | Unter jedem Namen der Zeitpunkt selbst, z. B. „Di., 8. Sept.“ oder „14:47“       |
| Einträge `eintragAnzahl`      | 0        | Die Liste der Einträge, 0 bis 99                                                 |

### Die Liste im Panel

Das Listenfeld fügt Einträge hinzu, klont, löscht und verschiebt sie; die Reihenfolge im Panel ist die der Zeilen. Jede Listenzeile zeigt oben den Namen (leer „Eintrag 2“) und darunter den Datenpunkt, vorne gekürzt, bei `termin` mit dem Suchwort dahinter, oder „kein Datenpunkt“. Darunter stehen die Felder des gewählten Eintrags.

- **Leere Liste:** Eine Hinweisbox nennt passende Datenpunkte: Abholtage (trashschedule, je Tonne `nextDate`), Astro-Zeiten (javascript), Restzeiten von Haushaltsgeräten, Terminlisten (ical, `data.table`) und „seit“ für Fenster und Bewegung.
- **Unlesbare Einträge:** Ist ein Eintrag seit 5 Sekunden unlesbar oder fehlt sein Datenpunkt, nennt eine Hinweisbox direkt unter der Liste Nummer, Namen und Grund, z. B. „Eintrag 2 (Waschmaschine): Es ist keine Einheit gewählt.“ Höchstens fünf Zeilen, dann „und 3 weitere“.
- **Mehrere Widgets gewählt:** Haben sie verschiedene Listen, sperrt das Listenfeld seine Knöpfe und sagt es.

### Felder eines Eintrags

Eintrag n speichert seine Felder mit seiner Nummer: `bezeichnung1`, `datenpunkt1` …, bei einem Suffix steht die Nummer davor (`warnschwelle1Einheit`).

| Feld                                        | Standard    | Beschreibung                                                                                                              |
| ------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| Name `bezeichnung1`                         | -           | Leer heißt der Eintrag „Eintrag 1“. Beim Wählen des Datenpunkts kommt der Objektname hinein, wenn das Feld leer ist       |
| Symbol `symbol1`                            | -           | Ein Symbol links neben dem Namen, ab Werk keins                                                                           |
| Datenpunkt `datenpunkt1`                    | -           | Der eine Datenpunkt, den der Eintrag liest                                                                                |
| Deutung `deutung1`                          | `zeitpunkt` | Wie der Eintrag den Datenpunkt liest, siehe [Deutungen](#deutungen)                                                       |
| Aus dem Kommentar `ausKommentar1`           | aus         | Nur bei `zeitpunkt`: liest den Zeitpunkt aus dem Kommentar des Datenpunkts, siehe [Aus dem Kommentar](#aus-dem-kommentar) |
| Form `form1`                                | -           | Nur bei `zeitpunkt` ohne Kommentar: `timestamp`, `iso`, `tag` oder ein Muster, siehe [Zeitpunkt](#zeitpunkt)              |
| Einheit `einheit1`                          | -           | Nur bei `restdauer`: `ms`, `s`, `min`, `h` oder `h:mm`                                                                    |
| Gesamtdauer `gesamtdauer1`                  | -           | Nur bei `restdauer`: Datenpunkt mit der ganzen Dauer in derselben Einheit, für den Fortschritt                            |
| Suchwort im Titel `suchwort1`               | -           | Nur bei `termin`: ein Teil des Titels, leer zählt jeder Termin, siehe [Termin aus einer Liste](#termin-aus-einer-liste)   |
| Auflösung `aufloesung1`                     | `auto`      | `auto` = Automatisch; `tage` = Tage; `sekunden` = Sekunden, siehe [Auflösung](#auflösung)                                 |
| Nach Ablauf `nachAblauf1`                   | `weiter`    | `weiter` = Weiterzählen; `fertig` = Nur das Wort; `ausblenden` = Ausblenden, siehe [Nach Ablauf](#nach-ablauf)            |
| Bedingung `bedingung1`                      | `immer`     | Nur bei „seit“: `immer` = Immer; `wahr` = Solange wahr; `unwahr` = Solange unwahr                                         |
| Warnschwelle `warnschwelle1`                | -           | Eine Zahl über 0, leer heißt aus, siehe [Warnschwelle](#warnschwelle)                                                     |
| Einheit der Schwelle `warnschwelle1Einheit` | `min`       | `min` = Minuten; `h` = Stunden; `d` = Tage                                                                                |

Nicht gezeigt wird, was nichts bewirkt: „Aus dem Kommentar“ und „Form“ nur bei einem Zeitpunkt, „Einheit“ und „Gesamtdauer“ nur bei einer Restdauer, „Suchwort im Titel“ nur bei einem Termin, „Bedingung“ nur bei „seit“, „Auflösung“ nicht bei einem Kalendertag, „Nach Ablauf“ nicht bei einer Tageszeit. Die Warnschwelle heißt je nach Deutung „Warnen bei höchstens noch“ oder „Warnen ab“.

## Deutungen

| Deutung                                            | liest                                                                        | zeigt                                                                    |
| -------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `zeitpunkt` = Zeitpunkt                            | den Wert als Zeitpunkt                                                       | wie lange es noch dauert oder wie lange es her ist                       |
| `restdauer` = Restdauer                            | den Wert als Dauer bis zum Ende                                              | wie lange es noch läuft, danach „fertig“                                 |
| `aenderung` = Seit der letzten Änderung            | wann sich der Wert zuletzt geändert hat (`lc`)                               | „seit 12 Min.“, etwa ein offenes Fenster                                 |
| `aktualisierung` = Seit der letzten Aktualisierung | wann der Datenpunkt zuletzt geschrieben wurde (`ts`), auch mit gleichem Wert | „vor 3 Min.“, etwa die letzte Bewegung                                   |
| `termin` = Termin aus einer Liste                  | den Wert als Terminliste, etwa `ical.0.data.table`                           | wie lange es bis zum nächsten passenden Termin noch dauert, dann „läuft“ |

### Zeitpunkt

| Form        | Wert                                                                                                                   |
| ----------- | ---------------------------------------------------------------------------------------------------------------------- |
| `timestamp` | eine Zahl: unter 10¹¹ Sekunden, sonst Millisekunden                                                                    |
| `iso`       | ein ISO-Text wie `2026-09-07T10:00:00Z`                                                                                |
| `tag`       | eine Zahl, die für einen Kalendertag steht, wie trashschedule den nächsten Abholtag schreibt (Mitternacht des Servers) |
| Muster      | der Text mit `YYYY`, `MM`, `DD`, `HH`, `mm` und `ss`, z. B. `DD.MM.YYYY HH:mm`                                         |

- **Kalendertag:** `tag`, ein Muster oder ein ISO-Text ohne Uhrzeit meinen einen ganzen Tag. Der Eintrag zählt dann Tage („heute“, „morgen“, „4 Tage“), und der Tag ist erst nach seinem Ende vorbei.
- **Tageszeit:** Ein Muster ohne Datum, z. B. `HH:mm:ss`, meint das nächste Auftreten in der Zeitzone des Widgets: heute, solange die Uhrzeit nicht vorbei ist, sonst morgen. Eine Tageszeit läuft nie ab.
- **Zeitzone:** Muster und Tageszeiten liest das Widget in der Zeitzone des Widgets, Zahlen und ISO-Texte mit Zone sind eindeutig.
- **AM und PM:** Endet der Wert auf AM oder PM, etwa `08:06 PM` oder `12/24/2026, 06:05 PM`, liest ihn das Muster mit `HH`, hier `HH:mm` und `MM/DD/YYYY, HH:mm`. 12 AM ist Mitternacht, 12 PM Mittag.
- **Unlesbar:** Ein Wert, der nicht zur Form passt, zeigt „–“, und das Panel nennt den Grund.

### Aus dem Kommentar

Der javascript-Adapter schreibt in seine Astro-Datenpunkte (`javascript.0.variables.astro.sunset` usw.) als Wert nur die Uhrzeit, etwa `19:49:12`, und in den Kommentar (`c`) den vollen Zeitpunkt in UTC. Mit „Aus dem Kommentar“ liest der Eintrag den Kommentar, immer als ISO-Text; das stellt das Widget beim Wählen eines Astro-Datenpunkts selbst ein.

- Der Web-Adapter 9.7.0 reicht den Kommentar durch. Ob er nach dem Neuladen im gebauten Widget ankommt, ist nicht geprüft. Zeigt der Eintrag „–“ und meldet das Panel „Der Kommentar des Datenpunkts enthält keinen Zeitpunkt.“, schalte „Aus dem Kommentar“ ab; die Form `HH:mm:ss` steht schon da.
- Ohne Kommentar liest der Eintrag die Uhrzeit im Wert als Tageszeit in der Zeitzone des Widgets. Ob der javascript-Adapter mit seiner Einstellung `formatHoursMinutesSeconds` dort die Uhrzeit des Servers oder UTC schreibt, ist nicht geprüft. Liegt die Zeit um Stunden daneben, schalte den Kommentar wieder ein.

### Restdauer

- **Einheiten:** `ms`, `s`, `min`, `h` oder `h:mm` für einen Text wie `1:25`, wahlweise mit Sekunden `1:25:30`. Hinter den Sekunden darf eine Einheit stehen, etwa `00:04:59 min`; ohne Sekunden nicht, weil `4:59 min` Minuten und Sekunden meint.
- **Ende:** der Zeitpunkt, zu dem der Datenpunkt geschrieben wurde (`ts`), plus die Dauer. Das Widget zählt selbst weiter, auch wenn das Gerät die Restzeit nur selten schreibt.
- **Abgelaufen:** 0, `0:00` oder weniger. Der Eintrag zeigt dann „fertig seit 12 Min.“ ab der letzten Änderung (`lc`); fehlt sie, nur „fertig“.
- **Fortschritt:** Mit einer Gesamtdauer zeigt ein Balken unter dem Wert, wie viel schon vorbei ist, beim Ablauf voll. Ohne lesbare Gesamtdauer bleibt sein Platz leer.
- **Nicht gedeckt:** eine Restdauer aus zwei Datenpunkten für Stunde und Minute, wie lg-thinq sie schreibt, und ISO-Dauern wie `PT1H25M`.

### Seit der letzten Änderung oder Aktualisierung

- **Woher die Zeit kommt:** `lc` und `ts` stellt der Prozess ein, der den Datenpunkt schreibt, nach seiner Uhr. Das Widget vergleicht sie mit der Uhr des Geräts. Geht die Uhr des Tablets falsch, ist „seit“ um genau diesen Fehler falsch. Stelle dann „Uhrzeit von“ auf „dem ioBroker-Server“ (`zeitquelle` `server`), siehe [Uhrzeit](#uhrzeit); dann stimmt es auf rund eine Sekunde.
- **Bedingung:** `wahr` zeigt den Eintrag nur, solange der Wert wahr ist (`true`, `"true"` oder eine Zahl ungleich 0), etwa ein offenes Fenster; `unwahr` nur, solange er es nicht ist. Sonst verhält er sich wie ausgeblendet.
- „seit“ läuft nie ab.

### Termin aus einer Liste

Der Eintrag liest eine ganze Terminliste und zeigt daraus **einen** Termin: den nächsten, dessen Titel zum Suchwort passt. Wähle als Datenpunkt `ical.0.data.table` oder eine [eigene Liste aus einem Skript](De-DateTime-Day-View-Widget.md#termine-aus-einem-skript).

| Lage                        | Wert                          | Unterzeile                              |
| --------------------------- | ----------------------------- | --------------------------------------- |
| Termin steht bevor          | „42 Min.“, „morgen“, „9 Tage“ | Beginn: „14:47“, „Mo., 21. Sept.“       |
| ganztägiger Termin ab heute | „heute“                       | Datum                                   |
| Termin läuft                | „läuft“                       | Ende: „bis 15:30“, „bis Sa., 26. Sept.“ |
| kein passender Termin       | „nichts“                      | leer                                    |

- **Suchwort im Titel:** Es genügt ein Teil des Titels, Groß- und Kleinschreibung sind egal: „urlaub“ findet auch „Sommerurlaub“. Ohne Suchwort zählt jeder Termin der Liste.
- **Name:** Ohne eigenen Namen steht der Titel des gezeigten Termins da und wechselt mit ihm. Passt gerade keiner, steht dort das Suchwort, ohne Suchwort „Termin“.
- **Welcher Termin:** dieselbe Reihenfolge wie im [Tagesblick](De-DateTime-Day-View-Widget.md). Was heute noch kommt, steht vor dem, was schon läuft; was mehrere Tage läuft, steht hinter den kommenden Tagen.
- **Mehrere Termine:** Lege je Thema einen Eintrag an, jeden mit seinem Suchwort. Eine Liste aller Termine zeigen Tagesblick und Kalender.
- **Ausblenden:** `nachAblauf1` `ausblenden` blendet den Eintrag aus, solange kein passender Termin in der Liste steht. „Vorbei“ ist ein Termin hier nie: Danach kommt der nächste.
- **Wie weit im Voraus:** ical liefert ab Werk nur 7 Tage. Für einen Countdown zum Urlaub stellst du in der ical-Instanz mehr Tage ein, siehe [Termine aus ical](De-DateTime-Calendar-Widget.md#termine-aus-ical).
- **Veraltete Liste:** Steht nichts mehr an und wurde die Liste seit 24 Stunden nicht geschrieben, zeigt der Eintrag „–“, und das Panel nennt den Tag, an dem sie zuletzt geschrieben wurde. Ein Skript muss sie deshalb mindestens täglich schreiben.

### Vorbelegung beim Auswählen

Wählst du einen Datenpunkt, stellt das Widget Deutung, Form, Kommentar und Einheit einmal nach dem Objekt ein. Es erkennt am Objekt, nie am Namen des Adapters; die erste passende Zeile gewinnt.

| erkennt            | am Objekt                                                                                                                                                                                                             | stellt ein                                                          |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Astro-Zeit         | Typ Text, die ID endet auf `astro.sunset`, `astro.sunrise` oder einen der anderen 12 Astro-Namen                                                                                                                      | `zeitpunkt`, aus dem Kommentar, Form `HH:mm:ss`                     |
| Abholtag           | Rolle `date`, Typ Zahl, die ID endet auf `.nextDate`, `.next.date` oder `.nextAfter.date`                                                                                                                             | `zeitpunkt`, Form `tag`                                             |
| Auf- und Untergang | Typ Text, die ID endet wie `.forecast.day0.sunrise` (auch `sunset`, `moonrise`, `moonset`, `solar_noon`) oder auf `.Sun_in`, `.Sun_mid`, `.Sun_out`, `.Moon_in`, `.Moon_out`                                          | `zeitpunkt`, Form `HH:mm`, bei `.Sun_in` und den übrigen `HH:mm:ss` |
| Tageszeit          | Typ Text, Einheit `hh:mm`, Rolle weder `level.timer` noch `value.timer` (etwa eine Schaltzeit)                                                                                                                        | `zeitpunkt`, Form `HH:mm`                                           |
| Restdauer          | Einheit `s`, `sec`, `seconds`, `min`, `minutes`, `h` oder `hours`; `hh:mm` nur mit Rolle `level.timer` oder `value.timer`; `ms`, `msec` oder `milliseconds`, außer die Rolle ist `value.time` oder beginnt mit `date` | `restdauer` mit dieser Einheit                                      |
| Zeitpunkt als Zahl | Typ Zahl ohne Dauer-Einheit                                                                                                                                                                                           | `zeitpunkt`, Form `timestamp`                                       |
| Zeitpunkt als Text | Typ Text, Rolle beginnt mit `date`                                                                                                                                                                                    | `zeitpunkt`, Form `iso`                                             |
| Terminliste        | Typ Array oder JSON, oder Typ Text mit Rolle `list` oder `json`                                                                                                                                                       | `termin`                                                            |
| sonst              | –                                                                                                                                                                                                                     | `zeitpunkt` ohne Form: „–“, bis du eine Form wählst                 |

Ein anderer Datenpunkt bringt seine eigene Vorbelegung mit. Ein gesetzter Name bleibt; bei einem Abholtag unter `type.<Tonne>` kommt der Name der Tonne hinein, bei einer Terminliste bleibt er leer, damit der Titel des Termins dort steht. Fehlen Deutung, Form oder Einheit, etwa nach dem KI-Assistenten, liest das Widget den Datenpunkt so, wie das Auswählen sie eingestellt hätte, ohne etwas zu speichern.

## Abfuhr je Tonne

Lege für jede Tonne einen eigenen Eintrag an, mit dem Datenpunkt `trashschedule.0.type.<Tonne>.nextDate`. Das Widget stellt ihn auf `zeitpunkt` mit Form `tag`: Der Eintrag zeigt „heute“, „morgen“ oder „4 Tage“, die Unterzeile das Datum.

- trashschedule 6.0.0 hält eine Abholung von heute bis 18 Uhr und springt danach auf die nächste. Bis dahin steht „heute“.
- `next.date` geht auch, zeigt aber die nächste Abholung irgendeiner Tonne; welche, sagt der Eintrag nicht.
- `daysLeft`, `color` und `completed` liest das Widget nicht. Die Tage zählt es selbst, eine Farbe je Eintrag gibt es nicht.
- „Kein Termin“ schreibt trashschedule als 0; der Eintrag zeigt dann „nichts“.

## Was eine Zeile zeigt

Links das Symbol, daneben der Name über der Unterzeile, rechts der Abstand über dem Fortschritt. Alle Werte sind gleich groß.

### Abstand

- **Noch vor jetzt** steht der Abstand ohne Wort: „42 Min.“, „3 Std. 12 Min.“, „morgen“, „23 Tage“.
- **Hinter jetzt** hängt das Wort an der Deutung: „seit 12 Min.“ (Änderung), „vor 3 Min.“, „gestern“ oder „vor 3 Tg.“ (Aktualisierung und vorbeier Zeitpunkt), „fertig seit 12 Min.“ (abgelaufene Restdauer). Unter einer Minute steht „gerade eben“.
- **Ab 1000 Tagen** steht „999+“ statt der Zahl, in jeder Richtung.
- **Unterzeile:** heute nur die Uhrzeit, sonst Kurzdatum und Uhrzeit, in einem anderen Jahr mit Jahr; ein Kalendertag nur mit Datum, eine Restdauer mit ihrem Ende, „seit“ mit dem Moment der Änderung.

### Auflösung

| Auflösung  | vor jetzt                                                        | hinter jetzt                               |
| ---------- | ---------------------------------------------------------------- | ------------------------------------------ |
| `auto`     | unter 1 Std. Minuten, bis 24 Std. Stunden und Minuten, dann Tage | ebenso, abgerundet                         |
| `tage`     | immer Tage: „heute“, „morgen“, „4 Tage“                          | „gestern“, „vor 3 Tg.“                     |
| `sekunden` | `41:30`, ab 1 Std. `1:05:13`, ab 24 Std. wie `auto`              | „vor 3 Min. 20 s“, ab 1 Std. ohne Sekunden |

Vor jetzt wird aufgerundet, dahinter abgerundet; es stehen höchstens zwei Einheiten da. Sekunden sind für einen laufenden Countdown gedacht, etwa die letzten Minuten eines Geräts. Sie zählen jede Sekunde neu; stelle sie deshalb nur dort ein, wo du sie ablesen willst.

### Nach Ablauf

Abgelaufen ist eine Restdauer bei 0, ein Zeitpunkt, wenn er vorbei ist, ein Kalendertag nach seinem Ende.

- `weiter` zählt weiter: „vor 3 Min.“, „fertig seit 12 Min.“.
- `fertig` zeigt nur das Wort: „vorbei“ bzw. „fertig“, ohne Zahl.
- `ausblenden` blendet den Eintrag aus, auch solange er leer ist oder in seiner Liste kein Termin passt. Die übrigen rücken nach, der Platz bleibt am Ende.

Die Breite der Wertspalte richtet sich nach dem längsten Text, den ein Eintrag zeigen kann: Mit `weiter` ist das „fertig seit 23 Std. 59 Min.“, mit `fertig` nur „fertig“. `weiter` macht die Wertspalte deshalb breit, `fertig` schmal, und schmale Werte werden größer.

### Warnschwelle

Ein Betrag mit Einheit, z. B. 1 `h`. Bei `zeitpunkt`, `restdauer` und `termin` warnt der Eintrag, sobald höchstens so viel übrig ist, bei „seit“, sobald es mindestens so lange her ist. Bei einem Kalendertag zählen ganze Tage: 0 `d` heißt heute, 1 `d` ab morgen. Dann steht der Wert in einer getönten Kapsel mit Dreieck in der Meldungsfarbe. Nach dem Ablauf und während ein Termin läuft warnt der Eintrag nicht.

### Reihenfolge

Mit `zeit` stehen erst die Einträge vor jetzt, das Nächste oben, dann die hinter jetzt, das Jüngste oben, darunter auch laufende Termine nach ihrem Beginn, zuletzt leere und unlesbare in der Reihenfolge der Liste. Ein Kalendertag steht am Beginn seines Tages. Bei Gleichstand gilt die Liste. Ein Eintrag ohne Namen heißt immer nach seiner Nummer in der Liste, ein Termin nach seinem Titel.

### Wenn ein Wert fehlt

| Lage                                                                                                     | Wert in der Zeile   |
| -------------------------------------------------------------------------------------------------------- | ------------------- |
| kein Datenpunkt gewählt                                                                                  | „–“, ohne Hinweis   |
| Wert noch nicht da                                                                                       | leer, höchstens 5 s |
| Datenpunkt fehlt nach 5 s                                                                                | „–“                 |
| `null`, leerer Text, `"null"`, `"undefined"`, ein Platzhalter wie `--:--`, Zeitpunkt-Zahl 0 oder kleiner | „nichts“            |
| Terminliste ohne passenden Termin                                                                        | „nichts“            |
| Terminliste fehlt, ist leerer Text, keine Liste oder veraltet                                            | „–“                 |
| Wert passt nicht zur Form, keine Form, keine Einheit                                                     | „–“                 |
| Restdauer 0 ohne Zeitpunkt der letzten Änderung                                                          | „fertig“            |

Ein Platzhalter besteht nur aus Strichen, Doppelpunkten, Punkten, Schrägstrichen und Leerzeichen und hat mindestens einen Strich: `--:--`, `-`, `--.--.----`. So meldet etwa open-meteo-weather einen Tag ohne Mondaufgang; der Eintrag zeigt dann „nichts“ statt „–“. Ein Text mit Ziffer oder Buchstabe ist nie ein Platzhalter und bleibt unlesbar, wenn er nicht zur Form passt. Die Qualität (`q`) liest das Widget nicht, und es gibt keine Altersgrenze. „Keine Einträge“ steht bei leerer Liste, „Zurzeit nichts“, wenn alle Einträge ausgeblendet sind.

## Uhrzeit

| Feld                               | Standard  | Beschreibung                                                                                                                                           |
| ---------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 12 oder 24 Stunden `stundenformat` | `sprache` | Nur für die Unterzeile. `sprache` = Wie in der Sprache üblich; `h24` = 24 Stunden; `h12` = 12 Stunden                                                  |
| Zeitzone `zeitzone`                | -         | Für Kalendertage, Tageszeiten, Muster und die Unterzeile. Leer gilt die Zeitzone des Geräts. Siehe [Zeitzone](De-DateTime-Day-View-Widget.md#zeitzone) |
| Uhrzeit von `zeitquelle`           | `geraet`  | `geraet` = diesem Gerät, `server` = dem ioBroker-Server. Siehe [Uhrzeit des Servers](De-DateTime-Day-View-Widget.md#uhrzeit-des-servers)               |

Kennt der Browser die Zeitzone nicht, fehlen Kalendertage, Tageszeiten und Unterzeilen. Ist die Uhrzeit des Servers noch nicht da, zeigt das Widget keine Abstände. Das Panel sagt beides.

## Darstellung

- **Ansicht** `ansicht`: `voll` (Voll, Standard) erlaubt alle Größenstufen, `einfach` (Einfach) zeigt nur Name und Wert jedes Eintrags, ohne Symbol, Unterzeile und Fortschritt.
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): Abstand zwischen Kartenrand und Inhalt, 0 bis 4, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#widget-werte).

## Größenstufen

Das Widget ordnet die Einträge nach seiner Fläche an und zeigt erst möglichst viel, dann die Werte möglichst groß. Gerechnet wird mit allen Einträgen der Liste, auch ausgeblendeten und leeren, und mit dem längsten Text, den jeder zeigen kann. Die Größe springt deshalb nie mit dem Tag, beim Laden, bei einer Warnung oder nach dem Ablauf.

- **Liste:** liegende Zeilen in einer oder mehreren Spalten.
- **Raster:** stehende Zeilen in Reihen, Symbol und Name über Wert, Fortschritt und Unterzeile. Ein Feld von 320 px Breite erreicht Voll, notfalls als Raster in einer Spalte.

| Stufe   | Inhalt                                                                         |
| ------- | ------------------------------------------------------------------------------ |
| Voll    | alles Eingestellte; das Symbol, solange es passt                               |
| Einfach | ohne Unterzeile, dann ohne Fortschritt, dann Einträge von hinten bis auf einen |
| Mini    | Kachel mit dem ersten sichtbaren Eintrag, Name über Wert                       |

**Was zuerst entfällt:** Symbol, Unterzeile, Fortschritt, Einträge von hinten in der geltenden Reihenfolge. Der Wert jeder gezeigten Zeile und die Warnkapsel bleiben immer. Auf der Kachel wird der Name kleiner und entfällt zuletzt, der Wert nie. Auf einer schmalen Kachel bricht ein langer Wert auf zwei Zeilen um, wenn er dadurch deutlich größer wird.

## Mini-Dialog

Zeigt das Widget weniger, als eingestellt ist, öffnet ein Tipp irgendwo auf die Karte den Mini-Dialog mit allen Einträgen, ebenso Enter oder Leertaste. Auf der Kachel zeigt ein kleines Symbol neben dem Namen das an. Was dort nicht hineinpasst, erreichst du durch Scrollen. Es zählen fehlende Einträge, Unterzeilen, Fortschritt und der Name auf der Kachel; ein fehlendes Symbol oder ein ausgeblendeter Eintrag öffnen keinen Dialog. Auf einzelne Zeilen gibt es keinen Tipp.

Im Editor fängt vis-2 die Klicks ab; dort öffnest du den Dialog an einem gesperrten Widget, sonst in der Laufzeit-Ansicht.

## Farben

Das Widget hat keine eigenen Farbfelder und keine Farbe je Eintrag. Schrift und Farben kommen aus dem Theme, siehe [Theme-Studio](De-Theme-Studio.md), oder aus den Textfeldern des Widgets. Name, Wert und Fortschritt stehen in der Farbe der Werte, Symbol, Unterzeile und Vorbeies in der ruhigeren Neutralstufe, die Warnkapsel in der Meldungsfarbe.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Das Widget hat keinen eigenen Namen im Inhalt; dafür ist die Kopfzeile des Rahmens da.

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-datetime`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#zeit-und-datum-widgets) beschrieben. Sein Leitfaden sagt ihm:

- Er setzt nur, was du verlangst. Die Einträge zählt `eintragAnzahl`; Eintrag n speichert seine Felder mit seiner Nummer (`bezeichnung1`, `datenpunkt1` …, `warnschwelle1Einheit`), die Felder `datenpunkt` und `gesamtdauer` ohne Nummer bleiben leer.
- Deutung, Form, Kommentar und Einheit darf er weglassen: Das Widget liest den Datenpunkt dann so, wie das Auswählen im Editor sie eingestellt hätte. Er setzt sie nur, wenn du eine andere Lesart verlangst.
- Eine Terminliste bindet er nur, wenn du sie nennst: Termine sind privat.
- Ein Symbol wählst du selbst im Editor; er lässt es leer.
- „Seit der letzten Änderung“ und „Aktualisierung“ zählen nach der Uhr des Prozesses, der den Datenpunkt schrieb. Geht die Uhr des Geräts falsch, setzt er `zeitquelle` `server`.
- Sekunden gibt es nur mit `aufloesung1` `sekunden`, gedacht für einen laufenden Countdown.
- `nachAblauf1` `weiter` macht die Wertspalte breiter als `fertig`.
- Er fügt es in der Startgröße 560 × 320 px ein. Kopf- und Fußzeile, Inhaltsabstand und die Rahmenfelder setzt er nur, wenn du sie für dieses Widget ausdrücklich verlangst; sonst folgt der Rahmen dem Theme. Wer den Rahmen aller Widgets meint, sagt „im Theme“.

Beispiel-Prompts:

- „Setz ein Widget aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, das zeigt, wann die Papiertonne abgeholt wird. Der Datenpunkt ist trashschedule.0.type.papier.nextDate.“
- „Setz aus dem Widget-Set `vis-2-widgets-collection-datetime` eine Anzeige der Restzeit der Waschmaschine auf die View: Restzeit 0_userdata.0.waschmaschine.restzeit, Gesamtdauer 0_userdata.0.waschmaschine.gesamtdauer.“
- „Setz aus dem Widget-Set `vis-2-widgets-collection-datetime` ein Widget auf die View, das zeigt, seit wann das Fenster offen ist, nur solange es offen ist. Der Datenpunkt ist 0_userdata.0.kueche.fenster.“
- „Setz aus dem Widget-Set `vis-2-widgets-collection-datetime` einen Countdown mit Sekunden für 0_userdata.0.backofen.restzeit auf die View. Das Tablet geht falsch, nimm die Uhrzeit vom Server.“
- „Setz aus dem Widget-Set `vis-2-widgets-collection-datetime` ein Widget mit zwei Einträgen auf die View: ‚Sonnenuntergang‘ aus javascript.0.variables.astro.sunset und ‚Restmüll‘ aus trashschedule.0.type.restmuell.nextDate, nach Zeit sortiert. Den Rahmen lass so, wie er im Theme steht.“
- „Setz aus dem Widget-Set `vis-2-widgets-collection-datetime` einen Countdown bis zum nächsten Urlaub auf die View. Die Termine stehen in ical.0.data.table, der Titel enthält ‚Urlaub‘.“

Nenne die Datenpunkte mit ihrer vollen ID. Wie der Assistent Deutung und Form einstellt, siehst du danach im Panel; das Widget liest sie auch ohne.

## Bekannte Grenzen

- **Falsche Geräteuhr:** „seit“ hängt an der Uhr des Prozesses, der den Datenpunkt schrieb. Mit `geraet` und einer falsch gehenden Tablet-Uhr ist es falsch; nimm dann `server`.
- **Verzögert geschriebene Restdauer:** Eine Restdauer zählt ab dem Schreiben. Schreibt der Adapter verzögert, liegt das Ende um diese Verzögerung daneben.
- **Nicht gedeckte Formen:** zwei Datenpunkte für eine Restdauer (lg-thinq) und ISO-Dauern.
- **Falsche Deutung:** Ist eine kleine Zahl als Zeitpunkt gedeutet, zeigt der Eintrag „vor 999+ Tg.“ mit dem 1. Januar 1970 darunter. Das stimmt für die eingestellte Deutung; einen Hinweis gibt es nicht.
- **Termine nur so weit, wie die Liste reicht:** Ein Termin jenseits der Tage, die ical liefert, zählt noch nicht; der Eintrag zeigt bis dahin „nichts“.
- **ISO-Text ohne Uhrzeit:** Dass er keine Uhrzeit hat, zeigt erst der Wert. Das Feld „Auflösung“ bleibt sichtbar und wirkt nicht.
- **Werte der Adapter:** Was trashschedule, homeconnect, miele, heatingcontrol und der javascript-Adapter schreiben, stammt aus ihrem Quelltext, nicht aus echten Installationen.
- **Abkürzungen** wie „Min.“, „Std.“ oder „Tg.“ und Monatsnamen kommen aus dem Browser und können sich je Browser unterscheiden.
- **Ohne Collection-Theme** erreicht Text nur rund 4:1 Kontrast, wie bei allen Widgets der Sammlung. Im [Theme-Studio](De-Theme-Studio.md) wählst du kräftigere Farben.

## Verwandte Seiten

- [Adapter und Formate](De-DateTime-Adapters.md) — welcher Adapter zu welchem Widget passt
- [Uhr und Tagesblick](De-DateTime-Day-View-Widget.md) — Zeitzone und Uhrzeit des Servers im Detail
- [Weltzeit](De-DateTime-World-Clock-Widget.md) — die Uhrzeit an mehreren Orten der Welt
- [Home](De-Home.md) — Common-Einstellungen und Widget-Rahmen
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

# Zeitraum

<img src="../img/collection-datetime-period.png" alt="Zeitraum" height="150">

## Beschreibung

Das Widget stellt einen Zeitraum von–bis ein und zeigt, ob er gerade läuft: einen Urlaub als Tage, eine Nachtruhe als Uhrzeiten, einen Gastzugang mit Datum und Uhrzeit. Von, Bis, die Wochentage und der Schalter liegen in Datenpunkten, die du bindest. Das Widget schreibt sie, sobald jemand es bedient, und sonst nie.

Frisch eingefügt ist nichts gebunden, und das Widget sagt „Nicht gesetzt“. Ob der Zeitraum gerade läuft, rechnet das Widget selbst; es schreibt das nirgends hin. Was im Zeitraum geschehen soll, etwa die Heizung im Urlaub absenken, macht ein Skript, siehe [Für Skripte](#für-skripte).

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Zeit & Datum“, technischer Name des Sets `vis-2-widgets-collection-datetime`.
- **Startgröße:** 448 × 344 px. Darin stehen Bezeichnung und Schalter, die Lagezeile, der Balken, Von und Bis nebeneinander und die Dauer-Pillen, auch mit Datum und Uhrzeit.
- **Für Von, Bis, Wochentage und Aktiv:** Datenpunkte, die gestellt werden sollen, etwa unter `0_userdata` oder von einem Skript angelegt. Nie Datenpunkte eines Geräts, die etwas anderes bedeuten.
- **Überblick:** Alle Zeit-&-Datum-Widgets, die passenden Adapter und ein Schnellstart stehen auf [Zeit-&-Datum-Widgets](De-DateTime-Overview.md).

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in drei Gruppen: „Zeitraum“, „Uhrzeit“ und „Darstellung“. Ein Feld erscheint, sobald es etwas bewirken kann. Fehlt ein Wert oder hat etwas keinen Platz, nennt eine Zeile unter dem Feld oder eine Hinweisbox am Ende der Gruppe den Grund.

## Zeitraum

| Feld                                             | Standard       | Beschreibung                                                                                                                            |
| ------------------------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Bezeichnung `bezeichnung`                        | -              | Oberste Zeile des Widgets, leer keine. Das Auswählen eines Datenpunkts schreibt keinen Namen hinein                                     |
| Art `art`                                        | `kalendertage` | `kalendertage` = Tage; `tageszeiten` = Uhrzeiten; `zeitpunkte` = Zeitpunkte, siehe [Die drei Arten](#die-drei-arten)                    |
| Von `von`                                        | -              | Datenpunkt des Beginns                                                                                                                  |
| Form `vonForm`                                   | vorbelegt      | Wie Von gespeichert ist, siehe [Formen](#formen); erscheint mit einem Datenpunkt                                                        |
| Bis `bis`                                        | -              | Datenpunkt des Endes                                                                                                                    |
| Form `bisForm`                                   | vorbelegt      | Wie Bis gespeichert ist; erscheint mit einem Datenpunkt                                                                                 |
| Wochentage `wochentage`                          | -              | Nur bei `tageszeiten`: Datenpunkt mit den Wochentagen, an denen der Zeitraum beginnt                                                    |
| Form `wochentageForm`                            | vorbelegt      | Wie die Wochentage gespeichert sind: `liste` oder `kuerzel`, siehe [Formen](#formen); erscheint mit einem Datenpunkt                    |
| Aktiv `aktiv`                                    | -              | Datenpunkt, der den Zeitraum ein- und ausschaltet                                                                                       |
| Minutenschritt `minutenschritt`                  | `5`            | Nicht bei `kalendertage`: Schritt der Minuten beim Stellen, `1`, `5`, `10`, `15` oder `30`                                              |
| Dauer-Pillen zeigen `dauerPillenZeigen`          | an             | Zeigt die Dauer-Pillen auf dem Widget und in der Stellfläche                                                                            |
| Vergangenheit sperren `vergangenheitSperren`     | aus            | Nicht bei `tageszeiten`: Tage vor heute bzw. Zeitpunkte vor jetzt sind nicht wählbar                                                    |
| Beim Ändern einschalten `beimAendernEinschalten` | aus            | Erscheint mit Aktiv: schaltet Aktiv ein, sobald jemand den Zeitraum ändert. Ist Aktiv nicht beschreibbar, sagt es die Zeile unter Aktiv |
| Nur Anzeige `onlyDisplay`                        | aus            | Zeigt den Zeitraum ohne Bedienung, siehe [Nur anzeigen](#nur-anzeigen)                                                                  |

Ausgeblendet wird nur, was nichts bewirkt; ausgeblendete Felder behalten ihren Wert. Ist `art` gebunden, bleiben alle Felder sichtbar.

## Die drei Arten

| Art            | Von und Bis                 | gültig, wenn                  | Beispiel   |
| -------------- | --------------------------- | ----------------------------- | ---------- |
| `kalendertage` | ganze Tage                  | Bis am selben Tag oder danach | Urlaub     |
| `tageszeiten`  | Uhrzeiten, die wiederkehren | Von und Bis verschieden       | Nachtruhe  |
| `zeitpunkte`   | Datum und Uhrzeit           | Bis nach Von                  | Gastzugang |

- **Der Bis-Tag zählt mit.** Ein Urlaub vom 3. bis 5. September läuft bis zum Ende des 5., also bis der 6. in der Zeitzone des Widgets beginnt. Ein Termin aus ical endet anders: Dort ist das Ende der erste Tag danach. Bei Uhrzeiten und Zeitpunkten zählt Bis nicht mit, der Zeitraum endet genau dann.
- **Über Mitternacht:** Liegt bei Uhrzeiten Bis vor Von, etwa 22:00 bis 06:00, läuft der Zeitraum über Mitternacht. Bis `00:00` heißt bis Mitternacht.
- **Wochentage zählen für den Beginn.** Mit Wochentagen läuft eine Nachtruhe „Mo–Fr 22–6“ von Freitag 22 Uhr bis Samstag 6 Uhr, aber nicht von Sonntag auf Montag. Ohne gebundene Wochentage läuft sie täglich, mit `[]` an keinem Tag.
- **Uhrwechsel:** Uhrzeiten zählen auf der Uhr der Zeitzone. In der Frühjahrsnacht läuft 02:00–03:00 nicht, in der Herbstnacht läuft 01:30–02:30 eine Stunde länger.
- **Wechsel der Art:** Von und Bis bleiben dieselben Felder. Die Formen stellt das Widget nach dem Typ der Datenpunkte neu ein; ohne gespeicherten Datenpunkt fällt die Form weg.

## Formen

Die Form sagt, wie Von und Bis im Datenpunkt stehen. Wählst du einen Datenpunkt, stellt das Widget die Form ein und überschreibt eine vorhandene: zuerst nach einer Hinweistabelle, die das Objekt prüft, sonst nach seinem Typ. Ein eigenes Muster tippst du ins Formfeld.

| Art            | Formen                                   | eigenes Muster                              | vorbelegt                                                                                                                                                                                              |
| -------------- | ---------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `kalendertage` | `YYYY-MM-DD` · `DD.MM.YYYY` · `tag`      | mit `YYYY`, `MM`, `DD`, ohne Uhrzeit        | Typ Zahl `tag`, sonst `YYYY-MM-DD`                                                                                                                                                                     |
| `tageszeiten`  | `HH:mm` · `HH:mm:ss` · `minuten`         | mit `HH` und `mm`, `ss` erlaubt, ohne Datum | Typ Zahl `minuten`, sonst `HH:mm`; `HH:mm:ss` für die Weckzeit eines Echo-Weckers oder einer Erinnerung von alexa2 (ID endet auf `.Alarm.<id>.time` oder `.Reminder.<id>.time`, Typ Text oder `mixed`) |
| `zeitpunkte`   | `iso` · `timestamp` · `YYYY-MM-DD HH:mm` | mit Datum und Uhrzeit                       | Typ Zahl `timestamp`, sonst `iso`                                                                                                                                                                      |

Die Wochentage haben die Formen `liste`, eine JSON-Liste mit 0 = Sonntag (Vorgabe), und `kuerzel`, Kürzel mit Komma wie `MO,TU,WE,TH,FR` (`SU` = Sonntag), wie ein Echo-Wecker von alexa2 sie ablegt. Endet die ID auf `.recurringDays`, wird `kuerzel` vorbelegt, sonst `liste`.

Fehlt eine Form, etwa nach dem KI-Assistenten oder in einem älteren Widget, liest und schreibt das Widget den Datenpunkt so, wie das Auswählen sie eingestellt hätte, ohne etwas zu speichern. Eine gespeicherte Form bleibt. Aktiv hat keine Form.

### Was im Datenpunkt landet

| Form                 | geschrieben                                                                          |
| -------------------- | ------------------------------------------------------------------------------------ |
| Datumsmuster         | Text ohne Zeitzone, z. B. `2026-12-25`                                               |
| `tag`                | Mitternacht des Tags in der Zeitzone des Widgets, als Zahl in Millisekunden          |
| Uhrzeit-Muster       | Text mit führenden Nullen in 24 Stunden, Sekunden immer `00`: `06:30`                |
| `minuten`            | Minuten seit Mitternacht, 0 bis 1439; 0 ist Mitternacht                              |
| `iso`                | ISO-Text in UTC: `2026-09-03T16:00:00.000Z`                                          |
| `timestamp`          | Millisekunden                                                                        |
| Wochentage `liste`   | JSON-Text, 0 = Sonntag, aufsteigend: `[1,2,3,4,5]`; `[]` = an keinem Tag             |
| Wochentage `kuerzel` | Kürzel ab Montag, groß, ohne Leerzeichen: `MO,TU,WE,TH,FR`; ohne Tag ein leerer Text |
| Aktiv                | `true` oder `false`                                                                  |

- **Ganze Minuten:** Zeitpunkte und Uhrzeiten schreibt das Widget ohne Sekunden.
- **Passende Typen:** Muster und Wochentage brauchen einen Datenpunkt vom Typ Text oder `mixed` (Wochentage als `liste` auch `json` oder `array`), `tag`, `minuten` und `timestamp` einen vom Typ Zahl oder `mixed`, Aktiv einen vom Typ `boolean` oder `mixed`. Passt die Form nicht zum Typ, schreibt das Widget nichts, und die Zeile unter dem Feld sagt es.
- **Lesen** ist großzügiger: `6:30` unter `HH:mm`, Wochentage als echtes Array, mit 7 für Sonntag, doppelt oder ungeordnet, Kürzel auch klein und mit Leerzeichen, Aktiv auch als Text `"true"`. Ein unbekanntes Kürzel oder ein leerer Teil macht die Wochentage unlesbar, nie „täglich“.
- **Leer** ist ein Datenpunkt mit `null`, leerem Text, `"null"` oder `"undefined"` oder einem Platzhalter nur aus Strichen, Doppelpunkten, Punkten, Schrägstrichen und Leerzeichen mit mindestens einem Strich, etwa `--:--`; bei `tag` und `timestamp` auch mit einer Zahl von 0 oder kleiner. `[]` ist kein Platzhalter, ein Text mit Ziffer oder Buchstabe nie einer.

## Was das Widget zeigt

Oben stehen die Bezeichnung und rechts der Schalter, darunter die Lagezeile, der Balken, die Felder Von und Bis und die Dauer-Pillen.

### Lagezeile

| Lage          | erster Teil        | zweiter Teil                                                                       |
| ------------- | ------------------ | ---------------------------------------------------------------------------------- |
| läuft         | „Läuft bis ‹Bis›“  | „noch ‹Dauer›“                                                                     |
| geplant       | „Geplant ab ‹Von›“ | „in ‹Abstand› · ‹Länge›“                                                           |
| vorbei        | „Vorbei“           | „endete ‹Bis›“                                                                     |
| an keinem Tag | „An keinem Tag“    | -                                                                                  |
| aus           | „Aus“              | -                                                                                  |
| nicht gesetzt | „Nicht gesetzt“    | -                                                                                  |
| ungültig      | „Ungültig“         | „Bis liegt vor Von“, „Von und Bis sind gleich“, „Von unlesbar“ oder „Bis unlesbar“ |

- **Reihenfolge:** Ungültig geht vor nicht gesetzt, das vor aus, dann folgen läuft, geplant und vorbei bzw. an keinem Tag. „Vorbei“ gibt es nur bei Tagen und Zeitpunkten, „An keinem Tag“ nur bei Uhrzeiten mit `[]` oder unlesbaren Wochentagen.
- **Uhrzeiten** hängen „täglich“ oder die Wochentage an den ersten Teil: „Läuft bis 06:00 · täglich“, „Geplant ab 22:00 · Mo–Fr“.
- **Die Lage** rechnet das Widget aus Von, Bis, Wochentagen, Aktiv und der Uhrzeit, in seiner Zeitzone und jede Minute neu. Es liest und schreibt sie nie.

### Balken, Felder und Pillen

- **Balken:** Tage und Zeitpunkte stehen in einem Fenster, das ein Viertel der Länge vor und nach dem Zeitraum zeigt, Uhrzeiten auf einer 24-Stunden-Achse, über Mitternacht in zwei Stücken. Der Zeitraum liegt als kräftiger Balken auf einer feinen Linie, der verstrichene Teil ist gefüllt. Ein heller Punkt markiert jetzt; liegt jetzt außerhalb, sitzt er am Rand.
- **Von und Bis** zeigen den gemeldeten Wert, „Nicht gesetzt“ oder „unlesbar“. Ein Tipp darauf öffnet die [Stellfläche](#stellfläche).
- **Dauer-Pillen** setzen Bis = Von + Dauer: bei Tagen 1 Tag, 1 Woche, 2 Wochen (1 Tag heißt Bis auf Von), bei Uhrzeiten 30 Min., 1 Std., 8 Std., bei Zeitpunkten 1 Std., 1 Tag, 1 Woche. Ohne lesbares Von sind sie inaktiv; eine Pille leuchtet, solange ihre Dauer passt.
- **Schalter:** schreibt Aktiv sofort. Einschalten ist gesperrt, solange der Zeitraum ungültig oder nicht gesetzt ist; Ausschalten geht immer und löscht Von und Bis nie. Ohne Aktiv gilt der Zeitraum immer und kennt kein „Aus“.

## Stellfläche

Ein Tipp auf Von oder Bis öffnet die Stellfläche, auf jedem Gerät dieselbe. Ihr Titel ist die Bezeichnung, sonst „Zeitraum“. Unten stehen bei jeder Art die Dauer-Pillen und eine Hinweiszeile.

- **Tage:** Oben die Köpfe Von und Bis mit ihrem Wert, darunter ein Monatsblatt. Der gedrückte Kopf bestimmt, was ein Tipp auf einen Tag setzt.
- **Zeitpunkte:** dazu die Uhrzeit des gedrückten Endes mit Knöpfen für früher und später.
- **Uhrzeiten:** kein Blatt; Von und Bis nebeneinander, Stunde und Minute als Räder wie beim [Wecker](De-DateTime-Alarm-Widget.md#bedienung), darunter die Wochentag-Knöpfe, wenn Wochentage gebunden sind.

### Zwei Tipps

- Aus Von geöffnet, setzt der erste Tipp Von und drückt Bis; der zweite setzt Bis. Aus Bis geöffnet, setzt ein Tipp Bis.
- Ein Tipp vor Von bei gedrücktem Bis wird das neue Von. Der Tag von Von bei gedrücktem Bis ergibt einen Zeitraum von einem Tag.
- Ein Tag bei Zeitpunkten behält die Uhrzeit seines Endes.
- Für einen Zeitraum über den Monatsrand blätterst du zwischen den Tipps. Zwei Minuten nach dem letzten Blättern kehrt das Blatt zum Monat des gedrückten Endes zurück.
- **Schließen:** ×, Escape oder ein Tipp daneben, ohne Rückfrage. Es gibt kein „Fertig“; was gültig ist, ist schon geschrieben.

### Erst gültig, dann geschrieben

Das Widget schreibt, sobald Von und Bis zusammen gültig sind, als Folge Von → Bis → Aktiv, und nur, was du berührt hast. Ein Von hinter dem alten Bis schiebt Bis nicht mit: Es bleibt eine offene Eingabe, bis Bis passt.

- **Offene Eingabe:** Der Kopf des Endes sagt „nicht gespeichert“ und hat eine gestrichelte Kontur; die Hinweiszeile nennt den nächsten Schritt, etwa „Bis wählen“, und bietet „Verwerfen“. Schließen verwirft sie.
- **Nicht gespeichert:** Lehnt der Server ab oder kommt binnen 5 Sekunden keine Bestätigung, zeigt die Hinweiszeile in der Fehlerfarbe „Erneut schreiben“ und „Verwerfen“. Schritte vor dem Fehlschlag bleiben geschrieben. Neu geschrieben wird nur auf deinen Tipp.
- **Konflikt:** Ändert jemand anders Von oder Bis, während deine offene Eingabe sie berührt, sagt die Hinweiszeile etwa „Von wurde inzwischen von außen auf … geändert. Weiter wählen überschreibt.“ Sie sperrt nichts.
- **Folge läuft:** Solange die Folge geschrieben wird, sind die Bedienelemente kurz gesperrt.
- **Vergangenheit sperren:** Neue Tage vor heute und Zeitpunkte vor jetzt sind nicht wählbar. Ein gespeichertes Von in der Vergangenheit bleibt, und Bis eines laufenden Zeitraums lässt sich verlängern.

## Schreiben

- **Nur, wenn jemand es bedient.** Das Widget schreibt nie von selbst: keine Vorgabe beim Einfügen oder bei leerem Datenpunkt, keine Korrektur, kein Umschreiben von `6:30` in `06:30`, nichts beim Laden, kein neuer Versuch.
- **Weg:** über die Schreibkette der Sammlung mit `ack: false`. Jeder Wert gilt als gespeichert, sobald der Server ihn mit neuem Zeitstempel meldet. Schalter, Pillen und ein Tipp auf einen Tag schreiben sofort, die Knöpfe für früher und später und die Wochentage, sobald du kurz innehältst.
- **Beim Ändern einschalten** hängt Aktiv = an als letzten Schritt an, nur wenn Aktiv gebunden und aus ist.
- **Ungültige Werte werden nie überschrieben.** Was von außen kommt, zeigt das Widget, wie es ist: „Ungültig“ mit Ursache, das schuldige Feld mit Fehlerkontur. Repariert wird nur, wenn du stellst.
- **Fremde Änderungen** erscheinen sofort; beim Stellen gewinnt, wer zuletzt schreibt.
- **Nicht gespeichert:** Auf dem Widget zeigt der zweite Teil der Lagezeile „Nicht gespeichert“, bis du wieder bedienst oder ein neuer Wert kommt. Die Felder zeigen dabei den gemeldeten Wert.
- **Im Editor** schreibt das Widget nur, wo vis-2 eine Bedienung durchlässt: an einem gesperrten Widget oder in der Laufzeit-Ansicht.

## Wenn ein Wert fehlt

| Lage                                  | Widget                                                 | Zeile unter dem Feld                                                                  |
| ------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Datenpunkt lädt                       | leer, höchstens 5 s; Schalter und Pillen kurz gesperrt | -                                                                                     |
| leer                                  | „Nicht gesetzt“                                        | -                                                                                     |
| Datenpunkt fehlt nach 5 s             | „Nicht gesetzt“                                        | „Der Datenpunkt fehlt oder hat noch keinen Wert. Die erste Bedienung schreibt einen.“ |
| Wert passt nicht zur Form             | „Ungültig“ mit „Von unlesbar“ bzw. „Bis unlesbar“      | „Der Wert „…“ passt nicht zur Form „…“.“                                              |
| Wochentage unlesbar                   | „An keinem Tag“ mit „Wochentage unlesbar“              | „Der Wert „…“ ist keine Liste von Wochentagen.“                                       |
| Aktiv leer oder unlesbar              | Schalter in Aus-Stellung, die Lage ohne „Aus“          | „Der Wert „…“ ist weder wahr noch falsch.“                                            |
| Form passt nicht zum Typ oder zur Art | wie unlesbar                                           | „Die Form „…“ passt nicht zu …. Es wird nichts geschrieben.“                          |

- **Ein Wort, ein Platz:** Am Widget steht nur das Wort, im zweiten Teil der Lagezeile; den Grund nennt die Zeile unter dem Feld. Es steht genau eine Meldung da: nicht gespeichert vor ungültig, das vor nicht gesetzt und aus.
- **Kein Platz für den zweiten Teil:** Dann steht die Meldung an der Stelle des Von–Bis-Texts, sonst der Bezeichnung, auf der Kachel an der Stelle der Lagezeile. Die Größe bleibt gleich.
- **Nicht beschreibbar:** Ein Datenpunkt mit `write: false` verliert seine Bedienelemente, und die Hinweisbox am Ende der Gruppe sagt „Nicht beschreibbar, nur angezeigt: …“. Ist keiner beschreibbar, ist das Widget eine Anzeige.
- **Unbekannte Einstellung:** Kennt diese Version eine gespeicherte Art oder Form nicht, liest das Widget Von und Bis nicht und schreibt sie nie; die Zeile unter dem Feld nennt die Einstellung.
- **Verbindung weg:** Das Widget zeigt dafür nichts Eigenes. Ein Schreibversuch scheitert dann und zeigt „Nicht gespeichert“.

## Uhrzeit

| Feld                               | Standard  | Beschreibung                                                                                                                                                              |
| ---------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 12 oder 24 Stunden `stundenformat` | `sprache` | Nicht bei `kalendertage`. `sprache` = Wie in der Sprache üblich; `h24` = 24 Stunden; `h12` = 12 Stunden. Geschrieben wird immer in 24 Stunden                             |
| Zeitzone `zeitzone`                | -         | Für die Lage, für `tag`, Muster mit Uhrzeit und die Anzeige. Leer gilt die Zeitzone des Geräts. Siehe [Zeitzone](De-DateTime-Day-View-Widget.md#zeitzone)                 |
| Uhrzeit von `zeitquelle`           | `geraet`  | `geraet` = diesem Gerät, `server` = dem ioBroker-Server, für ein Tablet mit falscher Uhr. Siehe [Uhrzeit des Servers](De-DateTime-Day-View-Widget.md#uhrzeit-des-servers) |

- **Uhrzeiten haben keine Zeitzone:** Geschrieben und gezeigt werden die eingestellten Ziffern; nur die Lage rechnet in der Zeitzone des Widgets.
- **Kennt der Browser die Zeitzone nicht,** zeigt das Widget keine Lage. Tage der Form `tag` und Zeitpunkte zeigen „–“ mit „Zeitzone unbekannt“ und sind nicht einstellbar; Datumsmuster und Uhrzeiten bleiben einstellbar.
- **Ist die Uhrzeit des Servers noch nicht da,** stehen nur die Lagen, die keine Uhr brauchen (ungültig, nicht gesetzt, aus); statt der anderen steht „–“.

## Darstellung

- **Ansicht** `ansicht`: `voll` (Voll, Standard) zeigt die Bedienelemente, wo sie Platz haben. `einfach` (Einfach) zeigt den Zeitraum ohne Bedienelemente; gestellt wird dann im Mini-Dialog.
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): Abstand zwischen Kartenrand und Inhalt, 0 bis 4, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#widget-werte).

### Nur anzeigen

„Nur Anzeige“ `onlyDisplay` sperrt alle Bedienelemente, auch im Mini-Dialog. Das Feld erscheint nur, solange mindestens ein gebundener Datenpunkt beschreibbar ist. Die Hinweisbox „Nicht beschreibbar“ erscheint dafür nicht; sie gilt nur für Datenpunkte mit `write: false`.

## Größenstufen

Das Widget ordnet sich nach seiner Fläche und rechnet mit dem längsten Text seiner Art in der Sprache. Die Größe springt deshalb nie mit dem Wert, der Lage, dem Laden oder einer Meldung.

| Stufe   | Inhalt                                                                                                                                |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Voll    | Bezeichnung mit Schalter, Lagezeile mit zweitem Teil, Von und Bis nebeneinander oder gestapelt; Balken und Pillen, solange sie passen |
| Einfach | nur Anzeige: Bezeichnung, Lagezeile, Von–Bis als Text                                                                                 |
| Mini    | Kachel mit dem ersten Teil der Lagezeile, darüber die Bezeichnung, wo sie passt                                                       |

- **Voll** steht hoch (Lagezeile, darunter die Felder) oder quer (Lagezeile, Felder und Schalter in einer Reihe). Ein Feld von 320 px Breite erreicht Voll mit gestapelten Feldern.
- **Was zuerst entfällt:** Balken und Pillen, dann der zweite Teil der Lagezeile, der Von–Bis-Text, die Bezeichnung. Die Lagezeile wird nie gekürzt.
- **Balken und Pillen** zählen nicht als Inhalt: Fehlen sie, öffnet das keinen Mini-Dialog, und die Hinweisbox nennt sie nicht.

## Mini-Dialog

Zeigt das Widget weniger, als eingestellt ist, gibt es den Mini-Dialog; er zeigt Voll. Ein fehlendes Bedienelement zählt dabei als weniger.

- **Einfach und Kachel** zeigen nur; ein Tipp auf die ganze Fläche öffnet den Mini-Dialog, daraus öffnet ein Tipp auf Von oder Bis die Stellfläche. Escape schließt nur die oberste Ebene.
- **In Voll mit fehlenden Teilen** öffnet ein Knopf „Zeitraum öffnen“ in der obersten Zeile den Dialog.
- **Nur anzeigend** (kein Datenpunkt beschreibbar): kein Dialog, solange alles zu sehen ist.

Im Editor fängt vis-2 die Klicks ab; dort öffnest du den Dialog an einem gesperrten Widget, sonst in der Laufzeit-Ansicht.

## Farben

Das Widget hat keine eigenen Farbfelder. Schrift und Farben kommen aus dem Theme, siehe [Theme-Studio](De-Theme-Studio.md), oder aus den Textfeldern des Widgets. Die Lagezeile steht in der Farbe der Werte, „Aus“, „Vorbei“ und „Nicht gesetzt“ in der ruhigeren Neutralstufe, eine Ursache in der Fehlerfarbe. Schalter, Knöpfe, Köpfe und Pillen tragen die Akzentfarbe der Bedienung; im Balken ist der Zeitraum in ihrer Tönung, der vergangene Teil eines laufenden Zeitraums in der vollen Farbe. Die Stellfläche bleibt auch unter Glas deckend.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Die Kopfzeile des Rahmens bleibt ab Werk leer; den Namen trägt die Bezeichnung als oberste Zeile im Inhalt.

## Für Skripte

Das Widget stellt den Zeitraum nur ein. Was in ihm geschehen soll, liest ein Skript aus den Datenpunkten. Mit der Form `YYYY-MM-DD` vergleicht es Texte, ohne Zeitzone:

```js
const heute = formatDate(new Date(), 'YYYY-MM-DD');
const von = getState('0_userdata.0.urlaub.von').val;
const bis = getState('0_userdata.0.urlaub.bis').val;
const aktiv = getState('0_userdata.0.urlaub.aktiv').val;
if (aktiv && von <= heute && heute <= bis) {
    // Der Urlaub läuft heute, der Bis-Tag zählt mit.
}
```

- **`heute <= bis`** schließt den Bis-Tag ein, passend zum Widget. `formatDate` des javascript-Adapters rechnet `heute` in der Zeitzone des Servers.
- **`tag` und die Zeitzone:** `tag` speichert Mitternacht in der Zeitzone des Widgets. Läuft der Server in einer anderen Zeitzone, liest ein Skript daraus womöglich den Vortag. Die Vorgabe `YYYY-MM-DD` vermeidet das.
- **Uhrzeiten:** Liegt Bis vor Von, läuft der Zeitraum über Mitternacht. Die Wochentage gelten für den Tag, an dem er beginnt; `JSON.parse(wochentage)` liefert die Liste, 0 = Sonntag.
- **Lage:** Ob der Zeitraum gerade läuft, schreibt das Widget in keinen Datenpunkt; das Skript rechnet es selbst.

### Anfang und Ende auslösen

Das Widget löst nichts aus. Dieses Skript im javascript-Adapter tut es für Uhrzeiten, auch über Mitternacht. Es merkt sich im Datenpunkt `laeuft`, ob der Zeitraum läuft, und handelt, wenn sich das ändert:

```js
const Z = '0_userdata.0.nachtruhe'; // Von, Bis, Wochentage und Aktiv des Widgets

function laeuft() {
    if (getState(`${Z}.aktiv`).val !== true) return false; // aus
    const von = getState(`${Z}.von`).val; // z. B. "22:00"
    const bis = getState(`${Z}.bis`).val; // z. B. "06:00"
    if (!von || !bis || von === bis) return false; // nicht gesetzt oder ungültig
    const jetzt = new Date();
    const uhr = formatDate(jetzt, 'hh:mm');
    const ueberNacht = bis < von;
    const seitGestern = ueberNacht && uhr < bis;
    if (!seitGestern && (uhr < von || (!ueberNacht && uhr >= bis))) return false;
    let tage;
    try {
        tage = JSON.parse(getState(`${Z}.wochentage`).val); // z. B. [1,2,3,4,5], 0 = Sonntag
    } catch {
        return false; // unlesbar: an keinem Tag
    }
    const beginn = (jetzt.getDay() + (seitGestern ? 6 : 0)) % 7; // der Tag, an dem er begann
    return Array.isArray(tage) && tage.includes(beginn);
}

function pruefen() {
    const jetzt = laeuft();
    if (getState(`${Z}.laeuft`).val === jetzt) return; // nichts geändert
    setState(`${Z}.laeuft`, jetzt, true);
    if (jetzt) {
        log('Anfang'); // hier deine Aktion, z. B. Heizung absenken
    } else {
        log('Ende'); // hier deine Aktion, z. B. Heizung anheben
    }
}

createState(`${Z}.laeuft`, false, { type: 'boolean', role: 'indicator', read: true, write: false });
schedule('* * * * *', pruefen); // jede Minute
on({ id: ['von', 'bis', 'wochentage', 'aktiv'].map(name => `${Z}.${name}`), change: 'ne' }, pruefen); // sofort nach dem Stellen
```

- **Wann es auslöst:** zur Minute von Von und Bis, außerdem sofort, wenn jemand den Zeitraum stellt oder aus- und einschaltet. Ausschalten im laufenden Zeitraum ist also ein Ende.
- **Neustart:** `laeuft` bleibt erhalten. Startet das Skript neu, löst es nicht noch einmal aus; hat es Anfang oder Ende verpasst, holt es das in der nächsten Minute nach. Liegt beides in der Pause, geschieht nichts.
- **`laeuft`** legt das Skript an. Auch Blockly, ein anderer Adapter oder ein Widget auf der View kann dem Datenpunkt folgen.
- **Datenpunkte:** Das Skript liest die Formen `HH:mm` und `liste`. Ist ein Datenpunkt nicht gebunden, entfällt seine Abfrage: ohne Aktiv die erste Zeile von `laeuft()`, ohne Wochentage alles ab `let tage`; an dessen Stelle steht `return true;`.
- **Kalendertage:** Gibt `laeuft()` stattdessen `aktiv === true && von <= heute && heute <= bis` aus dem Beispiel oben zurück, löst dasselbe Skript am Anfang des Von-Tags und nach dem Ende des Bis-Tags aus.
- **Zeitzone und Uhrwechsel:** Es gilt die Uhr des Servers. Nur wenn Von oder Bis in der Stunde liegt, in der die Uhr umgestellt wird (in Mitteleuropa zwischen 2 und 3 Uhr), weicht das Skript in diesen beiden Nächten vom Widget ab und kann im Herbst doppelt auslösen.

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-datetime`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#zeit-und-datum-widgets) beschrieben. Sein Leitfaden sagt ihm:

- Er setzt nur, was du verlangst. Felder mit Doppelpunkt im Namen sind Notizen des Editors und speichern nichts. `bezeichnung` ist die oberste Zeile.
- Zuerst setzt er `art`: `kalendertage` (Standard) für ganze Tage, der Bis-Tag zählt mit, `tageszeiten` für Uhrzeiten, auch über Mitternacht, `zeitpunkte` für Datum und Uhrzeit.
- `von`, `bis`, `wochentage` und `aktiv` sind Datenpunkte, die das Widget schreibt, sobald jemand es bedient. Er lässt sie leer, solange du keine nennst, und bindet nur Datenpunkte, die gestellt werden sollen, etwa unter `0_userdata` oder von einem Skript, nie Datenpunkte eines Geräts, die etwas anderes bedeuten.
- Beginn, Ende, Wochentage und Schalter liegen in den Datenpunkten, nicht im Widget, und er kann sie nicht stellen. Nennst du einen Zeitraum, fügt er das Widget ein, sagt dir, dass du ihn am Widget stellst, und fragt nach den Datenpunkten, wenn du keine genannt hast.
- `vonForm`, `bisForm` und `wochentageForm` darf er weglassen: Das Widget liest sie dann aus dem Datenpunkt, wie das Auswählen sie eingestellt hätte. Er setzt sie nur, wenn du ein Format nennst.
- `wochentage` ist ein Datenpunkt vom Typ Text, `json` oder `array` mit einer JSON-Liste, 0 = Sonntag, oder mit Kürzeln wie `MO,TU,WE,TH,FR`, nur bei `tageszeiten`; der Wochentag zählt für den Beginn. `aktiv` ist ein Datenpunkt vom Typ `boolean` oder `mixed`.
- `zeitquelle` `server` nimmt er für ein Tablet, dessen Uhr falsch geht. `onlyDisplay` zeigt den Zeitraum ohne Bedienung; `ansicht` `einfach` zeigt ihn ohne Bedienelemente, gestellt wird dann im Mini-Dialog.
- Er fügt es in der Startgröße 448 × 344 px ein. Kopf- und Fußzeile, Inhaltsabstand und die Rahmenfelder setzt er nur, wenn du sie für dieses Widget ausdrücklich verlangst; sonst folgt der Rahmen dem Theme. Wer den Rahmen aller Widgets meint, sagt „im Theme“.

Beispiel-Prompts:

- „Setz einen Urlaubszeitraum aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View.“
- „Setz einen Zeitraum ‚Urlaub‘ aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, von 0_userdata.0.urlaub.von bis 0_userdata.0.urlaub.bis, an/aus in 0_userdata.0.urlaub.aktiv.“
- „Setz eine Nachtruhe aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, als Uhrzeiten von 0_userdata.0.nachtruhe.von bis 0_userdata.0.nachtruhe.bis, Wochentage in 0_userdata.0.nachtruhe.wochentage.“
- „Setz einen Zeitraum aus dem Widget-Set `vis-2-widgets-collection-datetime` für den Gastzugang auf die View, mit Datum und Uhrzeit von 0_userdata.0.gastzugang.von bis 0_userdata.0.gastzugang.bis, ohne Dauer-Knöpfe und ohne Zeiten in der Vergangenheit.“
- „Setz einen Zeitraum aus dem Widget-Set `vis-2-widgets-collection-datetime` von 0_userdata.0.urlaub.von bis 0_userdata.0.urlaub.bis auf die View, nur zum Anschauen, niemand soll ihn ändern. Den Rahmen lass so, wie er im Theme steht.“

Nenne die Datenpunkte mit ihrer vollen ID. Ohne genannten Datenpunkt bleibt der Zeitraum leer; Von und Bis stellst du danach am Widget.

## Bekannte Grenzen

- **Zeitzone bei `tag`:** `tag` meint Mitternacht in der Zeitzone des Widgets. Ein Skript auf einem Server in einer anderen Zeitzone liest womöglich einen anderen Tag. Die Vorgabe `YYYY-MM-DD` vermeidet das.
- **Bestätigung:** Schreibt jemand anders binnen 5 Sekunden in denselben Datenpunkt, zählt das als Bestätigung; das Widget zeigt seinen Wert ohnehin. Liest vis-2 nach einem Wiederverbinden die Werte nicht neu, hieße ein Schreiben „Nicht gespeichert“; ob es das tut, ist nicht geprüft.
- **Keine längste Dauer:** Das Widget begrenzt die Länge eines Zeitraums nicht. Der Minutenschritt stuft nur das Stellen; ein Wert außerhalb des Rasters steht da, wie er ist.
- **Ohne Collection-Theme** erreicht Text nur rund 4:1 Kontrast, wie bei allen Widgets der Sammlung. Im [Theme-Studio](De-Theme-Studio.md) wählst du kräftigere Farben.

## Verwandte Seiten

- [Adapter und Formate](De-DateTime-Adapters.md) — welcher Adapter zu welchem Widget passt
- [Uhr und Tagesblick](De-DateTime-Day-View-Widget.md) — Zeitzone und Uhrzeit des Servers im Detail
- [Home](De-Home.md) — Common-Einstellungen und Widget-Rahmen
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

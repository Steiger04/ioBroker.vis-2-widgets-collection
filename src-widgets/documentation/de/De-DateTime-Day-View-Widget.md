# Uhr und Tagesblick

<img src="../img/collection-datetime-day-view.png" alt="Uhr und Tagesblick" height="150">

## Beschreibung

Das Widget zeigt die Uhrzeit so groß, wie der Platz es erlaubt, dazu Datum, Kalenderwoche, Mondphase und die Sonne des Tages. Auf Wunsch kommen die nächsten Termine und der nächste Feiertag dazu. Es passt in eine kleine Kachel ebenso wie auf ein ganzes Wandtablet.

Frisch eingefügt braucht es keine Einstellung. Termine zeigt es erst, wenn du eine Terminliste wählst. Es liest nur und schreibt keine Datenpunkte.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Zeit & Datum“, technischer Name des Sets `vis-2-widgets-collection-datetime`.
- **Startgröße:** 400 × 416 px. Darin ist Platz für alles, auch für drei Termine und den Feiertag.
- **Für Termine:** ein Adapter wie ical oder ein eigenes Skript, für Feiertage der Adapter feiertage oder ein Feiertagskalender in ical.
- **Überblick:** Alle Zeit-&-Datum-Widgets, die passenden Adapter und ein Schnellstart stehen auf [Zeit-&-Datum-Widgets](De-DateTime-Overview.md).

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in vier Gruppen: „Uhr und Datum“, „Sonne“, „Termine und Feiertag“ und „Darstellung“. Ein Feld erscheint, sobald es etwas bewirken kann. Fehlt ein Wert oder hat etwas keinen Platz, nennt eine Hinweisbox in der Gruppe den Grund.

## Uhr und Datum

| Feld                                    | Standard  | Beschreibung                                                                                                                                                                        |
| --------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sekunden `sekundenZeigen`               | aus       | Sekunden klein neben der Uhrzeit                                                                                                                                                    |
| Doppelpunkt blinkt `doppelpunktBlinken` | aus       | Der Doppelpunkt zwischen Stunden und Minuten blinkt. Stehen die Stunden über den Minuten, gibt es keinen                                                                            |
| Blinktempo `blinktempo`                 | `normal`  | Nur mit „Doppelpunkt blinkt“. `ruhig` = Ruhig, je 1 s an und aus; `normal` = Normal, je ½ s; `schnell` = Schnell, je ¼ s. Ist am Gerät weniger Bewegung eingestellt, steht er still |
| 12 oder 24 Stunden `stundenformat`      | `sprache` | `sprache` = Wie in der Sprache üblich: Englisch mit AM und PM, alle anderen Sprachen mit 24 Stunden; `h24` = 24 Stunden; `h12` = 12 Stunden. Gilt für jede Uhrzeit im Widget        |
| Datum `datumZeigen`                     | an        | Ohne Datum entfallen auch Kalenderwoche und Mondphase                                                                                                                               |
| Datumsformat `datumsformat`             | `lang`    | Siehe [Datumsformat](#datumsformat)                                                                                                                                                 |
| Eigenes Muster `datumsmuster`           | -         | Nur beim Datumsformat „Eigenes Muster“                                                                                                                                              |
| Kalenderwoche `kalenderwocheZeigen`     | an        | Gezählt nach ISO, die Woche beginnt am Montag                                                                                                                                       |
| Mondphase `mondZeigen`                  | an        | Kleines Mondbild am Ende der Datumszeile, siehe [Mondzeichen](#mondzeichen)                                                                                                         |
| Zeitzone `zeitzone`                     | -         | Leer gilt die Zeitzone des Geräts. Siehe [Zeitzone](#zeitzone)                                                                                                                      |
| Uhrzeit von `zeitquelle`                | `geraet`  | `geraet` = diesem Gerät, `server` = dem ioBroker-Server. Siehe [Uhrzeit des Servers](#uhrzeit-des-servers)                                                                          |

### Datumsformat

Die Auswahl zeigt das heutige Datum als Beispiel, in der Sprache von vis-2.

| Wert       | Deutsch                    | Englisch                  | Bei wenig Platz    |
| ---------- | -------------------------- | ------------------------- | ------------------ |
| `lang`     | Freitag, 4. September      | Friday, September 4       | Fr., 4. Sept.      |
| `langJahr` | Freitag, 4. September 2026 | Friday, September 4, 2026 | Fr., 4. Sept. 2026 |
| `kurz`     | Fr., 4. Sept.              | Fri, Sep 4                | unverändert        |
| `system`   | 04.09.2026                 | 04.09.2026                | unverändert        |
| `muster`   | wie im eigenen Muster      | wie im eigenen Muster     | unverändert        |

- **Wie im ioBroker-System** (`system`) nimmt das Datumsformat aus den Systemeinstellungen von ioBroker.
- **Englisch heißt hier US-Englisch:** Auch britische Nutzer bekommen „Friday, September 4“. Wer „Friday 4 September“ will, schreibt das eigene Muster `dddd D MMMM`. Wer Englisch außerhalb der USA nutzt und keine Uhrzeit mit AM und PM will, wählt bei „12 oder 24 Stunden“ den Wert „24 Stunden“.

### Eigenes Muster

| Baustein      | Bedeutung      | Beispiel        |
| ------------- | -------------- | --------------- |
| `D`, `DD`     | Tag            | 4, 04           |
| `ddd`, `dddd` | Wochentag      | Fr, Freitag     |
| `M`, `MM`     | Monat als Zahl | 9, 09           |
| `MMM`, `MMMM` | Monat als Name | Sept, September |
| `YY`, `YYYY`  | Jahr           | 26, 2026        |

`DD-MMM` ergibt „04-Sept“. Wörter stehen in eckigen Klammern: `D [de] MMMM` ergibt auf Portugiesisch „4 de setembro“. Ohne Muster gilt `DD.MM.YYYY`. Ist das Muster für das Widget zu lang, entfällt erst die Kalenderwoche, dann das Datum, und das Panel sagt es.

### Zeitzone

Das Feld sucht in allen Zeitzonen, die der Browser kennt, und lässt sich binden. Eine gewählte Zeitzone gilt für alles im Widget, auch für Datum, Sonne und Termine. Kennt der Browser die Zeitzone nicht oder liefert die Bindung nichts, steht „––:––“ statt einer falschen Uhrzeit.

### Uhrzeit des Servers

„dem ioBroker-Server“ ist für Tablets, deren Uhr falsch geht. Das Widget übernimmt die Uhrzeit des Servers, von dem vis-2 kommt, auf rund eine Sekunde genau. Die Zeitzone bleibt die des Geräts oder die gewählte. Vor der ersten Antwort steht keine Uhrzeit da; antwortet der Server später nicht mehr, rechnet das Widget mit der letzten bekannten Abweichung weiter.

### Mondzeichen

Am Ende der Datumszeile steht der Mond des Tages als kleines Mondbild, mit Meeren und Kratern, gerechnet aus derselben Mondkarte wie bei [Sonne & Mond](De-DateTime-Sun-Moon-Widget.md#mondbild-und-mondkarte). Bis das Bild gerechnet ist, steht die gezeichnete Sichel. Liegt der Standort des Widgets auf der Südhalbkugel, steht der Mond auf dem Kopf, wie er dort am Himmel steht; ohne Standort wie im Norden. Vorgelesen wird weiter der Name der Phase. Mond, Mondzyklus und Sonnenkompass als eigenes Widget gibt es bei [Sonne & Mond](De-DateTime-Sun-Moon-Widget.md).

## Sonne

![Tageskurve, Himmelsband und Himmel im Hintergrund](../img/collection-datetime-day-view-sun.png)

| Feld                            | Standard     | Beschreibung                                                                                                                                                                                                                                                                                     |
| ------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Darstellung `sonnendarstellung` | `tageskurve` | `tageskurve` = Tageskurve: Höhe der Sonne über den Tag, siehe [Tageskurve](#tageskurve); `himmelsband` = Himmelsband: der Tag als Streifen in Himmelsfarben; `himmel` = Himmel im Hintergrund; `horizont` = Horizont, siehe [Horizont](#horizont); `keine` = Keine, auch ohne Auf- und Untergang |
| Breitengrad `standortBreite`    | -            | Grad, auch mit Komma: `52,52`                                                                                                                                                                                                                                                                    |
| Längengrad `standortLaenge`     | -            | Grad, auch mit Komma: `13,405`                                                                                                                                                                                                                                                                   |

- **Standort:** Ohne eigene Werte gilt der Standort aus den Systemeinstellungen von ioBroker. Unter „Geltender Standort“ steht, welcher gilt. Nach einer Änderung in den Systemeinstellungen lädst du vis-2 neu. Beide Felder lassen sich binden, etwa für ein Wohnmobil.
- **Ohne Standort** zeigt das Widget keine Sonne. Ist der Standort am Widget ungültig oder unvollständig, steht „–“ statt der Zeiten; der Standort des Systems springt nicht ein.
- **Uhr für einen anderen Ort:** Der Standort ändert die Uhrzeit nicht. Wähle dazu die Zeitzone.
- **Auf- und Untergang** gelten für den Tag, den das Widget zeigt, auch nach dem Untergang. Rechts daneben steht, wie lange es hell ist. Geht die Sonne nicht auf oder nicht unter, steht dort „Polarnacht“ oder „Polartag“.
- **Abweichung:** Das Widget rechnet selbst. Die Zeiten können 1 bis 2 Minuten von denen des JavaScript-Adapters abweichen.

### Tageskurve

Die Tageskurve zeigt den Weg der Sonne durch den Tag und, wo sie gerade steht, vor ihren Bahnen des ganzen Jahres.

- **Linie:** der Lauf der Sonne von Mitternacht bis Mitternacht in der Farbe ihres Lichts: nachts blau, am Horizont glutrot, tagsüber golden. Wo die Sonne heute schon geschienen hat, ist sie kräftig.
- **Jahresspuren:** Die feinen Bögen sind die Bahnen von der Sommer- bis zur Wintersonnenwende, etwa alle zwei Wochen eine. So siehst du, wie hoch und wie lange die Sonne heute im Vergleich zum Jahr steht. In kleinen Kacheln steht nur jede zweite.
- **Sonne:** Sie erhellt die Spuren um sich herum, glüht tief am Horizont und taucht dort ein. Nachts läuft sie als kleiner Punkt unter dem Horizont.
- **Höhen:** Der Horizont bleibt das ganze Jahr an seiner Stelle. Niedrige Höhen sind gestreckt gezeichnet, damit auch die Wintersonne zu sehen ist; die genaue Höhe zeigt [Sonne & Mond](De-DateTime-Sun-Moon-Widget.md).
- **Neu gezeichnet** wird einmal in der Minute, ohne Animation, auch auf einem Wandtablet.

### Horizont

Der Horizont zeigt eine Landschaft unter dem Himmel des Augenblicks, an der Stelle und in der Höhe der Tageskurve; die Sonnenzeiten stehen daneben wie bei jeder Sonnendarstellung.

- **Himmel:** gerechnet aus der Höhe der Sonne und der Richtung zu ihr: Tagblau, Morgen- und Abendglut, Blaue Stunde mit dem rosa Dämmerungsband gegenüber der Sonne, und Nacht.
- **Sonne:** an ihrem echten Ort, am Horizont rot und abgeflacht, mit ihrer Tagesbahn als gepunktete Linie. Der Blick reicht rundum, die Mitte zeigt auf der Nordhalbkugel nach Süden, auf der Südhalbkugel nach Norden.
- **Nachts:** die hellsten Sterne an ihrem echten Ort, je dunkler der Himmel, desto mehr, und der Mond in seiner Phase als kleines Mondbild, mit der hellen Seite zur Sonne. Auf seiner dunklen Seite liegt der schwache Erdschein.
- **Mond am Tag:** Steht der Mond am Tag über dem Horizont, zeigt das Bild ihn blass an seinem echten Ort, wie draußen: nur die beleuchtete Seite, der Rest ist Himmel.
- **Hügel** im Vordergrund werden mit der Entfernung blasser.
- **Kein Text auf dem Himmel:** Uhrzeit, Datum und Sonnenzeiten stehen auf der Karte.
- **Neu gezeichnet** wird der Himmel nur, wenn sich die Höhe der Sonne um ein Zehntelgrad ändert; nachts gar nicht.
- **Ohne Standort** entfällt der Horizont wie jede Sonnendarstellung; Polartag und Polarnacht zeigt er ohne Auf- und Untergang.

## Termine und Feiertag

| Feld                                       | Standard | Beschreibung                                                                                                   |
| ------------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------- |
| Terminliste `termine`                      | -        | Datenpunkt mit der Liste, z. B. `ical.0.data.table`                                                            |
| Höchstens so viele Termine `termineAnzahl` | 3        | 1 bis 10                                                                                                       |
| Feiertagskalender `feiertagskalender`      | -        | Kalendername (`_calName`) in der Terminliste, dessen Einträge hier Feiertage sind. Siehe [Feiertag](#feiertag) |
| Nächster Feiertag: Name `feiertagName`     | -        | Datenpunkt, z. B. `feiertage.0.next.name`                                                                      |
| Nächster Feiertag: Datum `feiertagDatum`   | -        | Datenpunkt, z. B. `feiertage.0.next.date`                                                                      |
| Heutiger Feiertag `feiertagHeute`          | -        | Datenpunkt, z. B. `feiertage.0.today.name`                                                                     |

### Was in der Liste steht

- **Reihenfolge:** zuerst, was heute noch beginnt, dann, was heute läuft oder den ganzen Tag dauert, dann die nächsten Tage. Mehrtägiges, das heute weder beginnt noch endet, steht am Ende. Ein Termin verschwindet, sobald er vorbei ist.
- **Zeitangabe:** je näher, desto kürzer, etwa „14:30“, „bis 15:30“, „morgen 09:05“, „Do 09:05“ oder „Do., 10. Dez.“.
- **Privates:** Die Liste zeigt alle Termine der Quelle, auch als privat markierte. Wähle für ein Wandtablet einen passenden Kalender.
- **„Heute steht nichts an“** steht da, wenn die Liste keinen kommenden Termin enthält.
- **„Termine unbekannt“** steht da, wenn der Datenpunkt fehlt oder nicht lesbar ist, und wenn nichts ansteht, die Liste aber seit 24 Stunden nicht geschrieben wurde. Den Grund nennt das Panel.

### Termine aus ical

Wähle als Terminliste `ical.0.data.table`. ical liefert ab Werk nur die Termine der nächsten **7 Tage**; mehr stellst du in der ical-Instanz ein.

### Termine aus einem Skript

Jeder Datenpunkt mit einer Liste dieser Form geht, gespeichert als JSON-Text:

```json
[
    { "event": "Zahnarzt", "_date": "2026-09-04T14:30:00+02:00", "_end": "2026-09-04T15:30:00+02:00" },
    { "event": "Flohmarkt", "_date": "2026-09-06" },
    { "event": "Urlaub", "_date": "2026-09-21", "_end": "2026-09-26" }
]
```

| Feld      | Pflicht | Bedeutung                                                                                                                                        |
| --------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `event`   | ja      | Titel; leer steht „Termin“ da                                                                                                                    |
| `_date`   | ja      | Beginn. Mit Uhrzeit gehört die Zeitzone dazu (`+02:00` oder `Z`), sonst ist der Eintrag nicht lesbar. Ein Datum ohne Uhrzeit gilt den ganzen Tag |
| `_end`    | nein    | Ende. Bei ganztägigen Terminen der Tag **nach** dem letzten: Der Urlaub oben geht bis zum 25. September                                          |
| `_allDay` | nein    | `true` = ganztägig, auch wenn `_date` eine Uhrzeit hat                                                                                           |

**Wichtig:** Das Skript muss die Liste **mindestens täglich** schreiben, auch wenn sich nichts geändert hat. Sonst hält das Widget eine Liste ohne kommende Termine für veraltet. Am besten schreibt es mehrmals am Tag, hier für den JavaScript-Adapter:

```javascript
const termine = [
    { event: 'Zahnarzt', _date: '2026-09-04T14:30:00+02:00', _end: '2026-09-04T15:30:00+02:00' },
    { event: 'Flohmarkt', _date: '2026-09-06' },
];
const schreiben = () => setState('0_userdata.0.termine', JSON.stringify(termine), true);

schreiben();
schedule('0 */6 * * *', schreiben);
```

### Feiertag

Wähle bei „Nächster Feiertag: Name“ den Datenpunkt `feiertage.0.next.name`. Die beiden anderen Felder füllt der Editor dann aus, soweit sie leer sind. Der Feiertag steht als letzte Zeile der Liste, am Tag selbst mit „heute“.

Hast du in ical einen Feiertagskalender abonniert, trägst du seinen Namen unter „Feiertagskalender“ ein, genau so, wie er in der Liste im Feld `_calName` steht. Das Feld erscheint, sobald eine Terminliste gewählt ist, und schlägt die Kalendernamen der Liste vor, nicht aber bei mehreren markierten Widgets.

- **Seine Einträge** stehen dann nicht mehr zwischen den Terminen, sondern in der Feiertagszeile. Sie zeigt den heutigen, sonst den nächsten Feiertag aus Feiertagskalender und Feiertagsfeldern. Ein Tag trägt einen Namen; nennen ihn beide, gilt der aus den Feiertagsfeldern.
- **Leer** bleibt das Feld ohne Wirkung: Jeder Eintrag der Liste ist ein Termin.
- **Umbenennung:** Benennst du den Kalender in ical um, werden seine Einträge wieder Termine. Ein Hinweis erscheint dafür nicht; trag den neuen Namen ein.

Der Adapter feiertage kennt Namen nur auf Deutsch, Englisch und Russisch. Bei einer anderen Systemsprache von ioBroker liefert er keine brauchbaren Namen.

## Darstellung

- **Ansicht** `ansicht`: `voll` (Voll, Standard) erlaubt alle Größenstufen, `einfach` (Einfach) begrenzt auf Einfach, auch wenn mehr Platz ist.
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): Abstand zwischen Kartenrand und Inhalt, 0 bis 4, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#widget-werte).

## Größenstufen

Das Widget ordnet seinen Inhalt nach seiner Fläche an und zeigt erst möglichst viel, dann die Uhrzeit möglichst groß. Die Größe hängt an Fläche, Einstellungen und Schrift, nie an den Terminen des Tages.

| Stufe   | Inhalt                                                               |
| ------- | -------------------------------------------------------------------- |
| Voll    | alles Eingestellte; wird es eng, weniger Termine                     |
| Einfach | Uhrzeit, Datum, der nächste Termin, die Sonne klein mit ihren Zeiten |
| Mini    | Kachel mit der Uhrzeit und, wo es passt, dem Datum                   |

Gemessen mit Tageskurve, drei Terminen und Feiertag; andere Schriften und Einstellungen verschieben die Grenzen:

| Widget       | Stufe   | Zu sehen                                                                                  |
| ------------ | ------- | ----------------------------------------------------------------------------------------- |
| 120 × 60 px  | Mini    | Uhrzeit                                                                                   |
| 200 × 120 px | Einfach | Uhrzeit und Datum                                                                         |
| 320 × 200 px | Einfach | Uhrzeit, Datum, Sonnenzeiten, nächster Termin                                             |
| 320 × 320 px | Voll    | alles außer Feiertag und Mondphase                                                        |
| 360 × 480 px | Voll    | alles                                                                                     |
| 240 × 600 px | Voll    | alles, Stunden über Minuten                                                               |
| 700 × 110 px | Einfach | nebeneinander Uhrzeit, Datum, Sonne und nächster Termin                                   |
| 620 × 380 px | Voll    | alles, die Liste rechts neben der Uhrzeit, ebenso auf einem ganzen Tablet (1280 × 800 px) |

**Was zuerst entfällt:** Mondphase, Feiertag, Termine bis auf einen, Kalenderwoche, Zeichnung der Sonne, Sonnenzeiten, der letzte Termin, Datum. Die Uhrzeit bleibt immer.

## Mini-Dialog

Zeigt das Widget weniger, als eingestellt ist, öffnet ein Tipp irgendwo auf die Karte den Mini-Dialog mit allem, ebenso Enter oder Leertaste. Was dort nicht hineinpasst, erreichst du durch Scrollen. Zeigt das Widget schon alles, gibt es keinen Tipp. Solange es den Tipp gibt, sind Links in Kopf- und Fußzeile des Rahmens nicht anklickbar.

Im Editor fängt vis-2 die Klicks ab; dort öffnest du den Dialog an einem gesperrten Widget, sonst in der Laufzeit-Ansicht.

## Farben

Das Widget hat keine eigenen Farbfelder. Schrift und Farben kommen aus dem Theme, siehe [Theme-Studio](De-Theme-Studio.md), oder aus den Textfeldern des Widgets. Nur die Himmelsfarben, der Himmel des Horizonts und das Mondbild sind fest.

**Himmel im Hintergrund:** Text auf dem Himmel hat zu jeder Tageszeit mindestens 4,5:1 Kontrast. Dafür wird der Himmel schwächer, unter Glas deckt die Karte stärker, und notfalls wird die Schrift heller oder dunkler. Hat das Widget einen eigenen Hintergrund oder Rahmenhintergrund oder keine Karte, ist der Himmel nur im Mini-Dialog zu sehen.

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Das Widget hat keinen eigenen Namen im Inhalt; dafür ist die Kopfzeile des Rahmens da.

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-datetime`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#zeit-und-datum-widgets) beschrieben. Beispiel-Prompts:

- „Setz eine Uhr mit meinen Terminen aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View.“
- „Setz eine Uhr aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, mit meinen nächsten fünf Terminen aus dem Adapter ical.“
- „Setz eine Uhr mit Sekunden aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View. Das Datum soll wie ‚08-Sept‘ aussehen, die Mondphase brauche ich nicht.“
- „Setz eine Uhr für New York aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, mit 24 Stunden und dem Himmel im Hintergrund.“
- „Setz eine Uhr mit dem nächsten Feiertag aus dem Adapter feiertage auf die View, ohne Sonne. Nimm das Widget-Set `vis-2-widgets-collection-datetime`.“

Laut seinem Leitfaden wählt der Assistent nur dann eine Terminliste, wenn du sagst, woher die Termine kommen. Beim ersten Prompt bleibt die Liste deshalb leer, und er soll nachfragen.

## Bekannte Grenzen

- **Uhrzeit des Servers über Reverse-Proxy oder Cloud:** nicht geprüft. Antwortet dort ein anderer Rechner für den ioBroker-Server, gilt dessen Uhr.
- **Ganztägige Termine** liegen einen Tag daneben, wenn der ioBroker-Server in der Zeitzone von Kiritimati, Midway, Niue oder Pago Pago steht.
- **Termine von 00:00 bis 00:00** hält ical für ganztägig; das Widget kann sie nicht unterscheiden.
- **Heutiger Feiertag:** Steht der Server in einer anderen Zeitzone als das Widget, kann „heute“ einige Stunden zu früh kommen oder fehlen.
- **Abkürzungen** von Monaten und Wochentagen kommen aus dem Browser und können sich je Browser unterscheiden.
- **Ohne Collection-Theme** erreicht Text auf Karten ohne Himmel nur rund 4:1 Kontrast, wie bei allen Widgets der Sammlung. Im [Theme-Studio](De-Theme-Studio.md) wählst du kräftigere Farben.

## Verwandte Seiten

- [Adapter und Formate](De-DateTime-Adapters.md) — welcher Adapter zu welchem Widget passt
- [Home](De-Home.md) — Common-Einstellungen und Widget-Rahmen
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

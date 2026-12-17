# Wecker

<img src="../img/collection-datetime-alarm.png" alt="Wecker" height="150">

## Beschreibung

Das Widget stellt eine Weckzeit ein: eine Tageszeit, auf Wunsch die Wochentage, an denen sie gilt, und einen Schalter, der den Wecker ein- und ausschaltet. Es zeigt, wann er das nächste Mal klingeln würde. **Es stellt nur ein:** Klingeln, Licht oder Rollladen löst ein Skript oder ein Adapter aus, der die Datenpunkte liest, siehe [Auslösen mit einem Skript](#auslösen-mit-einem-skript).

Weckzeit, Wochentage und Schalter liegen in Datenpunkten, nicht im Widget. Das Widget schreibt sie nur, wenn jemand es bedient. Ein Wecker je Widget: Mehrere Weckzeiten oder eine Zeit je Wochentag sind mehrere Widgets.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Zeit & Datum“, technischer Name des Sets `vis-2-widgets-collection-datetime`.
- **Startgröße:** 440 × 392 px. Darin ist Platz für Bezeichnung, Zeile des nächsten Weckens und Schalter, die Tageszeit zum Drehen und die sieben Wochentag-Knöpfe in einer Reihe.
- **Datenpunkte:** einer für die Weckzeit, auf Wunsch einer für die Wochentage und einer für den Schalter, die gestellt werden sollen, z. B. unter `0_userdata.0` oder die eines Skripts. Binde nie Geräte-Datenpunkte, die etwas anderes bedeuten: Das Widget schreibt hinein, sobald jemand es bedient.
- **Überblick:** Alle Zeit-&-Datum-Widgets, die passenden Adapter und ein Schnellstart stehen auf [Zeit-&-Datum-Widgets](De-DateTime-Overview.md).

## Einstellungshierarchie

Dieses Widget nutzt die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Welche Common-Einstellungen es ausblendet, steht unter [Rahmen und ausgeblendete Felder](#rahmen-und-ausgeblendete-felder).

Eigene Einstellungen stehen in drei Gruppen: „Wecker“, „Uhrzeit“ und „Darstellung“. Ein Feld erscheint, sobald es etwas bewirken kann. Unter jedem Datenpunkt-Feld nennt eine Hinweiszeile, was nicht passt, siehe [Hinweise im Panel](#hinweise-im-panel).

## Wecker

| Feld                                             | Standard | Beschreibung                                                                                                       |
| ------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------ |
| Name `bezeichnung`                               | -        | Die oberste Zeile des Widgets. Das Auswählen eines Datenpunkts schreibt keinen Namen hinein                        |
| Tageszeit `tageszeit`                            | -        | Der Datenpunkt der Weckzeit. Ohne ihn zeigt das Widget „––:––“ und lässt sich nicht stellen                        |
| Form `tageszeitForm`                             | -        | Wie die Weckzeit im Datenpunkt steht, siehe [Formen](#formen). Beim Auswählen vorbelegt                            |
| Wochentage `wochentage`                          | -        | Der Datenpunkt der Wochentage. Ohne ihn gilt der Wecker täglich und zeigt keine Knöpfe                             |
| Form `wochentageForm`                            | `liste`  | Wie die Wochentage im Datenpunkt stehen: `liste` oder `kuerzel`, siehe [Formen](#formen). Beim Auswählen vorbelegt |
| Aktiv `aktiv`                                    | -        | Der Datenpunkt des Schalters, Wahrheitswert. Ohne ihn ist der Wecker immer an und hat keinen Schalter              |
| Beim Ändern einschalten `beimAendernEinschalten` | aus      | Nur mit Aktiv: Wer Weckzeit oder Wochentage ändert, schaltet einen ausgeschalteten Wecker damit ein                |
| Minutenschritt `minutenschritt`                  | `5`      | `1`, `5`, `10`, `15` oder `30`: der Schritt, um den sich die Minuten drehen                                        |
| Nur Anzeige `onlyDisplay`                        | aus      | Zeigt die Werte ohne Bedienelemente. Erscheint, sobald ein gebundener Datenpunkt beschreibbar ist                  |

Unter dem Feld der Tageszeit, der Wochentage und des Schalters steht je eine Hinweiszeile, am Ende der Gruppe der Platzhinweis. Aktiv hat keine Form.

### Formen

| Form           | im Datenpunkt                                                       | passt zu          |
| -------------- | ------------------------------------------------------------------- | ----------------- |
| `HH:mm`        | Text wie `06:30`, Vorgabe für Text und `mixed`                      | `string`, `mixed` |
| `HH:mm:ss`     | Text wie `06:30:00`, die Sekunden immer `00`                        | `string`, `mixed` |
| `minuten`      | Zahl der Minuten nach Mitternacht, 0 bis 1439, Vorgabe für Zahlen   | `number`, `mixed` |
| eigenes Muster | Text mit `HH` und `mm`, `ss` nach Wunsch, ohne Datum, z. B. `HH.mm` | `string`, `mixed` |

Die Wochentage haben zwei Formen:

| Form      | im Datenpunkt                                                                                  | passt zu                           |
| --------- | ---------------------------------------------------------------------------------------------- | ---------------------------------- |
| `liste`   | JSON-Liste, 0 = Sonntag, z. B. `[1,2,3,4,5]`; Vorgabe                                          | `string`, `json`, `array`, `mixed` |
| `kuerzel` | Kürzel mit Komma, wie ein Echo-Wecker von alexa2 sie ablegt: `MO,TU,WE,TH,FR` (`SU` = Sonntag) | `string`, `mixed`                  |

- **Vorbelegung:** Wählst du einen Datenpunkt, stellt das Widget die Form ein. Zuerst prüft eine Hinweistabelle das Objekt: Endet die ID auf `.Alarm.<id>.time` oder `.Reminder.<id>.time` und ist der Typ `string` oder `mixed` (die Weckzeit eines Echo-Weckers oder einer Erinnerung von alexa2), wird es `HH:mm:ss`; endet die ID der Wochentage auf `.recurringDays`, wird es `kuerzel`. Sonst gilt der Typ: `number` → `minuten`, sonst `HH:mm`; Wochentage `liste`. Das überschreibt eine schon gewählte Form. Fehlt die Form, etwa nach dem KI-Assistenten oder in einem älteren Widget, liest das Widget den Datenpunkt genauso, ohne etwas zu speichern. Eine gespeicherte Form bleibt.
- **Passt die Form nicht zum Typ**, etwa ein Muster auf einer Zahl, `minuten` auf einem Text oder `kuerzel` auf `json`, schreibt das Widget nichts, und die Hinweiszeile sagt es. Wochentage passen nicht in `number`, Aktiv nur in `boolean` und `mixed`.
- **alarmclock** verlangt genau `HH:mm`, die Vorgabe für Text-Datenpunkte. `HH:mm` lesen auch `scheduleById`, `compareTime` und der Zeitplan-Assistent des javascript-Adapters ohne Umrechnung.
- **alexa2:** Weckzeit (`…Alarm.<id>.time`) und Wochentage (`…Alarm.<id>.recurringDays`) eines Echo-Weckers bindest du ohne Umstellen. Der Wecker zeigt dann etwa „06:30 · Mo–Fr“ und das richtige nächste Wecken. `recurringDays` ist nicht beschreibbar: Das Widget zeigt die Tage, hat keine Wochentag-Knöpfe, und der Platzhinweis sagt „nur angezeigt“. Ein einmaliger Echo-Wecker hat leere Wochentage und damit hier kein nächstes Wecken; seinen Zeitpunkt zeigen die [Zeitpunkte](De-DateTime-Points-Widget.md) mit `nextTriggerDate`.

### Was in den Datenpunkten steht

| Datenpunkt | das Widget schreibt                                                                                                                                                                                                                              | das Widget liest                                                                                                                                                                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tageszeit  | in der Form, 24 Stunden, jede Stelle mit Null aufgefüllt, ganze Minuten: `06:30`, `06:30:00` oder `390`; ohne Zeitzone                                                                                                                           | `6:30` auch unter `HH:mm`; unlesbar sind `06:30:15` unter `HH:mm`, `24:00`, Brüche und `1440`. `0` ist Mitternacht, nicht leer                                                                                                                       |
| Wochentage | `liste`: JSON-Text, aufsteigend, ohne Doppelte, 0 = Sonntag: `[1,2,3,4,5]`; `[]`, wenn der letzte Tag abgewählt wird. `kuerzel`: Kürzel ab Montag, groß, ohne Leerzeichen: `MO,TU,WE,TH,FR`; ein leerer Text, wenn der letzte Tag abgewählt wird | `liste`: auch ein echtes Array, 7 als Sonntag, Doppelte und jede Reihenfolge. `kuerzel`: auch klein, mit Leerzeichen, Doppelte und jede Reihenfolge; ein unbekanntes Kürzel oder ein leerer Teil macht den Wert unlesbar. Unlesbar ist nie „täglich“ |
| Aktiv      | `true` oder `false`                                                                                                                                                                                                                              | `true`, `false` und die Texte `"true"`, `"false"`; alles andere ist unlesbar                                                                                                                                                                         |

Leer sind `null`, ein leerer Text, `"null"`, `"undefined"` und ein Platzhalter nur aus Strichen, Doppelpunkten, Punkten, Schrägstrichen und Leerzeichen mit mindestens einem Strich, etwa `--:--`. `[]` ist kein Platzhalter, sondern „an keinem Tag“; ein Text mit Ziffer oder Buchstabe ist nie einer. Die Weckzeit hat keine Zeitzone: Im Datenpunkt stehen die eingestellten Ziffern, auch mit 12 Stunden immer in 24 Stunden.

## Wann das Widget schreibt

- **Nur, wenn jemand es bedient.** Nie beim Laden, beim Einfügen, per Zeitgeber oder von selbst: kein Startwert in einen leeren Datenpunkt, keine Korrektur, kein Umschreiben von `6:30` in `06:30`, kein neuer Versuch.
- **Wann:** Der Schalter schreibt sofort. Räder und Wochentag-Knöpfe schreiben einmal, wenn die Bedienung kurz ruht, auch nach langem Ziehen oder Halten. Wer ein Rad im selben Zug wieder auf den Ausgangswert zurückdreht, hat nichts gestellt. Es gibt keinen Knopf „Übernehmen“.
- **Was:** Was du berührst, wird geschrieben, auch unverändert; Unberührtes nicht. Mit „Beim Ändern einschalten“ folgt Aktiv = an als letzter Schritt, nur wenn Aktiv aus ist.
- **Ungültige Werte** von außen zeigt das Widget und überschreibt sie nie von selbst. Stellst du danach, ist das deine Handlung, und das Widget schreibt den neuen Wert.
- **„Nicht gespeichert“:** Lehnt der Server ab oder kommt binnen 5 Sekunden kein neuer Wert zurück, zeigt das Widget wieder den gemeldeten Wert und in der Zeile des nächsten Weckens „Nicht gespeichert“, bis du es wieder bedienst oder ein neuer Wert kommt. Es versucht es nicht noch einmal. Scheitert nur der Aktiv-Schritt von „Beim Ändern einschalten“, bleibt die neue Weckzeit geschrieben, der Schalter zeigt „aus“.
- **Fremde Änderungen** erscheinen sofort; beim Stellen gewinnt, wer zuletzt schreibt.
- **Im Editor** schreibt das Widget nur, wo vis-2 eine Bedienung durchlässt, an einem gesperrten Widget oder in der Laufzeit-Ansicht.

## Bedienung

- **Tageszeit:** Stunde und Minute sind zwei Räder. Über und unter jeder Zahl steht ihr Nachbar, der frühere oben, der spätere unten. **Ziehen** dreht das Rad: nach oben später, nach unten früher; mit Schwung losgelassen läuft es ein Stück weiter. **Antippen** holt den Nachbarn in die Mitte.
- **Schritte:** Die Minute springt um den Minutenschritt mit Übertrag (06:55 + 5 → 07:00, 23:55 + 5 → 00:00), die Stunde um 1 rund um 24 Stunden, auch mit 12 Stunden (keine AM/PM-Taste). Ein Wert neben dem Raster, etwa `06:32` bei Schritt 5, springt beim nächsten Schritt auf `06:35` bzw. `06:30` und steht bis dahin so da.
- **Halten** eines Nachbarn wiederholt den Schritt nach 500 ms alle 150 ms, ohne schneller zu werden; geschrieben wird einmal danach.
- **Tastatur:** Stunde und Minute sind Drehfelder: ↑ und ↓ ein Schritt, Pos1 und Ende an die Enden. Die Nachbarn sind Ziele für Finger und Maus von mindestens 44 px, ohne eigenen Tab-Stopp. Die Wochentag-Knöpfe sind ein Tab-Stopp: Die Pfeile wandern, Leertaste und Enter schalten.
- **Startwert:** Ist die Weckzeit leer oder unlesbar, beginnt der erste Schritt bei jetzt in der Zeitzone des Widgets, abgerundet auf den Minutenschritt (ohne bekannte Uhrzeit bei 00:00). Vorher schreibt das Widget nichts. Sind die Wochentage leer oder unlesbar, ist kein Knopf gedrückt; ein Tipp schreibt diesen einen Tag.
- **Laden:** Solange ein Datenpunkt noch keinen Wert gemeldet hat, höchstens 5 Sekunden, sind Räder, Knöpfe und Schalter kurz gesperrt; der Fokus bleibt.

## Was das Widget zeigt

- **Der Himmel zur Weckzeit:** Solange der Wecker klingeln wird, zeigt die Karte den Himmel, unter dem er es tut: nachts Sterne über dunklem Land, dann die Dämmerung, die Sonne über dem Horizont und den hellen Tag. Er folgt der Weckzeit schon beim Ziehen. Gerechnet wird der Sonnenstand des nächsten Weckens am Standort aus den ioBroker-Systemeinstellungen, ohne Standort nach der Uhrzeit allein. Ist der Wecker aus, gilt er an keinem Tag oder hat er keine lesbare Weckzeit, ist die Karte still und folgt dem Theme.
- **Tageszeit** groß in Ziffern nach „12 oder 24 Stunden“, ohne Sekunden.
- **Zeile der Wochentage**, wo keine Wochentag-Knöpfe stehen: „täglich“ für alle sieben oder ohne Wochentage-Datenpunkt, „an keinem Tag“ für `[]`, „Wochenende“ für Samstag und Sonntag, sonst die Kurznamen ab dem Wochenbeginn, drei und mehr Tage am Stück als Spanne: „Mo–Fr“, „Mo, Mi, Fr“. Der Wochenbeginn kommt aus den ioBroker-Systemeinstellungen, sonst aus der Sprache.
- **Zeile des nächsten Weckens:** der Tag, an dem der Wecker das nächste Mal klingelt, „heute“, „morgen“ oder der Wochentag, unter 24 Stunden mit dem Abstand: „morgen · in 7 Std. 12 Min.“. In Voll steht sie unter der Bezeichnung. Gerechnet wird in der Zeitzone des Widgets, höchstens sieben Tage voraus. Feiertage und Urlaub überspringt das Widget nicht.
- **Aus:** Die Zeile des nächsten Weckens sagt „Aus“, die Tageszeit steht in der ruhigeren Neutralstufe. Gilt der Wecker an keinem Tag, sagt sie neben den Wochentag-Knöpfen „an keinem Tag“; sonst bleibt sie leer, ihr Platz bleibt.
- **Wochentag-Knöpfe** nur mit beschreibbarem Wochentage-Datenpunkt, der Schalter oben rechts nur mit beschreibbarem Aktiv.

### Wenn ein Wert fehlt

| Lage                                                  | Tageszeit           | Zeile des nächsten Weckens        | Zeile der Wochentage        |
| ----------------------------------------------------- | ------------------- | --------------------------------- | --------------------------- |
| Weckzeit nicht gesetzt (leer oder nach 5 s ohne Wert) | „––:––“             | „Nicht gesetzt“, ruhig            | wie sonst                   |
| Weckzeit unlesbar                                     | „––:––“             | „Uhrzeit unlesbar“                | wie sonst                   |
| Wochentage nicht gesetzt                              | wie sonst           | leer                              | „Tage nicht gesetzt“, ruhig |
| Wochentage unlesbar                                   | wie sonst           | leer                              | „Tage unlesbar“             |
| Aktiv leer oder unlesbar                              | wie sonst           | gerechnet, als gäbe es kein Aktiv | wie sonst                   |
| Zeitzone unbekannt oder Server-Uhrzeit fehlt          | wie sonst, stellbar | leer, Platz bleibt                | wie sonst                   |

- Neben den Wochentag-Knöpfen gibt es nur die Zeile des nächsten Weckens. Sie trägt dann auch, was sonst in der Zeile der Wochentage steht: „Tage nicht gesetzt“ und „Tage unlesbar“, und ohne bekannte Uhrzeit die Tage selbst, etwa „Mo–Fr“.
- Je Platz steht genau eine Meldung, in dieser Rangfolge: „Nicht gespeichert“, unlesbar, nicht gesetzt, „Aus“, dann der gewöhnliche Text. Meldungen stehen in der Fehlerfarbe, „Nicht gesetzt“ ruhig in der Neutralstufe. Den Grund nennt das Panel.
- Zeigt eine Größenstufe den Platz einer Meldung nicht, tritt sie an die Stelle der untersten Zeile, die noch steht. Die Größe springt dabei nie.
- **Nicht beschreibbare Datenpunkte** (`write: false`) verlieren ihre Bedienelemente, statt grau zu werden; der Platzhinweis sagt „Nicht beschreibbar, nur angezeigt: …“. Ist kein Datenpunkt beschreibbar, ist das Widget nur eine Anzeige. Ohne Verbindung zum Server zeigt es nichts Eigenes; ein Schreibversuch endet mit „Nicht gespeichert“.

### Hinweise im Panel

Unter dem Feld jedes Datenpunkts steht höchstens eine Aussage, in dieser Rangfolge:

1. **Die Form passt nicht** zum Typ des Datenpunkts oder ein eigenes Muster hat kein `HH` oder `mm`: Es wird nichts geschrieben.
2. **Der Wert ist unlesbar**, nach 5 Sekunden: Er passt nicht zur Form, ist keine Liste von Wochentagen oder weder wahr noch falsch.
3. **Der Datenpunkt fehlt** oder hat noch keinen Wert, mild, nach 5 Sekunden: Die erste Bedienung schreibt einen.

„Beim Ändern einschalten“ mit einem ungebundenen oder nicht beschreibbaren Aktiv steht in der Zeile von Aktiv. Kennt die Zeitzone der Browser nicht oder nennt der Server keine Uhrzeit, sagt das Panel in der Gruppe „Uhrzeit“: „Das Widget zeigt kein nächstes Auftreten.“ Der Platzhinweis nennt, was die Größe weglässt: Schalter, Stellen der Uhrzeit, Knopfreihe, Zeile der Wochentage, Zeile des nächsten Weckens.

## Auslösen mit einem Skript

Das Widget klingelt nicht. Ein Skript im javascript-Adapter kann den Wecker so auslösen; `scheduleById` folgt einem Datenpunkt mit `HH:mm` als täglichem Zeitplan und jeder seiner Änderungen:

```js
const W = '0_userdata.0.wecker'; // Tageszeit, Wochentage und Aktiv des Widgets

scheduleById(`${W}.tageszeit`, () => {
    if (getState(`${W}.aktiv`).val !== true) return; // aus
    let tage;
    try {
        tage = JSON.parse(getState(`${W}.wochentage`).val); // z. B. [1,2,3,4,5], 0 = Sonntag
    } catch {
        return; // leer oder unlesbar: an keinem Tag
    }
    if (!Array.isArray(tage) || !tage.includes(new Date().getDay())) return;
    setState('0_userdata.0.wecker.klingeln', true); // dein Auslöser
});
```

- **Wochentage:** `JSON.parse(wochentage).includes(tag)` mit `new Date().getDay()`, 0 = Sonntag wie im Widget. `[]` heißt an keinem Tag; ohne Wochentage-Datenpunkt gilt der Wecker täglich, dann entfällt die Abfrage.
- **Minuten:** Mit der Form `minuten` steht eine Zahl 0 bis 1439 im Datenpunkt, die `scheduleById` nicht nimmt. Vergleiche dann jede Minute mit `schedule('* * * * *', …)`, ob `getHours() * 60 + getMinutes()` dem Wert gleicht.
- **Feiertage und Urlaub** überspringen weder das Widget noch dieses Skript. Wer sie auslassen will, fragt im Skript zusätzlich einen Feiertags- oder Urlaubs-Datenpunkt ab. alarmclock überspringt sie selbst; an diesen Tagen weicht die Zeile des nächsten Weckens vom Adapter ab.
- **Zeitzone:** Die Weckzeit hat keine Zone, das Skript weckt um 06:30 auf der Uhr des Servers. Die Zeile des nächsten Weckens rechnet in der Zeitzone des Widgets; stellst du dort eine andere ein als die des Servers, meinen beide verschiedene Momente.
- **alarmclock** liest je Wochentag einen eigenen Datenpunkt unter `schedule` mit genau `HH:mm` und schaltet über `config.enabled`. Ein Widget je Wochentag mit Form `HH:mm` passt dazu; eine Liste der Wochentage liest der Adapter nicht.

### Die Nacht des Uhrwechsels

Die Zeile des nächsten Weckens rechnet wie die [Zeitpunkte](De-DateTime-Points-Widget.md): Liegt die Weckzeit in der Lücke der Frühjahrsnacht, zählt der Moment so weit hinter der Lücke, wie sie in ihr liegt (02:30 → 03:30); in der doppelten Stunde der Herbstnacht zählt die frühere. Im Datenpunkt bleibt `02:30` stehen.

Was dein Auslöser in diesen Nächten tut, entscheidet er, nicht das Widget. Ob `scheduleById`, ein Cron oder ein Adapter um 02:30 in der Frühjahrsnacht gar nicht oder um 03:30 auslöst und in der Herbstnacht einmal oder zweimal, ist nicht geprüft. Wer sicher gehen will, legt die Weckzeit nicht in die Stunde, in der die Uhr umgestellt wird (in Mitteleuropa zwischen 2 und 3 Uhr).

## Uhrzeit

| Feld                               | Standard  | Beschreibung                                                                                                                                                           |
| ---------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 12 oder 24 Stunden `stundenformat` | `sprache` | Für Anzeige und Stellen. `sprache` = Wie in der Sprache üblich; `h24` = 24 Stunden; `h12` = 12 Stunden. Geschrieben wird immer in 24 Stunden                           |
| Zeitzone `zeitzone`                | -         | Für das nächste Wecken und den Startwert. Leer gilt die Zeitzone des Geräts. Siehe [Zeitzone](De-DateTime-Day-View-Widget.md#zeitzone)                                 |
| Uhrzeit von `zeitquelle`           | `geraet`  | `geraet` = diesem Gerät, `server` = dem ioBroker-Server, für Tablets mit falscher Uhr. Siehe [Uhrzeit des Servers](De-DateTime-Day-View-Widget.md#uhrzeit-des-servers) |

Kennt der Browser die Zeitzone nicht oder ist die Uhrzeit des Servers noch nicht da, bleibt die Tageszeit sichtbar und stellbar; nur die Zeile des nächsten Weckens bleibt leer.

## Darstellung

- **Ansicht** `ansicht`: `voll` (Voll, Standard) zeigt die Bedienelemente, wo sie Platz haben; `einfach` (Einfach) zeigt den Wecker ohne Bedienelemente, gestellt wird dann im Mini-Dialog.
- **Nur Anzeige** `onlyDisplay` sperrt alles, auch im Mini-Dialog. Es erscheint nur, solange ein gebundener Datenpunkt beschreibbar ist.
- **Inhaltsabstand** `inhaltsabstand` (Standard 1,5): Abstand zwischen Kartenrand und Inhalt, 0 bis 4, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#widget-werte).

## Größenstufen

Das Widget ordnet seine Teile nach seiner Fläche an. Gerechnet wird mit dem, was gebunden und beschreibbar ist, und mit den längsten Texten der Sprache, nie mit einem Wert: Die Größe springt nie mit Weckzeit, Zustand, Laden oder Meldung.

| Stufe   | Inhalt                                                                                                                                                                                                                                                                             |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Voll    | alles Gebundene: Bezeichnung, Zeile des nächsten Weckens und Schalter, Tageszeit mit Nachbarn zum Drehen, Wochentag-Knöpfe in einer Reihe oder als 4 + 3, ohne sie die Zeile der Wochentage; **Hoch** (alles untereinander) oder **Breit** (Räder links, Zeilen und Knöpfe rechts) |
| Einfach | nur Anzeige: Bezeichnung, Tageszeit, Zeile der Wochentage, Zeile des nächsten Weckens, stehend oder in einer Reihe                                                                                                                                                                 |
| Mini    | Kachel mit der Tageszeit, darüber die Bezeichnung, darunter „Aus“ oder die Zeile der Wochentage, wo es passt                                                                                                                                                                       |

- **Bedienelemente stehen nur in Voll.** Einfach und die Kachel zeigen nur; ein Tipp auf die Fläche öffnet den Mini-Dialog. Ein 320 px breites Rasterfeld erreicht bei genug Höhe Voll mit den Knöpfen als 4 + 3.
- **Was zuerst entfällt:** in Einfach die Zeile des nächsten Weckens, dann die Zeile der Wochentage, dann die Bezeichnung; auf der Kachel die Zeile unter der Tageszeit, dann die Bezeichnung. Die Tageszeit bleibt immer.
- Die Tageszeit wächst ohne Grenze, alles andere höchstens auf das Doppelte. Nachbarn und Wochentag-Knöpfe sind nie kleiner als 44 px, und jeder Knopf hat Platz für seinen Kurznamen.

## Mini-Dialog

Zeigt das Widget weniger, als eingestellt ist, und fehlt dabei auch ein Bedienelement, gibt es den Mini-Dialog mit dem ganzen Wecker in Voll, in der Startgröße ohne Inhaltsabstand. In Voll öffnet ihn der Knopf „Wecker öffnen“ in der obersten Zeile, in Einfach und auf der Kachel ein Tipp irgendwo auf die Fläche, ebenso Enter oder Leertaste. Die Kachel öffnet ihn immer, solange ein Datenpunkt beschreibbar ist. Ein Wecker ohne beschreibbaren Datenpunkt hat keinen Dialog, solange alles zu sehen ist.

Im Editor fängt vis-2 die Klicks ab; dort öffnest du den Dialog an einem gesperrten Widget, sonst in der Laufzeit-Ansicht.

## Farben

Das Widget hat keine eigenen Farbfelder. Solange der Wecker klingeln wird, kommen seine Farben vom [Himmel zur Weckzeit](#was-das-widget-zeigt): helle Schrift, die gewählten Wochentage als warme Lichter auf dem dunklen Land. Hast du der Karte im [Widget-Rahmen](De-Home.md#widget-rahmen) selbst einen Hintergrund gegeben, gilt dein Hintergrund, und der Himmel entfällt. Eine eigene Schriftfarbe wirkt nur ohne Himmel.

Die stille Karte folgt der Farbregel der [Heizungs-Widgets](De-Heating-Thermostat-Widget.md#farben):

- **Bedienakzent** aus der Primärfarbe: Schalter und die gewählten Wochentag-Knöpfe, gefüllt; an einem ausgeschalteten Wecker sind sie ruhig gefüllt.
- **Werttext:** die Bezeichnung und die Tageszeit, solange der Wecker an ist.
- **Neutralstufe:** die Zeilen, die Nachbarn der Räder, die nicht gewählten Knöpfe und die Tageszeit eines ausgeschalteten Weckers (mindestens 4,5:1), ohne Abblenden.
- **Fehlerfarbe** der Palette, auf 4,5:1 gestuft: die Meldungen „Nicht gespeichert“ und „unlesbar“.

Schrift und Farben kommen aus dem Theme, siehe [Theme-Studio](De-Theme-Studio.md).

## Rahmen und ausgeblendete Felder

Kopf- und Fußzeile des Rahmens, die acht Rahmen-Einstellungen und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Das Widget hat keinen Kartenkopf; die Bezeichnung ist seine oberste Inhaltszeile, die Kopfzeile des Rahmens bleibt ab Werk leer.

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-datetime`. Nenne die Set-ID in der Anfrage wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#zeit-und-datum-widgets) beschrieben. Sein Leitfaden sagt ihm:

- Der Wecker stellt nur ein; auslösen muss ein Skript oder ein Adapter, und Feiertage oder Urlaub werden nicht übersprungen.
- Er setzt nur, was du verlangst. Felder mit einem Doppelpunkt im Namen sind Notizen des Editors und speichern nichts.
- `tageszeit`, `wochentage` und `aktiv` sind Datenpunkte, die das Widget schreibt, sobald jemand es bedient. Er lässt sie leer, solange du keine nennst, und bindet nur Datenpunkte, die gestellt werden sollen, etwa unter `0_userdata` oder die eines Skripts, nie Geräte-Datenpunkte, die etwas anderes bedeuten.
- Weckzeit, Wochentage und Schalter liegen in den Datenpunkten, und er kann sie nicht stellen. Nennst du eine Uhrzeit oder Wochentage, fügt er das Widget ein und sagt dir, dass du sie am Widget stellst, sobald seine Datenpunkte gebunden sind; ohne genannte Datenpunkte fragt er, welche es stellen soll.
- `tageszeitForm` und `wochentageForm` darf er weglassen: Das Widget liest den Datenpunkt dann so, wie das Auswählen im Editor die Form eingestellt hätte. Er setzt sie nur, wenn du ein Format nennst; alarmclock verlangt genau `HH:mm`, die Vorgabe, ein Echo-Wecker `HH:mm:ss` und `kuerzel`.
- `wochentage` ist ein Datenpunkt vom Typ `string`, `json` oder `array` mit einer JSON-Liste, 0 = Sonntag, `[]` heißt an keinem Tag, oder mit Kürzeln wie `MO,TU,WE,TH,FR`; `aktiv` ist `boolean` oder `mixed`. Ohne Wochentage gilt der Wecker täglich, ohne Aktiv ist er immer an.
- Geht die Uhr des Tablets falsch, setzt er `zeitquelle` `server`.
- `ansicht` `einfach` zeigt den Wecker ohne Bedienelemente, gestellt wird im Mini-Dialog; `onlyDisplay` zeigt nur an.
- Er fügt es in der Startgröße 440 × 392 px ein. Kopf- und Fußzeile, Inhaltsabstand und die Rahmenfelder setzt er nur, wenn du sie für dieses Widget ausdrücklich verlangst; sonst folgt der Rahmen dem Theme. Wer den Rahmen aller Widgets meint, sagt „im Theme“.

Beispiel-Prompts:

- „Setz mir einen Wecker aus dem Widget-Set `vis-2-widgets-collection-datetime` für 6:30 an Werktagen auf die View.“
- „Setz einen Wecker aus dem Widget-Set `vis-2-widgets-collection-datetime` auf die View, ‚Werktags‘ beschriftet: Weckzeit in 0_userdata.0.collection-test-states.zeit-datum.wecker.tageszeit, Wochentage in 0_userdata.0.collection-test-states.zeit-datum.wochentage.werktags, an/aus in 0_userdata.0.collection-test-states.zeit-datum.wecker.aktiv.“
- „Setz einen Wecker aus dem Widget-Set `vis-2-widgets-collection-datetime` an 0_userdata.0.collection-test-states.zeit-datum.wecker.minuten auf die View; er soll beim Verstellen von selbst einschalten, Schalter 0_userdata.0.collection-test-states.zeit-datum.wecker.aktiv.“
- „Setz einen Wecker aus dem Widget-Set `vis-2-widgets-collection-datetime` an 0_userdata.0.collection-test-states.zeit-datum.wecker.tageszeit auf die View, in Viertelstunden-Schritten und mit 24 Stunden. Das Tablet geht falsch, nimm die Uhrzeit vom Server.“
- „Setz einen schlichten Wecker aus dem Widget-Set `vis-2-widgets-collection-datetime` an 0_userdata.0.collection-test-states.zeit-datum.wecker.tageszeit auf die View, nur die Anzeige, gestellt wird im Dialog. Den Rahmen lass so, wie er im Theme steht.“

Beim ersten Prompt fügt der Assistent den Wecker ohne Datenpunkte ein und fragt nach ihnen; 6:30 und die Werktage stellst du danach am Widget. Nenne Datenpunkte mit ihrer vollen ID. Die Form stellt er nicht ein; das Widget liest sie aus dem Datenpunkt.

## Bekannte Grenzen

- **Auslösen:** Der Wecker stellt nur ein. Ein Auslöser, der Feiertage oder Urlaub überspringt (alarmclock), weicht an diesen Tagen von der Zeile des nächsten Weckens ab. Zeitschalt-Adapter mit eigenen JSON-Plänen (time-switch, schedule-switcher, scheduler) sind nicht angebunden.
- **Uhrwechsel:** Was `scheduleById`, Cron und andere Auslöser in den Nächten des Uhrwechsels mit 02:30 tun, ist nicht geprüft, siehe [Die Nacht des Uhrwechsels](#die-nacht-des-uhrwechsels).
- **Echo:** Schreibt jemand anderes binnen 5 Sekunden in denselben Datenpunkt, zählt das als Bestätigung; die Anzeige zeigt ohnehin seinen Wert. Ginge nach einem Wiederverbinden das Abo verloren, hieße ein Schreiben „Nicht gespeichert“; ob vis-2 die Werte dann neu liest, ist nicht geprüft.
- **Halten:** Verzögerung und Takt beim Halten eines Nachbarn (500 ms, dann alle 150 ms) sind Startwerte, am echten Gerät nicht erprobt.
- **Werte der Adapter:** Was alarmclock, alexa2 und der javascript-Adapter lesen und schreiben, stammt aus ihrem Quelltext, nicht aus echten Installationen.
- **Wochentag-Namen** kommen aus dem Browser und können sich je Browser unterscheiden.
- **Ohne Collection-Theme** erreicht Text nur rund 4:1 Kontrast, wie bei allen Widgets der Sammlung. Im [Theme-Studio](De-Theme-Studio.md) wählst du kräftigere Farben.

## Verwandte Seiten

- [Adapter und Formate](De-DateTime-Adapters.md) — welcher Adapter zu welchem Widget passt
- [Zeitpunkte](De-DateTime-Points-Widget.md) — zeigt den nächsten Alarm eines Adapters, etwa `runtime.nextAlarm` von alarmclock
- [Uhr und Tagesblick](De-DateTime-Day-View-Widget.md) — Zeitzone und Uhrzeit des Servers im Detail
- [Home](De-Home.md) — Common-Einstellungen und Widget-Rahmen
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

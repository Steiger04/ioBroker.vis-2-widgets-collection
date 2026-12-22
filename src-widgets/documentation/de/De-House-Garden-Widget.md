# Garten

<img src="../img/collection-house-garden.png" alt="Garten" height="150">

## Beschreibung

Das Widget zeigt deinen Garten als Bild: Beete mit ihrer Bodenfeuchte, laufendes Wasser, Mähroboter, Regentonnen und das Licht draußen. Mit einem Tipp gießt du ein Beet, stoppst das Wasser, schickst den Mäher los oder zurück und schaltest das Licht.

**Es ist kein Zeitschalter.** Das Widget gießt und mäht nur, wenn du tippst. Zeitpläne richtest du am Gerät oder in seinem Adapter ein.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Haus“, technischer Name des Sets `vis-2-widgets-collection-house`.
- **Geräte:** Beete, Mäher und Regentonnen stehen nicht im Widget, sondern in der einen Liste unter [Haus einrichten](De-House-Setup.md#gartengeräte). Ohne sie sagt das Widget „Kein Garten eingerichtet“.
- **Startgröße:** 608 × 544 px.
- **Überblick:** Alle Haus-Widgets, was du vorher wissen musst und ein Schnellstart stehen auf [Haus-Widgets](De-House-Widgets.md).

## Anzeige

- **Kopf:** die Bezeichnung und eine Zeile mit dem, was gerade wichtig ist. Ein Ventil, das nicht antwortet, und Wasser, das zu lange läuft, stehen vor allem anderen aus dem Garten.
- **Beete:** Das Bild zeigt drei zugleich, dringende zuerst; mit den Pfeilen blätterst du weiter. Ein Beet gilt als trocken, wenn seine Feuchte unter deiner Grenze liegt. Meldet ein Fühler in nasser Erde etwas mehr als 100 %, steht 100 % da; über 150 % gilt er als nicht lesbar.
- **Zähler:** Boden, Wasser und Mäher. Ein Tipp auf einen Zähler wechselt, was die Schilder im Bild sagen.
- **Mäher:** was er meldet, und sein Akku. **Seine Fahrt im Bild ist nicht echt.** Sie zeigt, dass er mäht, aber nicht, wo er ist. Im Bild ist Platz für drei.
- **Regentonne:** ihr Füllstand in Prozent. Ein niedriger Stand ist keine Warnung. Im Bild ist Platz für drei.
- **Terrasse und Gartenlicht** stehen nur im Bild, wenn ein Raum deiner Liste diesen Platz hat, siehe [Plätze draußen](De-House-Setup.md#plätze-draußen). In der Wohnung zeigt das Bild immer den Balkon; nur sein Licht braucht einen solchen Raum.
- **Bild:** Es ist in 3D oder gezeichnet, je nach Gerät und Schalter, siehe [Bilder in 3D](De-House-Setup.md#bilder-in-3d).
- **Himmel:** Er folgt der Uhrzeit, dem Standort und dem Wetter, siehe [Jahreszeit und Wetter](De-House-Setup.md#jahreszeit-und-wetter).

### Was das Widget über das Wasser sagt

| Anzeige                    | Bedeutung                                                                                                                                       |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **aus**                    | Das Ventil hat gemeldet, dass es geschlossen ist. Ein Befehl allein genügt nicht                                                                |
| **läuft**, **noch 12 min** | Das Ventil ist offen. Die Restzeit steht nur da, wenn das Gerät sie meldet; sonst steht da, seit wann das Wasser läuft                          |
| **schließt …**             | Der Befehl ist geschickt, das Ventil hat noch nicht gemeldet                                                                                    |
| **wartet**                 | Das Ventil ist geschlossen und öffnet, sobald das Beet an der Reihe ist. Das melden nur Adapter mit einer Warteschlange, etwa `sprinklecontrol` |
| **Ventil unklar**          | Das Ventil hat zwei Minuten lang nicht geantwortet. **Das Wasser läuft vielleicht noch.** Sieh nach                                             |
| **läuft zu lange**         | Das Ventil ist länger offen, als du es erlaubst, gleich wer es geöffnet hat. **Das Widget schließt es nicht von selbst**                        |
| **Ventil nicht lesbar**    | Niemand weiß, ob Wasser läuft: Der Datenpunkt fehlt, ist leer oder meldet einen Wert, der nicht zugeordnet ist                                  |

## Bedienen

Ein Knopf zeigt immer das Wichtigste, in dieser Reihenfolge:

1. **Nochmal schließen**, wenn ein Ventil nicht antwortet.
2. **Wasser stoppen**, solange Wasser läuft oder ein Beet darauf wartet.
3. In der Winterpause „Wasser ist abgestellt“, bei Regen „Regen gießt“. Dann ist der Knopf gesperrt.
4. **Trockene Beete gießen**. Ist nur eines trocken, steht sein Name auf dem Knopf, etwa **Salat gießen**.
5. **Alle Beete gießen**, wenn keines trocken ist.

- **Ein Beet antippen** gießt es oder stoppt sein Wasser. Regen und Winterpause hindern dich nicht am Stoppen. Manche Geräte können nur alle Beete zugleich stoppen; das Widget sagt es vorher.
- **Den Mäher antippen** schickt ihn los oder zu seiner Station. Steckt er fest oder ist er aus, lässt er sich nicht bedienen: Geh hin.
- **Terrasse, Balkon oder Garten antippen** schaltet das Licht dieses Raums.

## Gießen mit sicherem Ende

Die Widgets laufen in einem Browser. Geht das Tablet aus, kann niemand mehr ein Ventil schließen. Deshalb gießt das Widget ein Beet nur, wenn beides stimmt:

- **Das Ventil schließt von selbst**, weil das Gerät oder sein Adapter die Dauer kennt. Bei manchen Adaptern richtet die Suche das ein. Sonst bestätigst du es unter [Haus einrichten](De-House-Setup.md#gartengeräte), und zwar erst, wenn du es ausprobiert hast.
- **Das Ventil meldet, ob es offen oder geschlossen ist.**

Fehlt eines davon, zeigt das Widget das Beet nur an. Stoppen bleibt möglich, wenn dafür ein Datenpunkt eingetragen ist.

**Wenn Stoppen von hier nicht geht:** Manche Geräte behalten die Gießdauer und öffnen das Ventil nach dem Stoppen wieder, wenn sie nicht vorher auf 0 gesetzt wird. Kann das Widget das nicht, stoppt es auch nicht, sondern sagt „Stoppen geht von hier nicht“ mit dem Namen des Beets. Schließe das Ventil dann am Gerät oder in seiner App.

**So prüfst du es:** Gieß einmal mit kurzer Dauer, schließ den Browser und sieh am Beet nach, ob das Wasser stoppt. Manche Geräte beachten die Dauer nicht.

**Regen und Winterpause** sperren nur das Gießen aus den Haus-Widgets. Zeitpläne des Geräts oder eines Adapters laufen weiter. Regen kennt das Widget nur aus dem Datenpunkt für das Wetter; die Winterpause schaltest du selbst ein und aus.

## Garten-Adapter

Stand: 17. Dezember 2026. Die Angaben stammen aus dem Quelltext der genannten Versionen. **An echten Geräten ist nichts davon geprüft.** Prüf jedes Ventil selbst, bevor du dich darauf verlässt.

### Bewässerung und Bodenfühler

| Adapter                         | Zeigt                                 | Bedient                                      | Suche | Gut zu wissen                                                                                                                                                                          |
| ------------------------------- | ------------------------------------- | -------------------------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hydrawise` 2.0.2               | Wasser, Restzeit                      | gießen, stoppen                              | ja    | Nur mit der Option `enableV2` des Adapters. Ohne sie meldet er nicht, ob Wasser läuft                                                                                                  |
| `linktap` 1.0.7                 | Wasser, Restzeit                      | gießen, stoppen                              | ja    | Fragt höchstens einmal in der Minute ab; „schließt …“ steht deshalb länger da                                                                                                          |
| `rainbird` 2.1.2                | Wasser, Restzeit                      | gießen, alle Beete stoppen                   | ja    | Gießt höchstens 120 Minuten und stoppt immer alle Beete des Geräts                                                                                                                     |
| `smartgarden` 2.0.1             | Wasser, Restzeit, Bodenfeuchte, Mäher | gießen, stoppen, Mäher los und zur Station   | ja    | Gießt mit dem „Irrigation Control“ höchstens 90 Minuten, sonst 600. Eine Druckpumpe erscheint wie ein Beet: Lass sie weg                                                               |
| `sprinklecontrol` 1.0.11        | Wasser, Restzeit, Bodenfeuchte        | gießen, stoppen                              | ja    | Der Adapter zählt die Zeit und muss dafür laufen. Je nach Einstellung meldet er „geschlossen“, ohne das Ventil zu fragen. Erscheinen auch die Ventile selbst, übernimm nur eines davon |
| `fyta` 0.3.0                    | ob der Boden trocken ist              | -                                            | ja    | Ohne Prozentwert                                                                                                                                                                       |
| `netro` 0.0.7                   | Bodenfeuchte als Zahl                 | -                                            | nein  | Von Hand eintragen. Die Zahl hat keine Einheit: Setz „Trocken unter“ selbst                                                                                                            |
| `hmip` 4.1.0, Bewässerungsaktor | Wasser, Bodenfeuchte                  | stoppen; gießen erst nach deiner Bestätigung | ja    | Ob das Ventil sicher von selbst schließt, zeigt der Quelltext nicht                                                                                                                    |
| `zigbee`, `zigbee2mqtt`         | Bodenfeuchte, Füllstand               | -                                            | ja    | Nur Fühler. Ventile von Hand, siehe unten                                                                                                                                              |
| `hm-rpc` 4.3.3                  | Bodenfeuchte, Füllstand               | -                                            | ja    | Nur Fühler, und Bodenfeuchte nur mit der Einheit Prozent. Ventile von Hand, siehe unten                                                                                                |
| `tuya` 3.18.2                   | Füllstand                             | -                                            | ja    | Bodenfeuchte und Ventile von Hand, siehe unten                                                                                                                                         |

**Ventile von Hand:** Ein Schaltaktor sieht in ioBroker aus wie eine Steckdose. Die Suche schlägt ihn deshalb nie als Ventil vor, du trägst ihn selbst ein und bestätigst, dass er von selbst schließt:

- **Homematic (`hm-rpc`):** Schalter am Datenpunkt `STATE`, die Dauer in Sekunden am Datenpunkt `ON_TIME`, vor dem Öffnen geschrieben.
- **Shelly, erste Generation:** Die Dauer wirkt nur im CoAP-Betrieb, nicht über MQTT. Sie bleibt im Gerät stehen: Schalte **Vor dem Stoppen die Gießdauer auf 0 setzen** ein, sonst öffnet sich das Ventil wieder. Der Datenpunkt der Dauer muss dafür beschreibbar sein.
- **Tasmota, Zigbee, Tuya, MQTT, Alias und neuere Shelly:** Ob das Gerät von selbst schließt, hängt vom Modell und seinen Einstellungen ab. Probier es aus.

**Warteschlange bei `sprinklecontrol`:** Der Adapter gießt der Reihe nach. Ein Beet, das noch nicht dran ist, zeigt das Widget als „wartet“.

- **Stoppen nimmt ein wartendes Beet nicht aus der Schlange.** Es steht dann „Noch in der Warteschlange“ da. Ist das Beet dran, öffnet sein Ventil kurz und schließt gleich wieder. Die ganze Schlange leert der Adapter, wenn du sein `control.autoOnOff` ausschaltest; seine Automatik ist dann auch aus.
- **Hast du ein Beet im Adapter pausiert** (`extBreak`), zeigt es „wartet“, auch ohne Auftrag. Gießen kannst du es dann nicht.

**Füllstand mit Abstandssensor:** Er meldet einen Abstand, klein heißt voll. Trag bei der Regentonne den „Wert bei leer“ und den „Wert bei voll“ ein.

### Mäher

| Adapter                              | Zeigt                      | Bedient                  | Suche | Gut zu wissen                                                                                                    |
| ------------------------------------ | -------------------------- | ------------------------ | ----- | ---------------------------------------------------------------------------------------------------------------- |
| `husqvarna-automower-connect` 1.0.12 | Zustand, steckt fest, Akku | losschicken, zur Station | ja    | Losgeschickt folgt er wieder seinem Zeitplan; zur Station geschickt bleibt er dort bis zum nächsten Termin darin |
| `worx` 3.3.0                         | Zustand, steckt fest, Akku | losschicken, zur Station | ja    | Regenpause und leerer Akku gelten nicht als festgefahren                                                         |
| `robonect` 1.4.2                     | Zustand, steckt fest, Akku | losschicken, zur Station | ja    | Das Losschicken stellt ihn auf Automatik                                                                         |
| `navimow` 1.2.0                      | Zustand, steckt fest, Akku | losschicken, zur Station | ja    | Im Leerlauf sagt er nicht, wo er steht                                                                           |
| `sunseeker` 0.0.5                    | Zustand, steckt fest, Akku | losschicken, zur Station | ja    | Die Werte unterscheiden sich je Baureihe                                                                         |
| `smartgarden` 2.0.1                  | Zustand, Akku              | losschicken, zur Station | ja    | Einen sicheren Wert für „steckt fest“ nennt der Adapter nicht                                                    |
| `anthbot-genie` 0.1.13               | Zustand, steckt fest, Akku | losschicken, zur Station | ja    | Nur in der Liste „Latest“ von ioBroker                                                                           |
| `anthbot` 0.2.1                      | Zustand zum Teil, Akku     | losschicken, zur Station | nein  | Von Hand eintragen. Nicht alle Werte sind bekannt                                                                |
| `boschindego` 1.4.0                  | Zustand                    | losschicken, zur Station | nein  | Von Hand eintragen. Er meldet keinen Wert für „steckt fest“                                                      |
| `imow` 0.1.2                         | unbekannt                  | losschicken, zur Station | nein  | Von Hand eintragen. Was er meldet, zeigt sich erst mit dem Gerät. Nur in der Liste „Latest“                      |
| `al-ko` 0.3.12                       | unbekannt                  | unbekannt                | nein  | Von Hand eintragen. Was er meldet und annimmt, zeigt sich erst mit dem Gerät                                     |

**Im Leerlauf „bereit“:** Meldet ein Mäher nicht, wo er steht, sagt das Widget „bereit“ und nicht „in der Station“.

Nicht vorgesehen sind Teichpumpen, Gartensteckdosen und Futterautomaten (`pondpump`, `oasecontrol`, `automatic-feeder`).

## Größenstufen

| Stufe   | Inhalt                                                                             |
| ------- | ---------------------------------------------------------------------------------- |
| Voll    | Kopf, Bild, Zähler und Knopf                                                       |
| Einfach | Bezeichnung und Zustand über dem Bild, ohne Zähler und Knopf                       |
| Kachel  | unter etwa 310 × 310 px: ein Wert und eine Zeile; ein Tipp öffnet das ganze Widget |

In kleinen Größen sagt das Widget weniger Worte, aber nie weniger Warnung: Aus „Ventil unklar“ wird „Ventil ?“.

Was Kachel und Mini-Dialog gemeinsam haben, steht unter [Größe und Mini-Dialog](De-House-Setup.md#größe-und-mini-dialog).

## Rahmen und ausgeblendete Felder

Rahmen, Kopf- und Fußzeile und die ausgeblendeten Common-Felder sind bei allen Haus-Widgets gleich, siehe [Haus einrichten](De-House-Setup.md#rahmen-und-ausgeblendete-felder).

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-house`. Nenne die Set-ID wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#haus-widgets) beschrieben. Beete, Mäher und Tonnen fügst du danach im Fenster „Haus einrichten“ hinzu. Beispiel-Prompts:

- „Setz den Garten aus dem Widget-Set `vis-2-widgets-collection-house` auf die View ‚Garten‘.“
- „Leg aus dem Widget-Set `vis-2-widgets-collection-house` einen Garten mit der Bezeichnung ‚Hinterm Haus‘ an, in der einfachen Ansicht.“

## Bekannte Grenzen

- **Kein Zeitschalter und keine Automatik:** Ist ein Beet trocken, sagt das Widget es nur. Auch „läuft zu lange“ schließt kein Ventil.
- **Niemand wird gerufen:** Bei Wasser, das zu lange läuft, steht es auf dem Bildschirm, mehr nicht. Für eine Nachricht aufs Telefon brauchst du ein Skript.
- **Der Mäher im Bild** steht nicht dort, wo er wirklich ist.
- **Ob er in der Station lädt,** sagt das Widget nicht.

## Verwandte Seiten

- [Haus einrichten](De-House-Setup.md) — Geräte, Rechte, Schloss und was für alle Haus-Widgets gilt
- [Haus](De-House-Overview-Widget.md) — das ganze Haus, mit Terrasse und Garten daneben
- [Noch offen](De-House-Open-Items-Widget.md) — auch Wasser, das zu lange oder vielleicht noch läuft

# Haus einrichten

<img src="../img/collection-house-overview.png" alt="Haus" height="150">

## Beschreibung

Die Haus-Widgets sagen, was in deinem Haus offen, an oder nicht abgeschlossen ist, wo ein Rauchmelder anschlägt und wie es im Garten steht. Welche Lampen, Fenster, Rauchmelder, Schlösser, Temperaturen und Gartengeräte es gibt, trägst du **einmal** im Fenster „Haus einrichten“ ein. Alle Haus-Widgets nutzen diese eine Liste.

Diese Seite beschreibt das Fenster und alles, was für alle Haus-Widgets gleich ist. Welches Widget wofür da ist, was du vorher wissen musst und ein Schnellstart stehen auf [Haus-Widgets](De-House-Widgets.md).

## Eine Liste für die ganze Installation

Die Liste gilt für **alle Projekte** dieses ioBrokers und steht im Datenpunkt `vis-2-widgets-collection.0.house` als JSON-Text. Daraus folgt:

- Eine Änderung wirkt in jedem Haus-Widget, in jedem Projekt und auf jedem Bildschirm, ohne Neuladen.
- Sie gehört nicht zum Projekt: **Rückgängig** von vis-2 nimmt sie nicht zurück, und der Export eines Projekts enthält sie nicht.
- Hat jemand die Liste geändert, während dein Fenster offen war, fragt es beim Anwenden: **Neu laden** verwirft deine Änderungen, **Überschreiben** ersetzt die anderen.
- Stammt die Liste aus einer neueren Version des Adapters, zeigen die Widgets, was sie verstehen, und nennen sie „Unvollständig“. Das Fenster ändert eine solche Liste nicht. Das gilt auch, wenn du nach dem Einrichten des Gartens zu einer Version ohne Garten zurückgehst.
- Einträge, die unbrauchbar sind, fehlen in den Widgets und werden gezählt. Anwenden entfernt sie.

### Rechte

Angelegt ist der Datenpunkt so, dass Benutzer der ioBroker-Gruppe `user` ihn **lesen, aber nicht speichern** dürfen. Auf einem Tablet mit einem solchen Benutzer zeigen die Widgets das Haus; im Fenster lehnt ioBroker das Anwenden ab. Das Fenster sagt es, und deine Änderungen bleiben darin stehen. Melde dich zum Einrichten als Administrator an, oder gib dem Benutzer das Recht, den Datenpunkt zu schreiben.

Ohne Anmeldung gilt der Benutzer, der in der Instanz des `web`-Adapters eingestellt ist. Wer Lampen schalten oder abschließen will, braucht außerdem das Schreibrecht an den Datenpunkten der Geräte.

## Das Fenster

Links stehen die Karten, rechts die Vorschau eines Haus-Widgets. Ziehst du das Fenster groß, wächst die Vorschau mit. Die Vorschau zeigt, was deine Geräte wirklich melden, und schaltet nichts. Gespeichert wird erst mit **Anwenden**; bis dahin nimmst du Schritte mit Rückgängig und Wiederholen zurück. Wird der Browser so schmal, dass vis-2 die Attribute wegklappt, schließt sich auch das Fenster; öffnest du es wieder, sind deine Änderungen noch da, solange du die Seite nicht neu lädst.

### Gebäude

- **Bauform:** Haus, Bungalow oder Wohnung. Sie bestimmt das Bild und seine Plätze.
- **Bilder in 3D:** ab Werk an, für alle Haus-Widgets auf allen Geräten, siehe [Bilder in 3D](#bilder-in-3d).
- **Notrufnummer:** Standard 112. Sie steht bei Rauch in den Widgets. Die Widgets rufen nicht an.
- **Aufschließen erlauben:** ab Werk aus. Damit dürfen die Haus-Widgets die Haustür aufschließen, immer erst nach Rückfrage.

### Bilder in 3D

Haus, Raum, Haustür, Gute Nacht und Garten zeigen ihr Bild wie ein Modell in echtem Licht, mit weichen Schatten und Lampen, die Wand und Boden erhellen. Dazu gibt es jedes Bild auch gezeichnet. Beide sagen dasselbe, und bedient wird in beiden gleich.

**Siehst du gezeichnete Bilder,** ist der Schalter aus, oder dein Gerät schafft die Bilder in 3D nicht. Öffne auf diesem Gerät **Haus einrichten**: Unter dem Schalter steht der Grund.

| Grund                                    | Was du tun kannst                                                                                                                                                                                          |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Der Browser kann keine Bilder in 3D      | Er braucht dafür WebGL 2. Probiere einen neueren Browser                                                                                                                                                   |
| Der Browser nutzt den Grafikchip nicht   | Schalte in den Einstellungen des Browsers die Hardwarebeschleunigung ein, starte ihn neu und wähle **Erneut versuchen**. Hat das Gerät keinen passenden Grafikchip, bleibt es bei den gezeichneten Bildern |
| Es hat zu lange gebraucht                | Schließe, was das Gerät sonst beschäftigt, und wähle **Erneut versuchen**. Kommt der Grund wieder, ist das Gerät zu langsam                                                                                |
| Der Browser hat mehrmals abgebrochen     | Wähle **Erneut versuchen** oder starte den Browser neu                                                                                                                                                     |
| Die 3D-Darstellung ließ sich nicht laden | Wähle **Erneut versuchen**. Hilft das nicht, wende deine Änderungen an und lade die Seite neu                                                                                                              |
| Ein Bild in 3D ist nicht gelungen        | Wähle **Erneut versuchen**. Kommt der Grund wieder, ist 3D in diesem Browser vielleicht gesperrt                                                                                                           |

- **Ausschalten:** Mit dem Schalter **Bilder in 3D** in der Karte „Gebäude“ stellst du alle Haus-Widgets auf allen Geräten auf die gezeichneten Bilder um. Die Geräte laden den Teil für 3D dann nicht mehr.
- **Beim Öffnen** steht zuerst das gezeichnete Bild da, bis das in 3D fertig ist. Auf einem Gerät, das es nicht schafft, bleibt es stehen.
- **Ein Gerät merkt sich,** dass es zu langsam war oder den Grafikchip nicht nutzt, und versucht es von selbst erst nach einer Stunde wieder, danach nur noch einmal in der Woche. **Erneut versuchen** wartet nicht.
- **Es bleibt ein Bild:** Drehen lässt es sich nicht. Ein neues entsteht nur, wenn sich etwas ändert.
- **Ohne Internet:** Jedes Gerät macht seine Bilder selbst und lädt dafür nichts aus dem Internet.
- **Immer gezeichnet** ist das Bild in der [Kachel](#größe-und-mini-dialog). Lichtspur und Noch offen haben kein solches Bild.
- **Ältere Version des Adapters:** Gehst du zu einer Version ohne Bilder in 3D zurück und wendest dort das Fenster an, vergisst die Liste, dass du sie ausgeschaltet hattest. Nach dem nächsten Update sind sie dann wieder an.

Geprüft sind die Bilder in 3D in Chrome auf einem Mac mit dem Chip M5 Max. Andere Geräte und Browser sind noch nicht geprüft.

### Räume und Geräte

Die Räume kommen aus den Räumen von ioBroker; eigene kannst du anlegen. Das Fenster ändert nichts an den Räumen von ioBroker, und benennst du dort einen Raum später um, bleibt der Name in der Liste, wie er war.

Ein Raum nimmt beliebig viele Geräte auf. Zu jedem Gerät gehören ein Name und ein Datenpunkt; darunter steht, was er gerade meldet.

| Gerät       | Zustände                                                               | Besonderheit                                                                                  |
| ----------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Licht       | an, aus                                                                | Bei einem Dimmer ist alles über 0 an. **Bleibt an** nimmt eine Lampe von allem aus, was folgt |
| Fenster     | zu, gekippt, offen                                                     | Gekippt zählt als offen                                                                       |
| Rauchmelder | kein Rauch, Rauch                                                      | Rauch steht in jedem Haus-Widget vor allem anderen                                            |
| Schloss     | abgeschlossen, nicht abgeschlossen                                     | siehe [Schloss](#schloss)                                                                     |
| Temperatur  | eine Zahl                                                              | Mehrere in einem Raum zeigt das Widget [Raum](De-House-Room-Widget.md) als Mittelwert         |
| Beet        | trocken, feucht genug; Wasser offen, geschlossen                       | siehe [Gartengeräte](#gartengeräte)                                                           |
| Mäher       | mäht, fährt zurück, in der Station, bereit, pausiert, steckt fest, aus | siehe [Gartengeräte](#gartengeräte)                                                           |
| Regentonne  | Füllstand in Prozent                                                   | siehe [Gartengeräte](#gartengeräte)                                                           |

- **Bleibt an** ist für Lampen, die brennen sollen, etwa ein Nachtlicht: Sie werden nicht mit den anderen ausgeschaltet und zählen nicht als vergessen.
- **Werte zuordnen:** Ist klar, was die Werte eines Datenpunkts bedeuten, ist die Zuordnung vorbelegt. Sonst steht dort „Werte nicht zugeordnet“, und du ordnest sie zu. Bis dahin zählt das Gerät als nicht lesbar.
- **Fehlt einem Gerät noch eine Angabe,** steht das in seiner Zeile in der Liste: „Werte nicht zugeordnet“, „Werte für leer und voll fehlen“, „Angaben fehlen“ oder „Gießt erst nach deiner Bestätigung“. Fehlt mehreres, steht dort das Wichtigste zuerst. Klapp die Zeile auf und ergänze es.

### Gartengeräte

Auch ein Gartengerät gehört in einen Raum der Liste. In ioBroker braucht es keinen: Du wählst ihn im Fenster, zum Beispiel einen Raum „Garten“, den du dafür anlegst.

**Beet:** Bodenfeuchte und Ventil sind beide freiwillig.

| Feld                                    | Standard | Beschreibung                                                                                                                     |
| --------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Bodenfeuchte                            | -        | Eine Zahl oder nur die Auskunft, ob der Boden trocken ist                                                                        |
| Trocken unter                           | 20 %     | Darunter gilt das Beet als trocken. Meldet der Fühler keine Prozente, setzt du die Grenze selbst; bis dahin heißt nichts trocken |
| Ventil                                  | -        | Meldet, ob das Wasser läuft. Ohne diesen Datenpunkt gießen die Widgets das Beet nicht                                            |
| Datenpunkt der Warteschlange            | -        | Nur bei Adaptern, die der Reihe nach gießen; die Suche trägt ihn ein. Solange das Beet wartet, zeigen die Widgets „wartet“       |
| Läuft zu lange ab (Minuten)             | 60       | 1 bis 1440. Ab dann sagen die Widgets, dass das Wasser zu lange läuft. Sie schließen nichts                                      |
| Datenpunkt zum Gießen                   | -        | Dazu wählst du, wie das Gerät die Dauer erfährt: hier, vorher an einem eigenen Datenpunkt oder gar nicht                         |
| Gießdauer in Minuten                    | 15       | 1 bis 240                                                                                                                        |
| Das Ventil schließt von selbst, geprüft | aus      | Erst damit gießen die Widgets das Beet. Hat die Suche es für einen bekannten Adapter eingerichtet, ist es schon geklärt          |
| Datenpunkt zum Stoppen                  | -        | Ohne ihn können die Widgets das Wasser nicht stoppen                                                                             |
| Restzeit                                | -        | Ohne sie sagen die Widgets, seit wann das Wasser läuft                                                                           |

**Mäher:** ein Datenpunkt für das, was er tut, und je einer, der ihn losschickt und zur Station schickt. Meldet er Fehler an einem eigenen Datenpunkt, ordnest du dort nur zu, was Hilfe braucht. Der Akku ist freiwillig. Braucht er eine Mähdauer, stellst du 1 bis 720 Minuten ein (Standard 60).

**Regentonne:** ein Datenpunkt für den Füllstand. Meldet er keine Prozente, trägst du den „Wert bei leer“ und den „Wert bei voll“ ein. Es geht auch umgekehrt, etwa bei einem Abstandssensor.

Welche Adapter die Suche kennt, steht unter [Garten-Adapter](De-House-Garden-Widget.md#garten-adapter).

### Geräte suchen

Die Suche läuft nur, wenn du sie startest. Sie findet, was in ioBroker in einem Raum oder einer Funktion liegt oder einen Smart-Namen hat, und Lampen, die ihr Adapter selbst so nennt. Beete, Mäher und Regentonnen erkennt sie an ihrem Adapter, siehe [Garten-Adapter](De-House-Garden-Widget.md#garten-adapter).

- Was sie sicher erkennt, ist angehakt. Was schon in deiner Liste steht, bleibt unverändert und ist als „schon übernommen“ gezeigt.
- Geräte ohne Raum stehen unten; wähle für sie einen Raum, sonst bleiben sie draußen.
- Gruppen von Lampen bietet sie nicht an, weil sonst jede Lampe doppelt zählte.
- **Eine Rauchmeldergruppe kann doppelt erscheinen:** als eigener Rauchmelder neben den Meldern, die zu ihr gehören, zum Beispiel bei Homematic. An den Objekten lässt sie sich nicht sicher erkennen. Lass die Gruppe weg, wenn ihre Melder einzeln in der Liste stehen.
- **Ein Bodenfühler ohne Ventil** wird als eigenes Beet vorgeschlagen. Gehört er zu einem Beet mit Ventil, trag ihn dort von Hand ein und lass den Vorschlag weg.
- **Gießt erst nach deiner Bestätigung** steht bei einem Ventil, von dem nicht sicher ist, dass es von selbst schließt.

### Plätze im Bild

Jeder Raum bekommt einen Platz im Bild: neun im Haus, sechs im Bungalow, fünf in der Wohnung. Räume mit üblichen Namen setzt das Fenster selbst, aber nur auf freie Plätze. Ist ein Platz belegt, tauschen die beiden Räume. Jede Bauform merkt sich ihre Plätze für sich.

Ein Raum ohne Platz steht nicht im Bild, zählt aber in allen Listen und Zählern mit.

### Plätze draußen

Neben dem Haus gibt es Plätze für draußen: **Terrasse am Haus** und **Garten am Haus**, in der Wohnung stattdessen den **Balkon**.

- **Terrasse, Balkon und Garten erscheinen nur, wenn ein Raum der Liste dort steht.** Er braucht kein Gerät. Räume mit üblichen Namen setzt das Fenster selbst.
- Mit „Nicht im Bild“ nimmst du ihn heraus. Seine Geräte zählen weiter.
- Ein Kontakt in einem solchen Raum heißt in den Widgets „Tür“ statt „Fenster“.
- In kleinen Bildern steht nur das Haus, weil die Namen sonst nicht mehr lesbar wären. Das Widget [Gute Nacht](De-House-Good-Night-Widget.md) zeigt immer nur das Haus.

### Jahreszeit und Wetter

Die Jahreszeit folgt dem Datum und dem Standort in den Systemeinstellungen von ioBroker. Ohne Standort zeigt das Bild einen neutralen Tag ohne Sonne und ohne Jahreszeit.

| Datenpunkt      | Wirkung                                                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Wetter          | Wolken, Regen, Schneefall oder Hagel im Bild. Solange es regnet, gießen die Haus-Widgets nicht. Nennt der Datenpunkt die Bedeutung seiner Werte nicht, ordnest du sie zu |
| Schneehöhe      | Ab 1 cm liegt Schnee, darunter keiner; nichts anderes zählt dann. Nennt der Datenpunkt keine Einheit, wählst du sie                                                      |
| Außentemperatur | entscheidet ohne Schneehöhe, ob Schnee nach dem Schneefall liegen bleibt                                                                                                 |

Alle drei sind freiwillig. Die Widgets fragen nie selbst einen Wetterdienst, sie lesen nur diese Datenpunkte.

**Schnee bleibt liegen** ohne Schneehöhe nur, wenn alles davon stimmt: Der letzte Schneefall ist höchstens so viele Stunden her, wie du einstellst (0 bis 72, Standard 12), es friert, und es hat seitdem nicht geregnet. Wann es zuletzt geschneit hat, weiß nur die Aufzeichnung: **Der Wetter-Datenpunkt muss dafür aufgezeichnet werden**, von einer Instanz des Adapters `history`, `sql` oder `influxdb`. Ohne Aufzeichnung ist der Schnee weg, sobald es aufhört zu schneien.

**Eine Quelle für die Schneehöhe** ist der Adapter `openmeteo-notify` (Stand Version 0.8.0): Je Ort legt er unter `openmeteo-notify.0.<Ort>.current` die Datenpunkte `snow_depth` in Zentimetern, `weathercode` und `temperature` an. Seine Daten kommen von Open-Meteo. Den Wettercode ordnest du im Fenster von Hand zu. Es passt jeder andere Datenpunkt, der die Schneehöhe als Zahl in Millimetern, Zentimetern oder Metern meldet.

### Garten

Diese Karte erscheint, sobald es ein Beet gibt. **Winterpause** schaltest du ein, wenn du das Wasser für den Winter abgestellt hast. Die Haus-Widgets starten dann kein Gießen; stoppen geht weiter. Zeitpläne des Geräts oder eines Adapters laufen weiter: Schalte sie dort ab.

## Schloss

- **Vertauschte Werte:** Ein Schloss mit `true` und `false` sagt nicht immer, welcher Wert abgeschlossen heißt. Das Fenster kann nicht erkennen, ob dein Schloss es umgekehrt meint. Schließ die Tür ab, sieh nach, ob im Fenster „Abgeschlossen“ steht, und dreh die Zuordnung sonst um. Bleibt sie falsch, schließt „Abschließen“ die Tür auf.
- **An der Tür geprüft:** Nennt der Datenpunkt nicht selbst, welcher Wert abgeschlossen heißt, oder weicht deine Zuordnung davon ab, zeigen die Haus-Widgets das Schloss nur an. Sie nennen es „Noch nicht bedienbar“. Schalte im Fenster **„An der Tür geprüft: Die Meldung stimmt“** ein, wenn du es geprüft hast; ab dann bedienen sie es. Änderst du Datenpunkt oder Zuordnung, prüfst du neu.
- **Nur bestätigte Werte zählen:** Ein Schloss gilt erst als abgeschlossen, wenn es das selbst gemeldet hat (`ack: true` am Datenpunkt). Ein Befehl allein genügt nicht. **Ein Schloss, das nie bestätigt, gilt als nicht lesbar**, auch wenn sein Datenpunkt einen Wert hat. Das gilt auch für eigene Datenpunkte unter `0_userdata.0`: Dein Skript muss den Zustand mit `ack: true` schreiben.
- **Aufschließen** gibt es nur mit der Erlaubnis im Fenster und immer erst nach Rückfrage. Rückgängig schließt nie auf.

### Datenpunkt für Befehle

Manche Schlösser melden an einem Datenpunkt und nehmen ihre Befehle an einem anderen an. Dafür gibt es beim Schloss das Feld **Datenpunkt für Befehle**. Ein erfundenes Beispiel:

| Feld                   | Datenpunkt                | Werte                                                          |
| ---------------------- | ------------------------- | -------------------------------------------------------------- |
| Datenpunkt             | `demo.0.haustuer.zustand` | `0` = abgeschlossen, `1` = aufgeschlossen                      |
| Datenpunkt für Befehle | `demo.0.haustuer.befehl`  | `0` = Abschließen, `1` = Aufschließen, `2` öffnet die Tür ganz |

- Ohne dieses Feld gehen Befehle an den Datenpunkt, der das Schloss meldet. Das genügt den meisten Schlössern.
- Ist es ausgefüllt, schreiben die Widgets nur dorthin. Ob abgeschlossen ist, sagt weiter allein die Meldung.
- **Die Falle öffnen die Haus-Widgets nie.** Ein Wert, dessen Bezeichnung das nahelegt (im Beispiel `2`), steht nicht zur Wahl.
- Nennt der Datenpunkt die Bedeutung seiner Werte nicht, ordnest du sie zu, prüfst sie an der Tür und schaltest **„An der Tür geprüft: Die Befehle stimmen“** ein.
- Die Suche schlägt den Datenpunkt für Befehle vor, wenn sie ihn am selben Gerät findet und die Meldung selbst nicht beschreibbar ist.

## Nicht lesbar

Die Haus-Widgets sagen „Alles zu“, „Geh ruhig“, „Ruhe“ oder „Schlaf gut“ nur, wenn **jedes** Gerät der Liste etwas Lesbares gemeldet hat. Nicht lesbar ist ein Gerät,

- dem ein Datenpunkt fehlt oder dessen Datenpunkt es in ioBroker nicht mehr gibt,
- dessen Datenpunkt leer ist oder einen Wert hat, der nicht zugeordnet ist,
- das ein Schloss ist und noch nie bestätigt hat,
- das ein Beet ist und dessen Ventil nicht sagt, ob es offen oder geschlossen ist,
- dessen Wert ioBroker nicht binnen 12 Sekunden liefert.

Bodenfeuchte, Mäher und Regentonne zählen dabei nicht: Sie ändern nichts daran, ob im Haus alles zu ist. Ihr Zustand steht im Widget [Garten](De-House-Garden-Widget.md).

**Nicht bestätigt** heißt eine Lampe, die nur deshalb als aus gilt, weil es ihr jemand gesagt hat: Ihr Datenpunkt trägt einen Befehl ohne Bestätigung (`ack: false`). Auch dann sagen die Widgets nicht, dass alles aus ist. **Unvollständig** steht da, wenn der Liste Einträge fehlen; was fehlt, kann offen sein.

Die Widgets nennen solche Geräte, statt zu schweigen. Nicht erkennen können sie ein Gerät, das nur noch seinen letzten Wert zeigt, etwa einen Rauchmelder mit leerer Batterie: Sein Datenpunkt sieht gesund aus.

## Bedienen

- **Alles aus** schaltet die Lampen nacheinander aus und schließt dann die Haustür ab. Lampen mit „Bleibt an“ bleiben an; die Widgets sagen dann „1 Licht bleibt an“ statt „alles aus“. Wasser und Mäher fasst der Knopf nicht an. Fenster kann niemand schließen. Bei Rauch schalten und schließen die Widgets nichts davon.
- **Rückgängig** bringt die Lampen zurück, solange sich an ihnen nichts anderes geändert hat. Die Tür bleibt abgeschlossen.
- **Ein Raum** ist ein Schalter: Brennt eine seiner Lampen, gehen alle aus, sonst gehen alle an. Ein Dimmer geht auf die Helligkeit, die das Widget zuletzt gesehen hat, sonst auf sein Maximum.
- **Keine Reaktion:** Meldet eine Lampe nach 5 Sekunden oder ein Schloss nach 20 Sekunden nicht den neuen Zustand, steht „Nicht reagiert“ mit seinem Namen da. Die Widgets versuchen es nicht von selbst noch einmal.
- **Wasser und Mäher** brauchen länger: Ihre Geräte haben zwei Minuten Zeit zu antworten. Bis dahin steht zum Beispiel „schließt …“ da, danach „Ventil unklar“. Das Wasser läuft dann vielleicht noch.
- **Läuft Wasser zu lange oder antwortet ein Ventil nicht,** sagt kein Haus-Widget „Alles zu“, „Geh ruhig“, „Ruhe“ oder „Schlaf gut“. Wasser, das läuft, wie es soll, ändert daran nichts.
- **Nur mit Verbindung:** Ohne Verbindung zu ioBroker zeigen die Widgets das an und bedienen nichts.

## Felder der Haus-Widgets

| Feld                            | Standard         | Beschreibung                                                                                                             |
| ------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Haus einrichten                 | -                | Öffnet das Fenster. Darunter steht, wie viele Geräte überwacht werden                                                    |
| Raum `raum`                     | -                | Nur beim Widget [Raum](De-House-Room-Widget.md): welcher Raum der Liste                                                  |
| Bezeichnung `bezeichnung`       | Name des Widgets | Der Name im Kopf                                                                                                         |
| Ansicht `ansicht`               | `voll`           | `voll` nimmt, was die Größe zulässt; `einfach` bleibt bei der einfachen Anordnung                                        |
| Inhaltsabstand `inhaltsabstand` | 1,5              | Abstand zwischen Kartenrand und Inhalt, 0 bis 4, wie beim [Raumthermostat](De-Heating-Thermostat-Widget.md#widget-werte) |

### Größe und Mini-Dialog

Jedes Haus-Widget ordnet sich nach seiner Fläche: **Voll** mit allem, **Einfach** mit dem Wichtigsten und, wenn es klein ist, eine **Kachel** mit einem Wert und einer Zeile. Die Größe ändert sich nie mit dem, was deine Geräte melden.

Die Kachel bedient nichts. Ein Tipp auf sie öffnet das ganze Widget im Mini-Dialog. Der Dialog nimmt in der ersten halben Sekunde keinen Tipp an, damit ein doppelter Tipp nichts schaltet.

### Rahmen und ausgeblendete Felder

Die Haus-Widgets nutzen die **vis-2 Einstellungen** und die **Common Einstellungen** mit dem [Widget-Rahmen](De-Home.md#widget-rahmen), siehe [Home](De-Home.md). Kopf- und Fußzeile des Rahmens und die ausgeblendeten Common-Felder verhalten sich wie beim Raumthermostat, siehe [Rahmen und ausgeblendete Felder](De-Heating-Thermostat-Widget.md#rahmen-und-ausgeblendete-felder). Farben und Schrift kommen aus dem [Theme-Studio](De-Theme-Studio.md).

## KI-Assistent

Der KI-Assistent von vis-2 legt Haus-Widgets an, richtet das Haus aber nicht ein: Geräte fügst du im Fenster hinzu. Die Liste ändert er laut Leitfaden nicht. Beispiel-Prompts stehen auf der Seite [KI-Assistent](De-AI-Assistant.md#haus-widgets).

## Bekannte Grenzen

- **Lichtspur** steht nicht in der Vorschau des Fensters; sie liest die Aufzeichnung der gespeicherten Liste.
- **Eine Batterie oder ein Funkabriss** ist nur zu sehen, wenn der Datenpunkt des Geräts ihn zeigt, siehe [Nicht lesbar](#nicht-lesbar). Für Meldungen der Geräte selbst gibt es die [Servicemeldungen](De-Heating-Service-Messages-Widget.md).
- **Lampen, deren Adapter nie bestätigt:** Schreibt ein Adapter nach dem Ausschalten keinen Wert mit `ack: true`, bleibt die Lampe „nicht bestätigt“. Das Haus sagt dann nie „Ruhe“, „Geh ruhig“ oder „Schlaf gut“. Abhilfe schafft ein Datenpunkt, den das Gerät selbst meldet. Für Datenpunkte unter `0_userdata` und `javascript` gilt das nicht: Dort zählt, was darin steht.

## Verwandte Seiten

- [Haus-Widgets](De-House-Widgets.md) — Überblick, was du wissen musst und Schnellstart
- [Haus](De-House-Overview-Widget.md), [Raum](De-House-Room-Widget.md), [Haustür](De-House-Front-Door-Widget.md), [Gute Nacht](De-House-Good-Night-Widget.md), [Lichtspur](De-House-Light-Trace-Widget.md), [Noch offen](De-House-Open-Items-Widget.md), [Garten](De-House-Garden-Widget.md)
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md) — Set-ID, Beispiel-Prompts und Grenzen

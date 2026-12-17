# Lichtspur

<img src="../img/collection-house-light-trace.png" alt="Lichtspur" height="150">

## Beschreibung

Das Widget zeigt die letzten 24 Stunden deines Hauses als Bahnen vor dem Himmel des Tages: je Raum eine Bahn mit der Zeit, in der Licht an und ein Fenster offen war, dazu eine für die Haustür mit der Zeit, in der sie nicht abgeschlossen war. Du ziehst eine Linie durch den Tag oder lässt ihn abspielen; der Kopf sagt, wie es in diesem Moment war.

Es bedient nichts. Es zeigt, was Geräte gemeldet haben, nicht, wer sie bedient hat.

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Haus“, technischer Name des Sets `vis-2-widgets-collection-house`.
- **Geräte:** Sie stehen nicht im Widget, sondern in der einen Liste unter [Haus einrichten](De-House-Setup.md). Ohne sie sagt das Widget „Noch nicht eingerichtet“.
- **Startgröße:** 584 × 352 px.
- **Überblick:** Alle Haus-Widgets, was du vorher wissen musst und ein Schnellstart stehen auf [Haus-Widgets](De-House-Widgets.md).

## Aufzeichnung

**Die Lichtspur braucht eine Aufzeichnung der Datenpunkte deiner Geräte.** Schalte sie in den Einstellungen jedes Lampen-, Fenster- und Schloss-Datenpunkts ein, mit einer Instanz des Adapters `history`, `sql` oder `influxdb`. Welche Instanz es ist, liest das Widget am Datenpunkt ab; einstellen musst du nichts.

- **Nicht aufgezeichnet:** Ein Gerät ohne Aufzeichnung nennt das Widget beim Namen. Es kennt dann nur, was seit der letzten Änderung gilt und was es selbst mitbekommen hat, solange es angezeigt war.
- **Unbekannt ist nie aus:** Wo niemand weiß, was war, bleibt die Bahn als „nicht bekannt“ gezeichnet.
- **Aufzeichnung nicht abrufbar:** Das Widget versucht es alle zehn Minuten noch einmal.
- **Schloss:** Nur bestätigte Werte zählen. Speichert die Aufzeichnung die Bestätigung nicht mit, ist das Schloss in der Vergangenheit „nicht bekannt“. Beim Adapter `history` heißt die Einstellung der Instanz „Speichere ACK vom Ereignis“ und ist ab Werk an.

## Durch den Tag gehen

- **Ziehen oder tippen:** auf den Bahnen. Der Kopf nennt die Uhrzeit, die Räume mit Licht, offene Fenster und die Haustür.
- **Tastatur:** Pfeiltasten gehen fünf Minuten weiter, mit der Umschalttaste eine Stunde; Pos1 und Ende springen an den Anfang und zu jetzt.
- **Abspielen:** spielt die letzten 24 Stunden ab. Hast du im System weniger Bewegung eingestellt, geht der Knopf stattdessen eine Stunde weiter.

Der Himmel hinter den Bahnen folgt dem Stand der Sonne. Ohne Standort in den Systemeinstellungen von ioBroker hat er den ganzen Tag dieselbe Farbe.

## Größenstufen

| Stufe   | Inhalt                                                                                                                                                                      |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Voll    | Kopf mit dem Moment, Abspielen und Bahnen, bei genug Breite mit den Namen daneben                                                                                           |
| Einfach | Bezeichnung und Uhrzeit über den Bahnen, ohne Namen und Abspielen. Passen nicht alle Bahnen hinein, bleibt die Haustür, und die übrigen stehen als „Nicht gezeigt“ darunter |
| Kachel  | unter etwa 280 × 210 px: in wie vielen Räumen jetzt Licht an ist; ein Tipp öffnet das ganze Widget                                                                          |

Was Kachel und Mini-Dialog gemeinsam haben, steht unter [Größe und Mini-Dialog](De-House-Setup.md#größe-und-mini-dialog).

## Rahmen und ausgeblendete Felder

Rahmen, Kopf- und Fußzeile und die ausgeblendeten Common-Felder sind bei allen Haus-Widgets gleich, siehe [Haus einrichten](De-House-Setup.md#rahmen-und-ausgeblendete-felder).

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-house`. Nenne die Set-ID wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#haus-widgets) beschrieben. Die Geräte fügst du danach im Fenster „Haus einrichten“ hinzu. Beispiel-Prompts:

- „Setz die Lichtspur aus dem Widget-Set `vis-2-widgets-collection-house` auf die View ‚Haus‘.“
- „Ich möchte sehen, wann gestern Abend wo Licht an war. Nimm das passende Widget aus dem Set `vis-2-widgets-collection-house`.“

## Bekannte Grenzen

- **Nur 24 Stunden:** Für längere Zeiträume gibt es das [ECharts Widget](De-Echarts-Widget.md).
- **Privatsphäre:** Wer das Widget sieht, sieht auch, wann jemand zu Hause war. Überlege, auf welchem Bildschirm es steht.
- **Nicht in der Vorschau** des Fensters „Haus einrichten“.

## Verwandte Seiten

- [Haus einrichten](De-House-Setup.md) — Geräte, Rechte, Schloss und was für alle Haus-Widgets gilt
- [Haus](De-House-Overview-Widget.md) — das Haus, wie es jetzt ist
- [Noch offen](De-House-Open-Items-Widget.md) — was jetzt offen ist und seit wann

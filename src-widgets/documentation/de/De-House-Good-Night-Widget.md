# Gute Nacht

<img src="../img/collection-house-good-night.png" alt="Gute Nacht" height="150">

## Beschreibung

Das Widget ist für den letzten Blick vor dem Schlafen. Über dem kleinen Haus steht ein Mond: Je weniger offen ist, desto voller wird er. Ein großes Wort sagt, wie weit du bist, und ein Tipp auf den Mond schaltet das Licht aus und schließt die Haustür ab.

Kein Ersatz für Rauchmelder oder Alarm, siehe [Was du wissen musst](De-House-Widgets.md#was-du-wissen-musst).

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Haus“, technischer Name des Sets `vis-2-widgets-collection-house`.
- **Geräte:** Sie stehen nicht im Widget, sondern in der einen Liste unter [Haus einrichten](De-House-Setup.md). Ohne sie sagt das Widget „Noch nicht eingerichtet“.
- **Startgröße:** 432 × 576 px.
- **Überblick:** Alle Haus-Widgets, was du vorher wissen musst und ein Schnellstart stehen auf [Haus-Widgets](De-House-Widgets.md).

## Der Mond

Der Mond zeigt, wie viel noch offen ist, **nicht die Mondphase**. Voll ist er nur, wenn jedes Gerät etwas Lesbares gemeldet hat und alles zu, aus und abgeschlossen ist. Was nicht lesbar ist, hält ihn ebenso zurück wie ein offenes Fenster. Bei Rauch und ohne Verbindung bleibt er dunkel. Für den echten Mond gibt es [Sonne & Mond](De-DateTime-Sun-Moon-Widget.md).

Das Haus steht hier immer in der Nacht, auch am Mittag. Ohne Standort in den Systemeinstellungen von ioBroker zeigt der Garten keine Jahreszeit.

## Anzeige

| Wort              | Bedeutung                                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Schlaf gut**    | Alles ist zu, aus und abgeschlossen, und jedes Gerät hat es gemeldet. Lampen mit „Bleibt an“ nennt die Zeile darunter         |
| **Gleich dunkel** | Es brennt noch Licht, das ein Tipp ausschaltet                                                                                |
| **Fast fertig**   | Das Licht ist aus, aber ein Fenster ist offen oder die Haustür nicht abgeschlossen                                            |
| **Nicht sicher**  | Ein Gerät ist nicht lesbar oder hat nichts bestätigt, oder die Verbindung fehlt. Das geht vor, auch wenn noch etwas offen ist |

Meldet ein Rauchmelder Rauch, stehen statt des Worts der Raum und die Notrufnummer da.

Wasser im Garten zählt mit: Antwortet ein Ventil nicht, steht **Nicht sicher** da. Läuft das Wasser zu lange, steht nie **Schlaf gut** da. Dazu steht jeweils der Name des Beets.

Ob das Bild in 3D oder gezeichnet ist, hängt vom Gerät und vom Schalter ab, siehe [Bilder in 3D](De-House-Setup.md#bilder-in-3d).

## Bedienen

Ein Tipp auf den Mond oder auf den Knopf schaltet die Lampen nacheinander aus und schließt dann die Haustür ab. Danach bietet der Knopf **Rückgängig** an: Es bringt die Lampen zurück und schließt nie auf. Fenster kann das Widget nicht schließen, es nennt ihre Räume. Auch das Wasser eines Beets stoppt es nicht. Einzelne Räume kannst du hier nicht antippen.

## Größenstufen

| Stufe   | Inhalt                                                                             |
| ------- | ---------------------------------------------------------------------------------- |
| Voll    | Kopf, Haus unter dem Mond, Wort mit Zeile und Knopf                                |
| Einfach | das Wort neben dem Mond, ohne Haus und Knopf; der Mond bleibt bedienbar            |
| Kachel  | unter etwa 290 × 205 px: ein Wert und eine Zeile; ein Tipp öffnet das ganze Widget |

Was Kachel und Mini-Dialog gemeinsam haben, steht unter [Größe und Mini-Dialog](De-House-Setup.md#größe-und-mini-dialog).

## Rahmen und ausgeblendete Felder

Rahmen, Kopf- und Fußzeile und die ausgeblendeten Common-Felder sind bei allen Haus-Widgets gleich, siehe [Haus einrichten](De-House-Setup.md#rahmen-und-ausgeblendete-felder).

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-house`. Nenne die Set-ID wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#haus-widgets) beschrieben. Die Geräte fügst du danach im Fenster „Haus einrichten“ hinzu. Beispiel-Prompts:

- „Setz Gute Nacht aus dem Widget-Set `vis-2-widgets-collection-house` auf die View ‚Schlafzimmer‘.“
- „Leg aus dem Widget-Set `vis-2-widgets-collection-house` ein Widget an, mit dem ich abends alles ausschalte, in der einfachen Ansicht.“

## Bekannte Grenzen

- **Kein Wecker und keine Zeitschaltung:** Das Widget schaltet nur, wenn du tippst.
- **Lampen mit „Bleibt an“** bleiben an und halten den Mond nicht zurück.

## Verwandte Seiten

- [Haus einrichten](De-House-Setup.md) — Geräte, Rechte, Schloss und was für alle Haus-Widgets gilt
- [Haustür](De-House-Front-Door-Widget.md) — dasselbe beim Gehen
- [Haus](De-House-Overview-Widget.md) — das Haus bei Tag und Nacht, mit Wetter

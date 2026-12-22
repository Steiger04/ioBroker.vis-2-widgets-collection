# Haustür

<img src="../img/collection-house-front-door.png" alt="Haustür" height="150">

## Beschreibung

Das Widget ist für den Moment, in dem du gehst. Es zeigt die Haustür mit ihrem Schloss und sagt in einem Wort, ob du gehen kannst: **Geh ruhig** oder **Moment noch**. Darunter steht, in welchen Räumen ein Fenster offen ist oder Licht brennt. Ein Knopf führt Schritt für Schritt hinaus: erst das Licht, dann das Schloss.

Kein Ersatz für Rauchmelder oder Alarm, siehe [Was du wissen musst](De-House-Widgets.md#was-du-wissen-musst).

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Haus“, technischer Name des Sets `vis-2-widgets-collection-house`.
- **Geräte:** Sie stehen nicht im Widget, sondern in der einen Liste unter [Haus einrichten](De-House-Setup.md). Ohne sie sagt das Widget „Noch nicht eingerichtet“.
- **Startgröße:** 456 × 592 px.
- **Überblick:** Alle Haus-Widgets, was du vorher wissen musst und ein Schnellstart stehen auf [Haus-Widgets](De-House-Widgets.md).

## Anzeige

| Wort            | Bedeutung                                                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Geh ruhig**   | Jedes Gerät der Liste hat gemeldet, und alles ist zu, aus und abgeschlossen. Lampen mit „Bleibt an“ nennt die Zeile darunter           |
| **Moment noch** | Etwas ist offen, an oder nicht abgeschlossen, oder ein Gerät ist nicht lesbar oder hat nichts bestätigt. Die Zeilen darunter nennen es |
| **Raus hier**   | Ein Rauchmelder meldet Rauch. Darunter stehen der Raum und „Ruf draußen die 112.“ mit deiner Notrufnummer                              |

Ohne Schloss in der Geräteliste spricht das Widget nur von Fenstern und Licht. Es sagt dann nichts darüber, ob die Tür abgeschlossen ist.

Läuft im Garten Wasser zu lange oder antwortet ein Ventil nicht, steht **Moment noch** da, mit dem Namen des Beets. Stoppen kannst du es im Widget [Garten](De-House-Garden-Widget.md) oder in [Noch offen](De-House-Open-Items-Widget.md).

Ob das Bild der Tür in 3D oder gezeichnet ist, hängt vom Gerät und vom Schalter ab, siehe [Bilder in 3D](De-House-Setup.md#bilder-in-3d).

## Bedienen

Ein Knopf zeigt immer den nächsten Schritt:

1. **Lichter ausschalten**, solange welche brennen. **Rückgängig** bringt sie zurück.
2. **Abschließen**, sobald das Licht aus ist.
3. **Aufschließen** nur, wenn es unter „Haus einrichten“ erlaubt ist, und immer erst nach der Rückfrage „Haustür aufschließen?“.

Wechselt der Knopf, nimmt er eine halbe Sekunde lang keinen Tipp an. Ein doppelter Tipp auf „Lichter ausschalten“ schließt also nicht auch noch ab. Steht unter dem Wort „Noch nicht bedienbar“ mit dem Namen des Schlosses, fehlt der Knopf zum Abschließen: Prüf das Schloss an der Tür und bestätige es unter [Haus einrichten](De-House-Setup.md#schloss).

Bei Rauch schaltet der Knopf nichts aus und schließt nicht ab: Der Weg nach draußen bleibt hell und offen.

## Größenstufen

| Stufe   | Inhalt                                                                             |
| ------- | ---------------------------------------------------------------------------------- |
| Voll    | Kopf, Bild der Tür, Wort mit Zeilen und Knopf                                      |
| Einfach | Wort und eine Zeile neben dem Bild; ein Tipp öffnet das ganze Widget               |
| Kachel  | unter etwa 290 × 205 px: ein Wert und eine Zeile; ein Tipp öffnet das ganze Widget |

Was Kachel und Mini-Dialog gemeinsam haben, steht unter [Größe und Mini-Dialog](De-House-Setup.md#größe-und-mini-dialog).

## Rahmen und ausgeblendete Felder

Rahmen, Kopf- und Fußzeile und die ausgeblendeten Common-Felder sind bei allen Haus-Widgets gleich, siehe [Haus einrichten](De-House-Setup.md#rahmen-und-ausgeblendete-felder).

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-house`. Nenne die Set-ID wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#haus-widgets) beschrieben. Die Geräte fügst du danach im Fenster „Haus einrichten“ hinzu. Beispiel-Prompts:

- „Setz die Haustür aus dem Widget-Set `vis-2-widgets-collection-house` auf die View ‚Flur‘.“
- „Ich möchte im Flur sehen, ob ich gehen kann. Nimm dafür das passende Widget aus dem Set `vis-2-widgets-collection-house`.“

## Bekannte Grenzen

- **Aufschließen ist kein Zugriffsschutz:** Wer das Tablet erreicht, kann mit der Erlaubnis aufschließen, siehe [Was du wissen musst](De-House-Widgets.md#was-du-wissen-musst).
- **Vertauschte Werte am Schloss** erkennt das Widget nicht. Deshalb bedient es ein Schloss erst, wenn dessen Datenpunkt die Bedeutung seiner Werte nennt oder du sie an der Tür geprüft hast, siehe [Schloss](De-House-Setup.md#schloss).
- **Fenster** kann das Widget nur nennen, nicht schließen.

## Verwandte Seiten

- [Haus einrichten](De-House-Setup.md) — Geräte, Rechte, Schloss und was für alle Haus-Widgets gilt
- [Gute Nacht](De-House-Good-Night-Widget.md) — dasselbe vor dem Schlafen
- [Noch offen](De-House-Open-Items-Widget.md) — die ganze Liste mit Uhrzeiten

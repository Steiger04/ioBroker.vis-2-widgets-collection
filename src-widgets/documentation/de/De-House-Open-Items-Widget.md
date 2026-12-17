# Noch offen

<img src="../img/collection-house-open-items.png" alt="Noch offen" height="150">

## Beschreibung

Das Widget listet auf, was im Haus offen, an oder nicht abgeschlossen ist, und seit wann. Jede Lampe hat einen Knopf **Aus**, die Haustür einen Knopf **Abschließen**. Wasser im Garten, das zu lange oder vielleicht noch läuft, hat einen Knopf **Stoppen**. Ist nichts mehr offen, steht dort „Ruhe“.

Kein Ersatz für Rauchmelder oder Alarm, siehe [Was du wissen musst](De-House-Widgets.md#was-du-wissen-musst).

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Haus“, technischer Name des Sets `vis-2-widgets-collection-house`.
- **Geräte:** Sie stehen nicht im Widget, sondern in der einen Liste unter [Haus einrichten](De-House-Setup.md). Ohne sie sagt das Widget „Noch nicht eingerichtet“.
- **Startgröße:** 512 × 504 px.
- **Überblick:** Alle Haus-Widgets, was du vorher wissen musst und ein Schnellstart stehen auf [Haus-Widgets](De-House-Widgets.md).

## Anzeige

Die Reihenfolge ist fest:

1. Rauch, mit Raum und Notrufnummer
2. Wasser im Garten, das zu lange läuft oder dessen Ventil nicht antwortet oder nicht lesbar ist
3. offene und gekippte Fenster
4. die Haustür, wenn sie nicht abgeschlossen ist
5. Lampen, die an sind
6. andere Geräte, die nichts Lesbares melden
7. Lampen, die nur auf einen Befehl hin als aus gelten: „Nicht bestätigt“

- **Seit wann:** die Zeit der letzten Änderung am Datenpunkt. Bei einem Dimmer zählt auch das Verstellen der Helligkeit, die Lampe kann also länger an sein.
- **Ruhe** steht nur da, wenn jedes Gerät etwas Lesbares gemeldet hat. Ist die Liste aus einem anderen Grund leer, sagt das Widget, aus welchem.
- **Erledigt:** Eine Zeile bleibt noch vier Sekunden stehen, damit unter deinem Finger nichts verrutscht.

## Bedienen

**Aus** schaltet eine Lampe aus, **Abschließen** schließt ab, **Stoppen** stoppt das Wasser eines Beets. Einschalten und Aufschließen kann das Widget nicht, gießen auch nicht. Ändern sich die Zeilen, nimmt die Liste eine halbe Sekunde lang keinen Tipp an. Reagiert ein Gerät nicht, steht „Nicht reagiert“ in seiner Zeile.

## Größenstufen

| Stufe   | Inhalt                                                                                               |
| ------- | ---------------------------------------------------------------------------------------------------- |
| Voll    | Kopf und die ganze Liste, die bei Bedarf scrollt                                                     |
| Einfach | die ersten Zeilen und ein Knopf mit der Zahl der weiteren, der die ganze Liste im Mini-Dialog öffnet |
| Kachel  | unter etwa 310 × 230 px: ein Wert und eine Zeile; ein Tipp öffnet das ganze Widget                   |

Was Kachel und Mini-Dialog gemeinsam haben, steht unter [Größe und Mini-Dialog](De-House-Setup.md#größe-und-mini-dialog).

## Rahmen und ausgeblendete Felder

Rahmen, Kopf- und Fußzeile und die ausgeblendeten Common-Felder sind bei allen Haus-Widgets gleich, siehe [Haus einrichten](De-House-Setup.md#rahmen-und-ausgeblendete-felder).

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-house`. Nenne die Set-ID wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#haus-widgets) beschrieben. Die Geräte fügst du danach im Fenster „Haus einrichten“ hinzu. Beispiel-Prompts:

- „Setz die Liste ‚Noch offen‘ aus dem Widget-Set `vis-2-widgets-collection-house` auf die View ‚Start‘.“
- „Zeig mir auf der View ‚Flur‘, welche Fenster offen sind und seit wann, mit einem Widget aus dem Set `vis-2-widgets-collection-house`.“

## Bekannte Grenzen

- **Nur die Geräteliste:** Das Widget kennt nichts, was nicht unter „Haus einrichten“ steht.
- **Lampen mit „Bleibt an“** stehen nicht in der Liste, auch wenn sie brennen.
- **Aus dem Garten nur Wasser:** Wasser, das läuft, wie es soll, steht nicht in der Liste. Trockene Beete, eine leere Regentonne und ein festgefahrener Mäher stehen nur im Widget [Garten](De-House-Garden-Widget.md).

## Verwandte Seiten

- [Haus einrichten](De-House-Setup.md) — Geräte, Rechte, Schloss und was für alle Haus-Widgets gilt
- [Haus](De-House-Overview-Widget.md) — dieselbe Auskunft als Zeichnung
- [Garten](De-House-Garden-Widget.md) — Beete, Wasser, Mäher und Regentonne
- [Servicemeldungen](De-Heating-Service-Messages-Widget.md) — Störungen und leere Batterien der Geräte

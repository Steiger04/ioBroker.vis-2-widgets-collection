# Haus

<img src="../img/collection-house-overview.png" alt="Haus" height="150">

## Beschreibung

Das Widget zeigt dein Haus als Bild: Wo Licht brennt, leuchtet das Fenster, ein offenes Fenster steht offen, und die Haustür trägt ihr Schloss. Darüber steht der Himmel der Stunde, dazu Jahreszeit und Wetter. Zähler sagen, wie viele Fenster offen und wie viele Lampen an sind und ob abgeschlossen ist. Mit einem Tipp schaltest du einen Raum, schließt ab oder schaltest alles aus.

Kein Ersatz für Rauchmelder oder Alarm, siehe [Was du wissen musst](De-House-Widgets.md#was-du-wissen-musst).

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Haus“, technischer Name des Sets `vis-2-widgets-collection-house`.
- **Geräte:** Sie stehen nicht im Widget, sondern in der einen Liste unter [Haus einrichten](De-House-Setup.md). Ohne sie sagt das Widget „Noch nicht eingerichtet“.
- **Startgröße:** 656 × 576 px.
- **Überblick:** Alle Haus-Widgets, was du vorher wissen musst und ein Schnellstart stehen auf [Haus-Widgets](De-House-Widgets.md).

## Anzeige

- **Kopf:** die Bezeichnung und eine Zeile mit dem, was offen ist. „Alles zu, alles aus“ steht dort nur, wenn jedes Gerät etwas Lesbares gemeldet hat. Brennt eine Lampe mit „Bleibt an“, steht dort „Alles zu, 1 Licht bleibt an“.
- **Bild:** Haus, Bungalow oder Wohnung, wie unter [Haus einrichten](De-House-Setup.md#gebäude) gewählt. Ein Raum, von dem nichts Lesbares kommt, ist als unbekannt gezeigt und nie als dunkel. Ob das Bild in 3D oder gezeichnet ist, hängt vom Gerät und vom Schalter ab, siehe [Bilder in 3D](De-House-Setup.md#bilder-in-3d).
- **Draußen:** Terrasse, Balkon und Garten stehen nur im Bild, wenn ein Raum deiner Liste diesen Platz hat, siehe [Plätze draußen](De-House-Setup.md#plätze-draußen). Im Garten am Haus siehst du laufendes Wasser und einen Mäher; seine Fahrt zeigt nicht, wo er wirklich ist.
- **Wasser:** Läuft es zu lange oder antwortet ein Ventil nicht, steht das im Kopf. „Alles zu, alles aus“ steht dann nicht da.
- **Zähler:** Fenster, Türen und Licht. Ein Tipp auf einen Zähler hebt die Räume hervor, um die es geht; ein zweiter Tipp nimmt es zurück.
- **Rauch:** Meldet ein Rauchmelder Rauch, steht das vor allem anderen, mit dem Raum und der Notrufnummer.
- **Himmel:** Er folgt der Uhrzeit und dem Standort in ioBroker. Regen, Schnee und Wolken brauchen einen Datenpunkt, siehe [Jahreszeit und Wetter](De-House-Setup.md#jahreszeit-und-wetter).

## Bedienen

- **Raum:** Ein Tipp schaltet sein Licht, siehe [Bedienen](De-House-Setup.md#bedienen). Ist das Bild so klein, dass die Namen fehlen, nimmt der schmale Raum neben der Haustür keinen Tipp an, damit keiner das Schloss trifft.
- **Haustür:** Ein Tipp schließt ab. Ist sie abgeschlossen und das Aufschließen erlaubt, fragt das Widget „Haustür aufschließen?“.
- **Alles aus:** schaltet die Lampen nacheinander aus und schließt ab. Danach bietet der Knopf **Rückgängig** an; es bringt die Lampen zurück, nicht die Tür. Wasser und Mäher bedienst du im Widget [Garten](De-House-Garden-Widget.md).

## Größenstufen

| Stufe   | Inhalt                                                                             |
| ------- | ---------------------------------------------------------------------------------- |
| Voll    | Kopf, Bild, Zähler und „Alles aus“                                                 |
| Einfach | Bezeichnung und Zustand über dem Bild, ohne Zähler und „Alles aus“                 |
| Kachel  | unter etwa 290 × 330 px: ein Wert und eine Zeile; ein Tipp öffnet das ganze Widget |

Was Kachel und Mini-Dialog gemeinsam haben, steht unter [Größe und Mini-Dialog](De-House-Setup.md#größe-und-mini-dialog).

## Rahmen und ausgeblendete Felder

Rahmen, Kopf- und Fußzeile und die ausgeblendeten Common-Felder sind bei allen Haus-Widgets gleich, siehe [Haus einrichten](De-House-Setup.md#rahmen-und-ausgeblendete-felder).

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-house`. Nenne die Set-ID wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#haus-widgets) beschrieben. Die Geräte fügst du danach im Fenster „Haus einrichten“ hinzu. Beispiel-Prompts:

- „Setz das Haus aus dem Widget-Set `vis-2-widgets-collection-house` auf die View ‚Start‘.“
- „Leg aus dem Widget-Set `vis-2-widgets-collection-house` ein Haus mit der Bezeichnung ‚Zuhause‘ an, in der einfachen Ansicht.“

## Bekannte Grenzen

- **Der Himmel ist kein Wetterbericht:** Ohne Wetter-Datenpunkt ist es immer klar.
- **Schmale Widgets** kürzen die Zähler auf ein Wort. Bei einer einzigen Haustür steht dort „verriegelt“ oder „entriegelt“.
- **Räume ohne Platz** stehen nicht im Bild, zählen aber mit.
- **Kleine Bilder** zeigen nur das Haus, ohne Terrasse und Garten.

## Verwandte Seiten

- [Haus einrichten](De-House-Setup.md) — Geräte, Rechte, Schloss und was für alle Haus-Widgets gilt
- [Raum](De-House-Room-Widget.md) — ein einzelner Raum mit Temperatur und Schalter
- [Noch offen](De-House-Open-Items-Widget.md) — dieselbe Auskunft als Liste
- [Garten](De-House-Garden-Widget.md) — Beete, Wasser, Mäher und Regentonne

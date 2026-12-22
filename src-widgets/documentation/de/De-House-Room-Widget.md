# Raum

<img src="../img/collection-house-room.png" alt="Raum" height="150">

## Beschreibung

Das Widget zeigt einen Raum als sein Fenster von außen: hell, wenn Licht brennt, offen, wenn das Fenster offen steht, unter dem Wetter und der Tageszeit von draußen. Darunter stehen die Temperatur und ein Schalter für alle Lampen des Raums.

Kein Ersatz für Rauchmelder oder Alarm, siehe [Was du wissen musst](De-House-Widgets.md#was-du-wissen-musst).

## Voraussetzungen und Palette

- **vis-2 2.20.5 oder neuer.**
- **Palette:** Gruppe „Widget-Sammlung · Haus“, technischer Name des Sets `vis-2-widgets-collection-house`.
- **Geräte:** Sie stehen nicht im Widget, sondern in der einen Liste unter [Haus einrichten](De-House-Setup.md). Ohne sie sagt das Widget „Noch nicht eingerichtet“.
- **Startgröße:** 360 × 384 px.
- **Überblick:** Alle Haus-Widgets, was du vorher wissen musst und ein Schnellstart stehen auf [Haus-Widgets](De-House-Widgets.md).

## Den Raum wählen

Im Feld **Raum** `raum` wählst du einen Raum der Geräteliste. Gespeichert wird seine Kennung, nicht sein Name: Benennst du den Raum unter „Haus einrichten“ um, zeigt das Widget ihn weiter, mit neuem Namen. Entfernst du ihn dort, steht im Widget „Raum nicht mehr vorhanden“.

Bleibt die Bezeichnung leer, trägt das Widget den Namen des Raums. Für mehrere Räume legst du je ein Widget an.

## Anzeige

- **Fenster:** „Fenster zu“ und „Licht aus“ sagt das Widget nur, wenn alle Geräte dieser Art im Raum das gemeldet haben. Was nicht lesbar ist, nennt es zuerst.
- **Draußen:** Steht der Raum unter „Haus einrichten“ auf der Terrasse, dem Balkon oder im Garten, zeigt das Widget diesen Platz statt eines Fensters, siehe [Plätze draußen](De-House-Setup.md#plätze-draußen). Im Garten siehst du laufendes Wasser und einen Mäher; seine Fahrt zeigt nicht, wo er wirklich ist.
- **Bild:** Es ist in 3D oder gezeichnet, je nach Gerät und Schalter, siehe [Bilder in 3D](De-House-Setup.md#bilder-in-3d).
- **Temperatur:** Hat der Raum mehrere Temperaturen, zeigt das Widget den Mittelwert derer, die lesbar sind.
- **Rauch:** steht vor allem anderen, auch wenn er aus einem anderen Raum gemeldet wird.

## Bedienen

Der Schalter schaltet alle Lampen des Raums: Brennt eine, gehen alle aus, sonst gehen alle an. Lampen mit „Bleibt an“ erhellen das Fenster, werden aber nicht geschaltet: Brennen nur sie, steht ihr Name da, etwa „Aquarium an“, bei mehreren ihre Zahl, und der Schalter steht auf aus. Hat der Raum nur solche Lampen, gibt es keinen Schalter. Lässt sich keine Lampe schalten, zeigt der Schalter nur den Zustand und ist gesperrt. Wer nicht reagiert hat, steht unter dem Fenster.

## Größenstufen

| Stufe   | Inhalt                                                                    |
| ------- | ------------------------------------------------------------------------- |
| Voll    | Kopf, Fenster, Temperatur und Schalter                                    |
| Einfach | das Fenster neben Name, Temperatur und Schalter                           |
| Kachel  | unter etwa 300 × 180 px: die Temperatur; ein Tipp öffnet das ganze Widget |

Was Kachel und Mini-Dialog gemeinsam haben, steht unter [Größe und Mini-Dialog](De-House-Setup.md#größe-und-mini-dialog).

## Rahmen und ausgeblendete Felder

Rahmen, Kopf- und Fußzeile und die ausgeblendeten Common-Felder sind bei allen Haus-Widgets gleich, siehe [Haus einrichten](De-House-Setup.md#rahmen-und-ausgeblendete-felder).

## KI-Assistent

Der KI-Assistent von vis-2 findet das Widget im Set `vis-2-widgets-collection-house`. Nenne die Set-ID wörtlich, wie auf der Seite [KI-Assistent](De-AI-Assistant.md#haus-widgets) beschrieben. Den Raum kann er nicht wählen, weil er die Kennungen der Liste nicht kennt: Das machst du danach im Feld „Raum“. Beispiel-Prompts:

- „Setz einen Raum aus dem Widget-Set `vis-2-widgets-collection-house` auf die View ‚Küche‘.“
- „Leg drei Räume aus dem Widget-Set `vis-2-widgets-collection-house` nebeneinander an; welche, wähle ich selbst.“

## Bekannte Grenzen

- **Keine Heizung:** Das Widget zeigt die Temperatur, stellt aber nichts. Dafür gibt es den [Raumthermostat](De-Heating-Thermostat-Widget.md).
- **Keine einzelnen Lampen:** Es gibt einen Schalter für den ganzen Raum.
- **Weder Wasser noch Mäher:** Das Widget zeigt sie, bedient sie aber nicht. Dafür gibt es den [Garten](De-House-Garden-Widget.md).

## Verwandte Seiten

- [Haus einrichten](De-House-Setup.md) — Geräte, Rechte, Schloss und was für alle Haus-Widgets gilt
- [Haus](De-House-Overview-Widget.md) — alle Räume in einem Bild
- [Garten](De-House-Garden-Widget.md) — Beete gießen und den Mäher losschicken
- [Raumthermostat](De-Heating-Thermostat-Widget.md) — die Heizung eines Raums

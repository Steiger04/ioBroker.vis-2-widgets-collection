# Zeit-&-Datum-Widgets

## Beschreibung

Acht Widgets rund um Uhrzeit, Termine und Himmel: von der großen Uhr über den Kalender bis zum Mond, dazu Wecker und Zeitraum zum Stellen. Diese Seite sagt, welches Widget wofür da ist, was es braucht und wie du startest. Alle Einzelheiten stehen auf den Seiten der Widgets.

## Die acht Widgets

| Widget                                               | Wofür                                                                                    | Braucht                                                                |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [Uhr und Tagesblick](De-DateTime-Day-View-Widget.md) | Uhrzeit, Datum und Sonne, auf Wunsch mit Terminen und Feiertag                           | Nichts; für Termine eine Terminliste                                   |
| [Tagesring](De-DateTime-Day-Ring-Widget.md)          | Der Tag als 24-Stunden-Ring mit Tag, Nacht und Terminen oder als analoges Zifferblatt    | Nichts; für Termine eine Terminliste                                   |
| [Zeitpunkte](De-DateTime-Points-Widget.md)           | Wie lange etwas noch dauert oder her ist: Abfuhr, Restzeit eines Geräts, offenes Fenster | Je Eintrag einen Datenpunkt                                            |
| [Weltzeit](De-DateTime-World-Clock-Widget.md)        | Die Uhrzeit an mehreren Orten der Welt, mit Zeitunterschied und Tag und Nacht            | Nichts                                                                 |
| [Wecker](De-DateTime-Alarm-Widget.md)                | Eine Weckzeit mit Wochentagen stellen und ein- oder ausschalten                          | Datenpunkt der Weckzeit und ein Skript oder einen Adapter, der auslöst |
| [Zeitraum](De-DateTime-Period-Widget.md)             | Einen Zeitraum von–bis stellen und sehen, ob er gerade läuft                             | Datenpunkte für Von und Bis                                            |
| [Kalender](De-DateTime-Calendar-Widget.md)           | Ein Monat mit Terminen und Feiertagen; ein Tipp zeigt einen Tag                          | Nichts; für Termine eine Terminliste                                   |
| [Sonne & Mond](De-DateTime-Sun-Moon-Widget.md)       | Der Mond mit seiner Phase, sein Zyklus oder die Sonne über deinem Haus                   | Den Standort aus ioBroker                                              |

Alle acht stehen in der Palettengruppe „Widget-Sammlung · Zeit & Datum“ (Set `vis-2-widgets-collection-datetime`) und brauchen **vis-2 2.20.5 oder neuer**.

## Welcher Adapter passt?

Die Widgets kennen keine Adapter. Sie lesen **Formen**, also wie ein Wert im Datenpunkt steht. Welcher Adapter sofort geht, welcher eine Einstellung braucht und welcher nicht geht, steht unter [Adapter und Formate](De-DateTime-Adapters.md).

- **Termine:** eine Terminliste aus ical oder aus einem [eigenen Skript](De-DateTime-Day-View-Widget.md#termine-aus-einem-skript).
- **Feiertage:** der Adapter feiertage oder public-holidays oder ein Feiertagskalender in ical.
- **Kein Adapter nötig:** Weltzeit und Sonne & Mond rechnen selbst.

## Schnellstart

1. Ziehe aus der Palettengruppe „Widget-Sammlung · Zeit & Datum“ die **Uhr mit dem Tagesblick** in die View. Sie zeigt sofort Uhrzeit, Datum und Sonne.
2. Trage in den Systemeinstellungen von ioBroker deinen Standort ein, falls er fehlt. Daraus rechnen die Widgets Sonne und Mond.
3. Wähle für Termine im Attributpanel die **Terminliste**, bei ical den Datenpunkt `data.table`.
4. Für Abfuhr, Restzeiten und Ähnliches ziehe die **Zeitpunkte** in die View und wähle je Eintrag einen Datenpunkt. Das Widget stellt nach dem Objekt ein, wie es ihn liest.
5. Für Wecker und Zeitraum lege eigene Datenpunkte an, z. B. unter `0_userdata.0`, und binde sie. Was dann geschehen soll, macht ein Skript, siehe [Auslösen mit einem Skript](De-DateTime-Alarm-Widget.md#auslösen-mit-einem-skript) und [Für Skripte](De-DateTime-Period-Widget.md#für-skripte).

Der [KI-Assistent](De-AI-Assistant.md#zeit-und-datum-widgets) legt die Widgets auch für dich an.

## Was die Widgets schreiben

- **Tagesblick, Tagesring, Zeitpunkte, Weltzeit, Sonne & Mond:** lesen nur.
- **Kalender:** nur das Datum, das du bindest, und nur beim Tipp auf einen Tag.
- **Wecker und Zeitraum:** nur die Datenpunkte, die du bindest, und nur, wenn jemand das Widget bedient. Binde nie Datenpunkte eines Geräts, die etwas anderes bedeuten.

## Gemeinsame Regeln

- **Uhrzeit:** Sie kommt vom Gerät, auf dem die View läuft, auf Wunsch vom Server, siehe [Uhrzeit des Servers](De-DateTime-Day-View-Widget.md#uhrzeit-des-servers) und [Zeitzone](De-DateTime-Day-View-Widget.md#zeitzone).
- **Größenstufen:** Jedes Widget ordnet seinen Inhalt nach seiner Fläche an. Ganz klein zeigt es eine Kachel, die per Tipp den [Mini-Dialog](De-DateTime-Day-View-Widget.md#mini-dialog) öffnet.
- **Farben:** Die Widgets haben keine eigenen Farbfelder; jede Färbung kommt aus dem Theme, siehe [Farben](De-DateTime-Day-View-Widget.md#farben) beim Tagesblick und das [Theme-Studio](De-Theme-Studio.md).
- **Rahmen:** Die Widgets nutzen den [Widget-Rahmen](De-Home.md#widget-rahmen) der Collection; welche Common-Felder sie ausblenden, steht auf jeder Seite.

## Verwandte Seiten

- [Home](De-Home.md) — Common-Einstellungen und Widget-Rahmen
- [Adapter und Formate](De-DateTime-Adapters.md) — welcher Adapter zu welchem Widget passt
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md#zeit-und-datum-widgets) — Set-ID und Beispiel-Prompts für die Zeit-&-Datum-Widgets

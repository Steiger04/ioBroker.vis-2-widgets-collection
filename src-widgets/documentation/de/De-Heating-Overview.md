# Heizungs-Widgets

## Beschreibung

Sieben Widgets für die Heizung eines Hauses, vom einzelnen Raum über alle Räume bis zum Verteiler der Fußbodenheizung, dazu Wartung, Boost, Urlaub und Verlauf. Diese Seite sagt, welches Widget wofür da ist, mit welcher Gerätetechnik die Widgets zusammenarbeiten und wie du startest. Alle Einzelheiten stehen auf den Seiten der Widgets.

## Die sieben Widgets

| Widget                                                    | Wofür                                                                          | Gebunden über                                           |
| --------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------- |
| [Raumthermostat](De-Heating-Thermostat-Widget.md)         | Heizung einer Heizzone sehen und stellen: Sollwert am Ring, Betriebsart, Boost | Sollwert                                                |
| [Raumübersicht](De-Heating-Room-Overview-Widget.md)       | Alle Heizzonen als Karten; ein Tipp öffnet den Raumthermostat der Heizzone     | Liste der Heizzonen, je Heizzone ein Sollwert           |
| [Fußbodenheizung](De-Heating-Floor-Widget.md)             | Verteiler mit seinen Heizkreisen und den Heizzonen, die sie heizen             | Liste der Heizzonen und Kreisliste der Ventile          |
| [Boost und Urlaub](De-Heating-Boost-Holiday-Widget.md)    | Boost starten und Urlaub planen für eine Heizzone                              | Sollwert                                                |
| [Verlauf](De-Heating-History-Widget.md)                   | Ist, Soll und Ventil einer Heizzone heute und über 7 Tage                      | Ist-Temperatur, aufgezeichnet von einem History-Adapter |
| [Gerätestatus](De-Heating-Device-Status-Widget.md)        | Ein Gerät mit Meldungen und Zustand: Funk, Batterie, Konfiguration, Ventile    | Erreichbarkeit                                          |
| [Servicemeldungen](De-Heating-Service-Messages-Widget.md) | Aktive Meldungen vieler Geräte in einer Liste, Störungen zuerst                | Liste der Geräte, je Gerät die Erreichbarkeit           |

Alle sieben stehen in der Palettengruppe „Widget-Sammlung · Heizung“ (Set `vis-2-widgets-collection-heating`) und brauchen **vis-2 2.20.5 oder neuer**.

## Für welche Geräte?

Die Heizungs-Widgets kennen keine Gerätetechnik. Sie arbeiten mit **Bedeutungen** wie Sollwert, Ist-Temperatur, Betriebsart oder Ventilöffnung, die du an Datenpunkte bindest, und übersetzen die Werte des Geräts über eine **Wertezuordnung** in neutrale Werte. Jede Technik, deren Datenpunkte in ioBroker stehen, lässt sich so binden. Wie viel dir das Widget dabei abnimmt, hängt von der Technik ab:

| Technik                                      | Was das Widget beim Pick selbst erkennt                                                                                                                                 | Was du selbst tust                                          |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Homematic IP an einer CCU (Adapter `hm-rpc`) | Die Bedeutungen, die das Gerät als Datenpunkt führt, samt Wertezuordnung, dazu Ventilzustand und Wartungsdaten; Servicemeldungen der Zentrale über den Homematic-Zusatz | Ventile binden, mehrdeutige Datenpunkte von Hand wählen     |
| Andere Technik mit ioBroker-Standardrollen   | Was eine Standardrolle trägt, z. B. `level.temperature` als Sollwert oder `level.mode.thermostat` als Betriebsart, samt Wertezuordnung                                  | Übrige Bedeutungen von Hand binden, Zuordnungen ergänzen    |
| Technik ohne Standardrollen                  | Nichts                                                                                                                                                                  | Jede Bedeutung von Hand binden und ihre Zuordnung eintragen |

Erkannt wird über zwei Wege, den Rollen-Weg und die Hinweistabelle, siehe [Rollen-Weg und Hinweistabelle](De-Heating-Thermostat-Widget.md#rollen-weg-und-hinweistabelle). Was beide nicht erkennen, bleibt leer; das Widget rät nichts. Nach dem Binden arbeitet es mit jeder Technik gleich.

### Homematic IP

Die Hinweistabelle enthält derzeit nur Homematic IP. Sie erkennt einen Datenpunkt an seinem Namen und am Typ seines Kanals, nie am Adapter.

- **Wandthermostat HmIP-WTH-2:** an Gerätedaten einer realen Anlage geprüft. Sollwert ist `SET_POINT_TEMPERATURE` im Klimakanal (`HEATING_CLIMATECONTROL_TRANSCEIVER`).
- **Fußbodenaktor HmIP-FALMOT-C12:** an Gerätedaten einer realen Anlage geprüft. Jeder Heizkreis ist ein Kanal (`CLIMATECONTROL_FLOOR_TRANSCEIVER`) mit Ventilöffnung `LEVEL` und Ventilzustand `VALVE_STATE`.
- **Heizkörperthermostat HmIP-eTRV:** Die Hinweistabelle geht davon aus, dass er seinen Klimakanal unter demselben Kanaltyp führt wie der Wandthermostat; an Gerätedaten geprüft ist das nicht. Ob er `VALVE_STATE` meldet, ist eine [Annahme](De-Heating-Thermostat-Widget.md#annahmen).
- **Heizkörper:** Eine Heizzone folgt einem Sollwert, dem des Wandthermostats oder eines Heizkörperthermostats. Die Ventilöffnung (`LEVEL`) jedes Heizkörperthermostats der Heizzone bindest du in der Ventilliste.
- **Fußbodenheizung:** Die Heizzone folgt dem Sollwert des Wandthermostats, der die Kreise regelt; die Kreise sind die Kanäle des Fußbodenaktors. Der Mehrfach-Pick der [Kreisliste](De-Heating-Floor-Widget.md#kreisliste) legt die Kreise des Aktors in Kreisnummer-Reihenfolge an.
- **Homematic-Zusatz:** [Gerätestatus](De-Heating-Device-Status-Widget.md#homematic-zusatz) und [Servicemeldungen](De-Heating-Service-Messages-Widget.md#homematic-zusatz) lesen auf Wunsch die Servicemeldungen der Homematic-Zentrale und quittieren sie dort.
- **Annahmen:** Einige Angaben sind aus den Quellen abgeleitet und an keinem Gerät beobachtet, etwa die Einheit der Boost-Restzeit. Jede Seite nennt sie unter „Annahmen“.
- **Nicht geprüft:** Homematic IP ohne CCU (über den Access Point) und das klassische Homematic (BidCos). Die Einträge für Thermostat und Fußbodenaktor gelten nur für die Homematic-IP-Kanaltypen; was Standardrollen trägt, erkennt der Rollen-Weg auch dort.

### Andere Technik

- **Standardrollen:** Der Rollen-Weg liest nur Rolle und Werteliste eines Datenpunkts nach den ioBroker-Standardrollen, gleich von welchem Adapter. Welche Rollen er kennt, steht beim [Raumthermostat](De-Heating-Thermostat-Widget.md#rollen-weg-und-hinweistabelle).
- **Von Hand:** Ohne Standardrollen wählst du jeden Datenpunkt selbst und trägst die Wertezuordnung ein: Aus der Werteliste des Datenpunkts oder frei, siehe [Wertezuordnung](De-Heating-Thermostat-Widget.md#wertezuordnung).
- **Aliase:** Ein Alias zählt nach seiner eigenen Rolle wie jeder andere Datenpunkt. Das Vorfüllen der übrigen Bedeutungen sucht im Kanal und im Gerät über dem gewählten Datenpunkt, siehe [Vorfüllen beim Pick des Sollwerts](De-Heating-Thermostat-Widget.md#vorfüllen-beim-pick-des-sollwerts).

## Schnellstart

1. Ziehe aus der Palettengruppe „Widget-Sammlung · Heizung“ den **Raumthermostat** in die View.
2. Wähle im Attributpanel den Datenpunkt des **Sollwerts**, bei Homematic IP `SET_POINT_TEMPERATURE` im Klimakanal des Thermostats.
3. Das Widget füllt die übrigen Bedeutungen des Geräts samt Wertezuordnung, Bezeichnung und Unterzeile vor, nur in leere Felder. Hinweisboxen unter dem Sollwert nennen, was es nicht eindeutig zuordnen konnte; das wählst du von Hand.
4. Binde unter **Ventil hinzufügen** die Ventilöffnung, z. B. `LEVEL`; den Ventilzustand aus demselben Kanal füllt das Widget vor.
5. Für alle Räume ziehe die **Raumübersicht** in die View und wähle mit dem [Mehrfach-Pick](De-Heating-Room-Overview-Widget.md#mehrfach-pick) alle Sollwerte auf einmal; jeder wird eine vorgefüllte Heizzone.

Der Verlauf braucht eine Aufzeichnung, siehe [Aufzeichnung einschalten](De-Heating-History-Widget.md#aufzeichnung-einschalten). Der [KI-Assistent](De-AI-Assistant.md#heizungs-widgets) legt die Widgets auch für dich an.

## Was die Widgets schreiben

- **Raumthermostat, Raumübersicht, Fußbodenheizung, Boost und Urlaub:** nur in gebundene Datenpunkte des Sollwert-Gebers der Heizzone, die schreibbar sind; nie in ein Ventil und nie in einen Kreis.
- **Verlauf:** liest nur.
- **Gerätestatus und Servicemeldungen:** zeigen nur an. Mit eingeschaltetem Homematic-Zusatz quittiert ein Knopf eine Servicemeldung an der Zentrale.
- **Vorfüllen:** nur beim Pick im Editor; Lesen, Öffnen und Anzeigen schreiben nie Widget-Daten.

## Begriffe

- **Heizzone:** alles, was einem Sollwert folgt: der Sollwert-Geber, meist ein Thermostat, mit Ist, Soll und beliebig vielen Ventilen, auch von anderen Geräten. Zwei Thermostate mit eigenem Sollwert sind zwei Heizzonen, auch in einem Raum.
- **Sollwert-Geber:** das Gerät, dessen Sollwert eine Heizzone folgt. Dorthin geht jedes Schreiben der Heizungs-Widgets, außer dem Quittieren des Homematic-Zusatzes.
- **Bedeutung:** eine Rolle in der Heizung, z. B. Sollwert, Ist, Betriebsart, Fenster oder Erreichbarkeit; je Bedeutung ein Datenpunkt-Feld im Panel. Eine ungebundene Bedeutung entfällt in der Anzeige.
- **Wertezuordnung:** welcher Gerätewert für welchen neutralen Wert steht, z. B. `0` für Auto, dazu Einheit oder Zeitformat.
- **Vorfüllen:** Beim Pick der Haupt-Bedeutung füllt das Widget die übrigen leeren Felder aus demselben Gerät, über Rollen-Weg und Hinweistabelle.
- **Größenstufen:** Jedes Widget ordnet seinen Inhalt nach seiner Fläche an. Ganz klein zeigt es eine Kachel, die per Tipp den Mini-Dialog öffnet.

## Gemeinsame Regeln

- **Farben:** Die Heizungs-Widgets haben keine eigenen Farbfelder; jede Färbung kommt aus dem Theme, siehe [Farben](De-Heating-Thermostat-Widget.md#farben) beim Raumthermostat und das [Theme-Studio](De-Theme-Studio.md). Den Knopf Theme-Studio gibt es nur in der Palettengruppe „Widget-Sammlung“; das Theme gilt für beide Gruppen.
- **Rahmen:** Die Heizungs-Widgets nutzen den [Widget-Rahmen](De-Home.md#widget-rahmen) der Collection; welche Common-Felder sie ausblenden, steht auf jeder Seite.

## Verwandte Seiten

- [Home](De-Home.md) — Common-Einstellungen und Widget-Rahmen
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md#heizungs-widgets) — Set-ID und Beispiel-Prompts für die Heizungs-Widgets

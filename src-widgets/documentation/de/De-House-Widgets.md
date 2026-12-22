# Haus-Widgets

## Beschreibung

Sieben Widgets für das ganze Haus: was offen, an oder nicht abgeschlossen ist, wo ein Rauchmelder anschlägt und wie es im Garten steht. Diese Seite sagt, welches Widget wofür da ist, was du vorher wissen musst und wie du startest. Lampen, Fenster, Rauchmelder, Schlösser, Temperaturen und Gartengeräte trägst du **einmal** im Fenster [Haus einrichten](De-House-Setup.md) ein; alle sieben nutzen diese eine Liste.

## Die sieben Widgets

| Widget                                      | Wofür                                                                                | Startgröße |
| ------------------------------------------- | ------------------------------------------------------------------------------------ | ---------- |
| [Haus](De-House-Overview-Widget.md)         | das ganze Haus als Bild, mit Zählern und „Alles aus“                                 | 656 × 576  |
| [Raum](De-House-Room-Widget.md)             | ein Raum als sein Fenster, mit Temperatur und einem Schalter für alle Lampen         | 360 × 384  |
| [Haustür](De-House-Front-Door-Widget.md)    | beim Gehen: Kann ich gehen, und was fehlt noch?                                      | 456 × 592  |
| [Gute Nacht](De-House-Good-Night-Widget.md) | vor dem Schlafen: ein Mond, der voller wird, je weniger offen ist                    | 432 × 576  |
| [Lichtspur](De-House-Light-Trace-Widget.md) | die letzten 24 Stunden: wann Licht an, ein Fenster offen, die Tür aufgeschlossen war | 584 × 352  |
| [Noch offen](De-House-Open-Items-Widget.md) | eine Liste dessen, was offen oder an ist, und seit wann                              | 512 × 504  |
| [Garten](De-House-Garden-Widget.md)         | Beete gießen, Mäher losschicken, Bodenfeuchte und Regentonne sehen                   | 608 × 544  |

Alle sieben stehen in der Palettengruppe „Widget-Sammlung · Haus“ (Set `vis-2-widgets-collection-house`) und brauchen **vis-2 2.20.5 oder neuer**.

## Was du wissen musst

- **Kein Ersatz für einen Alarm.** Die Widgets zeigen, was deine Geräte an ioBroker melden. Sie ersetzen weder Rauchmelder noch Alarmanlage: Sie lösen nichts aus, rufen niemanden und schweigen, wenn kein Bildschirm an ist.
- **Aufschließen ist kein Zugriffsschutz.** Die Erlaubnis im Fenster entscheidet nur, ob die Haus-Widgets einen Knopf dafür zeigen. Wer den Datenpunkt des Schlosses in ioBroker schreiben darf, kann ohnehin aufschließen.
- **Prüf das Schloss an der Tür.** Sind seine Werte vertauscht, schließt „Abschließen“ auf. Deshalb bedienen die Haus-Widgets manche Schlösser erst, wenn du die Prüfung bestätigt hast, siehe [Schloss](De-House-Setup.md#schloss).
- **Ein Ventil muss von selbst schließen.** Die Widgets laufen im Browser und können es nicht mehr, wenn das Tablet ausgeht. Deshalb gießen sie nur Beete, bei denen das geklärt ist, siehe [Gießen mit sicherem Ende](De-House-Garden-Widget.md#gießen-mit-sicherem-ende).

## Schnellstart

1. Lege ein Haus-Widget auf eine View, zum Beispiel [Haus](De-House-Overview-Widget.md), und klicke in seinen Attributen auf **Haus einrichten**.
2. Klicke auf **Geräte suchen**, hake an, was dazugehört, und übernimm es.
3. Öffne jeden Raum und prüfe, was seine Geräte gerade melden. Geh für das Schloss einmal zur Tür und für ein Ventil einmal zum Beet.
4. Sieh in der Vorschau nach, ob jeder Raum an seinem Platz steht.
5. Wähle **Anwenden**. Alle Haus-Widgets zeigen die Liste sofort.

Welche Geräte die Suche findet, steht unter [Geräte suchen](De-House-Setup.md#geräte-suchen), welche Garten-Adapter sie kennt, unter [Garten-Adapter](De-House-Garden-Widget.md#garten-adapter). Die Lichtspur braucht eine [Aufzeichnung](De-House-Light-Trace-Widget.md#aufzeichnung). Der [KI-Assistent](De-AI-Assistant.md#haus-widgets) legt die Widgets auch für dich an, das Haus richtest du selbst ein.

## Was die Widgets schalten

- **Haus, Haustür, Gute Nacht:** Lampen ausschalten und abschließen; Haus auch das Licht eines Raums. Aufschließen können nur Haus und Haustür, wenn du es erlaubt hast, und immer erst nach einer Rückfrage.
- **Raum:** die Lampen seines Raums, außer denen mit „Bleibt an“.
- **Noch offen:** Lampen aus, abschließen und das Wasser eines Beets stoppen; nie einschalten, aufschließen oder gießen.
- **Garten:** Beete gießen oder stoppen, Mäher losschicken oder zurückrufen, Licht draußen schalten.
- **Lichtspur:** liest nur.

Geschaltet wird nur, wenn jemand tippt. Was dabei für alle gilt, steht unter [Bedienen](De-House-Setup.md#bedienen).

## Gemeinsame Regeln

- **Größe:** Jedes Widget ordnet sich nach seiner Fläche; klein wird es zur Kachel, siehe [Größe und Mini-Dialog](De-House-Setup.md#größe-und-mini-dialog).
- **Bilder in 3D:** Haus, Raum, Haustür, Gute Nacht und Garten zeigen ihr Bild in 3D, wenn das Gerät es schafft, sonst gezeichnet. Warum das so ist und wie du es ausschaltest, steht unter [Bilder in 3D](De-House-Setup.md#bilder-in-3d).
- **Farben und Schrift** kommen aus dem [Theme-Studio](De-Theme-Studio.md).
- **Rahmen:** Die Haus-Widgets nutzen den [Widget-Rahmen](De-Home.md#widget-rahmen) der Collection, siehe [Rahmen und ausgeblendete Felder](De-House-Setup.md#rahmen-und-ausgeblendete-felder).

## Verwandte Seiten

- [Haus einrichten](De-House-Setup.md) — Geräte, Rechte, Schloss und was für alle Haus-Widgets gilt
- [Home](De-Home.md) — Common-Einstellungen und Widget-Rahmen
- [Theme-Studio](De-Theme-Studio.md) — Farben, Schrift und Rahmenvorgaben aller Collection-Widgets
- [KI-Assistent](De-AI-Assistant.md#haus-widgets) — Set-ID und Beispiel-Prompts für die Haus-Widgets

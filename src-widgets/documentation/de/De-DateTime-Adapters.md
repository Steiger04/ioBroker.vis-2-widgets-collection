# Adapter und Formate für Zeit & Datum

## Beschreibung

Welcher Adapter passt zu welchem Widget der Palettengruppe „Widget-Sammlung · Zeit & Datum“, und was musst du dafür einstellen? Diese Seite fasst zusammen, was auf den Seiten der Widgets im Einzelnen steht. Die Widgets kennen keine Adapter: Sie lesen **Formen**, also wie ein Wert im Datenpunkt steht. Ein Adapter, der hier fehlt, geht trotzdem, wenn sein Wert zu einer der [Formen](#formen-im-überblick) passt.

[Weltzeit](De-DateTime-World-Clock-Widget.md) und [Sonne & Mond](De-DateTime-Sun-Moon-Widget.md) rechnen selbst und brauchen keinen Adapter.

## Geht sofort

Datenpunkt wählen genügt; Deutung, Form und Einheit stellt das Widget selbst ein.

| Adapter            | Datenpunkt                                                             | Wert im Datenpunkt                     | Widget                                                                                                                                                                                                                                               |
| ------------------ | ---------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ical               | `data.table`                                                           | Liste mit `event`, `_date`, `_end`     | [Tagesblick](De-DateTime-Day-View-Widget.md), [Tagesring](De-DateTime-Day-Ring-Widget.md), [Kalender](De-DateTime-Calendar-Widget.md): Terminliste; [Zeitpunkte](De-DateTime-Points-Widget.md#termin-aus-einer-liste): Countdown zum nächsten Termin |
| feiertage          | `next.name`, dazu `next.date` und `today.name`                         | Name, Datum im Systemformat            | [Tagesblick](De-DateTime-Day-View-Widget.md), [Kalender](De-DateTime-Calendar-Widget.md): Feiertag                                                                                                                                                   |
| public-holidays    | `next.name`, dazu `next.date` und `today.name`                         | Name, Datum `2027-01-01`               | [Tagesblick](De-DateTime-Day-View-Widget.md), [Kalender](De-DateTime-Calendar-Widget.md): Feiertag                                                                                                                                                   |
| trashschedule      | `type.<Tonne>.nextDate`, `next.date`                                   | Zahl, Mitternacht des Abholtags        | [Zeitpunkte](De-DateTime-Points-Widget.md)                                                                                                                                                                                                           |
| javascript         | `variables.astro.*`                                                    | `16:12:34`, Zeitpunkt im Kommentar     | [Zeitpunkte](De-DateTime-Points-Widget.md)                                                                                                                                                                                                           |
| alexa2             | `…Alarm.<id>.time`, `…Reminder.<id>.time`                              | `06:30:00`                             | [Wecker](De-DateTime-Alarm-Widget.md): Tageszeit, auch stellen                                                                                                                                                                                       |
| alexa2             | `…Alarm.<id>.recurringDays`                                            | `MO,TU,WE,TH,FR`                       | [Wecker](De-DateTime-Alarm-Widget.md): Wochentage, nur anzeigen                                                                                                                                                                                      |
| alexa2             | `…Alarm.<id>.enabled`                                                  | `true`, `false`                        | [Wecker](De-DateTime-Alarm-Widget.md): Aktiv, auch schalten                                                                                                                                                                                          |
| alexa2             | `…Alarm.<id>.nextTriggerDate`, `…Timer.nextTimerDate`                  | Zahl in Millisekunden                  | [Zeitpunkte](De-DateTime-Points-Widget.md)                                                                                                                                                                                                           |
| alarmclock         | `schedule.monday` bis `schedule.sunday`, `config.enabled`              | `06:00`; `true`, `false`               | [Wecker](De-DateTime-Alarm-Widget.md), ein Widget je Wochentag                                                                                                                                                                                       |
| heatingcontrol     | `Profiles.….Periods.<n>.time`                                          | `06:30`                                | [Wecker](De-DateTime-Alarm-Widget.md): Tageszeit, auch stellen; [Zeitpunkte](De-DateTime-Points-Widget.md)                                                                                                                                           |
| heatingcontrol     | `Rooms.<Raum>.TemperaturOverrideRemainingTime`                         | Minuten                                | [Zeitpunkte](De-DateTime-Points-Widget.md): Restdauer                                                                                                                                                                                                |
| homeconnect        | `….BSH_Common_Option_RemainingProgramTime`                             | Sekunden                               | [Zeitpunkte](De-DateTime-Points-Widget.md): Restdauer                                                                                                                                                                                                |
| dwd                | `warning.begin`, `warning.end`                                         | Zahl in Millisekunden                  | [Zeitpunkte](De-DateTime-Points-Widget.md)                                                                                                                                                                                                           |
| brightsky          | `daily.<nn>.sunrise`, `daily.<nn>.sunset`                              | Zahl in Millisekunden                  | [Zeitpunkte](De-DateTime-Points-Widget.md)                                                                                                                                                                                                           |
| open-meteo-weather | `….day0.sunrise`, `….day0.sunset`, `….day0.moonrise`, `….day0.moonset` | `08:06` oder `08:06 AM`, sonst `--:--` | [Zeitpunkte](De-DateTime-Points-Widget.md): nur heute                                                                                                                                                                                                |
| daswetter          | `….Sun_in_full`, `….Sun_out_full`, `….Moon_in_full`, `….Moon_out_full` | Zahl in Millisekunden                  | [Zeitpunkte](De-DateTime-Points-Widget.md)                                                                                                                                                                                                           |
| public-transport   | `….Departure`, `….DeparturePlanned`, `….Arrival`                       | ISO-Text mit Zone                      | [Zeitpunkte](De-DateTime-Points-Widget.md)                                                                                                                                                                                                           |
| mytime             | `Countdowns.<Name>.end`                                                | Zahl in Millisekunden                  | [Zeitpunkte](De-DateTime-Points-Widget.md)                                                                                                                                                                                                           |

## Geht mit einer Einstellung

Diese Datenpunkte liest das Widget [Zeitpunkte](De-DateTime-Points-Widget.md), wenn du Deutung und Form selbst wählst. Bis dahin zeigt der Eintrag „–“.

| Adapter           | Datenpunkt                                         | Wert im Datenpunkt    | Einstellen                                          |
| ----------------- | -------------------------------------------------- | --------------------- | --------------------------------------------------- |
| nina              | `….onset`, `….expires`, `….sent`                   | ISO-Text mit Zone     | Form `iso`                                          |
| alarmclock        | `runtime.nextAlarm`                                | ISO-Text              | Form `iso`                                          |
| smartthings       | `….completionTime.value`                           | ISO-Text              | Form `iso`                                          |
| mielecloudservice | `<Gerät>.remainingTime`                            | `1:05`                | Deutung Restdauer, Einheit `h:mm`                   |
| mielecloudservice | `<Gerät>.estimatedEndTime`                         | `14:35`               | Form `HH:mm`                                        |
| shuttercontrol    | `info.upTimeLiving`, `info.Sunset` und die übrigen | `07:00`               | Form `HH:mm`                                        |
| countdown         | `setup.<Name>`                                     | `24.12.2026 18:00:00` | Form `DD.MM.YYYY HH:mm:ss`; nur ohne `+1Y` oder `#` |
| countdown         | `countdowns.<Name>.endDate`                        | `24.12.2026 18:05`    | Form wie das im Adapter gewählte Datumsformat       |
| alexa-timer-vis   | `timer<n>.TimeEnd`                                 | `18:04:59`            | Form `HH:mm:ss`                                     |
| alexa-timer-vis   | `timer<n>.string`                                  | `00:04:59 min`        | Deutung Restdauer, Einheit `h:mm`                   |
| feiertage         | `next.date`                                        | `01.01.2027`          | Form wie das Systemformat, z. B. `DD.MM.YYYY`       |
| public-holidays   | `next.date`                                        | `2027-01-01`          | Form `iso`                                          |

- **Uhrzeit ohne Datum:** Steht nur eine Uhrzeit im Datenpunkt, meint der Eintrag das nächste Auftreten. Ist die Zeit heute vorbei, zählt er auf morgen, auch wenn der Adapter noch den Wert von heute zeigt.
- **Vorhersagen für spätere Tage:** Deshalb passt bei open-meteo-weather nur der heutige Tag; die Uhrzeit von übermorgen hielte der Eintrag für die von heute oder morgen. Bei daswetter gilt das für `Sun_in`, `Sun_out`, `Moon_in` und `Moon_out`; nimm die Datenpunkte auf `_full`, sie passen für jeden Tag.
- **AM und PM:** Uhrzeiten wie `08:06 PM` liest der Eintrag mit dem Muster für 24 Stunden, also `HH:mm`. Wecker und Zeitraum lesen sie nicht, denn sie schreiben immer mit 24 Stunden zurück.

## Geht nicht

| Adapter                                   | Datenpunkt                                       | Warum                                                                 |
| ----------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------------- |
| alexa2                                    | `Timer.activeTimerList`                          | eigene Listenform; nimm `Timer.nextTimerDate`                         |
| dwd, nina, public-transport               | `object`, `rawJson`, `json`                      | eigene Listenformen; nimm die einzelnen Datenpunkte                   |
| public-transport                          | `….Delay`                                        | eine Verspätung ist weder Zeitpunkt noch Restdauer                    |
| trashschedule                             | `daysLeft`                                       | Tage sind keine Einheit einer Restdauer; nimm `nextDate`              |
| lg-thinq                                  | `remainTimeHour`, `remainTimeMinute`             | Restdauer in zwei Datenpunkten                                        |
| mytime                                    | `Countdowns.<Name>.timer`                        | die eingestellte Gesamtdauer, nicht die verbleibende Zeit; nimm `end` |
| countdown                                 | `endDate` in den Formaten `USDot` und `USMinuts` | der Adapter schreibt dort den Monat an die Stelle der Minuten         |
| sonos 4.2.11                              | –                                                | führt keine Wecker                                                    |
| time-switch, schedule-switcher, scheduler | –                                                | eigene Zeitpläne, kein Datenpunkt je Uhrzeit                          |

Ein Skript kann solche Werte umrechnen und in einen eigenen Datenpunkt schreiben. Am einfachsten ist die Form `timestamp`, eine Zahl in Millisekunden.

## Formen im Überblick

| Was                          | Formen                                                                | Widget                                                                                                             |
| ---------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Zeitpunkt                    | `timestamp`, `iso`, `tag`, eigenes Muster wie `DD.MM.YYYY HH:mm`      | [Zeitpunkte](De-DateTime-Points-Widget.md#zeitpunkt), [Zeitraum](De-DateTime-Period-Widget.md#formen) (ohne `tag`) |
| Restdauer                    | `ms`, `s`, `min`, `h`, `h:mm`                                         | [Zeitpunkte](De-DateTime-Points-Widget.md#restdauer)                                                               |
| Tageszeit                    | `HH:mm`, `HH:mm:ss`, `minuten`, eigenes Muster                        | [Wecker](De-DateTime-Alarm-Widget.md#formen), [Zeitraum](De-DateTime-Period-Widget.md#formen)                      |
| Kalendertag                  | `YYYY-MM-DD`, `DD.MM.YYYY`, `tag`, eigenes Muster                     | [Kalender](De-DateTime-Calendar-Widget.md#formen), [Zeitraum](De-DateTime-Period-Widget.md#formen)                 |
| Wochentage                   | `liste` wie `[1,2,3,4,5]`, `kuerzel` wie `MO,TU,WE,TH,FR`             | [Wecker](De-DateTime-Alarm-Widget.md#formen), [Zeitraum](De-DateTime-Period-Widget.md#formen)                      |
| Terminliste                  | JSON-Text mit `event` und `_date`, wahlweise `_end`, `_allDay`        | [Tagesblick](De-DateTime-Day-View-Widget.md#termine-aus-einem-skript), Tagesring, Kalender                         |
| Datum des nächsten Feiertags | `01.01.2027`, `2027.01.01`, `01/01/2027` (Monat zuerst), `2027-01-01` | [Tagesblick](De-DateTime-Day-View-Widget.md#feiertag), Kalender                                                    |

`null`, ein leerer Text und Platzhalter wie `--:--` heißen überall „nichts da“.

## Was du je Adapter wissen solltest

- **ical** liefert ab Werk nur die nächsten 7 Tage, siehe [Termine aus ical](De-DateTime-Calendar-Widget.md#termine-aus-ical).
- **feiertage und public-holidays** nennen nur die nächsten Tage und den nächsten Feiertag. Alle Feiertage eines Monats zeigt der Kalender nur aus einem in ical abonnierten [Feiertagskalender](De-DateTime-Calendar-Widget.md#feiertagskalender).
- **alexa2** führt jeden Wecker unter einer eigenen ID. Legst du in der Alexa-App einen neuen an, wählst du im Widget den neuen Datenpunkt.
- **dwd** ordnet Warnungen nach ihrer Stufe, nicht nach der Zeit. `warning` ist die schwerste, nicht die nächste.
- **nina** löscht die Datenpunkte einer Warnung, die nicht mehr gilt. Nach dem nächsten Laden der View zeigt der Eintrag „–“.
- **mytime** lässt `end` in der Pause stehen; der Eintrag zählt dann weiter.
- **public-transport** legt die einzelnen Abfahrten nur mit der Stations-Option „Detail-Datenpunkte“ an.

## Grenzen

- **Aus dem Quelltext:** Was die Adapter schreiben, stammt aus ihrem Quelltext, nicht aus echten Installationen. Geprüft ist, dass die Widgets Werte in dieser Form lesen.
- **Gelesene Versionen:** ical 1.21.2, feiertage 1.4.0, public-holidays 0.20.0, trashschedule 6.0.0, javascript 10.7.1, alexa2 3.28.3, alarmclock 0.0.6, heatingcontrol 3.3.1, homeconnect 1.6.1, mielecloudservice 6.5.12, smartthings 0.3.0, lg-thinq 1.2.3, dwd 3.1.1, nina 0.0.25, brightsky 1.0.1, open-meteo-weather 3.4.0, daswetter 4.6.1, shuttercontrol 2.1.2, countdown 3.1.0, mytime 3.0.5, alexa-timer-vis 3.0.3, public-transport 1.5.1, sonos 4.2.11. Andere Versionen können anders schreiben.
- **Nicht vollständig:** Gelesen sind verbreitete Adapter mit Zeitangaben, nicht alle.

## Verwandte Seiten

- [Zeit-&-Datum-Widgets](De-DateTime-Overview.md) — Überblick und Schnellstart
- [Zeitpunkte](De-DateTime-Points-Widget.md) — Deutungen, Formen und Vorbelegung im Detail
- [Wecker](De-DateTime-Alarm-Widget.md) — Formen der Weckzeit und der Wochentage
- [Zeitraum](De-DateTime-Period-Widget.md) — Formen von Beginn und Ende
- [Kalender](De-DateTime-Calendar-Widget.md) — Termine, Feiertage und das gespeicherte Datum
- [Uhr und Tagesblick](De-DateTime-Day-View-Widget.md) — Termine aus einem Skript
- [Home](De-Home.md) — alle Widgets

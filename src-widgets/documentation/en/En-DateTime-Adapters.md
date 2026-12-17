# Adapters and Formats for Date & Time

## Description

Which adapter fits which widget of the palette group "Widget collection · Date & time", and what do you have to set for it? This page sums up what the pages of the widgets say in detail. The widgets know no adapters: they read **forms**, that is how a value stands in the data point. An adapter missing here still works if its value fits one of the [forms](#forms-at-a-glance).

[World Clock](En-DateTime-World-Clock-Widget.md) and [Sun & Moon](En-DateTime-Sun-Moon-Widget.md) calculate by themselves and need no adapter.

## Works Right Away

Choosing the data point is enough; the widget sets meaning, form and unit by itself.

| Adapter            | Data point                                                             | Value in the data point                      | Widget                                                                                                                                                                                                                                                              |
| ------------------ | ---------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ical               | `data.table`                                                           | list with `event`, `_date`, `_end`           | [Day View](En-DateTime-Day-View-Widget.md), [Day Ring](En-DateTime-Day-Ring-Widget.md), [Calendar](En-DateTime-Calendar-Widget.md): list of appointments; [Points in Time](En-DateTime-Points-Widget.md#appointment-from-a-list): countdown to the next appointment |
| feiertage          | `next.name`, with `next.date` and `today.name`                         | name, date in the system format              | [Day View](En-DateTime-Day-View-Widget.md), [Calendar](En-DateTime-Calendar-Widget.md): holiday                                                                                                                                                                     |
| public-holidays    | `next.name`, with `next.date` and `today.name`                         | name, date `2027-01-01`                      | [Day View](En-DateTime-Day-View-Widget.md), [Calendar](En-DateTime-Calendar-Widget.md): holiday                                                                                                                                                                     |
| trashschedule      | `type.<bin>.nextDate`, `next.date`                                     | number, midnight of the collection day       | [Points in Time](En-DateTime-Points-Widget.md)                                                                                                                                                                                                                      |
| javascript         | `variables.astro.*`                                                    | `16:12:34`, the point in time in the comment | [Points in Time](En-DateTime-Points-Widget.md)                                                                                                                                                                                                                      |
| alexa2             | `…Alarm.<id>.time`, `…Reminder.<id>.time`                              | `06:30:00`                                   | [Alarm Clock](En-DateTime-Alarm-Widget.md): time of day, can be set too                                                                                                                                                                                             |
| alexa2             | `…Alarm.<id>.recurringDays`                                            | `MO,TU,WE,TH,FR`                             | [Alarm Clock](En-DateTime-Alarm-Widget.md): weekdays, only shown                                                                                                                                                                                                    |
| alexa2             | `…Alarm.<id>.enabled`                                                  | `true`, `false`                              | [Alarm Clock](En-DateTime-Alarm-Widget.md): Active, can be switched too                                                                                                                                                                                             |
| alexa2             | `…Alarm.<id>.nextTriggerDate`, `…Timer.nextTimerDate`                  | number in milliseconds                       | [Points in Time](En-DateTime-Points-Widget.md)                                                                                                                                                                                                                      |
| alarmclock         | `schedule.monday` to `schedule.sunday`, `config.enabled`               | `06:00`; `true`, `false`                     | [Alarm Clock](En-DateTime-Alarm-Widget.md), one widget per weekday                                                                                                                                                                                                  |
| heatingcontrol     | `Profiles.….Periods.<n>.time`                                          | `06:30`                                      | [Alarm Clock](En-DateTime-Alarm-Widget.md): time of day, can be set too; [Points in Time](En-DateTime-Points-Widget.md)                                                                                                                                             |
| heatingcontrol     | `Rooms.<room>.TemperaturOverrideRemainingTime`                         | minutes                                      | [Points in Time](En-DateTime-Points-Widget.md): remaining time                                                                                                                                                                                                      |
| homeconnect        | `….BSH_Common_Option_RemainingProgramTime`                             | seconds                                      | [Points in Time](En-DateTime-Points-Widget.md): remaining time                                                                                                                                                                                                      |
| dwd                | `warning.begin`, `warning.end`                                         | number in milliseconds                       | [Points in Time](En-DateTime-Points-Widget.md)                                                                                                                                                                                                                      |
| brightsky          | `daily.<nn>.sunrise`, `daily.<nn>.sunset`                              | number in milliseconds                       | [Points in Time](En-DateTime-Points-Widget.md)                                                                                                                                                                                                                      |
| open-meteo-weather | `….day0.sunrise`, `….day0.sunset`, `….day0.moonrise`, `….day0.moonset` | `08:06` or `08:06 AM`, else `--:--`          | [Points in Time](En-DateTime-Points-Widget.md): only today                                                                                                                                                                                                          |
| daswetter          | `….Sun_in_full`, `….Sun_out_full`, `….Moon_in_full`, `….Moon_out_full` | number in milliseconds                       | [Points in Time](En-DateTime-Points-Widget.md)                                                                                                                                                                                                                      |
| public-transport   | `….Departure`, `….DeparturePlanned`, `….Arrival`                       | ISO text with a zone                         | [Points in Time](En-DateTime-Points-Widget.md)                                                                                                                                                                                                                      |
| mytime             | `Countdowns.<name>.end`                                                | number in milliseconds                       | [Points in Time](En-DateTime-Points-Widget.md)                                                                                                                                                                                                                      |

## Works With a Setting

The widget [Points in Time](En-DateTime-Points-Widget.md) reads these data points once you choose meaning and form yourself. Until then the entry shows "–".

| Adapter           | Data point                                        | Value in the data point | Set                                                   |
| ----------------- | ------------------------------------------------- | ----------------------- | ----------------------------------------------------- |
| nina              | `….onset`, `….expires`, `….sent`                  | ISO text with a zone    | form `iso`                                            |
| alarmclock        | `runtime.nextAlarm`                               | ISO text                | form `iso`                                            |
| smartthings       | `….completionTime.value`                          | ISO text                | form `iso`                                            |
| mielecloudservice | `<device>.remainingTime`                          | `1:05`                  | meaning Remaining time, unit `h:mm`                   |
| mielecloudservice | `<device>.estimatedEndTime`                       | `14:35`                 | form `HH:mm`                                          |
| shuttercontrol    | `info.upTimeLiving`, `info.Sunset` and the others | `07:00`                 | form `HH:mm`                                          |
| countdown         | `setup.<name>`                                    | `24.12.2026 18:00:00`   | form `DD.MM.YYYY HH:mm:ss`; only without `+1Y` or `#` |
| countdown         | `countdowns.<name>.endDate`                       | `24.12.2026 18:05`      | form as the date format chosen in the adapter         |
| alexa-timer-vis   | `timer<n>.TimeEnd`                                | `18:04:59`              | form `HH:mm:ss`                                       |
| alexa-timer-vis   | `timer<n>.string`                                 | `00:04:59 min`          | meaning Remaining time, unit `h:mm`                   |
| feiertage         | `next.date`                                       | `01.01.2027`            | form as the system format, e.g. `DD.MM.YYYY`          |
| public-holidays   | `next.date`                                       | `2027-01-01`            | form `iso`                                            |

- **Time without a date:** if the data point holds only a time, the entry means its next occurrence. Once the time has passed today, it counts to tomorrow, even while the adapter still shows today's value.
- **Forecasts for later days:** that is why only today fits with open-meteo-weather; the entry would take the time of the day after tomorrow for that of today or tomorrow. With daswetter this holds for `Sun_in`, `Sun_out`, `Moon_in` and `Moon_out`; use the data points ending on `_full`, they fit for every day.
- **AM and PM:** the entry reads times such as `08:06 PM` with the pattern for 24 hours, that is `HH:mm`. Alarm Clock and Period do not read them, because they always write back in 24 hours.

## Does Not Work

| Adapter                                   | Data point                                      | Why                                                        |
| ----------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------- |
| alexa2                                    | `Timer.activeTimerList`                         | a list form of its own; use `Timer.nextTimerDate`          |
| dwd, nina, public-transport               | `object`, `rawJson`, `json`                     | list forms of their own; use the single data points        |
| public-transport                          | `….Delay`                                       | a delay is neither a point in time nor a remaining time    |
| trashschedule                             | `daysLeft`                                      | days are no unit of a remaining time; use `nextDate`       |
| lg-thinq                                  | `remainTimeHour`, `remainTimeMinute`            | remaining time in two data points                          |
| mytime                                    | `Countdowns.<name>.timer`                       | the whole duration as set, not the time left; use `end`    |
| countdown                                 | `endDate` in the formats `USDot` and `USMinuts` | the adapter writes the month in place of the minutes there |
| sonos 4.2.11                              | –                                               | keeps no alarms                                            |
| time-switch, schedule-switcher, scheduler | –                                               | schedules of their own, no data point per time             |

A script can convert such values and write them into a data point of its own. The simplest form is `timestamp`, a number in milliseconds.

## Forms at a Glance

| What                     | Forms                                                                | Widget                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Point in time            | `timestamp`, `iso`, `tag`, own pattern such as `DD.MM.YYYY HH:mm`    | [Points in Time](En-DateTime-Points-Widget.md#point-in-time), [Period](En-DateTime-Period-Widget.md#forms) (without `tag`) |
| Remaining time           | `ms`, `s`, `min`, `h`, `h:mm`                                        | [Points in Time](En-DateTime-Points-Widget.md#remaining-time)                                                              |
| Time of day              | `HH:mm`, `HH:mm:ss`, `minuten`, own pattern                          | [Alarm Clock](En-DateTime-Alarm-Widget.md#forms), [Period](En-DateTime-Period-Widget.md#forms)                             |
| Calendar day             | `YYYY-MM-DD`, `DD.MM.YYYY`, `tag`, own pattern                       | [Calendar](En-DateTime-Calendar-Widget.md#forms), [Period](En-DateTime-Period-Widget.md#forms)                             |
| Weekdays                 | `liste` such as `[1,2,3,4,5]`, `kuerzel` such as `MO,TU,WE,TH,FR`    | [Alarm Clock](En-DateTime-Alarm-Widget.md#forms), [Period](En-DateTime-Period-Widget.md#forms)                             |
| List of appointments     | JSON text with `event` and `_date`, optionally `_end`, `_allDay`     | [Day View](En-DateTime-Day-View-Widget.md#appointments-from-a-script), Day Ring, Calendar                                  |
| Date of the next holiday | `01.01.2027`, `2027.01.01`, `01/01/2027` (month first), `2027-01-01` | [Day View](En-DateTime-Day-View-Widget.md#holiday), Calendar                                                               |

`null`, an empty text and placeholders such as `--:--` mean "nothing there" everywhere.

## What to Know per Adapter

- **ical** delivers only the next 7 days by default, see [Appointments from ical](En-DateTime-Calendar-Widget.md#appointments-from-ical).
- **feiertage and public-holidays** name only the next few days and the next holiday. The calendar shows all holidays of a month only from a [holiday calendar](En-DateTime-Calendar-Widget.md#holiday-calendar) subscribed in ical.
- **alexa2** keeps each alarm under an ID of its own. If you create a new one in the Alexa app, choose the new data point in the widget.
- **dwd** sorts warnings by their level, not by time. `warning` is the most severe one, not the next one.
- **nina** deletes the data points of a warning that no longer applies. The next time the view loads, the entry shows "–".
- **mytime** leaves `end` as it is while paused; the entry then keeps counting.
- **public-transport** creates the single departures only with the station option for detailed data points.

## Limits

- **From the source code:** what the adapters write comes from their source code, not from real installations. What is checked is that the widgets read values in this form.
- **Versions read:** ical 1.21.2, feiertage 1.4.0, public-holidays 0.20.0, trashschedule 6.0.0, javascript 10.7.1, alexa2 3.28.3, alarmclock 0.0.6, heatingcontrol 3.3.1, homeconnect 1.6.1, mielecloudservice 6.5.12, smartthings 0.3.0, lg-thinq 1.2.3, dwd 3.1.1, nina 0.0.25, brightsky 1.0.1, open-meteo-weather 3.4.0, daswetter 4.6.1, shuttercontrol 2.1.2, countdown 3.1.0, mytime 3.0.5, alexa-timer-vis 3.0.3, public-transport 1.5.1, sonos 4.2.11. Other versions may write differently.
- **Not complete:** widely used adapters with times were read, not all of them.

## Related Pages

- [Date & Time Widgets](En-DateTime-Overview.md) — overview and quick start
- [Points in Time](En-DateTime-Points-Widget.md) — meanings, forms and prefill in detail
- [Alarm Clock](En-DateTime-Alarm-Widget.md) — forms of the alarm time and the weekdays
- [Period](En-DateTime-Period-Widget.md) — forms of start and end
- [Calendar](En-DateTime-Calendar-Widget.md) — appointments, holidays and the stored date
- [Clock and Day View](En-DateTime-Day-View-Widget.md) — appointments from a script
- [Home](En-Home.md) — all widgets

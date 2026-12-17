# Alarm Clock

<img src="../img/collection-datetime-alarm.png" alt="Alarm Clock" height="150">

## Description

The widget sets an alarm time: a time of day, if you like the weekdays it holds on, and a switch that turns the alarm on and off. It shows when it would ring next. **It only sets:** a script or an adapter that reads the data points triggers the ringing, the light or the shutter, see [Triggering with a script](#triggering-with-a-script).

Alarm time, weekdays and switch live in data points, not in the widget. The widget writes them only when someone operates it. One alarm per widget: several alarm times or a time per weekday are several widgets.

## Requirements and Palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · Date & time", technical name of the set `vis-2-widgets-collection-datetime`.
- **Start size:** 440 × 392 px. It has room for the name, the next-ring line and the switch, the time of day to turn and the seven weekday keys in one row.
- **Data points:** one for the alarm time, if you like one for the weekdays and one for the switch, meant to be set, e.g. below `0_userdata.0` or those of a script. Never bind device data points that mean something else: the widget writes to them as soon as someone operates it.
- **Overview:** All date & time widgets, the fitting adapters and a quick start are on [Date & Time Widgets](En-DateTime-Overview.md).

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in three groups: "Alarm clock", "Time" and "Appearance". A field appears as soon as it can have an effect. Below each data point field a notice line names what does not fit, see [Notices in the panel](#notices-in-the-panel).

## Alarm Clock Settings

| Field                                           | Default | Description                                                                                                         |
| ----------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------- |
| Name `bezeichnung`                              | -       | The top line of the widget. Picking a data point writes no name into it                                             |
| Time of day `tageszeit`                         | -       | The data point of the alarm time. Without it the widget shows "––:––" and cannot be set                             |
| Form `tageszeitForm`                            | -       | How the alarm time is stored in the data point, see [Forms](#forms). Prefilled when picking it                      |
| Weekdays `wochentage`                           | -       | The data point of the weekdays. Without it the alarm holds every day and shows no keys                              |
| Form `wochentageForm`                           | `liste` | How the weekdays are stored in the data point: `liste` or `kuerzel`, see [Forms](#forms). Prefilled when picking it |
| Active `aktiv`                                  | -       | The data point of the switch, a truth value. Without it the alarm is always on and has no switch                    |
| Switch on when changed `beimAendernEinschalten` | off     | Only with Active: whoever changes the alarm time or the weekdays switches an alarm that is off on with it           |
| Minute step `minutenschritt`                    | `5`     | `1`, `5`, `10`, `15` or `30`: the step by which the minutes turn                                                    |
| Only display `onlyDisplay`                      | off     | Shows the values without controls. Appears as soon as a bound data point is writable                                |

Below the field of the time of day, the weekdays and the switch stands a notice line each, at the end of the group the room notice. Active has no form.

### Forms

| Form        | in the data point                                                       | fits              |
| ----------- | ----------------------------------------------------------------------- | ----------------- |
| `HH:mm`     | text such as `06:30`, the default for text and `mixed`                  | `string`, `mixed` |
| `HH:mm:ss`  | text such as `06:30:00`, the seconds always `00`                        | `string`, `mixed` |
| `minuten`   | number of minutes after midnight, 0 to 1439, the default for numbers    | `number`, `mixed` |
| own pattern | text with `HH` and `mm`, `ss` if you like, without a date, e.g. `HH.mm` | `string`, `mixed` |

The weekdays have two forms:

| Form      | in the data point                                                                          | fits                               |
| --------- | ------------------------------------------------------------------------------------------ | ---------------------------------- |
| `liste`   | JSON list, 0 = Sunday, e.g. `[1,2,3,4,5]`; the default                                     | `string`, `json`, `array`, `mixed` |
| `kuerzel` | codes with commas, as an Echo alarm of alexa2 keeps them: `MO,TU,WE,TH,FR` (`SU` = Sunday) | `string`, `mixed`                  |

- **Prefill:** when you pick a data point, the widget sets the form. First a hint table checks the object: if the ID ends on `.Alarm.<id>.time` or `.Reminder.<id>.time` and the type is `string` or `mixed` (the time of an Echo alarm or reminder of alexa2), it becomes `HH:mm:ss`; if the ID of the weekdays ends on `.recurringDays`, it becomes `kuerzel`. Otherwise the type decides: `number` → `minuten`, else `HH:mm`; weekdays `liste`. This overwrites a form already chosen. If the form is missing, say after the AI assistant or in an older widget, the widget reads the data point the same way without storing anything. A stored form stays.
- **If the form does not fit the type**, such as a pattern on a number, `minuten` on a text or `kuerzel` on `json`, the widget writes nothing, and the notice line says so. Weekdays do not fit `number`, Active fits only `boolean` and `mixed`.
- **alarmclock** needs exactly `HH:mm`, the default for text data points. `scheduleById`, `compareTime` and the schedule wizard of the javascript adapter read `HH:mm` without conversion too.
- **alexa2:** you bind the time (`…Alarm.<id>.time`) and the weekdays (`…Alarm.<id>.recurringDays`) of an Echo alarm without changing anything. The alarm then shows, say, "06:30 · Mon–Fri" and the right next ring. `recurringDays` cannot be written: the widget shows the days, has no weekday keys, and the room notice says "only shown". A one-time Echo alarm has empty weekdays and so no next ring here; the [Points in Time](En-DateTime-Points-Widget.md) show its moment with `nextTriggerDate`.

### What the Data Points Hold

| Data point  | the widget writes                                                                                                                                                                                                                                | the widget reads                                                                                                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Time of day | in the form, 24 hours, each place padded with zero, whole minutes: `06:30`, `06:30:00` or `390`; without a time zone                                                                                                                             | `6:30` under `HH:mm` too; unreadable are `06:30:15` under `HH:mm`, `24:00`, fractions and `1440`. `0` is midnight, not empty                                                                                                     |
| Weekdays    | `liste`: JSON text, ascending, without duplicates, 0 = Sunday: `[1,2,3,4,5]`; `[]` when the last day is deselected. `kuerzel`: codes from Monday on, upper case, without spaces: `MO,TU,WE,TH,FR`; an empty text when the last day is deselected | `liste`: a real array too, 7 as Sunday, duplicates and any order. `kuerzel`: lower case too, with spaces, duplicates and any order; an unknown code or an empty part makes the value unreadable. Unreadable is never "every day" |
| Active      | `true` or `false`                                                                                                                                                                                                                                | `true`, `false` and the texts `"true"`, `"false"`; anything else is unreadable                                                                                                                                                   |

Empty are `null`, an empty text, `"null"`, `"undefined"` and a placeholder made only of dashes, colons, dots, slashes and spaces with at least one dash, such as `--:--`. `[]` is no placeholder but "no day"; a text with a digit or a letter never is one. The alarm time has no time zone: the data point holds the digits that were set, always in 24 hours, also with 12 hours.

## When the Widget Writes

- **Only when someone operates it.** Never on loading, on inserting, by a timer or by itself: no start value into an empty data point, no correction, no rewriting of `6:30` to `06:30`, no new attempt.
- **When:** the switch writes at once. The wheels and the weekday keys write once when operating rests for a moment, also after a long drag or hold. Turning a wheel back to where it began in the same drag sets nothing. There is no "Apply" button.
- **What:** what you touch is written, even unchanged; what you do not touch is not. With "Switch on when changed", Active = on follows as the last step, only when Active is off.
- **Invalid values** from outside are shown and never overwritten by the widget itself. If you set it afterwards, that is your action, and the widget writes the new value.
- **"Not saved":** if the server refuses or no new value comes back within 5 seconds, the widget shows the reported value again and "Not saved" in the next-ring line until you operate it again or a new value arrives. It does not try again. If only the Active step of "Switch on when changed" fails, the new alarm time stays written and the switch shows "off".
- **Changes from elsewhere** appear at once; when setting, whoever writes last wins.
- **In the editor** the widget writes only where vis-2 lets an operation through, on a locked widget or in the runtime view.

## Operation

- **Time of day:** hour and minute are two wheels. Above and below each number stands its neighbor, the earlier one above, the later one below. **Dragging** turns the wheel: up for later, down for earlier; let go with a swing, it runs on a little. A **tap** brings the neighbor to the middle.
- **Steps:** the minute jumps by the minute step with a carry (06:55 + 5 → 07:00, 23:55 + 5 → 00:00), the hour by 1 round the 24 hours, also with 12 hours (no AM/PM key). A value off the grid, say `06:32` with step 5, jumps to `06:35` or `06:30` with the next step and stands as it is until then.
- **Holding** a neighbor repeats the step after 500 ms every 150 ms, without speeding up; it writes once afterwards.
- **Keyboard:** hour and minute are spin buttons: ↑ and ↓ one step, Home and End to the ends. The neighbors are targets for finger and mouse of at least 44 px, without a tab stop of their own. The weekday keys are one tab stop: the arrows move, Space and Enter toggle.
- **Start value:** if the alarm time is empty or unreadable, the first step starts at now in the time zone of the widget, rounded down to the minute step (00:00 without a known time). Before that the widget writes nothing. If the weekdays are empty or unreadable, no key is pressed; a tap writes that one day.
- **Loading:** while a data point has reported no value yet, at most 5 seconds, wheels, keys and switch are locked for a moment; the focus stays.

## What the Widget Shows

- **The sky at the alarm time:** while the alarm is going to ring, the card shows the sky it will ring under: stars over dark land at night, then the dawn, the sun above the horizon and the bright day. It follows the alarm time while you drag. It is the height of the sun at the next ring, at the location from the ioBroker system settings, without a location by the time of day alone. If the alarm is off, set for no day or has no readable alarm time, the card is quiet and follows the theme.
- **Time of day** large in digits by "12 or 24 hours", without seconds.
- **Weekdays line**, where there are no weekday keys: "every day" for all seven or without a weekdays data point, "no day" for `[]`, "weekend" for Saturday and Sunday, else the short names from the start of the week, three and more days in a row as a span: "Mon–Fri", "Mon, Wed, Fri". The start of the week comes from the ioBroker system settings, else from the language.
- **Next-ring line:** the day the alarm rings next, "today", "tomorrow" or the weekday, under 24 hours with the distance: "tomorrow · in 7 hr 12 min". In Full it stands below the name. It counts in the time zone of the widget, at most seven days ahead. The widget does not skip holidays or vacation.
- **Off:** the next-ring line says "Off", the time of day stands in the quieter neutral tone. If the alarm is set for no day, the line says "no day" beside the weekday keys; otherwise it stays empty, its place stays.
- **Weekday keys** only with a writable weekdays data point, the switch at the top right only with a writable Active.

### When a Value Is Missing

| Situation                                        | Time of day          | Next-ring line                     | Weekdays line         |
| ------------------------------------------------ | -------------------- | ---------------------------------- | --------------------- |
| Alarm time not set (empty or no value after 5 s) | "––:––"              | "Not set", quiet                   | as usual              |
| Alarm time unreadable                            | "––:––"              | "Time unreadable"                  | as usual              |
| Weekdays not set                                 | as usual             | empty                              | "Days not set", quiet |
| Weekdays unreadable                              | as usual             | empty                              | "Days unreadable"     |
| Active empty or unreadable                       | as usual             | counted as if there were no Active | as usual              |
| Time zone unknown or server time missing         | as usual, can be set | empty, place stays                 | as usual              |

- Beside the weekday keys there is only the next-ring line. It then also carries what else stands in the weekdays line: "Days not set" and "Days unreadable", and without a known time the days themselves, say "Mon–Fri".
- Each place holds exactly one message, in this order: "Not saved", unreadable, not set, "Off", then the usual text. Messages stand in the error color, "Not set" quietly in the neutral tone. The panel names the reason.
- If a size stage does not show the place of a message, it takes the place of the lowest line still shown. The size never jumps with it.
- **Data points that cannot be written** (`write: false`) lose their controls instead of turning grey; the room notice says "Not writable, only shown: …". If no data point is writable, the widget is only a display. Without a connection to the server it shows nothing of its own; an attempt to write ends with "Not saved".

### Notices in the Panel

Below the field of each data point stands at most one statement, in this order:

1. **The form does not fit** the type of the data point, or an own pattern has no `HH` or `mm`: nothing is written.
2. **The value is unreadable**, after 5 seconds: it does not fit the form, is no list of weekdays or is neither true nor false.
3. **The data point is missing** or has no value yet, mildly, after 5 seconds: the first operation writes one.

"Switch on when changed" with an unbound or unwritable Active stands in the line of Active. If the browser does not know the time zone or the server reports no time, the panel says in the group "Time": "The widget shows no next occurrence." The room notice names what the size leaves out: switch, setting the time, weekday keys, weekdays line, next-ring line.

## Triggering with a Script

The widget does not ring. A script in the javascript adapter can trigger the alarm like this; `scheduleById` follows a data point with `HH:mm` as a daily schedule and every change of it:

```js
const W = '0_userdata.0.wecker'; // time of day, weekdays and active of the widget

scheduleById(`${W}.tageszeit`, () => {
    if (getState(`${W}.aktiv`).val !== true) return; // off
    let days;
    try {
        days = JSON.parse(getState(`${W}.wochentage`).val); // e.g. [1,2,3,4,5], 0 = Sunday
    } catch {
        return; // empty or unreadable: on no day
    }
    if (!Array.isArray(days) || !days.includes(new Date().getDay())) return;
    setState('0_userdata.0.wecker.ring', true); // your trigger
});
```

- **Weekdays:** `JSON.parse(wochentage).includes(day)` with `new Date().getDay()`, 0 = Sunday as in the widget. `[]` means on no day; without a weekdays data point the alarm holds every day, then drop the check.
- **Minutes:** with the form `minuten` the data point holds a number from 0 to 1439, which `scheduleById` does not take. Then compare every minute with `schedule('* * * * *', …)` whether `getHours() * 60 + getMinutes()` equals the value.
- **Holidays and vacation** are skipped neither by the widget nor by this script. Whoever wants to leave them out also checks a holiday or vacation data point in the script. alarmclock skips them itself; on those days the next-ring line differs from the adapter.
- **Time zone:** the alarm time has no zone, the script rings at 06:30 on the clock of the server. The next-ring line counts in the time zone of the widget; if you set another one there than that of the server, the two mean different moments.
- **alarmclock** reads a data point of its own per weekday below `schedule` with exactly `HH:mm` and switches via `config.enabled`. One widget per weekday with form `HH:mm` fits it; the adapter reads no list of weekdays.

### The Night the Clocks Change

The next-ring line counts like the [Points in Time](En-DateTime-Points-Widget.md): if the alarm time lies in the gap of the spring night, the moment counts as far behind the gap as it lies in it (02:30 → 03:30); in the doubled hour of the autumn night the earlier one counts. The data point keeps `02:30`.

What your trigger does in these nights is up to it, not to the widget. Whether `scheduleById`, a cron or an adapter does not fire at all at 02:30 in the spring night or fires at 03:30, and fires once or twice in the autumn night, is not checked. To be safe, do not put the alarm time into the hour in which the clock changes (in Central Europe between 2 and 3 o'clock).

## Time

| Field                          | Default   | Description                                                                                                                                                         |
| ------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 12 or 24 hours `stundenformat` | `sprache` | For showing and setting. `sprache` = As in the language; `h24` = 24 hours; `h12` = 12 hours. It always writes 24 hours                                              |
| Time zone `zeitzone`           | -         | For the next ring and the start value. Left empty, the time zone of the device applies. See [Time zone](En-DateTime-Day-View-Widget.md#time-zone)                   |
| Time from `zeitquelle`         | `geraet`  | `geraet` = this device, `server` = the ioBroker server, for tablets with a wrong clock. See [Time of the server](En-DateTime-Day-View-Widget.md#time-of-the-server) |

If the browser does not know the time zone or the time of the server is not there yet, the time of day stays visible and can be set; only the next-ring line stays empty.

## Appearance

- **Layout** `ansicht`: `voll` (Full, default) shows the controls where they have room; `einfach` (Simple) shows the alarm without its controls, it is set in the mini dialog then.
- **Only display** `onlyDisplay` locks everything, in the mini dialog too. It only appears while a bound data point is writable.
- **Content inset** `inhaltsabstand` (default 1.5): space between the edge of the card and the content, 0 to 4, as with the [room thermostat](En-Heating-Thermostat-Widget.md#widget-values).

## Size Stages

The widget arranges its parts by its area. It counts with what is bound and writable and with the longest texts of the language, never with a value: the size never jumps with the alarm time, the state, loading or a message.

| Stage  | Content                                                                                                                                                                                                                                                      |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Full   | everything bound: name, next-ring line and switch, time of day with neighbors to turn, weekday keys in one row or as 4 + 3, without them the weekdays line; **Upright** (all below each other) or **Wide** (wheels on the left, lines and keys on the right) |
| Simple | display only: name, time of day, weekdays line, next-ring line, upright or in one row                                                                                                                                                                        |
| Mini   | tile with the time of day, above it the name, below it "Off" or the weekdays line, where it fits                                                                                                                                                             |

- **Controls stand only in Full.** Simple and the tile only show; a tap on the area opens the mini dialog. A grid cell 320 px wide reaches Full with the keys as 4 + 3 when it is high enough.
- **What goes first:** in Simple the next-ring line, then the weekdays line, then the name; on the tile the line below the time of day, then the name. The time of day always stays.
- The time of day grows without a limit, everything else at most to double. Neighbors and weekday keys are never smaller than 44 px, and each key has room for its short name.

## Mini Dialog

If the widget shows less than is set and a control is missing too, there is the mini dialog with the whole alarm in Full, at the start size without content inset. In Full the button "Open the alarm clock" in the top line opens it, in Simple and on the tile a tap anywhere on the area, as do Enter or Space. The tile always opens it while a data point is writable. An alarm without a writable data point has no dialog while everything is visible.

In the editor vis-2 catches the clicks; there you open the dialog on a locked widget, else in the runtime view.

## Colors

The widget has no color fields of its own. While the alarm is going to ring, its colors come from the [sky at the alarm time](#what-the-widget-shows): light text, the chosen weekdays as warm lights on the dark land. If you gave the card a background of its own in the [widget frame](En-Home.md#widget-frame), your background applies and there is no sky. A text color of your own only takes effect without the sky.

The quiet card follows the color rule of the [heating widgets](En-Heating-Thermostat-Widget.md#colors):

- **Control accent** from the primary color: switch and the chosen weekday keys, filled; on an alarm that is off they are filled quietly.
- **Value text:** the name, and the time of day while the alarm is on.
- **Neutral tone:** the lines, the neighbors of the wheels, the unchosen keys and the time of day of an alarm that is off (at least 4.5:1), without dimming.
- **Error color** of the palette, graded to 4.5:1: the messages "Not saved" and "unreadable".

Font and colors come from the theme, see [Theme Studio](En-Theme-Studio.md).

## Frame and Hidden Fields

Header and footer of the frame, the eight frame settings and the hidden common fields behave as with the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). The widget has no card header; the name is its top content line, the header of the frame stays empty by default.

## AI Assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-datetime`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#date-and-time-widgets). Its guide tells it:

- The alarm only sets; a script or an adapter has to trigger it, and holidays or vacation are not skipped.
- It sets only what you ask for. Fields with a colon in their name are notes of the editor and store nothing.
- `tageszeit`, `wochentage` and `aktiv` are data points the widget writes as soon as someone operates it. It leaves them empty unless you name some, and binds only data points meant to be set, such as below `0_userdata` or those of a script, never device data points that mean something else.
- Alarm time, weekdays and switch live in the data points, and it cannot set them. If you name a time or weekdays, it inserts the widget and tells you to set them at the widget once its data points are bound; without named data points it asks which ones it should set.
- It may leave out `tageszeitForm` and `wochentageForm`: the widget then reads the data point as picking it in the editor would have set the form. It sets them only when you name a format; alarmclock needs exactly `HH:mm`, the default, an Echo alarm `HH:mm:ss` and `kuerzel`.
- `wochentage` is a data point of type `string`, `json` or `array` with a JSON list, 0 = Sunday, `[]` means on no day, or with codes such as `MO,TU,WE,TH,FR`; `aktiv` is `boolean` or `mixed`. Without weekdays the alarm holds every day, without Active it is always on.
- If the clock of the tablet is wrong, it sets `zeitquelle` `server`.
- `ansicht` `einfach` shows the alarm without controls, it is set in the mini dialog; `onlyDisplay` only shows.
- It inserts it at the start size 440 × 392 px. Header and footer, content inset and the frame fields it sets only when you explicitly ask for them on this widget; otherwise the frame follows the theme. Whoever means the frame of all widgets says "in the theme".

Example prompts:

- "Put an alarm clock from the widget set `vis-2-widgets-collection-datetime` for 6:30 on weekdays on the view."
- "Put an alarm clock from the widget set `vis-2-widgets-collection-datetime` on the view, labelled 'Weekdays': time in 0_userdata.0.collection-test-states.zeit-datum.wecker.tageszeit, weekdays in 0_userdata.0.collection-test-states.zeit-datum.wochentage.werktags, on/off in 0_userdata.0.collection-test-states.zeit-datum.wecker.aktiv."
- "Put an alarm clock from the widget set `vis-2-widgets-collection-datetime` for 0_userdata.0.collection-test-states.zeit-datum.wecker.minuten on the view; changing it should switch it on, switch 0_userdata.0.collection-test-states.zeit-datum.wecker.aktiv."
- "Put an alarm clock from the widget set `vis-2-widgets-collection-datetime` for 0_userdata.0.collection-test-states.zeit-datum.wecker.tageszeit on the view, in quarter-hour steps and with 24 hours. The tablet's clock is wrong, take the time from the server."
- "Put a plain alarm clock from the widget set `vis-2-widgets-collection-datetime` for 0_userdata.0.collection-test-states.zeit-datum.wecker.tageszeit on the view, display only, it is set in its dialog. Leave its frame as the theme sets it."

With the first prompt the assistant inserts the alarm without data points and asks for them; you set 6:30 and the weekdays at the widget afterwards. Name data points with their full ID. It does not set the form; the widget reads it from the data point.

## Known Limits

- **Triggering:** the alarm only sets. A trigger that skips holidays or vacation (alarmclock) differs from the next-ring line on those days. Timer adapters with JSON plans of their own (time-switch, schedule-switcher, scheduler) are not connected.
- **Clock change:** what `scheduleById`, cron and other triggers do with 02:30 in the nights the clocks change is not checked, see [The night the clocks change](#the-night-the-clocks-change).
- **Echo:** if someone else writes the same data point within 5 seconds, that counts as the confirmation; the display shows its value anyway. If the subscription were lost after a reconnect, a write would say "Not saved"; whether vis-2 reads the values again then is not checked.
- **Holding:** delay and rate when holding a neighbor (500 ms, then every 150 ms) are start values, not tried on a real device.
- **Adapter values:** what alarmclock, alexa2 and the javascript adapter read and write comes from their source code, not from real installations.
- **Weekday names** come from the browser and can differ between browsers.
- **Without a collection theme** text only reaches a contrast of about 4:1, as with all widgets of the collection. In the [Theme Studio](En-Theme-Studio.md) you can choose stronger colors.

## Related Pages

- [Adapters and Formats](En-DateTime-Adapters.md) — which adapter fits which widget
- [Points in Time](En-DateTime-Points-Widget.md) — shows the next alarm of an adapter, such as `runtime.nextAlarm` of alarmclock
- [Clock and Day View](En-DateTime-Day-View-Widget.md) — time zone and time of the server in detail
- [Home](En-Home.md) — common settings and widget frame
- [Theme Studio](En-Theme-Studio.md) — colors, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

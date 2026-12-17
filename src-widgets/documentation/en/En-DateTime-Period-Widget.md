# Period

<img src="../img/collection-datetime-period.png" alt="Period" height="150">

## Description

The widget sets a period from–until and shows whether it is running: a holiday as days, a night rest as times of day, a guest access with date and time. From, Until, the weekdays and the switch live in data points you bind. The widget writes them as soon as someone operates it, and never otherwise.

Freshly inserted, nothing is bound, and the widget says "Not set". Whether the period is running the widget works out itself; it writes that nowhere. What should happen during the period, such as lowering the heating on holiday, is done by a script, see [For Scripts](#for-scripts).

## Requirements and Palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · Date & time", technical name of the set `vis-2-widgets-collection-datetime`.
- **Start size:** 448 × 344 px. It holds the name and the switch, the status line, the bar, From and Until side by side and the duration pills, also with date and time.
- **For From, Until, Weekdays and Active:** data points that are meant to be set, such as under `0_userdata` or created by a script. Never data points of a device that mean something else.
- **Overview:** All date & time widgets, the fitting adapters and a quick start are on [Date & Time Widgets](En-DateTime-Overview.md).

## Settings Hierarchy

This widget uses the **vis-2 settings** and the **common settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is described under [Frame and Hidden Fields](#frame-and-hidden-fields).

Its own settings are in three groups: "Period", "Time" and "Appearance". A field appears as soon as it can have an effect. If a value is missing or something has no room, a line below the field or a notice box at the end of the group names the reason.

## Period

| Field                                           | Default        | Description                                                                                                                               |
| ----------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Name `bezeichnung`                              | -              | Top line of the widget, none when empty. Picking a data point writes no name into it                                                      |
| Kind `art`                                      | `kalendertage` | `kalendertage` = Days; `tageszeiten` = Times of day; `zeitpunkte` = Points in time, see [The Three Kinds](#the-three-kinds)               |
| From `von`                                      | -              | Data point of the beginning                                                                                                               |
| Form `vonForm`                                  | prefilled      | How From is stored, see [Forms](#forms); appears with a data point                                                                        |
| Until `bis`                                     | -              | Data point of the end                                                                                                                     |
| Form `bisForm`                                  | prefilled      | How Until is stored; appears with a data point                                                                                            |
| Weekdays `wochentage`                           | -              | Only with `tageszeiten`: data point with the weekdays on which the period begins                                                          |
| Form `wochentageForm`                           | prefilled      | How the weekdays are stored: `liste` or `kuerzel`, see [Forms](#forms); appears with a data point                                         |
| Active `aktiv`                                  | -              | Data point that switches the period on and off                                                                                            |
| Minute step `minutenschritt`                    | `5`            | Not with `kalendertage`: step of the minutes when setting, `1`, `5`, `10`, `15` or `30`                                                   |
| Show duration pills `dauerPillenZeigen`         | on             | Shows the duration pills on the widget and in the setting panel                                                                           |
| Lock the past `vergangenheitSperren`            | off            | Not with `tageszeiten`: days before today or points in time before now cannot be chosen                                                   |
| Switch on when changed `beimAendernEinschalten` | off            | Appears with Active: switches Active on as soon as someone changes the period. If Active cannot be written, the line below Active says so |
| Only display `onlyDisplay`                      | off            | Shows the period without operation, see [Only Display](#only-display)                                                                     |

Only what has no effect is hidden; hidden fields keep their value. If `art` is bound, all fields stay visible.

## The Three Kinds

| Kind           | From and Until          | valid when                     | Example      |
| -------------- | ----------------------- | ------------------------------ | ------------ |
| `kalendertage` | whole days              | Until on the same day or later | Holiday      |
| `tageszeiten`  | times of day that recur | From and Until differ          | Night rest   |
| `zeitpunkte`   | date and time           | Until after From               | Guest access |

- **The Until day counts.** A holiday from 3 to 5 September runs to the end of the 5th, that is until the 6th begins in the time zone of the widget. An appointment from ical ends differently: there the end is the first day after it. With times of day and points in time Until does not count, the period ends exactly then.
- **Over midnight:** if with times of day Until lies before From, such as 22:00 to 06:00, the period runs over midnight. Until `00:00` means until midnight.
- **Weekdays count for the beginning.** With weekdays a night rest "Mon–Fri 22–6" runs from Friday 22:00 to Saturday 6:00, but not from Sunday to Monday. Without bound weekdays it runs every day, with `[]` on no day.
- **Clock change:** times of day count on the clock of the time zone. In the spring night 02:00–03:00 does not run, in the autumn night 01:30–02:30 runs one hour longer.
- **Change of kind:** From and Until stay the same fields. The widget sets the forms anew from the type of the data points; without a stored data point the form is dropped.

## Forms

The form says how From and Until stand in the data point. When you pick a data point, the widget sets the form and overwrites one already there: first by a hint table that checks the object, otherwise by its type. You type a pattern of your own into the form field.

| Kind           | Forms                                    | own pattern                                      | prefilled                                                                                                                                                                                     |
| -------------- | ---------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kalendertage` | `YYYY-MM-DD` · `DD.MM.YYYY` · `tag`      | with `YYYY`, `MM`, `DD`, without a time          | type number `tag`, otherwise `YYYY-MM-DD`                                                                                                                                                     |
| `tageszeiten`  | `HH:mm` · `HH:mm:ss` · `minuten`         | with `HH` and `mm`, `ss` allowed, without a date | type number `minuten`, otherwise `HH:mm`; `HH:mm:ss` for the time of an Echo alarm or reminder of alexa2 (the ID ends on `.Alarm.<id>.time` or `.Reminder.<id>.time`, type string or `mixed`) |
| `zeitpunkte`   | `iso` · `timestamp` · `YYYY-MM-DD HH:mm` | with date and time                               | type number `timestamp`, otherwise `iso`                                                                                                                                                      |

The weekdays have the forms `liste`, a JSON list with 0 = Sunday (the default), and `kuerzel`, codes with commas such as `MO,TU,WE,TH,FR` (`SU` = Sunday), as an Echo alarm of alexa2 keeps them. If the ID ends on `.recurringDays`, `kuerzel` is prefilled, otherwise `liste`.

If a form is missing, for example after the AI assistant or in an older widget, the widget reads and writes the data point as picking it would have set the form, without storing anything. A stored form stays. Active has no form.

### What Ends Up in the Data Point

| Form               | written                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------- |
| date pattern       | text without a time zone, e.g. `2026-12-25`                                                  |
| `tag`              | midnight of the day in the time zone of the widget, as a number in ms                        |
| time pattern       | text with leading zeros in 24 hours, seconds always `00`: `06:30`                            |
| `minuten`          | minutes since midnight, 0 to 1439; 0 is midnight                                             |
| `iso`              | ISO text in UTC: `2026-09-03T16:00:00.000Z`                                                  |
| `timestamp`        | milliseconds                                                                                 |
| Weekdays `liste`   | JSON text, 0 = Sunday, ascending: `[1,2,3,4,5]`; `[]` = on no day                            |
| Weekdays `kuerzel` | codes from Monday on, upper case, without spaces: `MO,TU,WE,TH,FR`; an empty text for no day |
| Active             | `true` or `false`                                                                            |

- **Whole minutes:** the widget writes points in time and times of day without seconds.
- **Matching types:** patterns and weekdays need a data point of type string or `mixed` (weekdays as `liste` also `json` or `array`), `tag`, `minuten` and `timestamp` one of type number or `mixed`, Active one of type `boolean` or `mixed`. If the form does not match the type, the widget writes nothing, and the line below the field says so.
- **Reading** is more generous: `6:30` under `HH:mm`, weekdays as a real array, with 7 for Sunday, twice or unordered, codes also in lower case and with spaces, Active also as the text `"true"`. An unknown code or an empty part makes the weekdays unreadable, never "every day".
- **Empty** is a data point with `null`, empty text, `"null"` or `"undefined"` or a placeholder made only of dashes, colons, dots, slashes and spaces with at least one dash, such as `--:--`; with `tag` and `timestamp` also with a number of 0 or less. `[]` is no placeholder, a text with a digit or a letter never is one.

## What the Widget Shows

At the top stand the name and on the right the switch, below them the status line, the bar, the fields From and Until and the duration pills.

### Status Line

| Status    | first part              | second part                                                                                      |
| --------- | ----------------------- | ------------------------------------------------------------------------------------------------ |
| running   | "Running until ‹Until›" | "‹Duration› left"                                                                                |
| planned   | "Planned from ‹From›"   | "in ‹Distance› · ‹Length›"                                                                       |
| over      | "Over"                  | "ended ‹Until›"                                                                                  |
| on no day | "On no day"             | -                                                                                                |
| off       | "Off"                   | -                                                                                                |
| not set   | "Not set"               | -                                                                                                |
| invalid   | "Invalid"               | "Until lies before From", "From and Until are the same", "From unreadable" or "Until unreadable" |

- **Order:** invalid comes before not set, that before off, then follow running, planned and over or on no day. "Over" exists only for days and points in time, "On no day" only for times of day with `[]` or unreadable weekdays.
- **Times of day** add "every day" or the weekdays to the first part: "Running until 06:00 · every day", "Planned from 22:00 · Mon–Fri".
- **The status** is worked out by the widget from From, Until, weekdays, Active and the time, in its time zone and anew every minute. It never reads or writes it.

### Bar, Fields and Pills

- **Bar:** days and points in time stand in a window that shows a quarter of the length before and after the period, times of day on a 24-hour axis, over midnight in two pieces. The period lies on a fine line as a strong bar, its elapsed part filled. A bright dot marks now; if now lies outside, it sits at the edge.
- **From and Until** show the reported value, "Not set" or "unreadable". A tap on them opens the [setting panel](#setting-panel).
- **Duration pills** set Until = From + duration: for days 1 day, 1 week, 2 weeks (1 day means Until on From), for times of day 30 min, 1 hr, 8 hr, for points in time 1 hr, 1 day, 1 week. Without a readable From they are inactive; a pill is lit while its duration matches.
- **Switch:** writes Active at once. Switching on is locked while the period is invalid or not set; switching off always works and never clears From or Until. Without Active the period always applies and knows no "Off".

## Setting Panel

A tap on From or Until opens the setting panel, the same on every device. Its title is the name, otherwise "Period". At the bottom, for every kind, stand the duration pills and a hint line.

- **Days:** at the top the heads From and Until with their value, below them a month sheet. The pressed head decides what a tap on a day sets.
- **Points in time:** in addition the time of the pressed end with buttons for earlier and later.
- **Times of day:** no sheet; From and Until side by side, hour and minute as wheels like on the [alarm clock](En-DateTime-Alarm-Widget.md#operation), below them the weekday buttons if weekdays are bound.

### Two Taps

- Opened from From, the first tap sets From and presses Until; the second sets Until. Opened from Until, a tap sets Until.
- A tap before From while Until is pressed becomes the new From. The day of From while Until is pressed gives a period of one day.
- A day with points in time keeps the time of its end.
- For a period across the edge of a month you page between the taps. Two minutes after the last paging the sheet returns to the month of the pressed end.
- **Closing:** ×, Escape or a tap beside it, without asking. There is no "Done"; what is valid is already written.

### First Valid, Then Written

The widget writes as soon as From and Until are valid together, as the sequence From → Until → Active, and only what you touched. A From past the old Until does not push Until along: it stays an open input until Until fits.

- **Open input:** the head of the end says "not saved" and has a dashed outline; the hint line names the next step, such as "Choose Until", and offers "Discard". Closing discards it.
- **Not saved:** if the server rejects or no confirmation comes within 5 seconds, the hint line shows "Write again" and "Discard" in the error colour. Steps before the failure stay written. It is written again only on your tap.
- **Conflict:** if someone else changes From or Until while your open input touches them, the hint line says, for example, "From was changed from outside to … in the meantime. Choosing on overwrites." It locks nothing.
- **Sequence running:** while the sequence is being written, the controls are locked for a moment.
- **Lock the past:** new days before today and points in time before now cannot be chosen. A stored From in the past stays, and Until of a running period can be extended.

## Writing

- **Only when someone operates it.** The widget never writes by itself: no default on inserting or for an empty data point, no correction, no rewriting of `6:30` into `06:30`, nothing on loading, no new attempt.
- **Path:** through the write chain of the collection with `ack: false`. Each value counts as saved as soon as the server reports it with a new timestamp. Switch, pills and a tap on a day write at once, the buttons for earlier and later and the weekdays as soon as you pause briefly.
- **Switch on when changed** adds Active = on as the last step, only if Active is bound and off.
- **Invalid values are never overwritten.** What comes from outside the widget shows as it is: "Invalid" with its cause, the field at fault with an error outline. It is repaired only when you set it.
- **Changes by others** appear at once; when setting, whoever writes last wins.
- **Not saved:** on the widget the second part of the status line shows "Not saved" until you operate it again or a new value arrives. The fields show the reported value meanwhile.
- **In the editor** the widget writes only where vis-2 lets an operation through: on a locked widget or in the runtime view.

## When a Value Is Missing

| Situation                                | Widget                                                   | Line below the field                                                             |
| ---------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------- |
| data point loading                       | empty, at most 5 s; switch and pills locked for a moment | -                                                                                |
| empty                                    | "Not set"                                                | -                                                                                |
| data point missing after 5 s             | "Not set"                                                | "The data point is missing or has no value yet. The first operation writes one." |
| value does not match the form            | "Invalid" with "From unreadable" or "Until unreadable"   | "The value "…" does not fit the form "…"."                                       |
| weekdays unreadable                      | "On no day" with "Weekdays unreadable"                   | "The value "…" is not a list of weekdays."                                       |
| Active empty or unreadable               | switch in the off position, the status without "Off"     | "The value "…" is neither true nor false."                                       |
| form does not match the type or the kind | like unreadable                                          | "The form "…" does not fit …. Nothing is written."                               |

- **One word, one place:** on the widget stands only the word, in the second part of the status line; the line below the field names the reason. Exactly one message stands there: not saved before invalid, that before not set and off.
- **No room for the second part:** then the message stands in place of the From–Until text, otherwise of the name, on the tile in place of the status line. The size stays the same.
- **Not writable:** a data point with `write: false` loses its controls, and the notice box at the end of the group says "Not writable, only shown: …". If none is writable, the widget is a display.
- **Unknown setting:** if this version does not know a stored kind or form, the widget does not read From and Until and never writes them; the line below the field names the setting.
- **Connection lost:** the widget shows nothing of its own for it. A write attempt then fails and shows "Not saved".

## Time

| Field                          | Default   | Description                                                                                                                                                            |
| ------------------------------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 12 or 24 hours `stundenformat` | `sprache` | Not with `kalendertage`. `sprache` = As usual in the language; `h24` = 24 hours; `h12` = 12 hours. It always writes in 24 hours                                        |
| Time zone `zeitzone`           | -         | For the status, for `tag`, patterns with a time and the display. Empty, the time zone of the device applies. See [Time Zone](En-DateTime-Day-View-Widget.md#time-zone) |
| Time from `zeitquelle`         | `geraet`  | `geraet` = this device, `server` = the ioBroker server, for a tablet with a wrong clock. See [Time of the Server](En-DateTime-Day-View-Widget.md#time-of-the-server)   |

- **Times of day have no time zone:** the digits set are written and shown; only the status is worked out in the time zone of the widget.
- **If the browser does not know the time zone,** the widget shows no status. Days of the form `tag` and points in time show "–" with "Time zone unknown" and cannot be set; date patterns and times of day stay settable.
- **If the time of the server is not there yet,** only the statuses that need no clock stand (invalid, not set, off); instead of the others stands "–".

## Appearance

- **Layout** `ansicht`: `voll` (Full, default) shows the controls where they have room. `einfach` (Simple) shows the period without controls; it is set in the mini dialog then.
- **Content inset** `inhaltsabstand` (default 1.5): space between the card edge and the content, 0 to 4, as with the [Room Thermostat](En-Heating-Thermostat-Widget.md#widget-values).

### Only Display

"Only display" `onlyDisplay` locks all controls, also in the mini dialog. The field appears only while at least one bound data point is writable. The notice box "Not writable" does not appear for it; it applies only to data points with `write: false`.

## Size Stages

The widget arranges itself by its area and counts with the longest text of its kind in the language. So the size never jumps with the value, the status, loading or a message.

| Stage  | Content                                                                                                              |
| ------ | -------------------------------------------------------------------------------------------------------------------- |
| Full   | name with switch, status line with second part, From and Until side by side or stacked; bar and pills while they fit |
| Simple | display only: name, status line, From–Until as text                                                                  |
| Mini   | tile with the first part of the status line, the name above it where it fits                                         |

- **Full** stands upright (status line, the fields below it) or across (status line, fields and switch in one row). A section of 320 px width reaches Full with stacked fields.
- **What goes first:** bar and pills, then the second part of the status line, the From–Until text, the name. The status line is never shortened.
- **Bar and pills** do not count as content: if they are missing, no mini dialog opens for it, and the notice box does not name them.

## Mini Dialog

If the widget shows less than is set, there is the mini dialog; it shows Full. A missing control counts as less.

- **Simple and tile** only show; a tap on the whole area opens the mini dialog, from there a tap on From or Until opens the setting panel. Escape closes only the top level.
- **In Full with parts missing** a button "Open period" in the top line opens the dialog.
- **Display only** (no data point writable): no dialog while everything is visible.

In the editor vis-2 intercepts the clicks; there you open the dialog on a locked widget, otherwise in the runtime view.

## Colors

The widget has no colour fields of its own. Font and colors come from the theme, see [Theme Studio](En-Theme-Studio.md), or from the text fields of the widget. The status line stands in the colour of the values, "Off", "Over" and "Not set" in the calmer neutral level, a cause in the error colour. Switch, buttons, heads and pills carry the accent colour of operation; in the bar the period is in its tint, the past part of a running period in the full colour. The setting panel stays opaque also under glass.

## Frame and Hidden Fields

Header and footer of the frame, the eight frame settings and the hidden common fields behave as with the Room Thermostat, see [Frame and Hidden Fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). The header of the frame stays empty by default; the name is carried by the name field as the top line of the content.

## For Scripts

The widget only sets the period. What should happen during it a script reads from the data points. With the form `YYYY-MM-DD` it compares texts, without a time zone:

```js
const today = formatDate(new Date(), 'YYYY-MM-DD');
const from = getState('0_userdata.0.urlaub.von').val;
const until = getState('0_userdata.0.urlaub.bis').val;
const active = getState('0_userdata.0.urlaub.aktiv').val;
if (active && from <= today && today <= until) {
    // The holiday is running today, the Until day counts.
}
```

- **`today <= until`** includes the Until day, matching the widget. `formatDate` of the javascript adapter works out `today` in the time zone of the server.
- **`tag` and the time zone:** `tag` stores midnight in the time zone of the widget. If the server runs in another time zone, a script may read the day before from it. The default `YYYY-MM-DD` avoids that.
- **Times of day:** if Until lies before From, the period runs over midnight. The weekdays apply to the day on which it begins; `JSON.parse(wochentage)` returns the list, 0 = Sunday.
- **Status:** the widget writes to no data point whether the period is running; the script works it out itself.

### Triggering at the Beginning and End

The widget triggers nothing. This script in the javascript adapter does it for times of day, also over midnight. It remembers in the data point `laeuft` whether the period is running, and acts when that changes:

```js
const Z = '0_userdata.0.nachtruhe'; // From, Until, weekdays and active of the widget

function isRunning() {
    if (getState(`${Z}.aktiv`).val !== true) return false; // off
    const from = getState(`${Z}.von`).val; // e.g. "22:00"
    const until = getState(`${Z}.bis`).val; // e.g. "06:00"
    if (!from || !until || from === until) return false; // not set or invalid
    const now = new Date();
    const clock = formatDate(now, 'hh:mm');
    const overnight = until < from;
    const sinceYesterday = overnight && clock < until;
    if (!sinceYesterday && (clock < from || (!overnight && clock >= until))) return false;
    let days;
    try {
        days = JSON.parse(getState(`${Z}.wochentage`).val); // e.g. [1,2,3,4,5], 0 = Sunday
    } catch {
        return false; // unreadable: on no day
    }
    const begin = (now.getDay() + (sinceYesterday ? 6 : 0)) % 7; // the day on which it began
    return Array.isArray(days) && days.includes(begin);
}

function check() {
    const running = isRunning();
    if (getState(`${Z}.laeuft`).val === running) return; // nothing changed
    setState(`${Z}.laeuft`, running, true);
    if (running) {
        log('Beginning'); // your action here, e.g. turn the heating down
    } else {
        log('End'); // your action here, e.g. turn the heating up
    }
}

createState(`${Z}.laeuft`, false, { type: 'boolean', role: 'indicator', read: true, write: false });
schedule('* * * * *', check); // every minute
on({ id: ['von', 'bis', 'wochentage', 'aktiv'].map(name => `${Z}.${name}`), change: 'ne' }, check); // at once after setting
```

- **When it triggers:** at the minute of From and Until, and at once when someone sets the period or turns it off and on. Turning it off while it runs is therefore an end.
- **Restart:** `laeuft` is kept. If the script restarts, it does not trigger again; if it missed the beginning or the end, it makes up for it in the next minute. If both fall into the pause, nothing happens.
- **`laeuft`** is created by the script. Blockly, another adapter or a widget on the view can follow the data point too.
- **Data points:** the script reads the forms `HH:mm` and `liste`. If a data point is not bound, its query is left out: without Active the first line of `isRunning()`, without weekdays everything from `let days` on; `return true;` takes its place.
- **Days:** if `isRunning()` returns `active === true && from <= today && today <= until` from the example above instead, the same script triggers at the beginning of the From day and after the end of the Until day.
- **Time zone and clock change:** the clock of the server counts. Only if From or Until lies in the hour in which the clocks change (in Central Europe between 2 and 3 o'clock) does the script differ from the widget in those two nights, and in autumn it may trigger twice.

## AI Assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-datetime`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#date-and-time-widgets). Its guide tells it:

- It sets only what you ask for. Fields with a colon in their name are notes of the editor and store nothing. `bezeichnung` is the top line.
- It sets `art` first: `kalendertage` (default) for whole days, the Until day counted in, `tageszeiten` for times of day, also over midnight, `zeitpunkte` for date and time.
- `von`, `bis`, `wochentage` and `aktiv` are data points the widget writes as soon as someone operates it. It leaves them empty unless you name some, and binds only data points that are meant to be set, such as under `0_userdata` or of a script, never data points of a device that mean something else.
- Beginning, end, weekdays and switch live in the data points, not in the widget, and it cannot set them. If you name a period, it inserts the widget, tells you to set it at the widget, and asks for the data points if you named none.
- It may leave out `vonForm`, `bisForm` and `wochentageForm`: the widget then reads them from the data point, as picking it would have set them. It sets them only if you name a format.
- `wochentage` is a data point of type string, `json` or `array` with a JSON list, 0 = Sunday, or with codes such as `MO,TU,WE,TH,FR`, only for `tageszeiten`; the weekday counts for the beginning. `aktiv` is a data point of type `boolean` or `mixed`.
- It takes `zeitquelle` `server` for a tablet whose clock is wrong. `onlyDisplay` shows the period without operation; `ansicht` `einfach` shows it without controls, it is set in the mini dialog then.
- It inserts it at the start size of 448 × 344 px. It sets header and footer, the content inset and the frame fields only if you explicitly ask for them on this widget; otherwise the frame follows the theme. If you mean the frame of all widgets, say "in the theme".

Example prompts:

- "Put a vacation period from the widget set `vis-2-widgets-collection-datetime` on the view."
- "Put a period 'Vacation' from the widget set `vis-2-widgets-collection-datetime` on the view, from 0_userdata.0.urlaub.von until 0_userdata.0.urlaub.bis, on/off in 0_userdata.0.urlaub.aktiv."
- "Put a night rest from the widget set `vis-2-widgets-collection-datetime` on the view, as times of day from 0_userdata.0.nachtruhe.von until 0_userdata.0.nachtruhe.bis, weekdays in 0_userdata.0.nachtruhe.wochentage."
- "Put a period from the widget set `vis-2-widgets-collection-datetime` for the guest access on the view, with date and time from 0_userdata.0.gastzugang.von until 0_userdata.0.gastzugang.bis, without duration buttons and without times in the past."
- "Put a period from the widget set `vis-2-widgets-collection-datetime` from 0_userdata.0.urlaub.von until 0_userdata.0.urlaub.bis on the view, only to look at, nobody should change it. Leave its frame as the theme sets it."

Name the data points with their full ID. Without a data point named the period stays empty; you set From and Until at the widget afterwards.

## Known Limits

- **Time zone with `tag`:** `tag` means midnight in the time zone of the widget. A script on a server in another time zone may read a different day. The default `YYYY-MM-DD` avoids that.
- **Confirmation:** if someone else writes the same data point within 5 seconds, that counts as the confirmation; the widget shows its value anyway. If vis-2 does not read the values anew after a reconnect, a write would be called "Not saved"; whether it does is not checked.
- **No longest duration:** the widget does not limit the length of a period. The minute step only grades the setting; a value off the grid stands as it is.
- **Without a collection theme** text only reaches a contrast of about 4:1, as with all widgets of the collection. In the [Theme Studio](En-Theme-Studio.md) you can choose stronger colors.

## Related Pages

- [Adapters and Formats](En-DateTime-Adapters.md) — which adapter fits which widget
- [Clock and Day View](En-DateTime-Day-View-Widget.md) — time zone and time of the server in detail
- [Home](En-Home.md) — common settings and widget frame
- [Theme Studio](En-Theme-Studio.md) — colors, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

# Points in Time

<img src="../img/collection-datetime-points.png" alt="Points in Time" height="150">

## Description

The widget shows a list of entries. Each reads one data point and shows how long something still takes or how long ago it was: when the paper bin is collected, how long the washing machine still runs, when the sun sets, how long a window has been open, when the holiday in the calendar begins. The distance counts on by itself every minute, also when the data point does not change.

Freshly inserted it has no entries and says "No entries". When you choose a data point for an entry, the widget sets how it reads it by the object. It only reads data points and never writes any.

## Requirements and Palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · Date & time", technical name of the set `vis-2-widgets-collection-datetime`.
- **Start size:** 560 × 320 px. It has room for five entries with icon, second line, progress and warning threshold in one column.
- **For entries:** data points with a point in time, a remaining time or a value whose last change counts, e.g. from trashschedule, the javascript adapter (astro times) or a household appliance, or a list of appointments from ical.
- **Overview:** All date & time widgets, the fitting adapters and a quick start are on [Date & Time Widgets](En-DateTime-Overview.md).

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in three groups: "Entries", "Time" and "Appearance". A field of an entry appears as soon as it can have an effect. If a value is missing or something has no room, a notice box in the group names the reason.

## Entries

| Field                          | Default | Description                                                              |
| ------------------------------ | ------- | ------------------------------------------------------------------------ |
| Order `reihenfolge`            | `fest`  | `fest` = As in the list; `zeit` = By time, see [Order](#order)           |
| Second line `unterzeileZeigen` | on      | Below each name the point in time itself, e.g. "Tue, Sep 8" or "2:47 PM" |
| Entries `eintragAnzahl`        | 0       | The list of entries, 0 to 99                                             |

### The List in the Panel

The list field adds, clones, deletes and moves entries; the order in the panel is the order of the lines. Each line of the list shows the name at the top (empty "Entry 2") and below it the data point, shortened at the front, with `termin` followed by the search word, or "no data point". Below the list stand the fields of the chosen entry.

- **Empty list:** a notice box names data points that fit: collection days (trashschedule, `nextDate` of each bin), astro times (javascript), remaining times of household appliances, appointment lists (ical, `data.table`), and "since" for windows and motion.
- **Unreadable entries:** if an entry has been unreadable for 5 seconds or its data point is missing, a notice box right below the list names number, name and reason, e.g. "Entry 2 (Washing machine): No unit is chosen." At most five lines, then "and 3 more".
- **Several widgets selected:** if they have different lists, the list field locks its buttons and says so.

### Fields of an Entry

Entry n stores its fields with its number: `bezeichnung1`, `datenpunkt1` …, with a suffix the number stands before it (`warnschwelle1Einheit`).

| Field                                        | Default     | Description                                                                                                                     |
| -------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Name `bezeichnung1`                          | -           | Left empty, the entry is called "Entry 1". Choosing the data point fills in the object name if the field is empty               |
| Icon `symbol1`                               | -           | An icon to the left of the name, none by default                                                                                |
| Data point `datenpunkt1`                     | -           | The one data point the entry reads                                                                                              |
| Meaning `deutung1`                           | `zeitpunkt` | How the entry reads the data point, see [Meanings](#meanings)                                                                   |
| From the comment `ausKommentar1`             | off         | Only with `zeitpunkt`: reads the point in time from the comment of the data point, see [From the comment](#from-the-comment)    |
| Form `form1`                                 | -           | Only with `zeitpunkt` without the comment: `timestamp`, `iso`, `tag` or a pattern, see [Point in time](#point-in-time)          |
| Unit `einheit1`                              | -           | Only with `restdauer`: `ms`, `s`, `min`, `h` or `h:mm`                                                                          |
| Total duration `gesamtdauer1`                | -           | Only with `restdauer`: data point with the whole duration in the same unit, for the progress                                    |
| Search word in the title `suchwort1`         | -           | Only with `termin`: a part of the title, empty means every appointment, see [Appointment from a list](#appointment-from-a-list) |
| Resolution `aufloesung1`                     | `auto`      | `auto` = Automatic; `tage` = Days; `sekunden` = Seconds, see [Resolution](#resolution)                                          |
| When over `nachAblauf1`                      | `weiter`    | `weiter` = Keep counting; `fertig` = The word alone; `ausblenden` = Hide, see [When over](#when-over)                           |
| Condition `bedingung1`                       | `immer`     | Only with "since": `immer` = Always; `wahr` = While true; `unwahr` = While false                                                |
| Warning threshold `warnschwelle1`            | -           | A number above 0, empty means off, see [Warning threshold](#warning-threshold)                                                  |
| Unit of the threshold `warnschwelle1Einheit` | `min`       | `min` = Minutes; `h` = Hours; `d` = Days                                                                                        |

What has no effect is not shown: "From the comment" and "Form" only with a point in time, "Unit" and "Total duration" only with a remaining time, "Search word in the title" only with an appointment, "Condition" only with "since", "Resolution" not with a calendar day, "When over" not with a time of day. Depending on the meaning, the warning threshold is called "Warn when at most" or "Warn after".

## Meanings

| Meaning                                  | reads                                                                 | shows                                                        |
| ---------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------ |
| `zeitpunkt` = Point in time              | the value as a point in time                                          | how long it still takes or how long ago it was               |
| `restdauer` = Remaining time             | the value as the time left until an end                               | how long it still runs, then "done"                          |
| `aenderung` = Since the last change      | when the value last changed (`lc`)                                    | "for 12 min", such as an open window                         |
| `aktualisierung` = Since the last update | when the data point was last written (`ts`), even with the same value | "3 min ago", such as the last motion                         |
| `termin` = Appointment from a list       | the value as a list of appointments, such as `ical.0.data.table`      | how long until the next matching appointment, then "running" |

### Point in Time

| Form        | Value                                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------------------- |
| `timestamp` | a number: below 10¹¹ seconds, otherwise milliseconds                                                              |
| `iso`       | an ISO text such as `2026-09-07T10:00:00Z`                                                                        |
| `tag`       | a number that stands for a calendar day, as trashschedule writes the next collection day (midnight of the server) |
| pattern     | the text with `YYYY`, `MM`, `DD`, `HH`, `mm` and `ss`, e.g. `DD.MM.YYYY HH:mm`                                    |

- **Calendar day:** `tag`, a pattern or an ISO text without a time mean a whole day. The entry then counts days ("today", "tomorrow", "4 days"), and the day is over only after its end.
- **Time of day:** a pattern without a date, e.g. `HH:mm:ss`, means its next occurrence in the time zone of the widget: today as long as the time has not passed, otherwise tomorrow. A time of day never runs out.
- **Time zone:** the widget reads patterns and times of day in the time zone of the widget; numbers and ISO texts with a zone are unambiguous.
- **AM and PM:** if the value ends on AM or PM, such as `08:06 PM` or `12/24/2026, 06:05 PM`, the pattern with `HH` reads it, here `HH:mm` and `MM/DD/YYYY, HH:mm`. 12 AM is midnight, 12 PM noon.
- **Unreadable:** a value that does not fit the form shows "–", and the panel names the reason.

### From the Comment

The javascript adapter writes only the time into the value of its astro data points (`javascript.0.variables.astro.sunset` and so on), such as `19:49:12`, and the full point in time in UTC into the comment (`c`). With "From the comment" the entry reads the comment, always as an ISO text; the widget sets this by itself when you choose an astro data point.

- The web adapter 9.7.0 passes the comment on. Whether it arrives in the built widget after a reload is not checked. If the entry shows "–" and the panel reports "The comment of the data point holds no point in time.", switch "From the comment" off; the form `HH:mm:ss` is already there.
- Without the comment the entry reads the time in the value as a time of day in the time zone of the widget. Whether the javascript adapter writes the time of the server or UTC there with its setting `formatHoursMinutesSeconds` is not checked. If the time is hours off, switch the comment back on.

### Remaining Time

- **Units:** `ms`, `s`, `min`, `h` or `h:mm` for a text such as `1:25`, optionally with seconds `1:25:30`. A unit may follow the seconds, such as `00:04:59 min`; without seconds it may not, because `4:59 min` means minutes and seconds.
- **End:** the moment the data point was written (`ts`) plus the duration. The widget counts on by itself, also when the appliance writes the remaining time only rarely.
- **Run out:** 0, `0:00` or less. The entry then shows "done 12 min ago" from the last change (`lc`); without it, only "done".
- **Progress:** with a total duration a bar below the value shows how much is already over, full when it runs out. Without a readable total duration its place stays empty.
- **Not covered:** a remaining time from two data points for hour and minute, as lg-thinq writes it, and ISO durations such as `PT1H25M`.

### Since the Last Change or Update

- **Where the time comes from:** `lc` and `ts` are set by the process that writes the data point, by its clock. The widget compares them with the clock of the device. If the clock of the tablet is wrong, "since" is wrong by exactly that error. Then set "Time from" to "the ioBroker server" (`zeitquelle` `server`), see [Time](#time); then it is right to about a second.
- **Condition:** `wahr` shows the entry only while the value is true (`true`, `"true"` or a number other than 0), such as an open window; `unwahr` only while it is not. Otherwise it behaves as if hidden.
- "since" never runs out.

### Appointment from a List

The entry reads a whole list of appointments and shows **one** of them: the next whose title matches the search word. As the data point choose `ical.0.data.table` or a [list of your own from a script](En-DateTime-Day-View-Widget.md#appointments-from-a-script).

| Situation                             | Value                          | Second line                                   |
| ------------------------------------- | ------------------------------ | --------------------------------------------- |
| appointment ahead                     | "42 min", "tomorrow", "9 days" | its start: "2:47 PM", "Mon, Sep 21"           |
| all-day appointment that starts today | "today"                        | the date                                      |
| appointment running                   | "running"                      | its end: "until 3:30 PM", "until Sat, Sep 26" |
| no matching appointment               | "none"                         | empty                                         |

- **Search word in the title:** a part of the title is enough, upper and lower case do not matter: "holiday" also finds "Summer holidays". Without a search word every appointment of the list counts.
- **Name:** without a name of its own the title of the appointment shown stands there and changes with it. While none matches, the search word stands there, without one "Appointment".
- **Which appointment:** the same order as in the [Day View](En-DateTime-Day-View-Widget.md). What is still to come today stands before what is already running; what runs for several days stands after the days to come.
- **Several appointments:** create one entry per subject, each with its search word. The Day View and the Calendar show a list of all appointments.
- **Hiding:** `nachAblauf1` `ausblenden` hides the entry while the list holds no matching appointment. An appointment is never "over" here: the next one follows.
- **How far ahead:** ical delivers only 7 days by default. For a countdown to a holiday, set more days in the ical instance, see [Appointments from ical](En-DateTime-Calendar-Widget.md#appointments-from-ical).
- **Outdated list:** if nothing is to come and the list has not been written for 24 hours, the entry shows "–", and the panel names the day it was last written. So a script must write it at least once a day.

### Prefill When Picking

When you choose a data point, the widget sets meaning, form, comment and unit once by the object. It recognises by the object, never by the name of the adapter; the first matching line wins.

| recognises                | on the object                                                                                                                                                                                              | sets                                                               |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Astro time                | type text, the ID ends in `astro.sunset`, `astro.sunrise` or one of the other 12 astro names                                                                                                               | `zeitpunkt`, from the comment, form `HH:mm:ss`                     |
| Collection day            | role `date`, type number, the ID ends in `.nextDate`, `.next.date` or `.nextAfter.date`                                                                                                                    | `zeitpunkt`, form `tag`                                            |
| Rise and set              | type text, the ID ends like `.forecast.day0.sunrise` (also `sunset`, `moonrise`, `moonset`, `solar_noon`) or on `.Sun_in`, `.Sun_mid`, `.Sun_out`, `.Moon_in`, `.Moon_out`                                 | `zeitpunkt`, form `HH:mm`, for `.Sun_in` and the others `HH:mm:ss` |
| Time of day               | type text, unit `hh:mm`, role neither `level.timer` nor `value.timer` (such as a switching time)                                                                                                           | `zeitpunkt`, form `HH:mm`                                          |
| Remaining time            | unit `s`, `sec`, `seconds`, `min`, `minutes`, `h` or `hours`; `hh:mm` only with role `level.timer` or `value.timer`; `ms`, `msec` or `milliseconds`, unless the role is `value.time` or starts with `date` | `restdauer` with this unit                                         |
| Point in time as a number | type number without a duration unit                                                                                                                                                                        | `zeitpunkt`, form `timestamp`                                      |
| Point in time as text     | type text, role starts with `date`                                                                                                                                                                         | `zeitpunkt`, form `iso`                                            |
| List of appointments      | type array or JSON, or type text with role `list` or `json`                                                                                                                                                | `termin`                                                           |
| otherwise                 | –                                                                                                                                                                                                          | `zeitpunkt` without a form: "–" until you choose a form            |

Another data point brings its own prefill. A name that is set stays; for a collection day below `type.<bin>` the name of the bin goes in, for a list of appointments it stays empty so that the title of the appointment stands there. If meaning, form or unit are missing, for instance after the AI assistant, the widget reads the data point as picking it would have set them, without storing anything.

## Collection per Bin

Create an entry of its own for each bin, with the data point `trashschedule.0.type.<bin>.nextDate`. The widget sets it to `zeitpunkt` with form `tag`: the entry shows "today", "tomorrow" or "4 days", the second line the date.

- trashschedule 6.0.0 keeps a collection of today until 6 PM and then jumps to the next one. Until then it says "today".
- `next.date` works as well, but shows the next collection of any bin; which one, the entry does not say.
- The widget does not read `daysLeft`, `color` and `completed`. It counts the days itself, and there is no color per entry.
- trashschedule writes "no date" as 0; the entry then shows "none".

## What a Line Shows

On the left the icon, beside it the name above the second line, on the right the distance above the progress. All values are the same size.

### Distance

- **Still ahead of now** the distance stands without a word: "42 min", "3 hr 12 min", "tomorrow", "23 days".
- **Behind now** the word depends on the meaning: "for 12 min" (change), "3 min ago", "yesterday" or "3 days ago" (update and a past point in time), "done 12 min ago" (remaining time run out). Under a minute it says "just now".
- **From 1000 days on** "999+" stands instead of the number, in either direction.
- **Second line:** today only the time, otherwise short date and time, in another year with the year; a calendar day only with the date, a remaining time with its end, "since" with the moment of the change.

### Resolution

| Resolution | ahead of now                                                 | behind now                                  |
| ---------- | ------------------------------------------------------------ | ------------------------------------------- |
| `auto`     | under 1 hr minutes, up to 24 hr hours and minutes, then days | the same, rounded down                      |
| `tage`     | always days: "today", "tomorrow", "4 days"                   | "yesterday", "3 days ago"                   |
| `sekunden` | `41:30`, from 1 hr `1:05:13`, from 24 hr as `auto`           | "3 min 20 s ago", from 1 hr without seconds |

Ahead of now it rounds up, behind now down; at most two units stand there. Seconds are meant for one running countdown, such as the last minutes of an appliance. They count anew every second; so set them only where you want to read them.

### When Over

A remaining time is over at 0, a point in time when it has passed, a calendar day after its end.

- `weiter` keeps counting: "3 min ago", "done 12 min ago".
- `fertig` shows only the word: "over" or "done", without a number.
- `ausblenden` hides the entry, also while it is empty or no appointment of its list matches. The others move up, the place stays at the end.

The width of the value column follows the longest text an entry can show: with `weiter` that is "done 23 hr 59 min ago", with `fertig` only "done". So `weiter` makes the value column wide and `fertig` narrow, and narrow values get larger.

### Warning Threshold

An amount with a unit, e.g. 1 `h`. With `zeitpunkt`, `restdauer` and `termin` the entry warns as soon as at most that much is left, with "since" as soon as it is at least that long ago. With a calendar day whole days count: 0 `d` means today, 1 `d` from tomorrow on. Then the value stands in a tinted capsule with a triangle in the message color. Once over, and while an appointment is running, the entry does not warn.

### Order

With `zeit` the entries ahead of now come first, the nearest at the top, then those behind now, the most recent at the top, among them running appointments by their start, last empty and unreadable ones in the order of the list. A calendar day stands at the start of its day. On a tie the list decides. An entry without a name is always called by its number in the list, an appointment by its title.

### When a Value Is Missing

| Situation                                                                                                       | Value in the line     |
| --------------------------------------------------------------------------------------------------------------- | --------------------- |
| no data point chosen                                                                                            | "–", without a notice |
| value not there yet                                                                                             | empty, at most 5 s    |
| data point missing after 5 s                                                                                    | "–"                   |
| `null`, empty text, `"null"`, `"undefined"`, a placeholder such as `--:--`, a point-in-time number of 0 or less | "none"                |
| list of appointments without a matching one                                                                     | "none"                |
| list of appointments missing, empty text, no list or outdated                                                   | "–"                   |
| value does not fit the form, no form, no unit                                                                   | "–"                   |
| remaining time 0 without the moment of the last change                                                          | "done"                |

A placeholder is made only of dashes, colons, dots, slashes and spaces and has at least one dash: `--:--`, `-`, `--.--.----`. open-meteo-weather, for one, reports a day without a moonrise this way; the entry then shows "none" instead of "–". A text with a digit or a letter never is a placeholder and stays unreadable if it does not fit the form. The widget does not read the quality (`q`), and there is no age limit. "No entries" appears with an empty list, "Nothing right now" when all entries are hidden.

## Time

| Field                          | Default   | Description                                                                                                                                                               |
| ------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 12 or 24 hours `stundenformat` | `sprache` | Only for the second line. `sprache` = As in the language; `h24` = 24 hours; `h12` = 12 hours                                                                              |
| Time zone `zeitzone`           | -         | For calendar days, times of day, patterns and the second line. Left empty, the time zone of the device applies. See [Time zone](En-DateTime-Day-View-Widget.md#time-zone) |
| Time from `zeitquelle`         | `geraet`  | `geraet` = this device, `server` = the ioBroker server. See [Time of the server](En-DateTime-Day-View-Widget.md#time-of-the-server)                                       |

If the browser does not know the time zone, calendar days, times of day and second lines are missing. If the time of the server has not come yet, the widget shows no distances. The panel says both.

## Appearance

- **Layout** `ansicht`: `voll` (Full, default) allows all size stages, `einfach` (Simple) shows only name and value of each entry, without icon, second line and progress.
- **Content inset** `inhaltsabstand` (default 1.5): space between the edge of the card and the content, 0 to 4, as with the [room thermostat](En-Heating-Thermostat-Widget.md#widget-values).

## Size Stages

The widget arranges the entries by its area and first shows as much as possible, then the values as large as possible. It reckons with all entries of the list, also hidden and empty ones, and with the longest text each can show. So the size never jumps with the day, on loading, with a warning or after the end.

- **List:** lying lines in one or more columns.
- **Grid:** standing lines in rows, icon and name above value, progress and second line. A field 320 px wide reaches Full, if need be as a grid in one column.

| Stage  | Content                                                                                |
| ------ | -------------------------------------------------------------------------------------- |
| Full   | everything that is set up; the icon as long as it fits                                 |
| Simple | without the second line, then without progress, then entries from the back down to one |
| Mini   | tile with the first visible entry, name above value                                    |

**What goes first:** icon, second line, progress, entries from the back in the order that applies. The value of every line shown and the warning capsule always stay. On the tile the name gets smaller and goes last, the value never. On a narrow tile a long value breaks onto two lines where it grows clearly by that.

## Mini Dialog

If the widget shows less than is set up, a tap anywhere on the card opens the Mini dialog with all entries, and so do Enter or Space. On the tile a small symbol beside the name shows this. What does not fit there you reach by scrolling. Missing entries, second lines, progress and the name on the tile count; a missing icon or a hidden entry opens no dialog. There is no tap on single lines.

In the editor vis-2 catches the clicks; there you open the dialog on a locked widget, otherwise in the runtime view.

## Colors

The widget has no color fields of its own and no color per entry. Font and colors come from the theme, see [Theme Studio](En-Theme-Studio.md), or from the text fields of the widget. Name, value and progress stand in the color of the values, icon, second line and what is over in the quieter neutral tone, the warning capsule in the message color.

## Frame and Hidden Fields

Header and footer of the frame, the eight frame settings and the hidden common fields behave as with the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). The widget has no name of its own in its content; use the header of the frame for that.

## AI Assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-datetime`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#date-and-time-widgets). Its guide tells it:

- It sets only what you ask for. `eintragAnzahl` counts the entries; entry n stores its fields with its number (`bezeichnung1`, `datenpunkt1` …, `warnschwelle1Einheit`), the fields `datenpunkt` and `gesamtdauer` without a number stay empty.
- It may leave out meaning, form, comment and unit: the widget then reads the data point as picking it in the editor would have set them. It sets them only if you ask for another reading.
- It binds a list of appointments only if you name it: appointments are private.
- You choose an icon yourself in the editor; it leaves it empty.
- "Since the last change" and "update" count by the clock of the process that wrote the data point. If the clock of the device may be wrong, it sets `zeitquelle` `server`.
- Seconds exist only with `aufloesung1` `sekunden`, meant for one running countdown.
- `nachAblauf1` `weiter` makes the value column wider than `fertig`.
- It inserts it at the start size of 560 × 320 px. It sets header and footer, the content inset and the frame fields only if you explicitly ask for them on this widget; otherwise the frame follows the theme. If you mean the frame of all widgets, say "in the theme".

Example prompts:

- "Put a widget from the widget set `vis-2-widgets-collection-datetime` on the view that shows when the paper bin is collected. The state is trashschedule.0.type.papier.nextDate."
- "Put a display of the remaining time of the washing machine from the widget set `vis-2-widgets-collection-datetime` on the view: remaining time 0_userdata.0.waschmaschine.restzeit, whole duration 0_userdata.0.waschmaschine.gesamtdauer."
- "Put a widget from the widget set `vis-2-widgets-collection-datetime` on the view that shows how long the window has been open, only while it is open. The state is 0_userdata.0.kueche.fenster."
- "Put a countdown with seconds for 0_userdata.0.backofen.restzeit from the widget set `vis-2-widgets-collection-datetime` on the view. The tablet's clock is wrong, take the time from the server."
- "Put a widget with two entries from the widget set `vis-2-widgets-collection-datetime` on the view: 'Sunset' from javascript.0.variables.astro.sunset and 'General waste' from trashschedule.0.type.restmuell.nextDate, sorted by time. Leave its frame as the theme sets it."
- "Put a countdown to the next holiday from the widget set `vis-2-widgets-collection-datetime` on the view. The appointments are in ical.0.data.table, the title contains 'Holiday'."

Name the data points with their full ID. How the assistant set meaning and form you see afterwards in the panel; the widget reads them also without.

## Known Limits

- **Wrong clock of the device:** "since" depends on the clock of the process that wrote the data point. With `geraet` and a tablet clock that is wrong it is wrong; then take `server`.
- **Remaining time written late:** a remaining time counts from the moment it was written. If the adapter writes late, the end is off by that delay.
- **Forms not covered:** two data points for one remaining time (lg-thinq) and ISO durations.
- **Wrong meaning:** if a small number is read as a point in time, the entry shows "999+ days ago" with 1 January 1970 below. That is true for the meaning set; there is no notice.
- **Appointments only as far as the list reaches:** an appointment beyond the days ical delivers does not count yet; until then the entry shows "none".
- **ISO text without a time:** that it has no time only the value shows. The field "Resolution" stays visible and has no effect.
- **Values of the adapters:** what trashschedule, homeconnect, miele, heatingcontrol and the javascript adapter write comes from their source code, not from real installations.
- **Abbreviations** such as "min", "hr" or "days" and the names of months come from the browser and can differ between browsers.
- **Without a collection theme** text only reaches a contrast of about 4:1, as with all widgets of the collection. In the [Theme Studio](En-Theme-Studio.md) you can choose stronger colors.

## Related Pages

- [Adapters and Formats](En-DateTime-Adapters.md) — which adapter fits which widget
- [Clock and Day View](En-DateTime-Day-View-Widget.md) — time zone and time of the server in detail
- [World Clock](En-DateTime-World-Clock-Widget.md) — the time at several places of the world
- [Home](En-Home.md) — common settings and widget frame
- [Theme Studio](En-Theme-Studio.md) — colors, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

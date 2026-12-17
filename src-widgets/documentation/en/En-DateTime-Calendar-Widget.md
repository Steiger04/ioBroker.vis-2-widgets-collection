# Calendar

<img src="../img/collection-datetime-calendar.png" alt="Calendar" height="150">

## Description

The widget shows a month as a sheet, with the holidays and a mark under every day that has appointments. Below it or beside it stand the day details of one day: which holiday it is and what is on. A tap on a day shows its appointments; if a date is bound, the tap stores the day there.

Freshly inserted it needs no settings and shows the current month. It shows appointments only once you choose a list of appointments. It can write to one data point only, the date you bind, and only when someone taps a day.

## Requirements and Palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · Date & time", technical name of the set `vis-2-widgets-collection-datetime`.
- **Start size:** 360 × 488 px. It has room for the sheet with calendar weeks, the holiday and three rows of appointments.
- **For appointments:** an adapter such as ical or a script of your own, for holidays the feiertage adapter or a holiday calendar in ical.
- **To store a date:** a writable data point, for example below `0_userdata.0` or one that a script reads.
- **Overview:** All date & time widgets, the fitting adapters and a quick start are on [Date & Time Widgets](En-DateTime-Overview.md).

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in four groups: "Month sheet", "Time", "Appointments and holidays" and "Appearance". A field appears as soon as it can have an effect. If a value is missing or something has no room, a notice box in the group names the reason.

## Month Sheet

| Field                                | Default | Description                                                                    |
| ------------------------------------ | ------- | ------------------------------------------------------------------------------ |
| Date `datum`                         | -       | Data point a tap writes the day to. See [Storing a date](#storing-a-date)      |
| Form `datumForm`                     | by type | How the day is stored in the data point; only with a date. See [Forms](#forms) |
| Lock the past `vergangenheitSperren` | off     | Days before today cannot be chosen; only with a writable date                  |
| Only display `onlyDisplay`           | off     | A tap only shows the day and writes nothing; only with a writable date         |
| Calendar week `kalenderwocheZeigen`  | off     | Column with the ISO calendar week before each week                             |
| Moon days `mondtageZeigen`           | off     | The moon in every day cell, see [Moon days](#moon-days)                        |

### The Sheet

- **Six weeks** are always on the sheet, from the start of the week. The week starts as in the system settings of ioBroker, and without a setting there as usual in the language: in English and Portuguese on Sunday, otherwise on Monday. Days of the neighbouring months are visible but cannot be tapped.
- **Markings:** today has a ring, the stored date a filled disc. Weekends and holidays are in the quieter text, a holiday looks like a Sunday. A short line under the number means: there are appointments on this day.
- **Paging:** with the arrows at the right above the sheet, on touch devices also by swiping. When the sheet shows another month, "Today" leads back. After two minutes without input it returns to the current month by itself, and also when the Mini dialog closes.
- **Keyboard:** the arrows, "Today" and the sheet are one tab stop each. On the sheet the arrow keys move one day or one week, also across the edge of the month; Home and End jump to the start and end of the week, Page Up and Page Down page one month, with Shift one year. Enter and Space act like a tap.

### Moon Days

- **Moon in every cell:** above the number of the day the moon stands as a small picture of the moon, in its phase at 9 pm in the time zone of the widget, as it is seen in the evening. It comes from the same map of the moon as in [Sun & Moon](En-DateTime-Sun-Moon-Widget.md#picture-and-map-of-the-moon); until the picture is calculated, a drawn crescent stands there.
- **Full and new moon** wear a thin ring in the color of the number of the day; it makes the dark new moon visible too.
- **Day details:** if a main phase falls on the day shown, the head line names it with its time, such as "Full moon 6:49 PM"; first and last quarter as well. In the cell, full and new moon are read aloud.
- **Southern hemisphere:** if the location of the ioBroker system lies south of the equator, the moons stand upside down; without a location as in the north. The calendar has no location of its own.
- **Days of other months and locked days** show their moon held back like their number.
- **Little room:** with moon days the cells get taller. If the room is not enough, the moons go first, before rows of appointments and calendar weeks, and the panel names the reason; the Mini dialog shows them.

### Storing a Date

- **Without a date** a tap only shows what is on that day. The day gets a tinted disc; after two minutes without input the day details show today again.
- **With a writable date, looking means choosing:** every tap writes the day to the data point at once, even if it is the same day, and shows its appointments. If you only want to look at what is on a day, bind no date or set "Only display". After two minutes without input the day details show the stored day again.
- **Date from outside:** if a script writes another date, the sheet shows it as a new disc and the day details show that day. The sheet does not page to it.
- **No deleting:** a stored date cannot be deleted at the widget, only replaced by another day. Emptying it is a job for a script.
- **Lock the past** makes the days before today inactive. A date already stored in the past stays filled.

### Forms

The form sets how the day is stored in the data point. When you pick the data point, the editor sets it by its type; you can change it in the field "Form".

| Form         | For 12 September 2026                | Type of the data point | Set when picking             |
| ------------ | ------------------------------------ | ---------------------- | ---------------------------- |
| `YYYY-MM-DD` | `2026-09-12`                         | text or mixed          | for every type except number |
| `DD.MM.YYYY` | `12.09.2026`                         | text or mixed          | -                            |
| `tag`        | `1789164000000`                      | number or mixed        | for number                   |
| own pattern  | e.g. `DD/MM/YYYY` gives `12/09/2026` | text or mixed          | -                            |

- **`tag`** is the midnight of the day in the time zone of the widget, in milliseconds; the example is for Berlin.
- **Own pattern:** made of `YYYY`, `MM` and `DD` with characters in between, without a time.
- **If the form does not fit the type**, such as `tag` on a text data point, the widget writes nothing, the head line says "Choice unreadable", and the panel names the reason.

### When the Widget Writes

- **Only when someone operates it:** a tap on a day writes at once, with `ack: false`. While loading, when inserted, by a timer or for an empty data point the widget never writes, and it sets no starting value.
- **"Not saved":** if ioBroker rejects the value or the data point reports no new value back within 5 seconds, the widget shows the reported day again, and the head line of the day details says "Not saved". This stays until the next operation at the widget or until a new value is reported. It never tries again by itself; a new tap writes again. Without a connection to the server it is the same.
- **Invalid values are never overwritten:** if the data point holds something that cannot be read in the form, the head line says "Choice unreadable", and the widget leaves the value alone. Only a tap on a day replaces it.
- **Without a value,** as long as the data point is empty or has no value yet, no day is filled, and the day details show today. That is no fault.
- **States that cannot be written:** if the data point says it cannot be written, a tap only shows the day, and the panel says "Not writable, only shown: Date." The stored date stays visible as filled.
- **Only display** locks writing even on a writable data point, without a note in the panel. The field only appears once a writable date is bound.
- **Without a known time zone** all days are locked with the form `tag`, and the head line says "Time zone unknown"; with a pattern the sheet stays operable.
- **In the editor** vis-2 catches the clicks. The widget only writes on a locked widget or in the runtime view.

## Time

| Field                          | Default   | Description                                                                                                                                                           |
| ------------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 12 or 24 hours `stundenformat` | `sprache` | `sprache` = As in the language, `h24` = 24 hours, `h12` = 12 hours. Applies to the times of appointments; only with a list of appointments                            |
| Time zone `zeitzone`           | -         | Left empty, the time zone of the device applies. It decides which day is today, on which days appointments fall and which midnight the form `tag` means               |
| Time from `zeitquelle`         | `geraet`  | `geraet` = this device, `server` = the ioBroker server, for tablets whose clock is wrong. See [Time of the server](En-DateTime-Day-View-Widget.md#time-of-the-server) |

If the browser does not know the time zone, the sheet shows no today, and the head line shows "–" until a day is tapped or a stored date applies. The same holds as long as the ioBroker server has not yet told the time under "Time from"; days of the form `tag` can still be chosen then. Without a today, "Lock the past" locks nothing.

## Appointments and Holidays

| Field                                          | Default | Description                                                                                                                       |
| ---------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| List of appointments `termine`                 | -       | Data point with the list, e.g. `ical.0.data.table`                                                                                |
| At most this many appointments `termineAnzahl` | 3       | Rows of the day details, 1 to 10                                                                                                  |
| Holiday calendar `feiertagskalender`           | -       | Calendar name (`_calName`) in the list of appointments whose entries are holidays here. See [Holiday calendar](#holiday-calendar) |
| Next holiday: name `feiertagName`              | -       | Data point, e.g. `feiertage.0.next.name`                                                                                          |
| Next holiday: date `feiertagDatum`             | -       | Data point, e.g. `feiertage.0.next.date`                                                                                          |
| Today's holiday `feiertagHeute`                | -       | Data point, e.g. `feiertage.0.today.name`                                                                                         |

Without a list of appointments a notice box names where appointments and holidays come from. The widget reads the list like the day view; what a script must write is under [Appointments from a script](En-DateTime-Day-View-Widget.md#appointments-from-a-script). The widget shows all appointments of the source, including those marked private; choose a suitable calendar for a wall tablet.

### Day Details

- **Which day:** today, the day tapped last or, with a bound date, the stored one. After two minutes without input they return to today or to the stored day.
- **Head line:** the day in words, such as "Wednesday, December 9", the year only outside the current year, and the holiday and, with moon days, the main phase of the day. If there are more appointments than rows, it names their number, such as "· 5 appointments". "Not saved", "Choice unreadable" and "Time zone unknown" appear here too.
- **Rows:** room for as many appointments as set, also on empty days; all-day ones first, then by start. What is over is in the quieter text.
- **Without a list of appointments and a holiday** only the head line remains.

| Position on the shown day              | Time given                                                     |
| -------------------------------------- | -------------------------------------------------------------- |
| starts on this day, with a time        | "14:30"                                                        |
| started before, ends on this day       | "until 15:30"                                                  |
| all day, only this day or its last day | "all day"                                                      |
| goes on beyond this day                | "until Thu"; if it ends in 7 days or later "until Thu, Dec 10" |

### Nothing Planned or Appointments Unknown

- **Reach:** the widget knows appointments from today, or from the earliest day of the list, up to the last day an entry lies on.
- **"Nothing planned"** is shown on an empty day within the reach.
- **"Appointments unknown"** is shown on an empty day outside it, for example after the last day ical delivers, or on past days. If the shown month goes beyond the reach, the panel names the last day of the list.
- **Outdated list:** if the list cannot be read or has not been written for 24 hours, every empty day says "Appointments unknown". So a script writes it at least daily.
- **Marks:** every appointment of the list gets a mark on each of its days, also on past days, on days of the neighbouring months and for appointments over several days. The widget never lets an appointment expire by itself.

### Appointments from ical

Choose `ical.0.data.table` as the list of appointments. How far the calendar knows appointments you set in the ical instance:

- **`daysPreview`**, the days ahead: 7 by default. For a whole month set at least 31; 92 cover the current month and the next two.
- **`daysPast`**, the days back: 0 by default. Past days only show their appointments if you set days here; otherwise they say "Appointments unknown". Appointments of today that are already over are taken out of the list by ical on its next run.

### Holiday Calendar

If you subscribed to a holiday calendar in ical, enter its name under "Holiday calendar", exactly as it is written in the list in the field `_calName`. The field suggests the calendar names of the list, but not with several widgets selected.

- **Its entries** look like a Sunday, carry their name in the head line and when read aloud, get no mark and do not count as appointments. A day carries one name; if the holiday fields and the holiday calendar both name it, the one from the holiday fields applies.
- **Renaming:** if you rename the calendar in ical, the widget no longer finds the name, and its entries become appointments again. No notice appears for this; enter the new name.
- **No match** is no fault: with seven days of ical there is often no holiday in the list.
- **Day view and day ring:** the [day view](En-DateTime-Day-View-Widget.md#holiday) has the same field. The day ring shows no all-day entries, so no holidays either.

### Holiday

Choose the data point `feiertage.0.next.name` under "Next holiday: name"; the editor then fills in the other two fields as far as they are empty. Today's and the next holiday appear on the sheet and in the head line. The feiertage adapter delivers only today to the day after tomorrow and the next holiday, and names only in German, English and Russian; for all holidays of a month use a holiday calendar in ical.

## Appearance

- **Layout** `ansicht`: `voll` (Full, default) allows all size stages, `einfach` (Simple) stops at Simple even if there is more room: the month sheet with the head line of the day details. A tap on a day still works there; the Mini dialog shows the whole calendar.
- **Content inset** `inhaltsabstand` (default 1.5): space between the edge of the card and the content, 0 to 4, as with the [room thermostat](En-Heating-Thermostat-Widget.md#widget-values).

## Size Stages

The widget arranges its content by its area and first shows as much as possible, then the sheet as large as possible. If it is wider than high, the day details stand to the right of the sheet, otherwise below it. The size depends on area, settings and font, never on the month, the appointments or the stored date.

| Stage  | Content                                                                                                          |
| ------ | ---------------------------------------------------------------------------------------------------------------- |
| Full   | sheet, calendar weeks, day details with all rows; where it gets tight, fewer rows                                |
| Simple | sheet, still tappable, with the head line of the day details; calendar weeks and one row where they fit          |
| Mini   | tile with the day as text: month, day number and weekday, plus holiday and number of appointments where they fit |

**What goes first:** the moon days, the rows of appointments down to one, the calendar weeks, the last row. If the sheet no longer fits at its smallest size, the widget becomes a tile. It shows the stored day, without a date today.

## Mini Dialog

If the widget shows less than is set up, the head line holds the button "Open the calendar". It opens the Mini dialog with the whole calendar and all rows; a tap there stores the day as well. The tile opens the dialog with a tap anywhere on it, and so do Enter or Space. If the widget already shows everything, there is neither button nor dialog.

In the editor vis-2 catches the clicks; there you open the dialog on a locked widget, otherwise in the runtime view.

## Colors

The widget has no color fields of its own. Font and colors come from the theme, see [Theme Studio](En-Theme-Studio.md), or from the text fields of the widget. The arrows, "Today" and the disc of the stored date carry the operating accent of the theme. Only the picture of the moon of the moon days is fixed. "Not saved", "Choice unreadable" and "Time zone unknown" are in the error color.

## Frame and Hidden Fields

Header and footer of the frame, the eight frame settings and the hidden common fields behave as with the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). The widget has no name of its own in its content; use the header of the frame for that.

## AI Assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-datetime`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#date-and-time-widgets). Its guide tells it:

- It sets only what you ask for. Without a data point the calendar shows the current month of the device.
- `datum` is the data point the widget writes as soon as someone taps a day. It sets it only if you name that data point, and only to states that are meant to be set, such as states below `0_userdata` or of a script, never to device states that mean something else. Without `datum` a tap only shows the day.
- The date lives in the data point, not in the widget; the assistant cannot set it. You choose a day at the widget.
- It may leave out the form `datumForm`: the widget then reads it from the type of the data point, as picking it in the editor would have set it. It sets it only if you name a format.
- It sets `vergangenheitSperren`, `onlyDisplay`, `kalenderwocheZeigen` and `mondtageZeigen` only when asked; the first two only work with a writable date.
- Appointments are private: it sets `termine` only if you say where they come from, as a data point or an adapter. Otherwise it inserts the calendar without appointments and asks which list it should show.
- `feiertagskalender` is the calendar name exactly as the list writes it in `_calName`. If you want holidays from the feiertage adapter, it sets all three holiday fields.
- If the clock of the device is wrong, it sets `zeitquelle` `server`.
- `ansicht` `einfach` shows the month sheet with the head line of the day details, plus the calendar weeks if they are set and the first row where they fit; a tap on a day still works there, and the Mini dialog opens the whole calendar.
- It inserts it at its start size of 360 × 488 px. It sets header and footer, content inset and the frame fields only if you explicitly ask for them on this widget; otherwise the frame follows the theme. If you mean the frame of all widgets, say "in the theme".

Example prompts:

- "Put a calendar with my appointments from the widget set `vis-2-widgets-collection-datetime` on the view."
- "Put a calendar from the widget set `vis-2-widgets-collection-datetime` with the appointments of ical.0 on the view, five appointments per day."
- "Put a calendar from the widget set `vis-2-widgets-collection-datetime` with ical.0.data.table on the view; the entries of the calendar 'Feiertage' in it are holidays."
- "Put a calendar from the widget set `vis-2-widgets-collection-datetime` on the view that stores the tapped day in 0_userdata.0.kalender.datum, with calendar weeks; days in the past should not be selectable."
- "Put a plain calendar from the widget set `vis-2-widgets-collection-datetime` on the view, just the month sheet. Leave its frame as the theme sets it."

According to its guide, the assistant chooses a list of appointments only if you say where they come from. With the first prompt the list therefore stays empty, and it should ask. You then choose the day itself at the widget.

## Known Limits

- **Reach:** the calendar shows appointments only as far as the source delivers them; ical 7 days by default, past days only with `daysPast`. See [Appointments from ical](#appointments-from-ical).
- **Holiday calendars** depend on their name. After a renaming in ical their holidays become appointments again.
- **Time zone of the form `tag`:** it means the midnight in the time zone of the widget. A script on a server in another time zone may read another day from it; `YYYY-MM-DD` avoids that.
- **Confirmation:** if someone else writes the data point within 5 seconds after a tap, that counts as the confirmation; the sheet shows the reported value anyway. If the subscription is lost after a reconnect, a tap would say "Not saved".
- **No deleting** of a stored date and no empty form at the widget; that is a job for a script.
- **All-day appointments** are one day off if the ioBroker server is in the time zone of Kiritimati, Midway, Niue or Pago Pago.
- **Appointments from 00:00 to 00:00** count as all-day for ical; the widget cannot tell them apart.
- **Abbreviations** of months and weekdays come from the browser and can differ between browsers.
- **Without a collection theme** text only reaches a contrast of about 4:1, as with all widgets of the collection. In the [Theme Studio](En-Theme-Studio.md) you can choose stronger colors.

## Related Pages

- [Adapters and Formats](En-DateTime-Adapters.md) — which adapter fits which widget
- [Home](En-Home.md) — common settings and widget frame
- [Clock and Day View](En-DateTime-Day-View-Widget.md) — list of appointments from a script, time of the server
- [Theme Studio](En-Theme-Studio.md) — colors, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

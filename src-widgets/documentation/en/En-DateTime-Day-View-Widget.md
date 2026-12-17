# Clock and Day View

<img src="../img/collection-datetime-day-view.png" alt="Clock and Day View" height="150">

## Description

The widget shows the time as large as its space allows, with the date, the calendar week, the phase of the moon and the sun of the day. If you like, it adds your next appointments and the next holiday. It fits into a small tile as well as onto a whole wall tablet.

Freshly inserted it needs no settings. It shows appointments only once you choose a list of appointments. It only reads data points and never writes any.

## Requirements and Palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · Date & time", technical name of the set `vis-2-widgets-collection-datetime`.
- **Start size:** 400 × 416 px. It has room for everything, including three appointments and the holiday.
- **For appointments:** an adapter such as ical or a script of your own, for holidays the feiertage adapter or a holiday calendar in ical.
- **Overview:** All date & time widgets, the fitting adapters and a quick start are on [Date & Time Widgets](En-DateTime-Overview.md).

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in four groups: "Clock and date", "Sun", "Appointments and holiday" and "Appearance". A field appears as soon as it can have an effect. If a value is missing or something has no room, a notice box in the group names the reason.

## Clock and Date

| Field                               | Default   | Description                                                                                                                                                                    |
| ----------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Seconds `sekundenZeigen`            | off       | Small seconds beside the time                                                                                                                                                  |
| Blinking colon `doppelpunktBlinken` | off       | The colon between hours and minutes blinks. Where the hours stand above the minutes there is none                                                                              |
| Blinking speed `blinktempo`         | `normal`  | Only with "Blinking colon". `ruhig` = Calm, 1 s on and 1 s off; `normal` = Normal, ½ s each; `schnell` = Fast, ¼ s each. With reduced motion set on the device it stands still |
| 12 or 24 hours `stundenformat`      | `sprache` | `sprache` = As in the language: English with AM and PM, all other languages with 24 hours; `h24` = 24 hours; `h12` = 12 hours. Applies to every time in the widget             |
| Date `datumZeigen`                  | on        | Without the date, the calendar week and the phase of the moon go as well                                                                                                       |
| Date format `datumsformat`          | `lang`    | See [Date format](#date-format)                                                                                                                                                |
| Custom pattern `datumsmuster`       | -         | Only with the date format "Custom pattern"                                                                                                                                     |
| Calendar week `kalenderwocheZeigen` | on        | Counted by ISO, the week starts on Monday                                                                                                                                      |
| Phase of the moon `mondZeigen`      | on        | Small picture of the moon at the end of the date line, see [Moon sign](#moon-sign)                                                                                             |
| Time zone `zeitzone`                | -         | Left empty, the time zone of the device applies. See [Time zone](#time-zone)                                                                                                   |
| Time from `zeitquelle`              | `geraet`  | `geraet` = this device, `server` = the ioBroker server. See [Time of the server](#time-of-the-server)                                                                          |

### Date Format

The choices show today's date as an example, in the language of vis-2.

| Value      | German                     | English                   | With little room |
| ---------- | -------------------------- | ------------------------- | ---------------- |
| `lang`     | Freitag, 4. September      | Friday, September 4       | Fri, Sep 4       |
| `langJahr` | Freitag, 4. September 2026 | Friday, September 4, 2026 | Fri, Sep 4, 2026 |
| `kurz`     | Fr., 4. Sept.              | Fri, Sep 4                | unchanged        |
| `system`   | 04.09.2026                 | 04.09.2026                | unchanged        |
| `muster`   | as in the custom pattern   | as in the custom pattern  | unchanged        |

- **As in the ioBroker system** (`system`) takes the date format from the system settings of ioBroker.
- **English means US English here:** British users get "Friday, September 4" as well. If you want "Friday 4 September", write the custom pattern `dddd D MMMM`. If you use English outside the USA and want no time with AM and PM, choose "24 hours" under "12 or 24 hours".

### Custom Pattern

| Token         | Meaning           | Example        |
| ------------- | ----------------- | -------------- |
| `D`, `DD`     | Day               | 4, 04          |
| `ddd`, `dddd` | Weekday           | Fri, Friday    |
| `M`, `MM`     | Month as a number | 9, 09          |
| `MMM`, `MMMM` | Month as a name   | Sep, September |
| `YY`, `YYYY`  | Year              | 26, 2026       |

`DD-MMM` gives "04-Sep". Words stand in square brackets: `D [de] MMMM` gives "4 de setembro" in Portuguese. Without a pattern `DD.MM.YYYY` applies. If the pattern is too long for the widget, first the calendar week goes, then the date, and the panel says so.

### Time Zone

The field searches all time zones the browser knows and can be bound. A chosen time zone applies to everything in the widget, including date, sun and appointments. If the browser does not know the time zone or the binding delivers nothing, the widget shows "––:––" instead of a wrong time.

### Time of the Server

"the ioBroker server" is for tablets whose clock is wrong. The widget takes the time of the server vis-2 comes from, accurate to about a second. The time zone stays that of the device or the chosen one. Before the first answer there is no time; if the server stops answering later, the widget goes on with the last known difference.

### Moon Sign

At the end of the date line the moon of the day stands as a small picture of the moon, with its seas and craters, calculated from the same map of the moon as in [Sun & Moon](En-DateTime-Sun-Moon-Widget.md#picture-and-map-of-the-moon). Until the picture is calculated, the drawn crescent stands there. If the location of the widget lies south of the equator, the moon stands upside down, as it stands in the sky there; without a location as in the north. The name of the phase is still read aloud. Moon, moon cycle and sun compass as a widget of their own come with [Sun & Moon](En-DateTime-Sun-Moon-Widget.md).

## Sun

![Curve of the day, strip of sky and sky in the background](../img/collection-datetime-day-view-sun.png)

| Field                        | Default      | Description                                                                                                                                                                                                                                                                                                                  |
| ---------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shown as `sonnendarstellung` | `tageskurve` | `tageskurve` = Curve of the day: height of the sun over the day, see [Curve of the day](#curve-of-the-day); `himmelsband` = Strip of sky: the day as a strip in the colors of the sky; `himmel` = Sky in the background; `horizont` = Horizon, see [Horizon](#horizon); `keine` = Not shown, also without sunrise and sunset |
| Latitude `standortBreite`    | -            | Degrees, also with a comma: `52,52`                                                                                                                                                                                                                                                                                          |
| Longitude `standortLaenge`   | -            | Degrees, also with a comma: `13,405`                                                                                                                                                                                                                                                                                         |

- **Location:** without values of its own the widget uses the location from the system settings of ioBroker. "Location in use" says which one applies. After a change in the system settings, reload vis-2. Both fields can be bound, for example for a camper van.
- **Without a location** the widget shows no sun. If the location at the widget is invalid or incomplete, it shows "–" instead of the times; the location of the system does not step in.
- **Clock for another place:** the location does not change the time. Choose the time zone as well.
- **Sunrise and sunset** are those of the day the widget shows, also after sunset. To the right it says how long it is light. If the sun does not rise or does not set, it says "Polar night" or "Midnight sun".
- **Difference:** the widget calculates by itself. The times can differ by 1 to 2 minutes from those of the JavaScript adapter.

### Curve of the day

The curve of the day shows the path of the sun through the day and where it stands right now, in front of its paths of the whole year.

- **Line:** the course of the sun from midnight to midnight in the color of its light: blue at night, glowing red at the horizon, golden by day. Where the sun has already shone today, the line is strong.
- **Tracks of the year:** the fine arcs are the paths from the summer to the winter solstice, about one every two weeks. They show how high and how long the sun stands today compared with the year. Small tiles show every other one.
- **Sun:** it lights the tracks around it, glows low at the horizon and dips into it. At night it runs below the horizon as a small dot.
- **Heights:** the horizon keeps its place all year. Low heights are drawn stretched, so that the winter sun shows as well; the exact height is shown by [Sun & Moon](En-DateTime-Sun-Moon-Widget.md).
- **Drawn anew** once a minute, without animation, also on a wall tablet.

### Horizon

The horizon shows a landscape under the sky of the moment, in the place and at the height of the curve of the day; sunrise and sunset stand beside it as with every way of showing the sun.

- **Sky:** calculated from the height of the sun and the direction to it: daytime blue, the glow of morning and evening, the blue hour with the pink belt of dusk opposite the sun, and night.
- **Sun:** at its real place, red and flattened at the horizon, with its path of the day as a dotted line. The view goes all round; its middle faces south in the northern hemisphere and north in the southern hemisphere.
- **At night:** the brightest stars at their real place, the darker the sky the more of them, and the moon in its phase as a small picture of the moon, its bright side towards the sun. On its dark side lies the faint earthshine.
- **The moon by day:** if the moon stands above the horizon by day, the picture shows it pale at its real place, as outside: only its lit side, the rest is sky.
- **Hills** in the foreground get paler with distance.
- **No text on the sky:** time, date, sunrise and sunset stand on the card.
- **Drawn anew** is the sky only when the height of the sun changes by a tenth of a degree; at night not at all.
- **Without a location** the horizon goes like every way of showing the sun; it shows midnight sun and polar night without sunrise or sunset.

## Appointments and Holiday

| Field                                          | Default | Description                                                                                                     |
| ---------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------- |
| List of appointments `termine`                 | -       | Data point with the list, e.g. `ical.0.data.table`                                                              |
| At most this many appointments `termineAnzahl` | 3       | 1 to 10                                                                                                         |
| Holiday calendar `feiertagskalender`           | -       | Calendar name (`_calName`) in the list of appointments whose entries are holidays here. See [Holiday](#holiday) |
| Next holiday: name `feiertagName`              | -       | Data point, e.g. `feiertage.0.next.name`                                                                        |
| Next holiday: date `feiertagDatum`             | -       | Data point, e.g. `feiertage.0.next.date`                                                                        |
| Today's holiday `feiertagHeute`                | -       | Data point, e.g. `feiertage.0.today.name`                                                                       |

### What the List Shows

- **Order:** first what still begins today, then what is running today or lasts all day, then the next days. What lasts several days and neither begins nor ends today stands last. An appointment disappears as soon as it is over.
- **When it is:** the nearer, the shorter, for example "2:30 PM", "until 3:30 PM", "tomorrow 9:05 AM", "Thu 9:05 AM" or "Thu, Dec 10".
- **Private appointments:** the list shows all appointments of its source, also those marked as private. Choose a suitable calendar for a wall tablet.
- **"Nothing on today"** appears if the list holds no upcoming appointment.
- **"Appointments unknown"** appears if the data point is missing or cannot be read, and if nothing is coming up but the list has not been written for 24 hours. The panel names the reason.

### Appointments from ical

Choose `ical.0.data.table` as the list of appointments. By default ical only delivers the appointments of the next **7 days**; you can set more in the ical instance.

### Appointments from a Script

Any data point with a list of this form will do, stored as JSON text:

```json
[
    { "event": "Dentist", "_date": "2026-09-04T14:30:00+02:00", "_end": "2026-09-04T15:30:00+02:00" },
    { "event": "Flea market", "_date": "2026-09-06" },
    { "event": "Vacation", "_date": "2026-09-21", "_end": "2026-09-26" }
]
```

| Field     | Required | Meaning                                                                                                                      |
| --------- | -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `event`   | yes      | Title; if it is empty, the widget writes "Appointment"                                                                       |
| `_date`   | yes      | Start. A time needs its time zone (`+02:00` or `Z`), otherwise the entry cannot be read. A date without a time lasts all day |
| `_end`    | no       | End. For all-day appointments the day **after** the last one: the vacation above lasts until September 25                    |
| `_allDay` | no       | `true` = all day, even if `_date` has a time                                                                                 |

**Important:** the script must write the list **at least daily**, even if nothing has changed. Otherwise the widget takes a list without upcoming appointments for out of date. It is best to write it several times a day, here for the JavaScript adapter:

```javascript
const appointments = [
    { event: 'Dentist', _date: '2026-09-04T14:30:00+02:00', _end: '2026-09-04T15:30:00+02:00' },
    { event: 'Flea market', _date: '2026-09-06' },
];
const write = () => setState('0_userdata.0.appointments', JSON.stringify(appointments), true);

write();
schedule('0 */6 * * *', write);
```

### Holiday

Choose the data point `feiertage.0.next.name` under "Next holiday: name". The editor then fills in the other two fields as far as they are empty. The holiday is the last row of the list, on the day itself with "today".

If you subscribed to a holiday calendar in ical, enter its name under "Holiday calendar", exactly as it is written in the list in the field `_calName`. The field appears once a list of appointments is chosen and suggests the calendar names of the list, but not with several widgets selected.

- **Its entries** then no longer stand among the appointments but in the holiday row. It shows today's, else the next holiday from the holiday calendar and the holiday fields. A day carries one name; if both name it, the one from the holiday fields applies.
- **Empty**, the field does nothing: every entry of the list is an appointment.
- **Renaming:** if you rename the calendar in ical, its entries become appointments again. No notice appears for this; enter the new name.

The feiertage adapter knows names only in German, English and Russian. With another system language of ioBroker it delivers no usable names.

## Appearance

- **Layout** `ansicht`: `voll` (Full, default) allows all size stages, `einfach` (Simple) stops at Simple even if there is more room.
- **Content inset** `inhaltsabstand` (default 1.5): space between the edge of the card and the content, 0 to 4, as with the [room thermostat](En-Heating-Thermostat-Widget.md#widget-values).

## Size Stages

The widget arranges its content by its area and first shows as much as possible, then the time as large as possible. The size depends on area, settings and font, never on the appointments of the day.

| Stage  | Content                                                            |
| ------ | ------------------------------------------------------------------ |
| Full   | everything that is set up; where it gets tight, fewer appointments |
| Simple | time, date, the next appointment, a small sun with its times       |
| Mini   | tile with the time and, where it fits, the date                    |

Measured with the curve of the day, three appointments and the holiday; other fonts and settings shift the limits:

| Widget       | Stage  | What you see                                                                              |
| ------------ | ------ | ----------------------------------------------------------------------------------------- |
| 120 × 60 px  | Mini   | time                                                                                      |
| 200 × 120 px | Simple | time and date                                                                             |
| 320 × 200 px | Simple | time, date, sunrise and sunset, next appointment                                          |
| 320 × 320 px | Full   | everything except the holiday and the phase of the moon                                   |
| 360 × 480 px | Full   | everything                                                                                |
| 240 × 600 px | Full   | everything, hours above minutes                                                           |
| 700 × 110 px | Simple | side by side the time, date, sun and next appointment                                     |
| 620 × 380 px | Full   | everything, the list to the right of the time, likewise on a whole tablet (1280 × 800 px) |

**What goes first:** phase of the moon, holiday, appointments down to one, calendar week, drawing of the sun, sunrise and sunset, the last appointment, date. The time always stays.

## Mini Dialog

If the widget shows less than is set up, a tap anywhere on the card opens the Mini dialog with everything, and so do Enter or Space. What does not fit there you reach by scrolling. If the widget already shows everything, there is no tap. As long as there is one, links in the header and footer of the frame cannot be clicked.

In the editor vis-2 catches the clicks; there you open the dialog on a locked widget, otherwise in the runtime view.

## Colors

The widget has no color fields of its own. Font and colors come from the theme, see [Theme Studio](En-Theme-Studio.md), or from the text fields of the widget. Only the colors of the sky, the sky of the horizon and the picture of the moon are fixed.

**Sky in the background:** text on the sky has a contrast of at least 4.5:1 at every time of day. For this the sky gets weaker, under glass the card covers more, and if need be the text gets lighter or darker. If the widget has its own background or frame background or no card, the sky only shows in the Mini dialog.

## Frame and Hidden Fields

Header and footer of the frame, the eight frame settings and the hidden common fields behave as with the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). The widget has no name of its own in its content; use the header of the frame for that.

## AI Assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-datetime`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#date-and-time-widgets). Example prompts:

- "Put a clock with my appointments from the widget set `vis-2-widgets-collection-datetime` on the view."
- "Put a clock from the widget set `vis-2-widgets-collection-datetime` on the view, with my next five appointments from the ical adapter."
- "Put a clock with seconds from the widget set `vis-2-widgets-collection-datetime` on the view. Write the date like '08-Sept', and leave out the phase of the moon."
- "Put a clock for New York from the widget set `vis-2-widgets-collection-datetime` on the view, with 24 hours and the sky in the background."
- "Put a clock with the next holiday from the feiertage adapter on the view, without the sun. Use the widget set `vis-2-widgets-collection-datetime`."

According to its guide, the assistant chooses a list of appointments only if you say where they come from. With the first prompt the list therefore stays empty, and it should ask.

## Known Limits

- **Time of the server through a reverse proxy or the cloud:** not checked. If another computer answers there for the ioBroker server, its clock applies.
- **All-day appointments** are one day off if the ioBroker server is in the time zone of Kiritimati, Midway, Niue or Pago Pago.
- **Appointments from 00:00 to 00:00** count as all-day for ical; the widget cannot tell them apart.
- **Today's holiday:** if the server is in another time zone than the widget, "today" can come some hours early or be missing.
- **Abbreviations** of months and weekdays come from the browser and can differ between browsers.
- **Without a collection theme** text on cards without a sky only reaches a contrast of about 4:1, as with all widgets of the collection. In the [Theme Studio](En-Theme-Studio.md) you can choose stronger colors.

## Related Pages

- [Adapters and Formats](En-DateTime-Adapters.md) — which adapter fits which widget
- [Home](En-Home.md) — common settings and widget frame
- [Theme Studio](En-Theme-Studio.md) — colors, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

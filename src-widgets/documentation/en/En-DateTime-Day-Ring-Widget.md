# Day Ring

<img src="../img/collection-datetime-day-ring.png" alt="Day Ring" height="150">

## Description

The widget shows the day as a 24-hour ring: day and night in the colors of the sky, a mark for now, your appointments of today as arcs, and in its centre the time, the date and sunrise and sunset. If you would rather have an analogue clock, switch it to the clock face; if you plan light for scenes or photos, to the light phases. It fits into a small tile as well as onto a whole wall tablet.

Freshly inserted it needs no settings: it shows the ring with the time and the date of the device, day and night by the location from ioBroker. It shows appointments only once you choose a list of appointments. It only reads data points and never writes any.

## Requirements and Palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · Date & time", technical name of the set `vis-2-widgets-collection-datetime`.
- **Start size:** 352 × 472 px. It has room for everything, including three appointments in the legend. Without a list of appointments it is the same size.
- **For appointments:** an adapter such as ical or a script of your own, as with the [day view](En-DateTime-Day-View-Widget.md#appointments-from-ical).
- **Overview:** All date & time widgets, the fitting adapters and a quick start are on [Date & Time Widgets](En-DateTime-Overview.md).

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in five groups: "Ring or clock face", "Clock and date", "Sun", "Appointments" and "Appearance". A field appears as soon as it can have an effect: with the clock face, "Sun" and "Appointments" disappear completely, with the light phases "Appointments", sunrise and sunset and the date. If a value is missing or something has no room, a notice box in the group names the reason.

## Ring or Clock Face

| Field                 | Default | Description                                                                                                                                              |
| --------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Display `darstellung` | `ring`  | `ring` = 24-hour ring; `zifferblatt` = Clock face, an analogue clock with hands; `lichtphasen` = Light phases, see [The light phases](#the-light-phases) |
| Numerals `ziffern`    | `vier`  | Only with the clock face. `keine` = None; `vier` = 12, 3, 6, 9; `alle` = All                                                                             |

You choose the display, not the size: no size turns the ring into a clock face, light phases or the other way round, not even a small tile.

### The 24-Hour Ring

- **Axis:** noon is at the top, midnight at the bottom, time runs clockwise. Four hour numbers inside show 00, 06, 12 and 18, with 12 hours "12 6 12 6" with AM and PM.
- **Day and night:** the ring takes the colors of the sky by the height of the sun over the day, from the night with a few stars through dawn and dusk to the day. Without a location it stays neutral.
- **Now mark:** it moves on every minute: by day as the sun in the light of the hour, reddish low at the horizon, at night as a small cool light. Without a location it is a bright dot.
- **Appointments:** every appointment of today is an arc outside the ring, from start to end, with a dot at the start. Below or beside it, the legend shows time and title.
- **Centre:** time, date, sunrise and sunset. No countdown, no length of day, no calendar week, no moon.

### The Clock Face

![Clock face with all numerals and a second hand](../img/collection-datetime-day-ring-dial.png)

- **Hands:** the hour and minute hands are always there. The minute hand jumps to the next tick every minute, the hour hand moves on a little every minute. With "Seconds" a second hand jumps every second; it wears the operating accent of the theme or, if you set a font color at the widget, that one.
- **Face:** 60 ticks, the twelve hour ticks longer and bolder, plus the chosen numerals. The face always has 12 hours, also with "24 hours"; the hour format applies here only to the screen reader.
- **Date:** small below the centre, can be switched off. There is no digital time.
- **Nothing of the day:** the clock face shows no sky, no appointments, no legend, no sunrise and sunset and no now mark. It reads neither the location nor the list of appointments. If you want to see the day, choose the ring.

### The Light Phases

- **Ring:** the day in six light phases by the height of the sun, in fixed colors: day (above 6°), golden hour (6° to −4°), blue hour (to −6°), nautical twilight (to −12°), astronomical twilight (to −18°) and night. Axis, hour numbers and now mark as with the 24-hour ring.
- **Centre:** time and the current light phase with its color dot, in the place of sunrise and sunset; no date.
- **Below:** the next three changes with their time, such as "7:02 PM Blue hour", also past midnight up to the end of the next day. If there is no change until then, it says "No change before the day after tomorrow".
- **High latitudes:** if a phase is missing, such as the night at midsummer, or one reaches past midnight, the ring shows it without wrong changes.
- **No appointments** and no sunrise and sunset; ring, centre and list read the same calculation and always match.
- **Without a location** the phases are missing on the ring, and the panel says "Not visible without a location: Light phases on the ring."

## Clock and Date

| Field                               | Default   | Description                                                                                                                                                                    |
| ----------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Seconds `sekundenZeigen`            | off       | With the ring small seconds beside the time, with the clock face a second hand                                                                                                 |
| Blinking colon `doppelpunktBlinken` | off       | The colon between hours and minutes blinks, with the ring and the light phases. Hidden with the clock face                                                                     |
| Blinking speed `blinktempo`         | `normal`  | Only with "Blinking colon". `ruhig` = Calm, 1 s on and 1 s off; `normal` = Normal, ½ s each; `schnell` = Fast, ¼ s each. With reduced motion set on the device it stands still |
| 12 or 24 hours `stundenformat`      | `sprache` | `sprache` = As in the language: English with AM and PM, all other languages with 24 hours; `h24` = 24 hours; `h12` = 12 hours                                                  |
| Date `datumZeigen`                  | on        | Date in the centre of the ring or below the centre of the clock face; not with the light phases                                                                                |
| Date format `datumsformat`          | `lang`    | As with the day view, see [Date format](En-DateTime-Day-View-Widget.md#date-format). With little room the short form appears                                                   |
| Custom pattern `datumsmuster`       | -         | Only with the date format "Custom pattern", see [Custom pattern](En-DateTime-Day-View-Widget.md#custom-pattern)                                                                |
| Time zone `zeitzone`                | -         | Left empty, the time zone of the device applies. See [Time zone](En-DateTime-Day-View-Widget.md#time-zone)                                                                     |
| Time from `zeitquelle`              | `geraet`  | `geraet` = this device, `server` = the ioBroker server, for tablets whose clock is wrong. See [Time of the server](En-DateTime-Day-View-Widget.md#time-of-the-server)          |

If the browser does not know the time zone or the time of the server has not come yet, the ring shows "––:––" without the now mark, date, sunrise and sunset and appointments; the clock face then shows only ticks and numerals, without hands and date.

## Sun

Only with the ring and the light phases; sunrise and sunset only with the ring.

| Field                                   | Default | Description                                                                           |
| --------------------------------------- | ------- | ------------------------------------------------------------------------------------- |
| Sunrise and sunset `sonnenzeitenZeigen` | on      | Sunrise and sunset in the centre of the ring. Switched off, the sky stays on the ring |
| Latitude `standortBreite`               | -       | Degrees, also with a comma: `52,52`                                                   |
| Longitude `standortLaenge`              | -       | Degrees, also with a comma: `13,405`                                                  |

- **Location:** without values of its own the widget uses the location from the system settings of ioBroker. "Location in use" says which one applies. Day and night on the ring follow the location, also without sunrise and sunset.
- **Without a location** the ring stays neutral, numbers, mark and appointments stay. If ioBroker has no location, the line with sunrise and sunset goes completely. If the location at the widget is invalid, it shows "–".
- **Ring for another place:** the location does not change the time. Choose the time zone as well.
- **Midnight sun and polar night:** if the sun does not rise or does not set, the word stands instead of the times. If a day has two sunrises or sunsets, the next one is shown.
- **Difference:** the widget calculates by itself. The times can differ by 1 to 2 minutes from those of the JavaScript adapter.

## Appointments

Only with the ring.

| Field                                          | Default | Description                                                                                                                            |
| ---------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| List of appointments `termine`                 | -       | Data point with the list, e.g. `ical.0.data.table`, or a [list of your own](En-DateTime-Day-View-Widget.md#appointments-from-a-script) |
| At most this many appointments `termineAnzahl` | 3       | 1 to 10, for arcs and legend together                                                                                                  |
| Legend `legendeZeigen`                         | on      | Time and title of the appointments; switched off, the arcs stay on the ring                                                            |

### What the Ring Shows

- **Only today, only with a time:** the ring shows appointments of today that are running or still to come. It does not show all-day appointments, tomorrow's or holidays. An appointment running since yesterday starts at midnight on the ring.
- **Arcs:** from start to end, cut off at midnight; overlaps lie on top of each other. An appointment without an end is just a dot. An arc disappears at the minute of its end, a dot one minute after the start.
- **Legend:** first what still begins today, then what is running, with "2:30 PM" or "until 3:30 PM" and the title. The title is shortened, the time never.
- **Private appointments:** ring and legend show all appointments of their source, also those marked as private. Choose a suitable calendar for a wall tablet.
- **"Nothing on today"** stands in the legend when nothing more comes today. **"Appointments unknown"** appears if the list is missing, cannot be read or is out of date; then the lane stays empty, and the panel names the reason.

## Appearance

- **Layout** `ansicht`: `voll` (Full, default) allows all size stages, `einfach` (Simple) stops at Simple: the ring shortens the legend to one line, the clock face leaves out the date.
- **Content inset** `inhaltsabstand` (default 1.5): space between the edge of the card and the content, 0 to 4, as with the [room thermostat](En-Heating-Thermostat-Widget.md#widget-values).

## Size Stages

The widget arranges its content by its area and first shows as much as possible, then the circle as large as possible. The size depends on area, settings and font, never on the appointments of the day and never on loading.

- **Ring:** upright with the legend below, wide with the legend to the right, in a flat strip a small ring with the time, date, sunrise and sunset and the legend beside it.
- **Clock face:** always centred.
- **Light phases:** like the ring; the current light phase takes the place of sunrise and sunset, the next changes take the place of the legend lines and go like them.

| Stage  | Ring                                                                          | Clock face               |
| ------ | ----------------------------------------------------------------------------- | ------------------------ |
| Full   | everything that is set up; where it gets tight, fewer legend lines            | with the date            |
| Simple | ring, time, date; sunrise and sunset and the first legend line where they fit | without the date         |
| Mini   | tile with ring, mark and time; date and arcs where they fit                   | only in very small boxes |

**What goes first, ring:** legend lines down to one, hour numbers (earlier if they would get smaller than 11 px), sunrise and sunset, the last legend line, date (first its short form), arcs, seconds. Ring, now mark and time always stay.

**What goes first, clock face:** from all numerals to four, then none, then the minute ticks, then the date (first its short form). Hour and minute hands, hour ticks and a second hand that is set up always stay.

## Mini Dialog

If the widget shows less than is set up, a tap anywhere on the card opens the Mini dialog with everything, and so do Enter or Space. A small symbol beside the date shows this where there is room for it. What does not fit there you reach by scrolling. If the widget already shows everything, there is no tap; nor is there if only hour numbers, numerals or minute ticks are missing. There is no tap on single arcs or marks.

In the editor vis-2 catches the clicks; there you open the dialog on a locked widget, otherwise in the runtime view.

## Colors

The widget has no color fields of its own. Font and colors come from the theme, see [Theme Studio](En-Theme-Studio.md), or from the text fields of the widget. Only the colors of the sky on the ring, the colors of the light phases and the light of the now mark are fixed; in the centre and in the list a color dot stands before every name of a phase. No text lies on the sky: centre, hour numbers and arcs stand on the card.

## Frame and Hidden Fields

Header and footer of the frame, the eight frame settings and the hidden common fields behave as with the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). The widget has no name of its own in its content; use the header of the frame for that.

## AI Assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-datetime`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#date-and-time-widgets). Its guide tells it:

- The widget needs no data point. Without any details it shows the ring with the time and the date of the device. It sets only what you ask for.
- If you want an analogue clock, you get the clock face (`darstellung` `zifferblatt`). The numerals count only with the clock face; seconds are digits with the ring and a second hand with the clock face.
- The sun, the location and the appointments belong to the ring alone; the clock face shows nothing of the day. The light phases (`darstellung` `lichtphasen`) show the day in six named phases with the next changes, without appointments, and need a location. A ring for another place needs the time zone and both coordinates, because the time does not follow the coordinates.
- `zeitquelle` `server` is for a tablet whose clock is wrong.
- Appointments are private: it chooses a list of appointments only if you say where they come from, as a data point or an adapter. Otherwise it inserts the widget without appointments and asks.
- It inserts it at the start size of 352 × 472 px. It sets header and footer, the content inset and the frame fields only if you explicitly ask for them on this widget; otherwise the frame follows the theme. If you mean the frame of all widgets, say "in the theme".

Example prompts:

- "Put a day ring with my appointments from the widget set `vis-2-widgets-collection-datetime` on the view."
- "Put an analogue clock from the widget set `vis-2-widgets-collection-datetime` on the view."
- "Put a day ring from the widget set `vis-2-widgets-collection-datetime` on the view, with my next five appointments from the ical adapter."
- "Put an analogue clock with all numerals and a second hand from the widget set `vis-2-widgets-collection-datetime` on the view. The tablet's clock is wrong, take the time from the server."
- "Put a day ring for Tokyo from the widget set `vis-2-widgets-collection-datetime` on the view, with 24 hours. Leave its frame as the theme sets it."

With the first prompt the list of appointments stays empty, because no source is named, and the assistant should ask.

## Known Limits

- **Days of the clock change:** the ring goes by the time of day. On those days 12 noon still stands at the top, a skipped hour shows nothing, and once a year the now mark jumps back an hour.
- **Time of the server through a reverse proxy or the cloud:** not checked. If another computer answers there for the ioBroker server, its clock applies.
- **Appointments from 00:00 to 00:00** count as all-day for ical; the ring therefore does not show them.
- **Abbreviations** of months and weekdays come from the browser and can differ between browsers.
- **Without a collection theme** text only reaches a contrast of about 4:1, as with all widgets of the collection. In the [Theme Studio](En-Theme-Studio.md) you can choose stronger colors.

## Related Pages

- [Clock and Day View](En-DateTime-Day-View-Widget.md) — date format, time zone, time of the server and lists of appointments in detail
- [Home](En-Home.md) — common settings and widget frame
- [Theme Studio](En-Theme-Studio.md) — colors, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

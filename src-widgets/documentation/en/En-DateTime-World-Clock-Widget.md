# World Clock

<img src="../img/collection-datetime-world-clock.png" alt="World Clock" height="150">

## Description

The widget shows the time at several places of the world, one line per place with name and time. Below stand the time difference, if needed the word for another day, and a narrow day strip with day and night. Where it is night, the time stands quieter.

Freshly inserted it needs no settings: it shows one place, the time of the device with the name of its city. It needs no data point, only reads and never writes anything.

## Requirements and Palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · Date & time", technical name of the set `vis-2-widgets-collection-datetime`.
- **Start size:** 344 × 360 px. It has room for four places with second line and day strip.
- **Overview:** All date & time widgets, the fitting adapters and a quick start are on [Date & Time Widgets](En-DateTime-Overview.md).

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in three groups: "Places", "Time" and "Appearance". If a value is missing or something has no room, a notice box in the group names the reason.

## Places

| Field                          | Default | Description                                                                                            |
| ------------------------------ | ------- | ------------------------------------------------------------------------------------------------------ |
| Day strip `tagesleisteZeigen`  | on      | Below each place a strip with day and night over its calendar day, see [Day and night](#day-and-night) |
| Second line `unterzeileZeigen` | on      | Below each name the time difference and, if needed, the word for the day                               |
| Dim at night `nachtsAbdunkeln` | on      | Where it is night, the time stands in the quieter neutral tone; name and second line stay              |
| Places `ortAnzahl`             | 1       | The list of places, 0 to 99                                                                            |

### The List in the Panel

The list field adds, clones, deletes and moves places; the order in the panel is the order of the lines. Each line of the list shows the name that applies at the top and below it the time zone of the place or "Like the widget (Europe/Berlin)". Below the list stand the fields of the chosen place.

- **Unknown zone:** if the browser does not know the time zone of a place, a notice box right below the list names the place, e.g. "Place 3 (Grandma): This browser does not know the time zone “America/Toronto2”." Its line shows the name and "–" instead of the time.
- **Without a principal place:** the notice box at the end of the group names places whose zone has no principal place, e.g. "Without a principal place of the zone, no day and no night: Place 3 (UTC).", as long as the day strip or dimming are on.
- **Several widgets selected:** if they have different lists, the list field locks its buttons and says so.

### Name and Time Zone of a Place

Place n stores `bezeichnung1` and `zeitzone1`, `bezeichnung2` and `zeitzone2` and so on.

| Field                 | Default | Description                                                                                                                 |
| --------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------- |
| Name `bezeichnung1`   | -       | Left empty, the city of the time zone applies; the field shows it as a placeholder                                          |
| Time zone `zeitzone1` | -       | The full name of a time zone such as `Asia/Tokyo`. Left empty, the place shows the time zone of the widget. Cannot be bound |

- **Name from the zone:** the city part of the zone name, `_` as a space: `America/New_York` is called "New York". A renamed zone goes by its new name (`Asia/Calcutta` is called "Kolkata"), a zone without a city (`UTC`, `Etc/GMT+5`) by its name.
- **English:** the cities stand in English and are not translated: "Vienna", not "Wien". If you want another name, write it into the field "Name".
- **Zone:** the field searches all time zones the browser knows. Unlike the time zone of the widget, the zone of a place cannot be bound. A new place has no zone.
- On inserting, only `ortAnzahl` 1 is stored: a place without name and zone, the own time with the name of the own city. On a tablet in another time zone it shows that tablet's time.

## No Home Line

Every place is a line like the others; there is no highlighted line for home. The reference is the time zone of the widget (`zeitzone` in the group "Time", left empty that of the device):

- **Time difference:** against the time zone of the widget, to the minute, with a sign: "+7 hr", "−6 hr", "+4 hr 30 min". With the same time nothing stands there.
- **Day:** if the place is on another calendar day, "tomorrow", "yesterday", "the day after tomorrow" or "the day before yesterday" stands beside it: "+8 hr · tomorrow". No weekday, no date.
- **Own time:** a place without a zone of its own shows the time zone of the widget; its second line stays empty and keeps its place.

If you want the own time at the top, leave the zone of place 1 empty. The order is that of the list.

## Day and Night

Day and night of a place come from the position of the sun at the **principal place** of its time zone, not from a location and not from fixed times. So there is no location to set.

- **Day strip:** a narrow strip in the colors of the sky over the calendar day of the place, from midnight to midnight in its zone, with the now mark: by day the sun in the light of the hour, at night a cool light. No numbers, no ticks.
- **Dim at night:** if the sun is below the horizon at the principal place, the time stands quieter. With midnight sun never, with polar night always.
- **Without a principal place:** `UTC`, `Etc/*`, fixed offsets and zones newer than the table have no principal place. The day strip then shows a neutral lane with the now mark, and it never dims.
- **Place without a zone of its own:** it takes the principal place of the time zone of the widget, never the location from ioBroker.

### The Principal Place of the Zone

Every time zone is named after a place, its principal place: `Europe/Berlin` after Berlin, `Asia/Shanghai` after Shanghai. The widget knows its coordinates from a built-in table of the time zone database (`zone.tab`, public domain) with 418 zones and 19 old names.

In large zones the principal place lies far from the place. Kashgar in the west of China goes by the zone `Asia/Shanghai`, but there the sun rises and sets about three hours later than in Shanghai. Day strip and dimming still show the day and night of Shanghai for Kashgar. The same holds to a smaller degree for every wide zone.

## Time

| Field                               | Default   | Description                                                                                                                                                                                                        |
| ----------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Blinking colon `doppelpunktBlinken` | off       | The colon between hours and minutes blinks, in all lines at once                                                                                                                                                   |
| Blinking speed `blinktempo`         | `normal`  | Only with "Blinking colon". `ruhig` = Calm, 1 s on and 1 s off; `normal` = Normal, ½ s each; `schnell` = Fast, ¼ s each. With reduced motion set on the device it stands still                                     |
| 12 or 24 hours `stundenformat`      | `sprache` | `sprache` = As in the language: English with AM and PM, all other languages with 24 hours; `h24` = 24 hours; `h12` = 12 hours                                                                                      |
| Time zone `zeitzone`                | -         | The reference for the time difference and for "today"; places without a time zone of their own show it. Left empty, the time zone of the device applies. See [Time zone](En-DateTime-Day-View-Widget.md#time-zone) |
| Time from `zeitquelle`              | `geraet`  | `geraet` = this device, `server` = the ioBroker server, for tablets whose clock is wrong. See [Time of the server](En-DateTime-Day-View-Widget.md#time-of-the-server)                                              |

The widget shows no seconds and no date. If the browser does not know the time zone of the widget, places without a zone of their own show no time and no place shows a time difference; places with a zone of their own keep their time. If the time of the server has not come yet, the widget shows none. The panel says both.

## Appearance

- **Layout** `ansicht`: `voll` (Full, default) allows all size stages, `einfach` (Simple) shows only name and time of each place, without second line and day strip.
- **Content inset** `inhaltsabstand` (default 1.5): space between the edge of the card and the content, 0 to 4, as with the [room thermostat](En-Heating-Thermostat-Widget.md#widget-values).

## Size Stages

The widget arranges the places by its area and first shows as much as possible, then the times as large as possible. It reckons with all places of the list, the widest time and the longest second line; so the size never jumps with the time or the day.

- **List:** lying lines in one or more columns, name above second line, the time on the right, the day strip below.
- **Grid:** standing lines in rows, name, time, second line and day strip one below the other. A field 320 px wide reaches Full, if need be as a grid in one column.

| Stage  | Content                                                                                    |
| ------ | ------------------------------------------------------------------------------------------ |
| Full   | everything that is set up                                                                  |
| Simple | without the day strip, then without the second line, then places from the back down to one |
| Mini   | tile with the first place, name above time                                                 |

**What goes first:** day strip, second line, places from the back. The time of every line shown and the dimming always stay. On the tile the name gets smaller and goes last, the time never.

## Mini Dialog

If the widget shows less than is set up, a tap anywhere on the card opens the Mini dialog with all places, and so do Enter or Space. On the tile a small symbol beside the name shows this. What does not fit there you reach by scrolling. Missing places, second lines, day strips and the name on the tile count. There is no tap on single lines.

In the editor vis-2 catches the clicks; there you open the dialog on a locked widget, otherwise in the runtime view.

## Colors

The widget has no color fields of its own. Font and colors come from the theme, see [Theme Studio](En-Theme-Studio.md), or from the text fields of the widget. Only the colors of the sky in the day strip are fixed. No text lies on the sky.

## Frame and Hidden Fields

Header and footer of the frame, the eight frame settings and the hidden common fields behave as with the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). The widget has no name of its own in its content; use the header of the frame for that.

## AI Assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-datetime`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#date-and-time-widgets). Its guide tells it:

- The widget needs no data point. Without any details it shows one place, the time of the device with the name of its city. It sets only what you ask for.
- `ortAnzahl` counts the places; place n stores `bezeichnung{n}` and `zeitzone{n}`, without gaps. The zone is the full name of a time zone such as `Asia/Tokyo`, never a data point; left empty, the place shows the time zone of the widget. It sets a name only if you call the place differently; otherwise the city of the zone applies, in English.
- There is no home line: every place is a line like the others, time difference and day below each name count from `zeitzone`, the time zone of the widget.
- Day and night follow the principal place of the zone; there is no location, and a zone without one such as UTC never shows night.
- The widget shows no seconds and no date.
- `zeitquelle` `server` is for a tablet whose clock is wrong.
- It inserts it at the start size of 344 × 360 px. It sets header and footer, the content inset and the frame fields only if you explicitly ask for them on this widget; otherwise the frame follows the theme. If you mean the frame of all widgets, say "in the theme".

Example prompts:

- "Put a world clock from the widget set `vis-2-widgets-collection-datetime` on the view, with my time, Tokyo and New York."
- "Put a world clock from the widget set `vis-2-widgets-collection-datetime` on the view, only with Tokyo, London and Sydney."
- "Put a world clock from the widget set `vis-2-widgets-collection-datetime` on the view, with my time and that of Grandma in Toronto, labelled 'Grandma'."
- "Put a world clock with Tokyo from the widget set `vis-2-widgets-collection-datetime` on the view, without the strip of day and night and with 24 hours. The tablet's clock is wrong, take the time from the server."
- "Put a world clock with Kathmandu from the widget set `vis-2-widgets-collection-datetime` on the view, with seconds. Leave its frame as the theme sets it."

With the first prompt place 1 stays without zone and name: it shows the own time. With the last prompt the assistant should say that the world clock shows no seconds, instead of inventing a field.

## Known Limits

- **Principal place:** in large zones the principal place lies hours away from the place, and so do day and night of the day strip, for Kashgar in the zone of Shanghai about three hours.
- **City names** stand in English and are not translated.
- **Old zone names:** some zones have an old and a new name, such as `Asia/Calcutta` and `Asia/Kolkata`. Which one a browser lists differs between browsers. The place goes by the new name in any case.
- **Abbreviations** such as "hr" and "min" come from the browser and can differ between browsers.
- **Time of the server through a reverse proxy or the cloud:** not checked. If another computer answers there for the ioBroker server, its clock applies.
- **Without a collection theme** text only reaches a contrast of about 4:1, as with all widgets of the collection. In the [Theme Studio](En-Theme-Studio.md) you can choose stronger colors.

## Related Pages

- [Clock and Day View](En-DateTime-Day-View-Widget.md) — time zone and time of the server in detail
- [Points in Time](En-DateTime-Points-Widget.md) — how long until or since something
- [Home](En-Home.md) — common settings and widget frame
- [Theme Studio](En-Theme-Studio.md) — colors, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

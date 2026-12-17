# Sun & Moon

<img src="../img/collection-datetime-sun-moon.png" alt="Sun & Moon" height="150">

## Description

The widget shows the moon as a real picture of its phase, its cycle with the next full moons, or the sun over your house. It calculates the values itself, from the location, the date and the time; it needs no adapter and no data point.

Freshly inserted it needs no settings: it shows the moon over the location from ioBroker, at the time of the device. It only reads data points and never writes any.

## Requirements and Palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · Date & time", technical name of the set `vis-2-widgets-collection-datetime`.
- **Start size:** 512 × 272 px. It has room for the moon with all its lines.
- **For moonrise, moonset and the compass:** a location, from the system settings of ioBroker or at the widget.
- **Overview:** All date & time widgets, the fitting adapters and a quick start are on [Date & Time Widgets](En-DateTime-Overview.md).

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in four groups: "Sun and moon", "Time", "Location" and "Appearance". A field appears as soon as it can have an effect: the house orientation exists only with the sun compass. If a value is missing or something has no room, a notice box in the group names the reason.

## Sun and Moon

| Field                           | Default | Description                                                                                              |
| ------------------------------- | ------- | -------------------------------------------------------------------------------------------------------- |
| Display `darstellung`           | `mond`  | `mond` = Moon; `mondzyklus` = Moon cycle; `kompass` = Sun compass                                        |
| House orientation `hausDrehung` | 180     | Only with the sun compass. Where the front of the house faces, in degrees clockwise from north, 0 to 359 |

You choose the display, not the size: no size turns the moon into a compass or the other way round.

### Moon

- **Picture of the moon:** the moon as a sphere with its seas, craters along the terminator and, with thin crescents, the earthshine on its dark side. South of the equator the picture stands upside down, as the moon stands in the sky there. Until the picture is calculated, a drawn crescent stands in its place.
- **Phase:** the name of the phase of the day, such as "Last quarter moon".
- **Light and age:** such as "49% lit · day 23 of 29.5".
- **Moonrise and moonset** of the day, with an arrow up and down. The next one still to come today stands there, otherwise the last one. If the moon does not rise or set on a day, "No moonrise" or "No moonset" stands there; at high latitudes also "Above the horizon all day" or "Below the horizon all day".
- **Next new moon and full moon:** with their date in the date format of the widget, the earlier one first.

### Moon Cycle

![Moon cycle and sun compass](../img/collection-datetime-sun-moon-views.png)

- **Arc:** nine small pictures of the moon from new moon over full moon back to new moon. A ring marks today's place, exactly by the phase of the moment. In it stands the moon of today, larger than the others; the small moons beside it give way.
- **Head line:** the name of the phase and the age, such as "day 23 of 29.5".
- **The four next main phases:** new moon, first quarter, full moon and last quarter, each with a short date and the time in the time zone and the hour format of the widget, in one or two columns.
- **Strip:** in a flat widget the arc becomes a narrow strip with the name of the phase and the age above it, without main phases.

### Sun Compass

- **Diagram from above:** the edge is the horizon, the middle stands straight above you, north is up. Rings mark heights of 30° and 60°, the letters N, E, S and W stand at the edge where they are large enough.
- **Path of the day:** the path of the sun over the day, with sunrise (filled dot) and sunset (open dot) on the horizon. The path wears the color of the sunlight: glowing red at the horizon, golden higher up. The sun stands at its place; below the horizon as an open circle at the edge.
- **Paths of the year:** fine lines behind it, from the winter solstice to the summer solstice. They show where the sun stands in the year today.
- **Light and shadow:** the sun throws its light on the house, and the shadow of the house lies behind it, long with a low sun and short with a high one. Both show the direction, not a measure.
- **House:** in the middle, turned by the house orientation, with a short mark at its front. Facades in the sun are yellow and bold. A facade has sun while the sun stands above the horizon and less than 90° off the direction the facade faces.
- **Lines:** where the sun stands ("Sun in the south" or "Sun below the horizon"), its height and azimuth ("47.5° high · azimuth 199°"), the sides in the sun and sunrise and sunset with their direction, such as "6:35 AM (78°)". If the sun does not rise or set, "Polar night" or "Midnight sun" stands there, and the path has no sunrise or sunset or is missing.
- **House orientation:** 180 means the front faces south, 90 east, 270 west. The sides are named by the direction they face, in eight steps, such as "southeast side".

## Time

| Field                          | Default   | Description                                                                                                                                                                |
| ------------------------------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 12 or 24 hours `stundenformat` | `sprache` | `sprache` = As in the language: English with AM and PM, all other languages with 24 hours; `h24` = 24 hours; `h12` = 12 hours                                              |
| Date format `datumsformat`     | `lang`    | For full and new moon and, where there is a short form, shortened for the main phases. As with the day view, see [Date format](En-DateTime-Day-View-Widget.md#date-format) |
| Custom pattern `datumsmuster`  | -         | Only with the date format "Custom pattern", see [Custom pattern](En-DateTime-Day-View-Widget.md#custom-pattern)                                                            |
| Time zone `zeitzone`           | -         | Left empty, the time zone of the device applies. See [Time zone](En-DateTime-Day-View-Widget.md#time-zone)                                                                 |
| Time from `zeitquelle`         | `geraet`  | `geraet` = this device, `server` = the ioBroker server, for tablets whose clock is wrong. See [Time of the server](En-DateTime-Day-View-Widget.md#time-of-the-server)      |

The widget shows no time of the moment, only the times of moon and sun. A date is always there; it cannot be switched off.

## Location

| Field                      | Default | Description                          |
| -------------------------- | ------- | ------------------------------------ |
| Latitude `standortBreite`  | -       | Degrees, also with a comma: `52,52`  |
| Longitude `standortLaenge` | -       | Degrees, also with a comma: `13,405` |

- **Location:** without values of its own the location from the system settings of ioBroker applies. "Location in use" shows which one applies.
- **Without a location** the moon shows the phase, picture, light, age and the next phases, but no moonrise and moonset; the picture then stands as in the northern hemisphere. The panel names what is missing. The moon cycle needs no location. The sun compass shows only a dash without a location, because a diagram without a place would be wrong.
- **Moon for another place:** the location does not change the time. Choose the time zone as well.

## Appearance

- **Layout** `ansicht`: `voll` (Full, default) allows all size stages, `einfach` (Simple) stops at Simple, even if there is more room.
- **Content inset** `inhaltsabstand` (default 1.5): space between the edge of the card and the content, 0 to 4, as with the [room thermostat](En-Heating-Thermostat-Widget.md#widget-values).

## Size Stages

The widget arranges its content by its area and first shows as much as possible, then the picture as large as possible: wide with the lines on the left and the picture on the right, upright with the picture on top. The size depends on area, settings and font, never on the phase of the day.

| Stage  | Moon                                      | Moon cycle                              | Sun compass                                       |
| ------ | ----------------------------------------- | --------------------------------------- | ------------------------------------------------- |
| Full   | picture with all lines                    | arc with head line and four main phases | diagram with all lines                            |
| Simple | picture with the lines that fit           | arc or strip with phase name and age    | diagram with direction and height, where they fit |
| Mini   | tile with a small moon and the phase name | as with the moon                        | tile with a small diagram and the direction       |

**What goes first, moon:** the later of new and full moon, then the earlier one, then moonrise and moonset, then light and age. Only the tile loses the phase name. The picture never goes, it only gets smaller.

**What goes first, moon cycle:** the later two main phases, then all four; after that the arc becomes the strip, which gives up first the phase name, then the age. Arc and strip always stay.

**What goes first, sun compass:** sunrise and sunset, then the sides in the sun, then height and azimuth. The direction of the sun goes only in the tile.

## Mini Dialog

If the widget shows less than is set up, a tap anywhere on the card opens the Mini dialog with the full display, and so do Enter or Space. If the widget already shows everything, there is no tap. The sun compass without a location has no tap.

In the editor vis-2 catches the clicks; there you open the dialog on a locked widget, otherwise in the runtime view.

## Picture and Map of the Moon

All moons of the date and time widgets, the moon sign in the [day view](En-DateTime-Day-View-Widget.md#moon-sign) and the moon days in the [calendar](En-DateTime-Calendar-Widget.md#moon-days) included, come from the same map of the moon. The widget calculates each picture once per size and phase and keeps it; it draws anew only when the phase changes visibly. Small moons come from a reduced map. The large map is loaded only once a large picture needs it. All maps are part of the widget; it loads nothing from the internet.

**Source of the map of the moon:** NASA's Scientific Visualization Studio, "CGI Moon Kit" (visualization 4720), colour map `lroc_color_poles_1k` and height map `ldem_3_8bit`, from data of the Lunar Reconnaissance Orbiter: [svs.gsfc.nasa.gov/4720](https://svs.gsfc.nasa.gov/4720).

## Colors

The widget has no color fields of its own. Font and colors come from the theme, see [Theme Studio](En-Theme-Studio.md), or from the text fields of the widget. Fixed are the picture of the moon with its dark night side and the colors of the sunlight on path, sun and sunlit facades. The mark in the moon cycle wears the colors of the family's now mark.

## Frame and Hidden Fields

Header and footer of the frame, the eight frame settings and the hidden common fields behave as with the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). The widget has no name of its own in its content; use the header of the frame for that.

## AI Assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-datetime`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#date-and-time-widgets). Its guide tells it:

- The widget needs no data point. Without any details it shows the moon over the location from ioBroker at the time of the device. It sets only what you ask for.
- `darstellung` is `mond` (default), `mondzyklus` for the arc with the next main phases or `kompass` for the sun over the house.
- `hausDrehung` counts only with the compass: where the front of the house faces, in degrees clockwise from north; 180, south, when unset.
- A moon or compass for another place needs the time zone and both coordinates, because the time does not follow the coordinates. Without a location, moonrise and moonset are left out and the compass shows only a dash.
- `zeitquelle` `server` is for a tablet whose clock is wrong.
- It inserts it at the start size of 512 × 272 px. It sets header and footer, the content inset and the frame fields only if you explicitly ask for them on this widget; otherwise the frame follows the theme. If you mean the frame of all widgets, say "in the theme".

Example prompts:

- "Put a moon from the widget set `vis-2-widgets-collection-datetime` on the view."
- "Put the moon cycle with the next full moons from the widget set `vis-2-widgets-collection-datetime` on the view."
- "Put a sun compass from the widget set `vis-2-widgets-collection-datetime` on the view. The front of my house faces south-east."
- "Put a moon for Sydney from the widget set `vis-2-widgets-collection-datetime` on the view, with 24 hours."
- "Put a moon cycle from the widget set `vis-2-widgets-collection-datetime` on the view. The dates should look like '08-Sept'. Leave its frame as the theme sets it."

With the third prompt the assistant should set the house orientation to 135.

## Known Limits

- **Accuracy:** the widget calculates itself. Main phases are right to about 2 minutes, moonrise and moonset to about 3 minutes, the direction of the sun to about half a degree, measured against the U.S. Naval Observatory.
- **Age of the moon:** the age follows the illumination, not the time since the last new moon. The two can be up to half a day apart.
- **Phase name:** it holds for the whole day, as with the moon sign of the day view; light, age and the mark in the moon cycle follow the moment.
- **House orientation:** the house is a square. The widget knows no mountains, neighbouring houses or trees; a facade has sun as soon as the sun stands above the horizon.
- **Abbreviations** of months and weekdays come from the browser and can differ between browsers.
- **Without a collection theme** text only reaches a contrast of about 4:1, as with all widgets of the collection. In the [Theme Studio](En-Theme-Studio.md) you can choose stronger colors.

## Related Pages

- [Clock and Day View](En-DateTime-Day-View-Widget.md) — date format, time zone, time of the server, moon sign and horizon
- [Day Ring](En-DateTime-Day-Ring-Widget.md) — the day in light phases
- [Calendar](En-DateTime-Calendar-Widget.md) — moon days in the month sheet
- [Home](En-Home.md) — common settings and widget frame
- [Theme Studio](En-Theme-Studio.md) — colors, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

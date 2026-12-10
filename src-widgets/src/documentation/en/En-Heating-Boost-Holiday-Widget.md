# Boost and Holiday

<img src="../img/collection-heating-boost-holiday.png" alt="Boost and Holiday" height="150">

## Description

Boost and holiday bundles the two time-limited overrides of a heating zone on two raised surfaces: on the left the boost with ring, duration pills and "Start boost", on the right the holiday with switch, From and Until, pills for the end and the holiday temperature. Above them stand card head and hint line as for the [room thermostat](En-Heating-Thermostat-Widget.md).

A heating zone is bound as for the room thermostat, through the set point with prefill, plus three further meanings. Only what you start or switch on is written, always in a fixed order.

## Requirements and Palette

- **vis-2 2.20.5 or newer**, like all heating widgets.
- **Palette:** group "Widget collection · Heating", technical name of the set `vis-2-widgets-collection-heating`.
- **Overview:** All heating widgets, the device technology they support and a quick start are on [Heating Widgets](En-Heating-Overview.md).
- **Start size:** 872 × 520 px, whatever the width of the view: in the standard frame the widget shows Full there with both surfaces side by side, the card head and the duration pills unshortened in every interface language, under the largest [corner inset](En-Theme-Studio.md#corner-inset) of the theme corners as well (see [Size stages](#size-stages)). In the grid layout it takes the whole width of its section.
- **Without a bound set point** the widget shows the notice "Bind a heating zone".

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in two groups: the binding (data points, value mappings, name, sub-line, valves) and the group "Boost and holiday" with the widget values (`komfort`, `absenk`, `ansicht`, `inhaltsabstand`).

## Binding and Prefill

The binding is the room thermostat's with the set point `soll` as main meaning: its pick prefills the device's other meanings with their value mapping, plus name and sub-line, only empty fields and only on the pick in the editor. Meanings, role path, hint table, value mapping and valves see [Binding and prefill](En-Heating-Thermostat-Widget.md#binding-and-prefill) and [Value mapping](En-Heating-Thermostat-Widget.md#value-mapping) for the room thermostat. Three meanings are added:

| Field              | Meaning                                | Value type     | Value mapping |
| ------------------ | -------------------------------------- | -------------- | ------------- |
| `boostDauer`       | Boost duration, written before a start | number         | unit          |
| `urlaubBeginn`     | Start of the holiday                   | number or text | time format   |
| `urlaubTemperatur` | Temperature during the holiday         | number         | –             |

- **Boost duration:** You set the unit (seconds or minutes) in the value mapping. The hint table knows no boost duration: on HmIP the boost duration is a device parameter, not a data point. So you bind the boost duration by hand when your device has it as a writable data point.
- **Holiday start:** time format as for the holiday end (timestamp, ISO 8601 or a pattern). The hint table maps `PARTY_TIME_START` in the climate channel of an HmIP wall thermostat, with the pattern `YYYY_MM_DD HH:mm`.
- **Holiday temperature:** The hint table maps `PARTY_SET_POINT_TEMPERATURE`. On HmIP this data point is read-only; the widget then writes the holiday temperature as the set point (see [Write order](#write-order)).

## Widget Values

- **Comfort temperature** `komfort` (default 21) and **setback temperature** `absenk` (default 17): the temperature of a new holiday starts at `absenk`.
- **Layout** `ansicht`: `voll` (default) allows all size stages, `einfach` limits to Simple, see [Layout](#layout).
- **Content inset** `inhaltsabstand` (default 1.5): in Full and Simple all of it, in the tile half of it, in the Mini dialog all of it, as for the [room thermostat](En-Heating-Thermostat-Widget.md#widget-values).

## Display

### Card Head and Hint Line

- **Name:** the name, without it the type name "Boost and holiday"; below it the sub-line.
- **Chip:** by the [status chip](En-Heating-Thermostat-Widget.md#status-chip) of the room thermostat. "Boost" stands as a neutral capsule, "Holiday" neutral without a capsule. A planned holiday does not change the chip yet.
- **Hint line:** the [hint line](En-Heating-Thermostat-Widget.md#hint-line) of the room thermostat.

### Boost

- **Ring:** While a boost runs with a known remaining time, the ring shows the remaining time and the share left; between two reports it counts down by itself. Without a known remaining time it is full and names "Boost". Without a running boost the track stays empty and shows the duration a start would take, else "–".
- **Duration pills** 5, 10, 15 and 30 min exist only with a writable, bound boost duration with its unit. Each writes its minutes in that unit; a pill whose device value lies outside the boost duration's limits is left out. The reported duration preselects its pill; the choice is never stored. Without pills it says "Duration as set on the device". While the boost runs or is being written, the pills are locked.
- **Button:** "Start boost" writes the duration of the chosen pill (if one is chosen), then boost = on. "End boost" writes, as the room thermostat does, "End boost" where bound, else boost = off. Without a writable target the button is missing and the surface only shows.

### Holiday

- **Switch:** on while a holiday runs or is planned (the reported start still lies ahead). If it cannot be toggled right now, it is locked and the reason stands beside it.
- **Status line:** "Planned from Fri, 27/11, 14:00 until Sun, 29/11, 18:00" or "Running until Sun, 29/11, 18:00", else none.
- **From** exists only with a writable holiday start with its time format; without it the holiday starts at once. **Until** is required. Both are date and time fields; month and weekday names and the picker's texts follow the vis-2 language, as does the 12- or 24-hour clock. In the Mini dialog the mobile form opens, elsewhere the form by device.
- **Pills** "Weekend", "1 week" and "2 weeks" set Until to 2, 7 or 14 days after the start (without From after now); the pill that matches Until stands in the control accent.
- **Temperature** on a stepper bar with − and +.
- **Draft:** While the holiday is off, From, Until, pills and temperature write nothing; they form a draft that only the switch writes. While a holiday runs or is planned, its reported values fill the draft.

### Checks

The switch stays locked while a check is not met, and names the reason:

- without Until: "Choose when the holiday ends";
- Until less than 1 hour after the start: "The holiday must end at least 1 hour after it starts";
- From more than 5 minutes in the past: "The start lies in the past" (devices drop times behind them).

### Write Order

Switching on writes in turn, each step only after the previous one:

1. holiday start (only with a writable start), in the stored time format
2. holiday end, in the stored time format
3. holiday temperature, when writable
4. the trigger: holiday = on, when writable; else the first writable operating mode ("Set operating mode", then "Operating mode") that maps holiday. On HmIP `CONTROL_MODE` knows only Auto and Manual, the holiday starts through `SET_POINT_MODE` = 2.
5. without a writable holiday temperature, last the set point with the holiday temperature: on HmIP the device takes the set point as holiday temperature while the operating mode reads holiday.

- **Changing:** If you change Until, the temperature or the start of a planned holiday, the widget writes the whole sequence again at once. The start of a running holiday stays.
- **Switching off:** holiday = off, when writable, else back to Auto (else Manual) through the operating mode, as the room thermostat ends a holiday. That also discards a planned holiday.
- **Locked while writing:** Boost and holiday share one write path. While a sequence runs, all controls of both surfaces are locked.

### Display Only

A holiday can be planned only with a writable holiday end with its time format and a trigger. If one of them is missing, the surface shows only switch and status line, and a notice box in the panel below the holiday temperature says: "The holiday only shows here: planning it needs a writable holiday end with its time format and a writable holiday or operating mode that takes the holiday."

## Size Stages

The widget chooses its arrangement by the measured content area, that is after frame and content inset, like the [room thermostat](En-Heating-Thermostat-Widget.md#size-stages): ± never below 40 px (the keys hit at least 44 px), no text below 11 px, scale at most 2.0.

### Stages and Arrangements

| Stage  | Arrangement  | holds from content area | Content                                                                        |
| ------ | ------------ | ----------------------- | ------------------------------------------------------------------------------ |
| Full   | side by side | 785 × 396 px            | Card head, hint line, boost on the left, holiday on the right                  |
| Full   | stacked      | 426 × 664 px            | Card head, hint line, boost on top, holiday below, both across the whole width |
| Simple | rows         | 293 × 123 px            | Card head as a row (name and chip), one row boost and one row holiday          |
| Mini   | tile         | below                   | the running override, else "No boost, no holiday"                              |

- **Arrangement:** If both Full arrangements fit, the one with the larger scale draws, side by side on a tie.
- **Simple:** The boost row shows the ring's text and the button; "Start boost" starts with the chosen or reported duration, else with the device's. The holiday row shows the status line and "End holiday"; without an active holiday "Plan holiday" opens Full in the Mini dialog, because the dates do not fit a row.
- **Tile:** boost before holiday, as the status chip ranks them; a planned holiday stands in its footer. A tap opens the Mini dialog.
- **Start size:** 872 × 520 px give a content area of 824 × 432 px in the standard frame, enough for Full side by side with every meaning bound. Under the largest corner inset too (every theme corner at 96 px, vis-2 radius 0) 791 × 399 px remain, so Full; without this reserve the theme corners 96/0 would drop the widget to Simple, because Full side by side needs 785 × 396 px already at the least scale. The boost surface is as wide as its four duration pills need to stand unshortened in the longest interface language ("30 Min."), at least 300 px times the scale. Stacked needs a widget size of about 480 × 752 px in the standard frame.

### Layout

`ansicht` limits the stage from above: with `einfach` the widget never shows Full, even if the area suffices. The limit never raises; a small widget stays Mini. In the Mini dialog it does not apply.

### Frame and Size Stage

The area after the frame and the content inset counts, without correction, as for the [room thermostat](En-Heating-Thermostat-Widget.md#frame-and-size-stage). Switch and date fields keep the theme's size, whatever the scale.

## Mini Dialog

In the stage Mini and with "Plan holiday" in Simple the Mini dialog opens with the full content: title bar with the type name "Boost and holiday" and close button, size 848 × 496 px within the screen, without the `ansicht` limit and never below Simple. Tile and "Plan holiday" open the same dialog; when it shows Simple, it offers no "Plan holiday". On closing the focus returns to what opened the dialog. Closing, theme and corner inset otherwise as for the [Mini dialog of the room thermostat](En-Heating-Thermostat-Widget.md#mini-dialog).

## Colors

Boost and holiday has no colour fields of its own; it follows the colour rule of the heating widgets, see [Colors](En-Heating-Thermostat-Widget.md#colors) for the room thermostat:

- **Control accent:** the chosen pills, the buttons, the switch, − and + of the stepper bar and the symbol in the card head.
- **The widget's text colour:** ring, values and temperature.
- **Neutral shade:** labels such as "From" and "Until", the status line and "Duration as set on the device"; as the line of the raised surface, the edge of the resting duration pills and of the From and Until fields.
- **Raised surface:** Boost and holiday each lie as a raised surface on the card, the stepper bar as a second level on top.
- **States:** "Boost" as a neutral capsule, "Holiday" neutral without a capsule; fault and notice in the hint line in the error colour. No dots, no warning colour.

## Frame and Hidden Fields

Header and footer of the frame, the eight frame settings and the hidden common fields behave as for the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). No header and No footer never hide the card head.

## AI Assistant

The vis-2 AI assistant finds boost and holiday in the set `vis-2-widgets-collection-heating`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#heating-widgets). Example prompts:

- "Add boost and holiday for the living room from the set `vis-2-widgets-collection-heating`."
- "In the view 'Heating', add boost and holiday from the set `vis-2-widgets-collection-heating` for the wall thermostat in the bathroom, with boost duration and holiday start."

According to its guide the assistant sets the data points of the meanings itself, `boostDauer`, `urlaubBeginn` and `urlaubTemperatur` included, leaves the value mappings empty and writes the room name into `bezeichnung`. It binds `boostDauer` only to a real boost duration, never to the duration of a time-limited set point (on HmIP `DURATION_VALUE`); without one, `boostDauer` stays empty. The widget reads objects and mappings itself, as for the [room thermostat](En-Heating-Thermostat-Widget.md#widgets-inserted-by-the-ai-assistant). It recognises units and time formats only for devices of the hint table; for others you set them in the editor. Without a unit of the boost duration there are no duration pills, and a boost starts with the device's duration.

## Assumptions

The following statements are computed or inferred from sources, but not yet observed on a device:

- **Holiday on HmIP:** That the device takes the last written set point as holiday temperature after `SET_POINT_MODE` = 2 is inferred from the sources, not observed on a device.
- **Start size:** That 872 × 520 px show Full, under the largest corner inset as well, is calculated from the part sizes and secured by test, not measured.

## Related Pages

- [Room Thermostat](En-Heating-Thermostat-Widget.md) — binding, value mapping, status chip and boost of the heating zone
- [History](En-Heating-History-Widget.md) — actual, set point and valve of the same heating zone from the recording
- [Theme Studio](En-Theme-Studio.md) — colours, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

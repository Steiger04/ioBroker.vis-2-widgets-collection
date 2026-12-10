# History

<img src="../img/collection-heating-history.png" alt="History" height="150">

## Description

The history shows how a heating zone behaved: the actual temperature as a line, the set point as a dashed step and the valve opening as bars, today or over 7 days. The values come from the recording of an ioBroker history adapter.

A heating zone is bound through the actual temperature with prefill. The widget only reads; it writes neither into the data points nor into the recording.

## Requirements and Palette

- **vis-2 2.20.5 or newer**, like all heating widgets.
- **Recording:** actual, set point and valves need a recording in a history adapter, see [Switching on the recording](#switching-on-the-recording).
- **Palette:** group "Widget collection · Heating", technical name of the set `vis-2-widgets-collection-heating`.
- **Overview:** All heating widgets, the device technology they support and a quick start are on [Heating Widgets](En-Heating-Overview.md).
- **Start size:** 696 × 384 px (the least area of its start arrangement with the card head unshortened in every interface language plus the standard frame, the standard content inset and a reserve for the largest [corner inset](En-Theme-Studio.md#corner-inset)), whatever the width of the view. The widget so starts in Full (see [Size stages](#size-stages)). In the grid layout it takes the whole width of its section.
- **Without a bound actual temperature** the widget shows the notice "Bind the actual temperature".

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in two groups: the binding (data points, name, sub-line, valves) and the group "History" with the widget values (`ansicht`, `inhaltsabstand`).

## Binding and Prefill

| Field                  | Meaning                            | Value type | Value mapping |
| ---------------------- | ---------------------------------- | ---------- | ------------- |
| `ist`                  | Actual temperature (main meaning)  | number     | –             |
| `soll`                 | Set point                          | number     | –             |
| `ventil1`, `ventil2` … | Valve opening, drawn as their mean | number     | –             |

When you pick the actual temperature in the editor, the widget prefills set point, name and sub-line from the device, by the rules of the room thermostat (only empty fields, only on the pick in the editor), see [Binding and prefill](En-Heating-Thermostat-Widget.md#binding-and-prefill). The valves stand as a list below as for the room thermostat (see [Valves](En-Heating-Thermostat-Widget.md#valves)), stored as `ventil1`, `ventil2` … with their object and `ventilAnzahl`. Unlike there, the list offers no valve state: the history draws only the valve level.

## Switching On the Recording

The history reads only what a history adapter (e.g. History, SQL or InfluxDB) has recorded for a data point:

- **Switching on:** In the ioBroker object view, activate the recording of a history instance at the data point through the gear. That stores it in `common.custom` of the object.
- **Which instance:** the first one entered in `common.custom`. The widget reads it on each fetch from the current object, not from the one stored at the pick; a recording switched on later so takes effect without a new pick.
- **Without a recording** the widget does not query the data point at all: without a recording for actual, the chart's place says "Turn on the recording for the actual temperature"; a set point or valve without a recording is missing from the chart, and the legend says "Set point: no recording".
- **Binding first:** You can bind data points before their recording runs; they appear as soon as values are there.

## Widget Values

- **Layout** `ansicht`: `voll` (default) allows all size stages, `einfach` limits to Simple, see [Layout](#layout).
- **Content inset** `inhaltsabstand` (default 1.5): in Full and Simple all of it, in the tile half of it, in the Mini dialog all of it, as for the [room thermostat](En-Heating-Thermostat-Widget.md#widget-values).

Axes, colours and aggregation have no fields.

## Display

### Card Head

- **Name:** the name, without it the type name "History".
- **Second line:** the sub-line and, once actual has reported, "Actual now 21.3 °C".
- **Segment** "Today" / "7 days" beside it: it starts at Today and is never stored.

### Fetch

- **Period:** Today reads from midnight (local time) until now, the axis runs to the next midnight. 7 days reads six full days plus today.
- **Aggregation:** actual and valves as the mean per step, 5 min for Today, 1 h for 7 days. The widget fetches the raw values for it (at most 20 000 per series) and averages itself; a placeholder a device has not yet reported (quality 0x20) does not count. Several valves are averaged per step.
- **Set point:** as a step curve from its changes; the last value before the period starts the first step at the beginning.
- **Fetched anew** on a change of period, at midnight and every 10 min while the page is visible; when it turns visible again, at once if the last fetch is older. In between, the end of each series follows the subscribed live values.
- **Not reachable:** If a fetch fails or does not answer for 12 s, the chart's place says "History not reachable" until the next fetch succeeds.

### Chart

- **Actual** as a line in the widget's text colour, **set point** as a dashed step in the control accent, **valve** as bars in the neutral shade's tick colour (at least 3:1 on the card) on an axis of its own from 0 to 100 %, each as wide as its step. The valve axis exists only with a valve series.
- **Temperature axis:** from the data in whole kelvin, with a grid line per kelvin.
- **Time axis:** Today from midnight to midnight, 7 days with a column per day.
- A series without a recording is left out.

### Legend and Pointer

Above the chart stands, per bound series, its name (Actual, Set point, Valve) and its value. When you point with the mouse or tap into the chart, the legend names the values at that spot; a tap outside lifts the pointer, then it shows the newest values. There is no tooltip.

## Size Stages

The widget chooses its arrangement by the measured content area, that is after frame and content inset, like the [room thermostat](En-Heating-Thermostat-Widget.md#size-stages): no text below 11 px, scale at most 2.0. The axis labels stay at 11 px where the scale would make them smaller.

### Stages and Arrangements

| Stage  | holds from content area | Content                                                                                       |
| ------ | ----------------------- | --------------------------------------------------------------------------------------------- |
| Full   | 615 × 257 px            | Head row with card head and segment, the legend in one line, the chart                        |
| Simple | 230 × 77 px             | Name with "Actual now" and the actual temperature, below it today's actual curve without axes |
| Mini   | below                   | Tile: the actual temperature, footer "Actual now"                                             |

- **Full:** The chart grows with the scale and above it fills the height the other parts leave.
- **Simple and tile:** A tap opens the Mini dialog with Full from the same fetch. Closing sets the period back to Today.
- **Start size:** 696 × 384 px give a content area of 648 × 296 px in the standard frame, so Full.

### Layout

`ansicht` limits the stage from above: with `einfach` the widget never shows Full, even if the area suffices. The limit never raises; a small widget stays Mini. In the Mini dialog it does not apply.

### Frame and Size Stage

The area after the frame and the content inset counts, without correction, as for the [room thermostat](En-Heating-Thermostat-Widget.md#frame-and-size-stage).

## Mini Dialog

The Mini dialog shows Full: title bar with the type name "History" and close button, size 672 × 360 px (the start size less the standard content inset) within the screen, without the `ansicht` limit. Tile and Simple open the same dialog; in the dialog Simple opens nothing. Every close sets the period back to Today, and the focus returns to what opened the dialog. Closing, theme and corner inset otherwise as for the [Mini dialog of the room thermostat](En-Heating-Thermostat-Widget.md#mini-dialog).

## Colors

The history has no colour fields of its own; it follows the colour rule of the heating widgets, see [Colors](En-Heating-Thermostat-Widget.md#colors) for the room thermostat:

- **The widget's text colour:** the actual line and the legend's values.
- **Control accent:** the set point step, the chosen segment and the symbol in the card head.
- **Neutral shade:** grid, axis labels, the legend's names and the valve bars in the tick colour, at least 3:1 on the card and without the hue of the actual line.
- No new palette role, no warning colour.

## Frame and Hidden Fields

Header and footer of the frame, the eight frame settings and the hidden common fields behave as for the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). No header and No footer never hide the card head.

## AI Assistant

The vis-2 AI assistant finds the history in the set `vis-2-widgets-collection-heating`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#heating-widgets). Example prompts:

- "Add a history for the bathroom from the set `vis-2-widgets-collection-heating`."
- "In the view 'Heating', add a history from the set `vis-2-widgets-collection-heating` for the living room, with set point and valve."

According to its guide the assistant sets `ist`, `soll` and the valves itself, also for data points whose recording does not run yet, leaves value mappings empty and writes the room name into `bezeichnung`. It does not switch the recording on.

## Assumptions

- **Start size:** That 696 × 384 px show Full is computed from the part sizes and secured by a test, not measured.
- **Amount of data:** The widget fetches at most 20 000 values per series. Which part is missing with a denser recording depends on the history adapter and is not checked.

## Related Pages

- [Room Thermostat](En-Heating-Thermostat-Widget.md) — binding and colours of the heating zone
- [Boost and Holiday](En-Heating-Boost-Holiday-Widget.md) — overrides of the same heating zone
- [Theme Studio](En-Theme-Studio.md) — colours, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

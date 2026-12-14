# Floor Heating

<img src="../img/collection-heating-floor.png" alt="Floor Heating" height="150">

## Description

The floor heating shows a distributor with its heating circuits and the heating zones they heat. Each circuit stands as a bar with its valve opening in circuit number order, open circuits filled, unassigned ones dashed. Below lie the heating zones as buttons; the selected heating zone highlights its circuits and shows actual, valve mean and the set point with ± in a detail bar. From there you open the full [room thermostat](En-Heating-Thermostat-Widget.md) of this heating zone in the entry dialog.

The circuits are display only: the floor heating never writes to a circuit, even if its data point is writable, because a write would override the actuator's control. Only the set point source of the heating zone concerned is written. You bind the heating zones as in the [room overview](En-Heating-Room-Overview-Widget.md), the circuits in a circuit list of their own.

## Requirements and Palette

- **vis-2 2.20.5 or newer**, like all heating widgets.
- **Palette:** group "Widget collection · Heating", technical name of the set `vis-2-widgets-collection-heating`.
- **Overview:** All heating widgets, the device technology they support and a quick start are on [Heating Widgets](En-Heating-Overview.md).
- **Start size:** 1040 × 432 px (the least area of its start arrangement with the card head unshortened in every interface language plus the standard frame, the standard content inset and a reserve for the largest [corner inset](En-Theme-Studio.md#corner-inset)), whatever the width of the view. With twelve circuits and four heating zones the widget so starts in the full arrangement in every interface language (see [Size stages](#size-stages)). In the grid layout it takes the whole width of its section; the number of rows follows from the start height.
- **Without circuits** the widget shows the notice "Add heating circuits", even if heating zones are already set up.

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in two groups: the binding (name and sub-line of the widget, the list of heating zones with the detail of the selected entry, the circuit list) and the group "Floor heating" with the widget values (`komfort`, `absenk`, `ansicht`, `inhaltsabstand`).

## Heating Zones

The heating zones are entries of the list editor, exactly as in the room overview: add, multi-pick of the set point data points, clone, remove and move, below it the detail of the selected entry with prefill, value mapping, name and sub-line. Each heating zone n is stored with its number before any suffix (`soll1`, `soll1Object`, `bezeichnung1` …), counted in `eintragAnzahl`. See the room overview's [List editor](En-Heating-Room-Overview-Widget.md#list-editor).

- **No valves in the detail:** Which circuits a heating zone heats is set in the circuit list, not in the heating zone's detail.
- **Renumbering:** If you remove or move a heating zone, the zone reference of each circuit follows. The circuits of a removed heating zone become "Not assigned". Clone copies a heating zone without circuits.
- **Order:** The order of the list is the order of the zone buttons.

## Circuit List

The field **Heating circuits** lists all circuits of the distributor. The order is the circuit number: the first entry is circuit 1. Per circuit there are two rows:

- **Circuit number, valve pick, up, down and remove:** The pick chooses the data point of the valve opening, e.g. `LEVEL` of a floor heating actuator; up and down change the circuit number.
- **Label and zone:** The label is free, empty the circuit is called "Circuit m". The zone choice offers "Not assigned" first, then the heating zones by their name or "Heating zone n".
- **Valve state:** optionally the data point at which the circuit's valve reports Adjusted, Adaption running or Fault, on the HmIP-FALMOT `VALVE_STATE` in the circuit channel; once bound, its value mapping below it, as for the [room thermostat](En-Heating-Thermostat-Widget.md#valves). The pick of the valve opening prefills it from the same channel.

Below sit **Add circuit** and the circuits' **multi-pick**: it appends several valve data points at once as new circuits, in natural ID order (for a twelve-channel actuator channel 1 to 12), and stores per circuit the data point with its object, like a pick by hand. Zone and label stay empty; only the valve state of each new circuit is prefilled, when its channel holds exactly one fitting data point. What would go beyond 99 circuits is dropped.

The circuits are stored as a flat valve list: `ventil{m}` with `ventil{m}Object`, the heating zone in `ventil{m}Zone` (missing for "Not assigned"), the label in `ventil{m}Bezeichnung`, the valve state in `ventilZustand{m}` with its object and value mapping and the count in `ventilAnzahl`. Move and remove take label, zone and valve state along. A heating zone can have any number of circuits, also non-adjacent ones such as circuits 8 and 12. A zone reference to a heating zone that does not exist counts as "Not assigned".

If several floor heatings with different circuit lists are selected (count or a key of a circuit including zone and label), all actions, valve pick, label and zone choice are locked; a notice box names the reason. For the list of heating zones the same applies as in the [room overview](En-Heating-Room-Overview-Widget.md#several-widgets).

## Widget Values

The widget values apply to all heating zones and also in their entry dialog, as in the [room overview](En-Heating-Room-Overview-Widget.md#widget-values):

- **Comfort temperature** `komfort` (default 21) and **setback temperature** `absenk` (default 17) for the pills in the entry dialog.
- **Layout** `ansicht`: `voll` (default) or `einfach`, see [Layout](#layout).
- **Content inset** `inhaltsabstand` (default 1.5), in Full and Simple all of it, in the tile half of it, in the Mini dialog and the entry dialog all of it.

## Display

### Card Head

- **Name:** the widget's name, without one the type name "Floor heating".
- **Second line** (only in Full, with the type's symbol): the widget's sub-line and "12 heating circuits · 8 assigned". A circuit is assigned when it has an existing heating zone.
- **Chip "k of b circuits open":** k counts the assigned circuits that reported an opening above 0, b the assigned circuits. It is a count, not a state: neutral without a capsule, also for k > 0. As long as no assigned circuit has reported a value, it is left out.
- **Message chip** "n messages" as in the room overview, as soon as a heating zone has a message.

### Circuits

The bars stand in circuit number order, above each its value in %, below it "Circuit N" or its label.

- **Assigned and reported:** The bar fills from below by the opening, an open circuit in the widget's text colour like the value above it, a closed one stays empty with "0 %".
- **Not reported yet:** "–" above an empty bar, never 0 %.
- **Not assigned:** dashed with "–", even if the data point reports a value.
- **Without a valve data point:** "–".
- **Highlight:** The circuits of the selected heating zone appear in full, all others dimmed, the unassigned ones too. A heating zone without circuits dims all bars.
- **Valve state:** If the valve of a circuit reports fault or adaption, its bar carries a warning triangle at the top in the message's tone, named "Circuit 3 faulty" or "Circuit 3: valve adaption running", also on an unassigned circuit. For an assigned circuit it also becomes a message of its heating zone: warning triangle on the zone button, hint line in the entry dialog, counted in the message chip.

### Heating Zones and Detail Bar

- **Zone buttons** in the order of the list, wrapping and all of one width; they do not stand under their circuits. Each shows name, actual and with a message the warning triangle; a long name ends with an ellipsis. The selected button takes the control accent.
- **Selecting:** Pressing a button selects the heating zone. The selection is pure view state and is not stored: at first the first heating zone is selected, likewise after removing the selected one.
- **Detail bar** of the selected heating zone in one row: name, its circuits ("Circuit 5", "Circuits 8 and 12", "Circuits 1, 2, 3"), actual, the valve mean of its circuits, ± with the set point and the open symbol for the entry dialog. Without a bound valve the valve mean is missing, as long as none has reported it shows "–". When space gets tight, the name shortens first.

## Operating

- **±** in the detail bar write only the set point of the selected heating zone (`soll{n}`), with the data point's step and limits as for the [room thermostat](En-Heating-Thermostat-Widget.md#operating); locked as long as the set point has not reported, without a bound set point "–" and no ±.
- **Open symbol** at the end of the detail bar, in Simple a tap on a heating zone's row: opens the entry dialog.
- Reading, displaying, selecting and opening never write widget data. The floor heating never writes a circuit.

## Entry Dialog

The entry dialog shows the room thermostat's full content for the heating zone, as described for the room overview (see [Entry dialog](En-Heating-Room-Overview-Widget.md#entry-dialog)): 416 × 664 px, title "Room thermostat", the floor heating's content inset and widget values, focus back to the open symbol or the row. Opened from the floor heating's Mini dialog, it lies on top of it; there are never more than two levels.

## Size Stages

The widget chooses its arrangement by the measured content area, i.e. after frame and content inset, not by the host's size mode. The family rules apply: ± never below 40 px, no font below 11 px, scale at most 2.0.

### Stages and Arrangements

| Stage  | Arrangement | holds as long as                                                         | Content                                                                                 |
| ------ | ----------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| Full   | Distributor | bars, all rows of zone buttons and the detail bar fit at the least scale | Card head with symbol and second line, row of bars, zone buttons, detail bar            |
| Simple | Zone rows   | the card head as a row and one zone row fit at the least scale           | Card head as a row (name and chips), below it one row per heating zone in a scroll area |
| Mini   | Tile        | below that                                                               | "k of b", footer "heating circuits open", warning triangle with a message               |

- **Full:** Each bar is as wide as the longest default label ("Circuit 12") in the language of vis-2 needs; a label of your own ends with an ellipsis. The bars fill the height the other parts leave. The widget draws at the largest scale its area allows.
- **Zone row:** name (with the warning triangle with a message), a horizontal bar of the valve mean in the widget's text colour and the mean in %, "–" without a report or without a valve. No ±; a tap or Enter or Space opens the entry dialog. If all rows fit, they grow with the scale, else they scroll at the least scale.
- **Tile:** "k of b" open circuits, without a reported circuit "– of b"; the footer appears where it keeps 11 px. The whole tile is a button and opens the Mini dialog.
- **Examples** (content area after frame and standard content inset): Twelve circuits and four heating zones show Full from about 715 × 307 px with the German label "Kreis 12", with "Circuit 12" (English) from about 873 px width; eight heating zones need a second row of zone buttons and about 47 px more height. Simple holds from about 170 × 61 px; each chip in the card head widens this threshold by its text length. The start size gives 952 × 436 px and so Full, also with the longest label "Circuito 12" (Spanish, Italian, Portuguese, from about 952 px).

### Layout

`ansicht` caps the stage from above: with `einfach` the widget never shows Full, even if the area suffices. The cap never raises; a small widget stays Mini. In the Mini dialog it does not apply.

### Frame and Size Stage

The area after the frame and the content inset counts, without correction. A large padding, header or footer texts, a frame default from the [Theme Studio](En-Theme-Studio.md#widget-frame-section), a large content inset or large corners can therefore move the widget one stage down, as for the [room thermostat](En-Heating-Thermostat-Widget.md#frame-and-size-stage).

## Mini Dialog

In the stage Mini a tap, Enter or Space on the tile opens the Mini dialog with the full view: a title line with the type name "Floor heating" and a close button, size 1016 × 408 px (the start size less the standard content inset) within the screen. In the dialog the rule by the measured area applies without the `ansicht` cap and never below Simple. The open symbol in the Mini dialog opens the entry dialog on top of it. Closing, theme and corner inset as for the [room thermostat's Mini dialog](En-Heating-Thermostat-Widget.md#mini-dialog).

## Colors

The floor heating has no color fields of its own; it follows the color rule of the heating widgets, see the color table under [Colors](En-Heating-Thermostat-Widget.md#colors) of the room thermostat. In its own parts this means:

- **Control accent** (primary color): the ±, the selected zone button and the symbol in the card head.
- **Widget text colour:** names, actual, set point, the % values and the fill of the bars — a valve's opening is a measured value, not a colouring. On the track it is lightened or darkened where needed until it stands off by at least 3:1.
- **Neutral shade:** captions, the dashed unassigned circuit, the open symbol of the detail bar and of the tile.
- **Raised surface** (see [Colors](En-Heating-Thermostat-Widget.md#colors) of the room thermostat): the zone buttons, the detail bar, the circuit bars' track and the bars of the zone rows stand off by a tone, not by a border. Only a resting zone button adds a hairline; the selected one keeps its border and tint in the control accent, mixed over its surface, as do the round ± of the detail bar.
- **No colouring heating:** fills, zone row bars and the chip "k of b circuits open" carry no state colour, the warning color does not occur; messages in the error color with the warning triangle.
- **No dots.** Zone buttons and detail bar are no collection surfaces; their corners follow the rule of the room thermostat's pills.

## Frame and Hidden Fields

The frame's header and footer, the eight frame settings and the hidden common fields behave as for the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). No header and No footer never hide the card head.

## AI Assistant

The vis-2 AI assistant finds the floor heating in the set `vis-2-widgets-collection-heating`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#heating-widgets). Example prompts:

- "Add a floor heating for the distributor on the upper floor from the set `vis-2-widgets-collection-heating`."
- "Add a floor heating from the set `vis-2-widgets-collection-heating` with the twelve circuits of the floor heating actuator upstairs; circuits 8 and 12 heat the bedroom, circuit 3 the bathroom."
- "In the floor heating from the set `vis-2-widgets-collection-heating`, rename circuit 12 to 'Bedroom window'."

By its guide the assistant creates the heating zones as numbered entries as in the room overview, the circuits in circuit order as `ventil1`, `ventil2` … with `ventilAnzahl`, the heating zone of each circuit in `ventil{m}Zone` (left out means not assigned) and a circuit label in `ventil{m}Bezeichnung`. It leaves value mappings, header and footer empty; the widget reads the missing objects and mappings of the heating zones 1 to `eintragAnzahl` by itself and writes nothing into the widget data.

## Assumptions

The following details are computed or inferred from sources, but not yet measured in a running vis-2:

- **Start size:** That 1040 × 432 px shows Full in every interface language with twelve circuits and four heating zones is computed from the part sizes and pinned by a test, not measured.
- **Text widths:** The size rule estimates text widths (0.6 em per character). In languages with longer labels the detail bar shortens the heating zone's name earlier.
- **Grid layout:** With twelve circuits Full needs more width than one section column (320–500 px) offers. The widget gets wider only in a section that spans several section columns; in a single-column section it shows Simple. This follows from the vis-2 source code.
- **Edit time:** An edit in the panel should take at most about 2 s, also with nine heating zones and twelve circuits.
- **Dialog stack:** Focus trap, Escape and focus return of the entry dialog above the Mini dialog are checked in the test environment, not in the browser.
- **Circuit multi-pick:** The natural ID order matches the circuit number for the HmIP-FALMOT; for other actuators not necessarily. Up and down correct it.

## Related Pages

- [Room overview](En-Heating-Room-Overview-Widget.md) — list editor, multi-pick and entry dialog
- [Room thermostat](En-Heating-Thermostat-Widget.md) — binding, value mapping, status and colors of a heating zone
- [Theme Studio](En-Theme-Studio.md) — colors, typography and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

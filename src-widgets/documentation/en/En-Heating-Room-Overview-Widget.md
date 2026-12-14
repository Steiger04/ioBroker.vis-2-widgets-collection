# Room Overview

<img src="../img/collection-heating-room-overview.png" alt="Room Overview" height="150">

## Description

The room overview shows every heating zone of a house in one widget: per heating zone a card with name, status chip, short line, actual temperature, humidity and the set point with ±. The card head sums up how many heating zones there are, how many of them heat and how many have a message. A tap on a card opens the full [room thermostat](En-Heating-Thermostat-Widget.md) of that heating zone in the entry dialog.

Each heating zone is an entry of a list that you set up in the attribute panel. An entry binds the same meanings as the room thermostat, with prefill and value mapping. Only the set point source of the heating zone concerned is written, never a valve and never house-wide.

## Requirements and Palette

- **vis-2 2.20.5 or newer**, like all heating widgets.
- **Palette:** group "Widget collection · Heating", technical name of the set `vis-2-widgets-collection-heating`.
- **Overview:** All heating widgets, the device technology they support and a quick start are on [Heating Widgets](En-Heating-Overview.md).
- **Start size:** 872 × 528 px (the least area of its start arrangement with the card head unshortened in every interface language plus the standard frame, the standard content inset and a reserve for the largest [corner inset](En-Theme-Studio.md#corner-inset)), whatever the width of the view. With up to six heating zones the widget so starts in the full arrangement, six heating zones stand in three columns, with the longest chips of every interface language as well (see [Size stages](#size-stages)). In the grid layout it takes the whole width of its section; the number of rows follows from the start height.
- **Without entries** the widget shows the notice "Add heating zones".

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in two groups: the binding (name and sub-line of the widget, the list of heating zones with the detail of the selected entry and its valves) and the group "Room overview" with the widget values (`komfort`, `absenk`, `ansicht`, `inhaltsabstand`).

## List Editor

### List of Heating Zones

The field **Heating zones** shows a toolbar at the top and below it one row per entry, "number · name"; without a name the entry is called "Heating zone n". A click or ↑/↓ in the list selects an entry; the selection holds only in the panel and writes no widget data. The toolbar offers:

- **Add:** an empty entry at the end.
- **Multi-pick:** several set point data points at once, a prefilled entry for each (see [Multi-pick](#multi-pick)).
- **Clone:** copies binding, value mappings, name and sub-line of the selected entry right behind it, without its valves.
- **Remove:** deletes the selected entry.
- **Up and Down:** move the selected entry by one place; the order of the list is the order of the cards.

Each action is one step of the edit history. Afterwards the new, cloned or moved entry is selected, after removing the following one (else the previous one). Each entry n is stored with its number before any suffix: `soll1`, `soll1Object`, `betriebsart1Zuordnung`, `bezeichnung1` … for the first, `soll2` … for the second; the count sits in `eintragAnzahl`, at most 99. Remove, clone and move **renumber** all later entries, and the zone reference of the valves (`ventil{m}Zone`) follows them. The fields without a number (`soll`, `ist` …) stay empty; they are only declared so that vis-2 subscribes the numbered data points.

### Multi-pick

The button opens an ID dialog of its own with multi-select. It shows only data points whose type fits the set point (number), without a filter by role. Each chosen data point becomes a new entry at the end of the list, in natural ID order (digit runs by their value, `…:2` before `…:10`); duplicate IDs are dropped. Each new entry is prefilled as on the pick of the set point (see [Detail of an entry](#detail-of-an-entry)), all of them together as one step of the edit history. Afterwards the first new entry is selected. Existing entries stay untouched; what would go beyond the limit of 99 entries is dropped. Cancel writes nothing.

### Detail of an Entry

Below the list sits the detail of the selected entry. It is the same binding as for the room thermostat, only for entry n: the data point fields of the meanings, below each meaning its value mapping (without a label "Mapping" of its own) and the entry's name and sub-line.

- **Prefill:** When you pick the set point of an entry, the widget prefills the other meanings of this entry with their value mapping from the device, only empty fields and only on the pick in the editor. The rules (role path, hint table, ambiguity, name from the room, sub-line from the device) are those of the room thermostat, see [Binding and prefill](En-Heating-Thermostat-Widget.md#binding-and-prefill).
- **Ambiguous data points:** If a field stays empty because several data points fit, a notice box below the entry's set point names the candidates, also after a multi-pick (see [Ambiguous data points](En-Heating-Thermostat-Widget.md#ambiguous-data-points)).
- **Value mapping:** rows, "Not available", "Invert value", unit and time format as for the room thermostat, stored in `<meaning>{n}Zuordnung`, e.g. `betriebsart3Zuordnung`. See [Value mapping](En-Heating-Thermostat-Widget.md#value-mapping).
- **Name** `bezeichnung{n}` is the name of the card, **sub-line** `unterzeile{n}` the second line in the entry dialog. The fields `bezeichnung` and `unterzeile` without a number name the widget itself.

### Valves in the Detail

Below the detail sit the valves of the selected entry: **Add valve** creates a valve that belongs to this entry, per valve you choose the data point of the valve opening, a button per row removes it. Stored is the room thermostat's flat valve list, `ventil1`, `ventil2` … with their object and `ventilAnzahl`, plus per valve the entry number in `ventil{m}Zone`. Per valve there is the optional valve state `ventilZustand{m}` with its object and value mapping, as for the [room thermostat](En-Heating-Thermostat-Widget.md#valves); the pick of the valve opening prefills it from the same channel, otherwise valves are never prefilled. "Heating" and the summary count reported valves only.

If you remove an entry, its valves lose their zone reference. They then appear in no detail and count in no heating zone, but stay stored in the valve list. As long as there are such valves (without a zone reference or with one that names no entry), they stand below the list of heating zones with a hint box, per valve its data point and a button that removes it.

### Several Widgets

If several room overviews are selected whose lists differ (count, a key of an entry or a zone reference), all actions of the list, the fields of the detail and the valves are locked; a notice box names the reason. Selecting an entry stays possible. With equal lists each action applies to all selected widgets.

## Widget Values

The widget values apply to all heating zones and also in their entry dialog:

- **Comfort temperature** `komfort` (default 21) and **setback temperature** `absenk` (default 17) are written by the pills Comfort and Setback in the entry dialog, as for the [room thermostat](En-Heating-Thermostat-Widget.md#widget-values).
- **Layout** `ansicht`: `voll` (default) allows all size stages, `einfach` caps at Simple, see [Layout](#layout).
- **Content inset** `inhaltsabstand` (default 1.5): the space between the card's edge and the content in the theme's spacing units (0–4), in Full and Simple all of it, in the tile half of it, in the Mini dialog and the entry dialog all of it. With a border radius in the theme, per side the larger of content inset and [corner inset](En-Theme-Studio.md#corner-inset) applies.

## Display

### Card Head

- **Name:** the widget's name, without one the type name "Room overview".
- **Second line** (only in Full, with the type's symbol): the widget's sub-line and the summary "6 heating zones · 3 heating". "heating" counts heating zones whose valve mean is above 0; as long as no valve has reported a value, this part is left out.
- **Message chip** "1 message" or "n messages": n counts the heating zones with a message. It is filled as soon as a heating zone has a fault ("Not reachable"), else tinted (notice, e.g. "Battery low"). Without a message there is no chip.

### Entries

Each card reads its heating zone like the room thermostat:

- **Name and status chip:** the name is `bezeichnung{n}`, else "Heating zone n". The chip follows the room thermostat's precedence, see [Status chip](En-Heating-Thermostat-Widget.md#status-chip): "Heating" only from a reported valve above 0, with the valve at 0 "Holding".
- **Short line:** the room thermostat's [hint line](En-Heating-Thermostat-Widget.md#hint-line) in short form, with the same precedence. A low battery reads "Battery low" there and stands as a notice with a triangle in the line, the chip stays. A valve of the heating zone whose state reports fault or adaption stands there as a fault "Valve faulty" or "Valve adaption running"; the chip stays then too, and the heating zone counts in the message chip. In the quiet case it reads "operating mode · valve x %", e.g. "Auto · Valve 35 %"; an unbound part is left out, a bound one without a report shows "–".
- **Values:** the actual temperature large with its unit, the humidity when bound, and the set point bar: a slightly raised surface across the card, − and + as signs in the control accent at its ends, "Set point" with its value between them.
- **Not reported yet:** A bound value without a report shows "–". An entry without a bound set point shows "–" in the set point bar and no ±.
- **Not reachable:** The card's values appear dimmed, the card stays operable, the short line names the time ("No radio connection since 01:52 PM").

## Operating

- **±** write only the set point of their own heating zone (`soll{n}`), with the data point's step and limits as for the [room thermostat](En-Heating-Thermostat-Widget.md#operating). As long as the set point has not reported they are locked; without a writable set point they are missing. Several quick presses make one write.
- **A tap on the card** outside the ±, or Enter or Space on the focused card, opens the entry dialog. A tap on ± never opens it, not even on a locked ±.
- Reading, displaying and opening never write widget data. The room overview never writes a valve.

## Entry Dialog

The entry dialog shows the room thermostat's full content for the tapped heating zone, with ring, pills, operating mode, Boost and readings; it operates everything the room thermostat operates and writes only to the data points of this heating zone.

- **Layout:** a title line with the type name "Room thermostat" and a close button; for screen readers the dialog carries the entry's name as its label. The entry's sub-line stands in the content's card head.
- **Size and rules:** as the [room thermostat's Mini dialog](En-Heating-Thermostat-Widget.md#mini-dialog), 416 × 664 px, with the room overview's content inset and its widget values `komfort` and `absenk`; `ansicht` does not apply in the dialog.
- **Closing:** close button, Escape or a tap on the backdrop; the focus returns to the card.
- **Stack:** If you open the card in the room overview's Mini dialog, the entry dialog lies on top of it. Escape closes only the upper one; then you are back in the overview in the Mini dialog, the focus on the card. There are never more than two levels.
- **In the editor:** The vis-2 edit overlay catches clicks; in the editor you open the dialog on a locked widget, otherwise in the runtime view.

## Size Stages

The widget chooses its arrangement by the measured content area, i.e. after frame and content inset, not by the host's size mode. The family rules of the room thermostat apply: ± never below 40 px (the keys of the set point bar hit at least 44 px), no font below 11 px, scale at most 2.0.

### Stages and Arrangements

| Stage  | Arrangement   | holds as long as                                          | Content                                                                                             |
| ------ | ------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Full   | Card raster   | all entries fit without scrolling at the least scale      | Card head with symbol, name, second line and message chip; cards in 1–3 columns                     |
| Simple | Compact cards | the card head and one row of cards fit at the least scale | Card head as a row (name and chip), below it compact cards in 1–3 columns in a scroll area          |
| Mini   | Tile          | below that                                                | "k of n" (heating), footer "n messages" or "heating zones heating", warning triangle with a message |

- **Compact card:** name with status chip, with a message the warning triangle instead of the chip (fault filled, notice tinted); below it actual and set point, no ±. A tap opens the entry dialog.
- **Tile:** Without a reported valve it shows "– of n". The whole tile is a button and opens the Mini dialog (see [Mini dialog](#mini-dialog)).
- **Examples** (content area after frame and standard content inset): Six entries show Full with three columns from 761 × 401 px, with two columns (three rows) from 504 px width. Simple holds from 224 × 118 px; three compact columns need 693 px width, two 458 px. The start size gives 824 × 440 px: six entries in three columns, scale about 1.12. **From the seventh entry on** not all cards fit without scrolling at the start size any more; the widget shows Simple until you enlarge it.

### Scale and Columns

In Full the widget tries 1, 2 and 3 columns (never more columns than entries) and takes the column count that allows the largest scale; on a tie the larger one. The cards then grow with the scale and share the height the card head leaves; card head, the card's head row and the short line grow damped. In Simple the content decides first: the most columns that fit at the least scale, then the largest scale for them. Transitions are left out when the system asks for reduced motion.

### Layout

`ansicht` caps the stage from above: with `einfach` the widget never shows Full, even if the area suffices. The cap never raises; a small widget stays Mini. In the Mini dialog it does not apply.

### Frame and Size Stage

The area after the frame and the content inset counts, without correction. A large padding, header or footer texts, a frame default from the [Theme Studio](En-Theme-Studio.md#widget-frame-section), a large content inset or large corners can therefore move the widget one stage down, as for the [room thermostat](En-Heating-Thermostat-Widget.md#frame-and-size-stage). Then enlarge the widget or reduce the padding, the content inset or the border radius.

## Mini Dialog

In the stage Mini a tap, Enter or Space on the tile opens the Mini dialog with the full overview: a title line with the type name "Room overview" and a close button, size 848 × 504 px (the start size less the standard content inset) within the screen. In the dialog the rule by the measured area applies without the `ansicht` cap and never below Simple. A card in the Mini dialog opens its entry dialog on top of it (see [Entry dialog](#entry-dialog)). Closing, theme and corner inset as for the [room thermostat's Mini dialog](En-Heating-Thermostat-Widget.md#mini-dialog).

## Colors

The room overview has no color fields of its own; it follows the color rule of the heating widgets, see the color table under [Colors](En-Heating-Thermostat-Widget.md#colors) of the room thermostat. In its own parts this means:

- **Control accent** (primary color): the ± and the symbol in the card head. The tile's open symbol stays muted.
- **Widget text colour:** names, actual, set point and humidity.
- **Neutral shade:** captions such as "Set point", the quiet short line and neutral chips without a capsule.
- **Raised surface** (see [Colors](En-Heating-Thermostat-Widget.md#colors) of the room thermostat): every card, full or compact, stands off by a tone with a fine hairline, not by a strong border; the set point bar lies on it as a second surface, raised a little further. Chips and the short line on a card are mixed over its surface and never read darker than it.
- **Colourings for states only:** "Heating" and "Boost" as a neutral capsule without a hue of its own, "Window open" in the info color, fault and notice in the error color (message chip, short line, warning triangle).
- **No dots** and no state at the card border, not even with an open window. The cards are no collection surfaces; their corners follow the rule of the room thermostat's pills.

## Frame and Hidden Fields

The frame's header and footer, the eight frame settings and the hidden common fields behave as for the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). No header and No footer never hide the card head.

## AI Assistant

The vis-2 AI assistant finds the room overview in the set `vis-2-widgets-collection-heating`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#heating-widgets). Example prompts:

- "Add a room overview for bathroom, office and kitchen from the set `vis-2-widgets-collection-heating`."
- "In the view 'Heating', add a room overview from the set `vis-2-widgets-collection-heating` with all wall thermostats on the ground floor."
- "Add the bedroom as a further heating zone to the room overview from the set `vis-2-widgets-collection-heating`."

By its guide the assistant creates each heating zone as a numbered entry (`soll1`, `ist1` …, count in `eintragAnzahl`), writes names into `bezeichnung1`, `bezeichnung2` …, the valves with their heating zone in `ventil{m}Zone`, leaves the value mappings empty and header and footer empty unless you ask for them. The prefill does not run then; the assistant sets every data point itself. If object or value mapping of a bound meaning are missing, the widget reads them for the entries 1 to `eintragAnzahl` by itself, as for the [room thermostat](En-Heating-Thermostat-Widget.md#widgets-inserted-by-the-ai-assistant), and writes nothing into the widget data.

## Assumptions

The following details are computed or inferred from sources, but not yet measured in a running vis-2:

- **Start size:** That 872 × 528 px shows Full in three columns with six heating zones is computed from the part sizes and pinned by a test, not measured.
- **Grid layout:** The widget gets wider than one section column (320–500 px) only in a section that spans several section columns. In a single-column section it shows Simple with one column. This follows from the vis-2 source code.
- **Edit time:** An edit in the panel should take at most about 2 s, also with nine heating zones.
- **Dialog stack:** Focus trap, Escape and focus return of the entry dialog above the Mini dialog are checked in the test environment, not in the browser.
- **Multi-pick:** The natural ID order does not necessarily match your house order for wall thermostats; Up and Down correct it.

## Related Pages

- [Room thermostat](En-Heating-Thermostat-Widget.md) — binding, value mapping, status and colors of a heating zone
- [Floor heating](En-Heating-Floor-Widget.md) — distributor with heating circuits and the same heating zones
- [Theme Studio](En-Theme-Studio.md) — colors, typography and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

# Service Messages

<img src="../img/collection-heating-service-messages.png" alt="Service Messages" height="150">

## Description

The service messages gather the active messages of many devices in one list: faults first, within them the newest on top, then the notices. Each row names the message, the device with its sub-line and since when it holds. A tap on a row opens the full [device status](En-Heating-Device-Status-Widget.md) of that device in the entry dialog.

Each device is an entry of a list that you set up in the attribute panel, with the same meanings as the device status. The widget only shows; it writes only when you acknowledge a service message with the [Homematic add-on](#homematic-add-on) switched on.

## Requirements and Palette

- **vis-2 2.20.5 or newer**, like all heating widgets.
- **Palette:** group "Widget collection · Heating", technical name of the set `vis-2-widgets-collection-heating`.
- **Overview:** All heating widgets, the device technology they support and a quick start are on [Heating Widgets](En-Heating-Overview.md).
- **Start size:** 520 × 480 px (the least area of its start arrangement with the card head unshortened in every interface language plus the standard frame, the standard content inset and a reserve for the largest [corner inset](En-Theme-Studio.md#corner-inset)), whatever the width of the view. The widget so starts in Full (see [Size stages](#size-stages)). In the grid layout it takes one section column.
- **Without entries** and with the add-on off the widget shows the notice "Add devices or switch on the service messages of the central unit".

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in three groups: the binding (name and sub-line of the widget, the list of devices with the detail of the selected entry and its valves, the duty cycle of the central unit), the "Homematic add-on" (switch and search range) and the group "Service messages" with the widget values (`ansicht`, `inhaltsabstand`, `geraeteOhneMeldung`).

## List Editor

### List of Devices

The field **Devices** is the list editor of the [room overview](En-Heating-Room-Overview-Widget.md#list-editor) with devices instead of heating zones: add, multi-pick, clone, remove, up and down, each action one step of the edit history. Without a name an entry is called "Device n". The order of the list orders simultaneous messages, nothing else.

Each device n is stored with its number before any suffix: `erreichbarkeit1`, `erreichbarkeit1Object`, `batterieSchwach1Zuordnung`, `bezeichnung1` … for the first, `erreichbarkeit2` … for the second; the count sits in `eintragAnzahl`, at most 99. Remove, clone and move renumber all later entries, and the device reference of the valves (`ventil{m}Zone`) follows them. The fields without a number stay empty.

### Multi-pick

The multi-pick chooses several reachability data points at once; each becomes a new entry at the end, in natural ID order, and is prefilled as on the pick of the reachability in the detail. The other rules are under [Multi-pick](En-Heating-Room-Overview-Widget.md#multi-pick) of the room overview.

### Detail of an Entry

The detail is the binding of the [device status](En-Heating-Device-Status-Widget.md#binding-and-prefill) for entry n: the reachability as main meaning, whose pick prefills the whole device with value mappings, name and sub-line (only empty fields, only on the pick in the editor), then the maintenance meanings with their value mappings, stored in `<meaning>{n}Zuordnung`. **Name** `bezeichnung{n}` is the device's name in its rows, **sub-line** `unterzeile{n}` follows the name in its rows and is the second line in the entry dialog. So two devices of one room stay apart: the pick prefills the room as name and the device name as sub-line. Without a name the rows name the device object above the reachability, without one "Device n".

### Valves in the Detail

Below the detail sit the valves of the selected device as in the room overview (see [Valves in the detail](En-Heating-Room-Overview-Widget.md#valves-in-the-detail)): per valve the valve opening `ventil{m}` and optionally the valve state `ventilZustand{m}` with its value mapping, the device reference in `ventil{m}Zone`, the count in `ventilAnzahl`. The pick of the valve opening prefills the valve state from the same channel. A faulty valve or a running adaption becomes a message of the device.

### Duty Cycle of the Central Unit

Below the list stands the field **Duty cycle of the central unit** `dutyCycleZentrale`: a data point of the widget, not of a device, without a number. Bound, the footer shows "12 % duty cycle of the central unit", until its first report "–" in place of the value. The field is never prefilled.

### Several Widgets

If several service messages widgets with differing lists are selected, actions, detail and valves are locked as in the [room overview](En-Heating-Room-Overview-Widget.md#several-widgets).

## Homematic Add-on

The group **Homematic add-on** has the switch **Service messages of the central unit** (`servicemeldungenZentrale`, off by default) and, only while the switch is on, the text field **Search range** (`suchbereich`, no default). A notice box says that acknowledging writes to the central unit and that an empty search range means every Homematic instance.

- **What is read:** data points whose name ends in `_ALARM` and whose value list holds exactly 0, 1 and 2, below the search range (the beginning of an object ID, e.g. `hm-rpc.1.`), when empty below every `hm-rpc` instance. Listed are open (1) and acknowledged (2) messages; "since" is their last change.
- **Device:** A service message belongs to the first device of the list below whose device one of its bound data points lies, and is merged with that device's messages as in the [device status](En-Heating-Device-Status-Widget.md#homematic-add-on): one row per cause.
- **Foreign devices:** Service messages of devices not in the list get rows of their own with the device's name from the central unit. They can be acknowledged but open no entry dialog.
- **Acknowledge:** Each row with an open service message ends in "Acknowledge"; the button writes at once, without asking, the value 2 with `ack: false` into exactly that `_ALARM` data point. The row stays muted with "Acknowledged" until the central unit no longer reports it.
- **Acknowledge all:** While a service message is open, the footer shows "Acknowledge all"; the button acknowledges every open service message of the list.
- **Central unit not reachable:** If the search does not answer for 12 s, "Service messages of the central unit not reachable" stands above the list instead of "No messages".

**Caution:** Acknowledging writes to the real central unit. Switch the add-on on only if you want that, and narrow the search range when there are several central units.

## Widget Values

- **Layout** `ansicht`: `voll` (default) allows all size stages, `einfach` limits to Simple, see [Layout](#layout).
- **Content inset** `inhaltsabstand` (default 1.5): in Full and Simple all of it, in the tile half of it, in the Mini dialog and the entry dialog all of it, as for the [device status](En-Heating-Device-Status-Widget.md#widget-values).
- **Show devices without a message** `geraeteOhneMeldung` (default off): Full and the Mini dialog list the devices of the list that have no row below the messages, see [Rows](#rows).

## Display

### Card Head

- **Name:** the widget's name, without it the type name "Service messages".
- **Second line** (only in Full, with the type's symbol): the sub-line and "4 messages on 3 devices", foreign devices counted; without a message "5 devices · no messages".
- **Message chip** "1 message" or "n messages": n counts the rows, filled for a fault, else tinted. Without a message there is no chip.

### Rows

- **One row per device and cause:** every active message of every device by the message rule of the [device status](En-Heating-Device-Status-Widget.md#message-box); a quiet device has no row.
- **Content:** a round symbol with warning triangle in the message's tone (fault filled, notice tinted), the message's text and below it "device · since", e.g. "Bathroom · since 24/11, 21:40"; with a sub-line "Office · Wall thermostat · since 24/11, 21:40". Texts too long end with an ellipsis.
- **Order:** faults before notices, within them the newest first; a message without a known time stands at the end of its level. On a tie the order of the list and the precedence of the causes apply.
- **Without a row** it says "No messages".
- **Show devices without a message:** Full and the Mini dialog list below the messages, set apart under "Devices without a message", the devices of the list that have no row, in their order; without a message this list stands alone instead of "No messages". Rows of foreign devices and acknowledged service messages of the Homematic add-on do not hide it. The devices stand muted like a group of the device status: on a raised surface, per device its name and below it the sub-line, parted by the hairline, an arrow at the end. A tap opens the device's device status in the entry dialog. Simple and the tile do not show them.
- **Footer:** the duty cycle of the central unit, when bound, and "Acknowledge all" with the add-on.

Counted from the reported values, nothing is stored.

## Entry Dialog

A tap on the row of a device of the list, or Enter or Space on the focused row, opens the device status of this entry in the entry dialog: title bar with the type name "Device status" and close button, size 536 × 800 px as the device status's Mini dialog, with the content inset of the service messages. It shows the full content of the [device status](En-Heating-Device-Status-Widget.md#display) for this device with the same rows as the list beside it, so with the add-on the service messages from the search range of the service messages with "Acknowledge"; the dialog searches nothing of its own. Dialog label and card header name the device as its row does: name, else the name of the device object, else "Device n". Closing, stacking over the Mini dialog and the behaviour in the editor as for the [entry dialog of the room overview](En-Heating-Room-Overview-Widget.md#entry-dialog). "Acknowledge" and "Acknowledged" never open it.

## Size Stages

The widget chooses its arrangement by the measured content area, that is after frame and content inset, like the [room thermostat](En-Heating-Thermostat-Widget.md#size-stages): no text below 11 px, scale at most 2.0.

### Stages and Arrangements

| Stage  | holds from content area | Content                                                                            |
| ------ | ----------------------- | ---------------------------------------------------------------------------------- |
| Full   | 271 × 230 px            | Card head with symbol, second line and chip, the list in a scroll area, the footer |
| Simple | 218 × 123 px            | Card head as a row (name and chip), the first row and "and n more"                 |
| Mini   | below                   | Tile: the number of messages, footer "messages" in the tone of the heaviest        |

- **Room, not count:** The stage counts a fixed reserve of rows, never the current messages. Full holds while two rows fit and chooses the scale for four; more rows scroll, fewer leave room. A message that comes or goes so changes neither stage nor scale.
- **With the add-on** each row reserves room for "Acknowledge", and the footer appears; Full then needs a little more width.
- **Tile:** The whole tile is a button and opens the Mini dialog.
- **Start size:** 520 × 480 px give a content area of 472 × 392 px in the standard frame, so Full, with the add-on's "Acknowledge" as well.

### Layout

`ansicht` limits the stage from above: with `einfach` the widget never shows Full, even if the area suffices. The limit never raises; a small widget stays Mini. In the Mini dialog it does not apply.

### Frame and Size Stage

The area after the frame and the content inset counts, without correction, as for the [room thermostat](En-Heating-Thermostat-Widget.md#frame-and-size-stage).

## Mini Dialog

In the stage Mini, a tap, Enter or Space on the tile opens the Mini dialog with the full list: title bar with the type name "Service messages" and close button, size 496 × 456 px (the start size less the standard content inset) within the screen, without the `ansicht` limit and never below Simple. A row in the Mini dialog opens its entry dialog on top of it. Closing, theme and corner inset as for the [Mini dialog of the room thermostat](En-Heating-Thermostat-Widget.md#mini-dialog).

## Colors

The service messages have no colour fields of their own; they follow the colour rule of the heating widgets, see [Colors](En-Heating-Thermostat-Widget.md#colors) for the room thermostat:

- **Fault and notice** in the error colour: the round symbol of the row, the message chip and the footer of the tile; acknowledged rows muted.
- **The widget's text colour:** the message's text and the name.
- **Neutral shade:** the line "device · since", "Acknowledged", "No messages" and the devices without a message.
- **Control accent:** the symbol in the card head, "Acknowledge" and "Acknowledge all".
- **No dots**, no state border and no warning colour.

## Frame and Hidden Fields

Header and footer of the frame, the eight frame settings and the hidden common fields behave as for the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). No header and No footer never hide the card head.

## AI Assistant

The vis-2 AI assistant finds the service messages in the set `vis-2-widgets-collection-heating`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#heating-widgets). Example prompts:

- "Add service messages for all radiator thermostats in the house from the set `vis-2-widgets-collection-heating`."
- "In the view 'Maintenance', add service messages from the set `vis-2-widgets-collection-heating` with the bathroom thermostat and the floor heating actuator upstairs, plus the duty cycle of the central unit."

According to its guide the assistant creates each device as a numbered entry (`erreichbarkeit1`, `batterieSchwach1` …, count in `eintragAnzahl`), names in `bezeichnung1`, `bezeichnung2` …, the valves with their device in `ventil{m}Zone` and their states in `ventilZustand{m}`, the duty cycle of the central unit without a number in `dutyCycleZentrale`. It leaves value mappings, header and footer empty; the widget reads the missing objects and mappings of entries 1 to `eintragAnzahl` itself. It switches the Homematic add-on on only when you ask for the service messages of the central unit; it sets the search range only when you name it.

## Assumptions

The following statements are computed or inferred from sources, but not yet observed in a running vis-2 or on a central unit:

- **Start size:** That 520 × 480 px show Full is computed from the part sizes and secured by a test, not measured.
- **Acknowledge:** That the value 2 with `ack: false` acknowledges the service message in the central unit is not checked on a central unit.
- **Multi-pick:** The natural ID order does not necessarily match the order of your house; Up and Down correct it.

## Related Pages

- [Device Status](En-Heating-Device-Status-Widget.md) — one device with all condition rows, also in the entry dialog
- [Room Overview](En-Heating-Room-Overview-Widget.md) — list editor, entry dialog and multi-pick of the family
- [Theme Studio](En-Theme-Studio.md) — colours, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

# Device Status

<img src="../img/collection-heating-device-status.png" alt="Device Status" height="150">

## Description

The device status shows one device with its condition: at the top the messages that are active right now, below them condition rows in two groups, "Radio and power" and "Valve and device". At a glance you see whether a thermostat is reachable, how good its radio is, whether the battery lasts, whether it has applied its configuration and whether a valve manages its adaption.

The widget only shows. It knows no device technology and, like the [room thermostat](En-Heating-Thermostat-Widget.md), reads the stored bindings and value mappings. A row appears only when its meaning is bound. It writes only when you acknowledge a service message with the [Homematic add-on](#homematic-add-on) switched on.

## Requirements and Palette

- **vis-2 2.20.5 or newer**, like all heating widgets.
- **Palette:** group "Widget collection · Heating", technical name of the set `vis-2-widgets-collection-heating`.
- **Overview:** All heating widgets, the device technology they support and a quick start are on [Heating Widgets](En-Heating-Overview.md).
- **Start size:** 560 × 824 px (the least area of its start arrangement with the card head unshortened in every interface language plus the standard frame, the standard content inset and a reserve for the largest [corner inset](En-Theme-Studio.md#corner-inset)), whatever the width of the view. The widget so starts in Full, with every message, "Acknowledge" and the central unit unreachable as well (see [Size stages](#size-stages)). In the grid layout it takes one section column.
- **Without a bound reachability** the widget shows the notice "Bind a device".

## Settings Hierarchy

This widget uses the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Which common settings it hides is listed under [Frame and hidden fields](#frame-and-hidden-fields).

Its own settings sit in three groups: the binding (data points, value mappings, name, sub-line, valves), the "Homematic add-on" (service messages of the central unit) and the group "Device status" with the widget values (`ansicht`, `inhaltsabstand`).

## Binding and Prefill

### The Meanings

A device is bound through its meanings. The main meaning is the reachability `erreichbarkeit`, all others are optional. An unbound meaning is left out of the display, its row too.

| Field                                | Meaning                                      | Value type | Value mapping |
| ------------------------------------ | -------------------------------------------- | ---------- | ------------- |
| `erreichbarkeit`                     | Reachability of the device (main meaning)    | any        | yes           |
| `funkausfallFrueher`                 | Earlier radio failure                        | any        | yes           |
| `funkGeraet`                         | Radio level at the device, in dBm            | number     | –             |
| `funkZentrale`                       | Radio level at the central unit, in dBm      | number     | –             |
| `dutyCycle`                          | Duty cycle of the device (send-time limit)   | any        | yes           |
| `batterieSchwach`                    | Battery low                                  | any        | yes           |
| `batteriestand`                      | Battery level                                | number     | –             |
| `konfigurationAusstehend`            | Configuration pending                        | any        | yes           |
| `firmware`                           | Firmware update                              | any        | yes           |
| `frostschutz`                        | Frost protection                             | any        | yes           |
| `fehlercode`                         | Error code                                   | number     | yes           |
| `ventil1`, `ventil2` …               | Valve opening, see [Valves](#valves)         | number     | –             |
| `ventilZustand1`, `ventilZustand2` … | Valve state per valve, see [Valves](#valves) | any        | yes           |

As for the room thermostat, each meaning is stored with its object (`<meaning>Object`) and, where fixed values apply, its value mapping (`<meaning>Zuordnung`).

### Prefill Through the Reachability

When you pick the data point of the reachability in the editor, the widget prefills the device's other meanings with their value mapping, plus name (room) and sub-line (device name). The rules of the room thermostat apply — only empty fields, only on the pick in the editor, role path before hint table, an ambiguous field stays empty and a notice box names the candidates —, see [Binding and prefill](En-Heating-Thermostat-Widget.md#binding-and-prefill). When you pick a single other meaning, its pick prefills only its own value mapping.

The role path recognises the reachability (`indicator.reachable`, `indicator.unreach`, `indicator.maintenance.unreach`), "battery low" (`indicator.lowbat`, `indicator.maintenance.lowbat`) and the battery level (`value.battery`, `value.voltage` beside "battery low"). The other maintenance meanings have no standard role; only the hint table finds them. It compares data point name and channel type; for maintenance it knows the maintenance channel `MAINTENANCE` (channel 0 of every Homematic device):

| Data point       | Meaning                   | Mapping                              |
| ---------------- | ------------------------- | ------------------------------------ |
| `CONFIG_PENDING` | `konfigurationAusstehend` | Pending `true`, OK `false`           |
| `RSSI_DEVICE`    | `funkGeraet`              | –                                    |
| `RSSI_PEER`      | `funkZentrale`            | –                                    |
| `DUTY_CYCLE`     | `dutyCycle`               | Reached `true`, OK `false`           |
| `UPDATE_PENDING` | `firmware`                | Available `true`, Up to date `false` |
| `ERROR_CODE`     | `fehlercode`              | None `0` (preset)                    |
| `STICKY_UNREACH` | `funkausfallFrueher`      | Yes `true`, No `false`               |

Plus `FROST_PROTECTION` → `frostschutz` (Active `true`, Off `false`) in the climate channel of an HmIP wall thermostat (`HEATING_CLIMATECONTROL_TRANSCEIVER`) and in each circuit channel of an HmIP floor heating actuator (`CLIMATECONTROL_FLOOR_TRANSCEIVER`). On the floor heating actuator there is one per circuit; the field then stays empty, and the notice box names the candidates. A device without Homematic names you bind by hand; a meaning with a generic role such as `indicator` gets no mapping and shows its raw value until you set the mapping in the panel.

### Valves

The valves stand as a small list below the meanings, as for the room thermostat: **Add valve** creates a valve, per valve you choose the data point of the valve opening and optionally that of the valve state. Stored are `ventil1`, `ventil2` … with their object, the count `ventilAnzahl` and per valve `ventilZustand{m}` with its object and value mapping. There is no zone reference here: all valves belong to the device. When you pick the valve opening, the widget prefills the valve state from the same channel if exactly one fitting data point stands there (see [Valves](En-Heating-Thermostat-Widget.md#valves) for the room thermostat). The valve part exists only for devices with valves.

## Value Mapping

Rows, "Not available", "Invert value" and the notice box without a recognised mapping work as for the room thermostat, see [Value mapping](En-Heating-Thermostat-Widget.md#value-mapping). The new meanings have these neutral values:

| Meaning                   | Neutral values                    | Addition                               |
| ------------------------- | --------------------------------- | -------------------------------------- |
| `konfigurationAusstehend` | Pending, OK                       | –                                      |
| `dutyCycle`               | Reached, OK                       | –                                      |
| `firmware`                | Available, Up to date             | –                                      |
| `frostschutz`             | Active, Off                       | –                                      |
| `fehlercode`              | None                              | preset `0`; any other value is a fault |
| `funkausfallFrueher`      | Yes, No                           | –                                      |
| `ventilZustand{m}`        | Adjusted, Adaption running, Fault | –                                      |

Stored are the keys `ausstehend`, `ok`, `erreicht`, `verfuegbar`, `aktuell`, `aktiv`, `aus`, `keiner`, `ja`, `nein`, `justiert`, `adaption` and `stoerung`. Error codes differ per device: only "None" is named; if the pick recognises no mapping, it stores "None" = `0`.

## Homematic Add-on

The group **Homematic add-on** has a switch **Service messages of the central unit** (`servicemeldungenZentrale`, off by default). Switched on, the widget reads the service messages the Homematic central unit keeps for this device and merges them with its own messages. A notice box says that acknowledging writes to the central unit.

- **Which device:** The widget looks below the reachability's ID without channel and data point (e.g. `hm-rpc.1.000A0000000B01.`) for data points whose name ends in `_ALARM` and whose value list holds exactly 0, 1 and 2, once when it mounts. A service message belongs to the device when one of its bound data points lies below the message's device, not only the reachability. If the reachability is not bound, the add-on reads nothing; a notice box in the panel then asks you to bind it.
- **Merging:** A service message whose ID is the bound ID plus `_ALARM` belongs to the message of the same cause: "Not reachable" and `UNREACH_ALARM` are one row, "since" is the earlier of the two. Service messages without a bound meaning get rows of their own with a text from their name (`UNREACH`, `STICKY_UNREACH`, `LOW_BAT` or `LOWBAT`, `CONFIG_PENDING`, `UPDATE_PENDING` translated, else the data point name without `_ALARM`), toned by the cause of their name, else as a notice.
- **Acknowledge:** Each row with a service message has the button "Acknowledge". It writes at once, without asking, the value 2 with `ack: false` into that `_ALARM` data point. When the central unit reports 2, the row stays muted with "Acknowledged" until the cause is gone.
- **Central unit not reachable:** If the search does not answer for 12 s, the message box says "Service messages of the central unit not reachable" instead of "All in order".

**Caution:** Acknowledging writes to the real central unit. Switch the add-on on only if you want that.

## Widget Values

- **Layout** `ansicht`: `voll` (default) allows all size stages, `einfach` limits to Simple, see [Layout](#layout).
- **Content inset** `inhaltsabstand` (default 1.5): the space between the card's edge and the content in the theme's spacing units (0–4), in Full and Simple all of it, in the tile half of it, in the Mini dialog all of it. With a corner radius in the theme the larger of content inset and [corner inset](En-Theme-Studio.md#corner-inset) applies per side.

## Display

### Card Head

- **Name:** the name, without it the name of the device (the nearest object of type device above the reachability's data point), without a device the type name "Device status".
- **Second line:** the sub-line.
- **Chip** of the heaviest message with its short text, e.g. "Valve faulty": filled for a fault, tinted for a notice. Without a message there is no chip.

### Message Box

Below the card head stands, per active message, a surface in its tone (fault filled, notice tinted) with the warning triangle, text and "Since 09:00" (today only the time, else day, month and time). Without a message it quietly says "All in order" with a check mark.

| Level  | Message                                                 | Short text in the chip  |
| ------ | ------------------------------------------------------- | ----------------------- |
| Fault  | "No radio connection" (reachability)                    | "Not reachable"         |
| Fault  | "Valve faulty" (a valve state reads fault)              | "Valve faulty"          |
| Fault  | "Valve adaption running" (a valve state reads adaption) | "Valve adaption"        |
| Fault  | "Error code 3" (any error code but "None")              | "Error 3"               |
| Notice | "Battery low, replace soon"                             | "Battery low"           |
| Notice | "Configuration not yet applied, wake the device"        | "Configuration pending" |
| Notice | "Duty cycle limit reached, sending paused" (device)     | "Duty cycle reached"    |

The order of the table is the precedence. Valve fault and adaption are one message each, however many valves report them; "since" is then the earliest. An error code appears with the label of its value list, else as a number. A message arises only from a reported value with a mapping; a value without a mapping or one not yet reported makes none.

### Condition Rows

- **Radio and power:** Reachability, Earlier radio failure, Radio at the device, Radio at the central unit, Duty cycle, Battery.
- **Valve and device:** per valve a row "Valve m" with opening and state (the state only when bound), then Frost protection, Configuration, Firmware update, Error code.
- **Values:** radio in dBm with its unit; the battery as battery level with the data point's unit, without a battery level "Low" or "OK"; mapped values translated, a device value without a mapping with the label of its value list, else as raw value; a value not yet reported "–".
- **Tone:** A value that makes a message stands as a capsule in its tone, e.g. "Fault" at the valve or "Pending" at the configuration; the battery is toned while "battery low" reads low. All other values stand in the widget's text colour.
- **Not reachable:** The groups appear dimmed; card head and message box stay fully legible.

If not all rows fit, the groups scroll, e.g. for a floor heating actuator with twelve valves.

## Size Stages

The widget chooses its arrangement by the measured content area, that is after frame and content inset, like the [room thermostat](En-Heating-Thermostat-Widget.md#size-stages): no text below 11 px, scale at most 2.0.

### Stages and Arrangements

| Stage  | holds from content area | Content                                                                                                   |
| ------ | ----------------------- | --------------------------------------------------------------------------------------------------------- |
| Full   | 280 × 303 px            | Card head with symbol, message box, the groups; at least the first group with four rows, the rest scrolls |
| Simple | 221 × 110 px            | Card head as a row (name and chip), one line (first message or "All in order"), battery, radio and valve  |
| Mini   | below                   | Tile: short text of the heaviest message with warning triangle and "Since …", quietly "OK"                |

- **Simple:** battery as in Full, radio is the radio at the device, valve the mean of the reported valve openings, toned by the heaviest valve state. An unbound value is left out.
- **Full:** The scale is the largest at which the whole content fits, never smaller than the least; then the groups scroll. If a message carries "Acknowledge" (add-on), Full needs a little more width.
- **Start size:** 560 × 824 px give a content area of 512 × 736 px in the standard frame, so Full.

### Layout

`ansicht` limits the stage from above: with `einfach` the widget never shows Full, even if the area suffices. The limit never raises; a small widget stays Mini. In the Mini dialog it does not apply.

### Frame and Size Stage

The area after the frame and the content inset counts, without correction. A large padding, header or footer texts, a frame default from the [Theme Studio](En-Theme-Studio.md#widget-frame-section), a large content inset or large corners can therefore put the widget one stage lower, as for the [room thermostat](En-Heating-Thermostat-Widget.md#frame-and-size-stage).

## Mini Dialog

In the stage Mini, a tap, Enter or Space on the tile opens the Mini dialog with the full device status: title bar with the type name "Device status" and close button, size 536 × 800 px (the start size less the standard content inset) within the screen. In the dialog the rule by the measured area applies without the `ansicht` limit and never below Simple. Closing, theme and corner inset as for the [Mini dialog of the room thermostat](En-Heating-Thermostat-Widget.md#mini-dialog). The same content appears in the entry dialog of the [service messages](En-Heating-Service-Messages-Widget.md#entry-dialog).

## Colors

The device status has no colour fields of its own; it follows the colour rule of the heating widgets, see the colour table under [Colors](En-Heating-Thermostat-Widget.md#colors) for the room thermostat. In its own parts that means:

- **Fault and notice** in the error colour: filled with warning triangle for a fault, tinted for a notice (chip, message box, row values); acknowledged rows muted with "Acknowledged".
- **The widget's text colour:** name and the values of rows without a message.
- **Neutral shade:** group titles, row labels and the quiet box "All in order".
- **Raised surface:** The groups lie as raised surfaces on the card, the rows parted by fine lines.
- **Control accent:** the symbol in the card head and the button "Acknowledge".
- **No dots**, no state border and no warning colour.

## Frame and Hidden Fields

Header and footer of the frame, the eight frame settings and the hidden common fields behave as for the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). No header and No footer never hide the card head.

## AI Assistant

The vis-2 AI assistant finds the device status in the set `vis-2-widgets-collection-heating`. Name the set ID literally in the request, as described on the page [AI Assistant](En-AI-Assistant.md#heating-widgets). Example prompts:

- "Add a device status for the thermostat in the bathroom from the set `vis-2-widgets-collection-heating`."
- "In the view 'Maintenance', add a device status from the set `vis-2-widgets-collection-heating` for the floor heating actuator upstairs, with all twelve valves."

According to its guide the assistant sets only the data points the device has, the valve states in `ventilZustand1`, `ventilZustand2` … beside the valve of the same number, and leaves the value mappings empty; the widget reads objects and mappings itself, as for the [room thermostat](En-Heating-Thermostat-Widget.md#widgets-inserted-by-the-ai-assistant). It switches the Homematic add-on on only when you ask for the service messages of the central unit.

## Assumptions

The following statements are computed or inferred from sources, but not yet observed in a running vis-2 or on a device:

- **Start size:** That 560 × 824 px show Full is computed from the part sizes and secured by a test, not measured.
- **`ERROR_CODE` and `STICKY_UNREACH`** as names of the hint table are not confirmed on any installation; `RSSI_DEVICE` and `RSSI_PEER` are mapped by their name.
- **Acknowledge:** That the value 2 with `ack: false` acknowledges the service message in the central unit, and which messages disappear afterwards, is not checked on a central unit.

## Related Pages

- [Service Messages](En-Heating-Service-Messages-Widget.md) — all messages of several devices in one list
- [Room Thermostat](En-Heating-Thermostat-Widget.md) — binding, value mapping, colours and Mini dialog of the family
- [Theme Studio](En-Theme-Studio.md) — colours, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

# Still open

<img src="../img/collection-house-open-items.png" alt="Still open" height="150">

## Description

The widget lists what is open, on or not locked in the house, and since when. Every lamp has a button **Off**, the front door a button **Lock**. Water in the garden that runs too long or may still be running has a button **Stop**. When nothing is open any more, it says "All quiet".

No substitute for smoke detectors or an alarm, see [What you need to know](En-House-Widgets.md#what-you-need-to-know).

## Requirements and palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · House", technical name of the set `vis-2-widgets-collection-house`.
- **Devices:** they are not in the widget, but in the one list under [Set up house](En-House-Setup.md). Without them the widget says "Not set up yet".
- **Start size:** 512 × 504 px.
- **Overview:** All house widgets, what you need to know beforehand and a quick start are on [House Widgets](En-House-Widgets.md).

## Display

The order is fixed:

1. smoke, with room and emergency number
2. water in the garden that runs too long or whose valve does not answer or is not readable
3. open and tilted windows
4. the front door, if it is not locked
5. lamps that are on
6. other devices that report nothing readable
7. lamps that count as off only because of a command: "Not confirmed"

- **Since when:** the time of the last change of the data point. With a dimmer, changing the brightness counts too, so the lamp may have been on for longer.
- **All quiet** only appears if every device has reported something readable. If the list is empty for another reason, the widget says which.
- **Done:** a row stays for another four seconds, so that nothing moves under your finger.

## Operating

**Off** switches off a lamp, **Lock** locks the door, **Stop** stops the water of a bed. The widget cannot switch on or unlock, nor water. When the rows change, the list takes no tap for half a second. If a device does not react, its row says "No response".

## Size stages

| Stage  | Content                                                                                                  |
| ------ | -------------------------------------------------------------------------------------------------------- |
| Full   | head and the whole list, which scrolls if needed                                                         |
| Simple | the first rows and a button with the number of the others, which opens the whole list in the mini dialog |
| Tile   | below about 310 × 230 px: one value and one line; a tap opens the whole widget                           |

What tile and mini dialog have in common is described under [Size and mini dialog](En-House-Setup.md#size-and-mini-dialog).

## Frame and hidden fields

The frame, its header and footer and the hidden common fields are the same for all house widgets, see [Set up house](En-House-Setup.md#frame-and-hidden-fields).

## AI assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-house`. Name the set ID literally, as described on the page [AI Assistant](En-AI-Assistant.md#house-widgets). You add the devices afterwards in the window "Set up house". Example prompts:

- "Put the list 'Still open' from the widget set `vis-2-widgets-collection-house` on the view 'Start'."
- "Show me on the view 'Hall' which windows are open and since when, with a widget from the set `vis-2-widgets-collection-house`."

## Known limits

- **Only the device list:** the widget knows nothing that is not under "Set up house".
- **Lamps with "Stays on"** are not in the list, even while they are on.
- **Only water from the garden:** water that runs as it should is not in the list. Dry beds, an empty rain barrel and a robot mower that is stuck are only in the widget [Garden](En-House-Garden-Widget.md).

## Related pages

- [Set up house](En-House-Setup.md) — devices, rights, lock and what applies to all house widgets
- [House](En-House-Overview-Widget.md) — the same information as a drawing
- [Garden](En-House-Garden-Widget.md) — beds, water, robot mowers and rain barrel
- [Service Messages](En-Heating-Service-Messages-Widget.md) — faults and empty batteries of the devices

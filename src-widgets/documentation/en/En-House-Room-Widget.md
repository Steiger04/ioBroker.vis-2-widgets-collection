# Room

<img src="../img/collection-house-room.png" alt="Room" height="150">

## Description

The widget shows one room as its window from outside: bright when light is on, open when the window is open, under the weather and the time of day outside. Below it are the temperature and one switch for all lamps of the room.

No substitute for smoke detectors or an alarm, see [What you need to know](En-House-Widgets.md#what-you-need-to-know).

## Requirements and palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · House", technical name of the set `vis-2-widgets-collection-house`.
- **Devices:** they are not in the widget, but in the one list under [Set up house](En-House-Setup.md). Without them the widget says "Not set up yet".
- **Start size:** 360 × 384 px.
- **Overview:** All house widgets, what you need to know beforehand and a quick start are on [House Widgets](En-House-Widgets.md).

## Choosing the room

In the field **Room** `raum` you choose a room of the device list. Its identifier is stored, not its name: if you rename the room under "Set up house", the widget goes on showing it, with its new name. If you remove it there, the widget says "Room no longer there".

If the name stays empty, the widget carries the name of the room. For several rooms you insert one widget each.

## Display

- **Window:** the widget says "Window closed" and "Light off" only if all devices of this kind in the room have reported so. What is not readable it names first.
- **Outside:** if the room stands on the terrace, the balcony or in the garden under "Set up house", the widget shows this place instead of a window, see [Places outside](En-House-Setup.md#places-outside). In the garden you see running water and a robot mower; its ride does not show where it really is.
- **Picture:** it is in 3D or drawn, depending on the device and the switch, see [3D pictures](En-House-Setup.md#3d-pictures).
- **Temperature:** if the room has several temperatures, the widget shows the average of those that are readable.
- **Smoke:** comes before everything else, even if another room reports it.

## Operating

The switch switches all lamps of the room: if one is on, all go off, otherwise all go on. Lamps with "Stays on" light the window, but are not switched: if only they are on, the widget names the lamp, such as "Aquarium on", or how many there are, and the switch is off. If the room has only such lamps, there is no switch. If no lamp can be switched, the switch only shows the state and is locked. Who did not react is named below the window.

## Size stages

| Stage  | Content                                                                 |
| ------ | ----------------------------------------------------------------------- |
| Full   | head, window, temperature and switch                                    |
| Simple | the window beside name, temperature and switch                          |
| Tile   | below about 300 × 180 px: the temperature; a tap opens the whole widget |

What tile and mini dialog have in common is described under [Size and mini dialog](En-House-Setup.md#size-and-mini-dialog).

## Frame and hidden fields

The frame, its header and footer and the hidden common fields are the same for all house widgets, see [Set up house](En-House-Setup.md#frame-and-hidden-fields).

## AI assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-house`. Name the set ID literally, as described on the page [AI Assistant](En-AI-Assistant.md#house-widgets). It cannot choose the room, because it does not know the identifiers of the list: you do that afterwards in the field "Room". Example prompts:

- "Put a room from the widget set `vis-2-widgets-collection-house` on the view 'Kitchen'."
- "Insert three rooms from the widget set `vis-2-widgets-collection-house` side by side; I choose myself which ones."

## Known limits

- **No heating:** the widget shows the temperature, but does not set anything. For that there is the [Room Thermostat](En-Heating-Thermostat-Widget.md).
- **No single lamps:** there is one switch for the whole room.
- **Neither water nor robot mower:** the widget shows them, but does not operate them. For that there is the [Garden](En-House-Garden-Widget.md).

## Related pages

- [Set up house](En-House-Setup.md) — devices, rights, lock and what applies to all house widgets
- [House](En-House-Overview-Widget.md) — all rooms in one picture
- [Garden](En-House-Garden-Widget.md) — water beds and send the robot mower off
- [Room Thermostat](En-Heating-Thermostat-Widget.md) — the heating of a room

# House

<img src="../img/collection-house-overview.png" alt="House" height="150">

## Description

The widget shows your house as a picture: where light is on, the window glows, an open window stands open, and the front door wears its lock. Above it is the sky of the hour, with season and weather. Counters say how many windows are open, how many lamps are on and whether the door is locked. With a tap you switch a room, lock the door or switch everything off.

No substitute for smoke detectors or an alarm, see [What you need to know](En-House-Widgets.md#what-you-need-to-know).

## Requirements and palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · House", technical name of the set `vis-2-widgets-collection-house`.
- **Devices:** they are not in the widget, but in the one list under [Set up house](En-House-Setup.md). Without them the widget says "Not set up yet".
- **Start size:** 656 × 576 px.
- **Overview:** All house widgets, what you need to know beforehand and a quick start are on [House Widgets](En-House-Widgets.md).

## Display

- **Head:** the name and a line with what is open. It says "Everything closed, everything off" only if every device has reported something readable. If a lamp with "Stays on" is on, it says "Everything closed, 1 light stays on".
- **Picture:** house, bungalow or flat, as chosen under [Set up house](En-House-Setup.md#building). A room that reports nothing readable is shown as unknown and never as dark. Whether the picture is in 3D or drawn depends on the device and on the switch, see [3D pictures](En-House-Setup.md#3d-pictures).
- **Outside:** terrace, balcony and garden are only in the picture if a room of your list has this place, see [Places outside](En-House-Setup.md#places-outside). In the garden beside the house you see running water and a robot mower; its ride does not show where it really is.
- **Water:** if it runs too long or a valve does not answer, the head says so. It does not say "Everything closed, everything off" then.
- **Counters:** windows, doors and light. A tap on a counter makes the rooms it speaks of stand out; a second tap takes it back.
- **Smoke:** if a smoke detector reports smoke, this comes before everything else, with the room and the emergency number.
- **Sky:** it follows the time and the location in ioBroker. Rain, snow and clouds need a data point, see [Season and weather](En-House-Setup.md#season-and-weather).

## Operating

- **Room:** a tap switches its light, see [Operating](En-House-Setup.md#operating). If the picture is so small that the names are missing, the narrow room beside the front door takes no tap, so that none hits the lock.
- **Front door:** a tap locks it. If it is locked and unlocking is allowed, the widget asks "Unlock the front door?".
- **All off:** switches off the lamps one after the other and locks the door. The button then offers **Undo**; it brings back the lamps, not the door. You operate water and robot mowers in the widget [Garden](En-House-Garden-Widget.md).

## Size stages

| Stage  | Content                                                                        |
| ------ | ------------------------------------------------------------------------------ |
| Full   | head, picture, counters and "All off"                                          |
| Simple | name and state over the picture, without counters and "All off"                |
| Tile   | below about 290 × 330 px: one value and one line; a tap opens the whole widget |

What tile and mini dialog have in common is described under [Size and mini dialog](En-House-Setup.md#size-and-mini-dialog).

## Frame and hidden fields

The frame, its header and footer and the hidden common fields are the same for all house widgets, see [Set up house](En-House-Setup.md#frame-and-hidden-fields).

## AI assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-house`. Name the set ID literally, as described on the page [AI Assistant](En-AI-Assistant.md#house-widgets). You add the devices afterwards in the window "Set up house". Example prompts:

- "Put the house from the widget set `vis-2-widgets-collection-house` on the view 'Start'."
- "Insert a house named 'Home' from the widget set `vis-2-widgets-collection-house`, in the simple layout."

## Known limits

- **The sky is no weather report:** without a data point for the weather it is always clear.
- **Narrow widgets** shorten the counters to one word. With a single front door it says "locked" or "unlocked".
- **Rooms without a place** are not in the picture, but still count.
- **Small pictures** show the house only, without terrace and garden.

## Related pages

- [Set up house](En-House-Setup.md) — devices, rights, lock and what applies to all house widgets
- [Room](En-House-Room-Widget.md) — a single room with temperature and switch
- [Still open](En-House-Open-Items-Widget.md) — the same information as a list
- [Garden](En-House-Garden-Widget.md) — beds, water, robot mowers and rain barrel

# Good night

<img src="../img/collection-house-good-night.png" alt="Good night" height="150">

## Description

The widget is for the last look before sleep. A moon stands above the small house: the less is open, the fuller it gets. A large word says how far you are, and a tap on the moon switches off the light and locks the front door.

No substitute for smoke detectors or an alarm, see [What you need to know](En-House-Widgets.md#what-you-need-to-know).

## Requirements and palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · House", technical name of the set `vis-2-widgets-collection-house`.
- **Devices:** they are not in the widget, but in the one list under [Set up house](En-House-Setup.md). Without them the widget says "Not set up yet".
- **Start size:** 432 × 576 px.
- **Overview:** All house widgets, what you need to know beforehand and a quick start are on [House Widgets](En-House-Widgets.md).

## The moon

The moon shows how much is still open, **not the phase of the moon**. It is full only if every device has reported something readable and everything is closed, off and locked. What is not readable holds it back just like an open window. When there is smoke and without a connection it stays dark. For the real moon there is [Sun & Moon](En-DateTime-Sun-Moon-Widget.md).

The house always stands in the night here, even at noon. Without a location in the system settings of ioBroker the garden shows no season.

## Display

| Word            | Meaning                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **Sleep well**  | Everything is closed, off and locked, and every device has reported so                                                          |
| **Soon dark**   | There is still light that a tap switches off                                                                                    |
| **Almost done** | The light is off, but a window is open or the front door is not locked                                                          |
| **Not certain** | A device is not readable or has confirmed nothing, or the connection is missing. This comes first, also while something is open |

If a smoke detector reports smoke, the room and the emergency number take the place of the word.

Water in the garden counts as well: if a valve does not answer, it says **Not certain**. If the water runs too long, it never says **Sleep well**. The name of the bed is shown with it.

Whether the picture is in 3D or drawn depends on the device and on the switch, see [3D pictures](En-House-Setup.md#3d-pictures).

## Operating

A tap on the moon or on the button switches off the lamps one after the other and then locks the front door. The button then offers **Undo**: it brings back the lamps and never unlocks the door. The widget cannot close windows, it names their rooms. It does not stop the water of a bed either. Single rooms cannot be tapped here.

## Size stages

| Stage  | Content                                                                          |
| ------ | -------------------------------------------------------------------------------- |
| Full   | head, house under the moon, word with its line and button                        |
| Simple | the word beside the moon, without house and button; the moon can still be tapped |
| Tile   | below about 290 × 205 px: one value and one line; a tap opens the whole widget   |

What tile and mini dialog have in common is described under [Size and mini dialog](En-House-Setup.md#size-and-mini-dialog).

## Frame and hidden fields

The frame, its header and footer and the hidden common fields are the same for all house widgets, see [Set up house](En-House-Setup.md#frame-and-hidden-fields).

## AI assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-house`. Name the set ID literally, as described on the page [AI Assistant](En-AI-Assistant.md#house-widgets). You add the devices afterwards in the window "Set up house". Example prompts:

- "Put Good night from the widget set `vis-2-widgets-collection-house` on the view 'Bedroom'."
- "Insert a widget from the widget set `vis-2-widgets-collection-house` with which I switch everything off in the evening, in the simple layout."

## Known limits

- **No alarm clock and no timer:** the widget switches only when you tap.
- **Lamps with "Stays on"** stay on and do not hold the moon back.

## Related pages

- [Set up house](En-House-Setup.md) — devices, rights, lock and what applies to all house widgets
- [Front door](En-House-Front-Door-Widget.md) — the same on the way out
- [House](En-House-Overview-Widget.md) — the house by day and night, with weather

# Front door

<img src="../img/collection-house-front-door.png" alt="Front door" height="150">

## Description

The widget is for the moment you leave. It shows the front door with its lock and says in a word whether you can go: **You can go** or **One moment**. Below it are the rooms with an open window or light on. One button leads you out step by step: first the light, then the lock.

No substitute for smoke detectors or an alarm, see [What you need to know](En-House-Widgets.md#what-you-need-to-know).

## Requirements and palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · House", technical name of the set `vis-2-widgets-collection-house`.
- **Devices:** they are not in the widget, but in the one list under [Set up house](En-House-Setup.md). Without them the widget says "Not set up yet".
- **Start size:** 456 × 592 px.
- **Overview:** All house widgets, what you need to know beforehand and a quick start are on [House Widgets](En-House-Widgets.md).

## Display

| Word           | Meaning                                                                                                                     |
| -------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **You can go** | Every device of the list has reported, and everything is closed, off and locked. The line below names lamps with "Stays on" |
| **One moment** | Something is open, on or not locked, or a device is not readable or has confirmed nothing. The lines below name it          |
| **Get out**    | A smoke detector reports smoke. Below it are the room and "Call 112 once you are outside." with your number                 |

Without a lock in the device list the widget speaks of windows and light only. It then says nothing about whether the door is locked.

If water in the garden runs too long or a valve does not answer, it says **One moment**, with the name of the bed. You can stop it in the widget [Garden](En-House-Garden-Widget.md) or in [Still open](En-House-Open-Items-Widget.md).

Whether the picture of the door is in 3D or drawn depends on the device and on the switch, see [3D pictures](En-House-Setup.md#3d-pictures).

## Operating

One button always shows the next step:

1. **Turn off lights** as long as some are on. **Undo** brings them back.
2. **Lock** as soon as the light is off.
3. **Unlock** only if it is allowed under "Set up house", and always after the question "Unlock the front door?".

When the button changes, it takes no tap for half a second. A double tap on "Turn off lights" therefore does not lock the door as well. If "Not operated yet" with the name of the lock stands below the word, there is no button to lock: check the lock at the door and confirm it under [Set up house](En-House-Setup.md#lock).

When there is smoke, the button switches nothing off and does not lock: the way out stays lit and open.

## Size stages

| Stage  | Content                                                                        |
| ------ | ------------------------------------------------------------------------------ |
| Full   | head, picture of the door, word with its lines and button                      |
| Simple | word and one line beside the picture; a tap opens the whole widget             |
| Tile   | below about 290 × 205 px: one value and one line; a tap opens the whole widget |

What tile and mini dialog have in common is described under [Size and mini dialog](En-House-Setup.md#size-and-mini-dialog).

## Frame and hidden fields

The frame, its header and footer and the hidden common fields are the same for all house widgets, see [Set up house](En-House-Setup.md#frame-and-hidden-fields).

## AI assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-house`. Name the set ID literally, as described on the page [AI Assistant](En-AI-Assistant.md#house-widgets). You add the devices afterwards in the window "Set up house". Example prompts:

- "Put the front door from the widget set `vis-2-widgets-collection-house` on the view 'Hall'."
- "I want to see in the hall whether I can go. Use the matching widget from the set `vis-2-widgets-collection-house`."

## Known limits

- **Unlocking is no access protection:** whoever reaches the tablet can unlock the door with the permission, see [What you need to know](En-House-Widgets.md#what-you-need-to-know).
- **Swapped values of the lock** are not recognised by the widget. That is why it operates a lock only if its data point names the meaning of its values or you have checked them at the door, see [Lock](En-House-Setup.md#lock).
- **Windows** can only be named by the widget, not closed.

## Related pages

- [Set up house](En-House-Setup.md) — devices, rights, lock and what applies to all house widgets
- [Good night](En-House-Good-Night-Widget.md) — the same before sleep
- [Still open](En-House-Open-Items-Widget.md) — the whole list with times

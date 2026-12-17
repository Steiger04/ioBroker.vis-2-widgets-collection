# Light trace

<img src="../img/collection-house-light-trace.png" alt="Light trace" height="150">

## Description

The widget shows the last 24 hours of your house as lanes on the sky of the day: one lane for each room with the time light was on and a window was open, and one for the front door with the time it was not locked. You drag a line through the day or play it; the head says how it was at that moment.

It operates nothing. It shows what devices have reported, not who operated them.

## Requirements and palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · House", technical name of the set `vis-2-widgets-collection-house`.
- **Devices:** they are not in the widget, but in the one list under [Set up house](En-House-Setup.md). Without them the widget says "Not set up yet".
- **Start size:** 584 × 352 px.
- **Overview:** All house widgets, what you need to know beforehand and a quick start are on [House Widgets](En-House-Widgets.md).

## Recording

**The light trace needs a recording of the data points of your devices.** Switch it on in the settings of every data point of a lamp, a window and a lock, with an instance of the adapter `history`, `sql` or `influxdb`. The widget reads from the data point which instance it is; there is nothing to set.

- **Not recorded:** the widget calls a device without a recording by its name. It then only knows what has held since the last change and what it noticed itself while it was shown.
- **Unknown is never off:** where nobody knows what was, the lane stays drawn as "not known".
- **Recording not available:** the widget tries again every ten minutes.
- **Lock:** only confirmed values count. If the recording does not store the confirmation, the lock is "not known" in the past. With the adapter `history`, the setting of the instance is called "Store acknowledge of value" and is on by default.

## Walking through the day

- **Drag or tap:** on the lanes. The head names the time, the rooms with light, open windows and the front door.
- **Keyboard:** the arrow keys move by five minutes, with Shift by one hour; Home and End jump to the beginning and to now.
- **Play:** plays the last 24 hours. If you have set your system to less motion, the button moves on by one hour instead.

The sky behind the lanes follows the sun. Without a location in the system settings of ioBroker it has the same colour all day.

## Size stages

| Stage  | Content                                                                                                                                               |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Full   | head with the moment, play button and lanes, with the names beside them where there is room                                                           |
| Simple | name and time over the lanes, without names and play button. If not all lanes fit, the front door stays and the others are named below as "Not shown" |
| Tile   | below about 280 × 210 px: how many rooms have light on now; a tap opens the whole widget                                                              |

What tile and mini dialog have in common is described under [Size and mini dialog](En-House-Setup.md#size-and-mini-dialog).

## Frame and hidden fields

The frame, its header and footer and the hidden common fields are the same for all house widgets, see [Set up house](En-House-Setup.md#frame-and-hidden-fields).

## AI assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-house`. Name the set ID literally, as described on the page [AI Assistant](En-AI-Assistant.md#house-widgets). You add the devices afterwards in the window "Set up house". Example prompts:

- "Put the light trace from the widget set `vis-2-widgets-collection-house` on the view 'House'."
- "I want to see when light was on where last night. Use the matching widget from the set `vis-2-widgets-collection-house`."

## Known limits

- **Only 24 hours:** for longer spans there is the [ECharts Widget](En-Echarts-Widget.md).
- **Privacy:** whoever sees the widget also sees when somebody was at home. Think about which screen it is on.
- **Not in the preview** of the window "Set up house".

## Related pages

- [Set up house](En-House-Setup.md) — devices, rights, lock and what applies to all house widgets
- [House](En-House-Overview-Widget.md) — the house as it is now
- [Still open](En-House-Open-Items-Widget.md) — what is open now and since when

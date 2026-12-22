# Garden

<img src="../img/collection-house-garden.png" alt="Garden" height="150">

## Description

The widget shows your garden as a picture: beds with the moisture of their soil, running water, robot mowers, rain barrels and the light outside. With a tap you water a bed, stop the water, send the mower off or back and switch the light.

**It is no timer.** The widget waters and mows only when you tap. Schedules are set up at the device or in its adapter.

## Requirements and palette

- **vis-2 2.20.5 or newer.**
- **Palette:** group "Widget collection · House", technical name of the set `vis-2-widgets-collection-house`.
- **Devices:** beds, robot mowers and rain barrels are not in the widget, but in the one list under [Set up house](En-House-Setup.md#garden-devices). Without them the widget says "No garden set up".
- **Start size:** 608 × 544 px.
- **Overview:** All house widgets, what you need to know beforehand and a quick start are on [House Widgets](En-House-Widgets.md).

## Display

- **Head:** the name and a line with what matters right now. A valve that does not answer and water that runs too long come before everything else from the garden.
- **Beds:** the picture shows three at a time, urgent ones first; the arrows take you to the others. A bed counts as dry if its moisture is below your limit. If a sensor in wet soil reports a little more than 100 %, it says 100 %; above 150 % it counts as not readable.
- **Counters:** soil, water and mower. A tap on a counter changes what the labels in the picture say.
- **Mower:** what it reports, and its battery. **Its ride in the picture is not real.** It shows that the mower is mowing, but not where it is. The picture has room for three.
- **Rain barrel:** its level in percent. A low level is no warning. The picture has room for three.
- **Terrace and garden light** are only in the picture if a room of your list has this place, see [Places outside](En-House-Setup.md#places-outside). In a flat the picture always shows the balcony; only its light needs such a room.
- **Picture:** it is in 3D or drawn, depending on the device and the switch, see [3D pictures](En-House-Setup.md#3d-pictures).
- **Sky:** it follows the time, the location and the weather, see [Season and weather](En-House-Setup.md#season-and-weather).

### What the widget says about the water

| Display                      | Meaning                                                                                                                          |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **off**                      | The valve has reported that it is closed. A command alone is not enough                                                          |
| **running**, **12 min left** | The valve is open. The time left is only shown if the device reports it; otherwise it says since when the water has been running |
| **closing …**                | The command is sent, the valve has not reported yet                                                                              |
| **waiting**                  | The valve is closed and opens once it is the turn of the bed. Only adapters with a queue report this, such as `sprinklecontrol`  |
| **Valve unclear**            | The valve has not answered for two minutes. **The water may still be running.** Go and look                                      |
| **running too long**         | The valve is open for longer than you allow, whoever opened it. **The widget does not close it by itself**                       |
| **Valve not readable**       | Nobody knows whether water is running: the data point is missing, empty or reports a value that is not assigned                  |

## Operating

One button always shows what matters most, in this order:

1. **Close again**, if a valve does not answer.
2. **Stop the water**, as long as water is running or a bed is waiting for it.
3. During the winter break "The water is turned off", while it rains "The rain is watering". The button is then locked.
4. **Water the dry beds**. If only one is dry, the button carries its name, such as **Water Salad**.
5. **Water all beds**, if none of them is dry.

- **Tapping a bed** waters it or stops its water. Rain and the winter break do not keep you from stopping. Some devices can only stop all beds at once; the widget says so beforehand.
- **Tapping the mower** sends it off or to its station. If it is stuck or off, it cannot be operated: go there.
- **Tapping the terrace, the balcony or the garden** switches the light of this room.

## Watering with a safe end

The widgets run in a browser. If the tablet goes off, nobody can close a valve any more. That is why the widget waters a bed only if both of this is true:

- **The valve closes by itself**, because the device or its adapter knows the duration. For some adapters the search sets this up. Otherwise you confirm it under [Set up house](En-House-Setup.md#garden-devices), and only once you have tried it out.
- **The valve reports whether it is open or closed.**

If one of them is missing, the widget only shows the bed. Stopping stays possible if a data point for it is set.

**If you cannot stop from here:** some devices keep the watering time and open the valve again after stopping unless it is set to 0 before. If the widget cannot do that, it does not stop either but says "No way to stop this from here" with the name of the bed. Close the valve at the device or in its app then.

**How to check it:** water once with a short time, close the browser and look at the bed whether the water stops. Some devices ignore the duration.

**Rain and winter break** only block watering from the house widgets. Schedules of the device or of an adapter go on. The widget knows of rain only from the data point for the weather; you turn the winter break on and off yourself.

## Garden adapters

As of 17 December 2026. The details come from the source code of the versions named. **None of this has been checked with real devices.** Check every valve yourself before you rely on it.

### Watering and soil sensors

| Adapter                         | Shows                                  | Operates                                       | Search | Good to know                                                                                                                                                                           |
| ------------------------------- | -------------------------------------- | ---------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hydrawise` 2.0.2               | water, time left                       | water, stop                                    | yes    | Only with the option `enableV2` of the adapter. Without it, it does not report whether water is running                                                                                |
| `linktap` 1.0.7                 | water, time left                       | water, stop                                    | yes    | Asks at most once a minute; "closing …" therefore stays for longer                                                                                                                     |
| `rainbird` 2.1.2                | water, time left                       | water, stop all beds                           | yes    | Waters for 120 minutes at most and always stops all beds of the device                                                                                                                 |
| `smartgarden` 2.0.1             | water, time left, soil moisture, mower | water, stop, send mower off and to its station | yes    | Waters for 90 minutes at most with the "Irrigation Control", otherwise 600. A pressure pump appears like a bed: leave it out                                                           |
| `sprinklecontrol` 1.0.11        | water, time left, soil moisture        | water, stop                                    | yes    | The adapter counts the time and has to run for it. Depending on its settings it reports "closed" without asking the valve. If the valves themselves appear as well, take over only one |
| `fyta` 0.3.0                    | whether the soil is dry                | -                                              | yes    | Without a percentage                                                                                                                                                                   |
| `netro` 0.0.7                   | soil moisture as a number              | -                                              | no     | Enter it by hand. The number has no unit: set "Dry below" yourself                                                                                                                     |
| `hmip` 4.1.0, watering actuator | water, soil moisture                   | stop; water only once you have confirmed       | yes    | The source code does not show whether the valve surely closes by itself                                                                                                                |
| `zigbee`, `zigbee2mqtt`         | soil moisture, level                   | -                                              | yes    | Sensors only. Valves by hand, see below                                                                                                                                                |
| `hm-rpc` 4.3.3                  | soil moisture, level                   | -                                              | yes    | Sensors only, and soil moisture only with the unit percent. Valves by hand, see below                                                                                                  |
| `tuya` 3.18.2                   | level                                  | -                                              | yes    | Soil moisture and valves by hand, see below                                                                                                                                            |

**Valves by hand:** in ioBroker a switching actuator looks like a socket. The search therefore never suggests it as a valve; you enter it yourself and confirm that it closes by itself:

- **Homematic (`hm-rpc`):** the switch at the data point `STATE`, the duration in seconds at the data point `ON_TIME`, written before opening.
- **Shelly, first generation:** the duration only works in CoAP mode, not over MQTT. It stays in the device: turn on **Set the watering time to 0 before stopping**, otherwise the valve opens again. The data point of the duration has to be writable for it.
- **Tasmota, Zigbee, Tuya, MQTT, alias and newer Shelly:** whether the device closes by itself depends on the model and its settings. Try it out.

**The queue of `sprinklecontrol`:** the adapter waters one bed after the other. The widget shows a bed whose turn has not come yet as "waiting".

- **Stopping does not take a waiting bed out of the queue.** It then says "Still in the queue". Once it is the turn of the bed, its valve opens briefly and closes again right away. The adapter empties the whole queue when you turn off its `control.autoOnOff`; its automatic watering is then off as well.
- **If you have paused a bed in the adapter** (`extBreak`), it says "waiting", also with no job. You cannot water it then.

**Level with a distance sensor:** it reports a distance, small means full. For the rain barrel, enter the "Value when empty" and the "Value when full".

### Robot mowers

| Adapter                              | Shows                  | Operates                  | Search | Good to know                                                                                       |
| ------------------------------------ | ---------------------- | ------------------------- | ------ | -------------------------------------------------------------------------------------------------- |
| `husqvarna-automower-connect` 1.0.12 | state, stuck, battery  | send off, send to station | yes    | Sending it off resumes its schedule; sent to its station, it stays there until the next time in it |
| `worx` 3.3.0                         | state, stuck, battery  | send off, send to station | yes    | A break for the rain and an empty battery do not count as stuck                                    |
| `robonect` 1.4.2                     | state, stuck, battery  | send off, send to station | yes    | Sending it off sets it to automatic                                                                |
| `navimow` 1.2.0                      | state, stuck, battery  | send off, send to station | yes    | When idle it does not say where it is                                                              |
| `sunseeker` 0.0.5                    | state, stuck, battery  | send off, send to station | yes    | The values differ by series                                                                        |
| `smartgarden` 2.0.1                  | state, battery         | send off, send to station | yes    | The adapter names no certain value for "stuck"                                                     |
| `anthbot-genie` 0.1.13               | state, stuck, battery  | send off, send to station | yes    | Only in the "Latest" list of ioBroker                                                              |
| `anthbot` 0.2.1                      | state in part, battery | send off, send to station | no     | Enter it by hand. Not all values are known                                                         |
| `boschindego` 1.4.0                  | state                  | send off, send to station | no     | Enter it by hand. It reports no value for "stuck"                                                  |
| `imow` 0.1.2                         | unknown                | send off, send to station | no     | Enter it by hand. What it reports only shows with the device. Only in the "Latest" list            |
| `al-ko` 0.3.12                       | unknown                | unknown                   | no     | Enter it by hand. What it reports and takes only shows with the device                             |

**Idle is "ready":** if a mower does not report where it is, the widget says "ready" and not "in its station".

Pond pumps, garden sockets and automatic feeders are not covered (`pondpump`, `oasecontrol`, `automatic-feeder`).

## Size stages

| Stage  | Content                                                                        |
| ------ | ------------------------------------------------------------------------------ |
| Full   | head, picture, counters and button                                             |
| Simple | name and state over the picture, without counters and button                   |
| Tile   | below about 310 × 310 px: one value and one line; a tap opens the whole widget |

In small sizes the widget says fewer words, but never less of a warning: "Valve unclear" becomes "Valve ?".

What tile and mini dialog have in common is described under [Size and mini dialog](En-House-Setup.md#size-and-mini-dialog).

## Frame and hidden fields

The frame, its header and footer and the hidden common fields are the same for all house widgets, see [Set up house](En-House-Setup.md#frame-and-hidden-fields).

## AI assistant

The AI assistant of vis-2 finds the widget in the set `vis-2-widgets-collection-house`. Name the set ID literally, as described on the page [AI Assistant](En-AI-Assistant.md#house-widgets). You add beds, mowers and barrels afterwards in the window "Set up house". Example prompts:

- "Put the garden from the widget set `vis-2-widgets-collection-house` on the view 'Garden'."
- "Insert a garden named 'Behind the house' from the widget set `vis-2-widgets-collection-house`, in the simple layout."

## Known limits

- **No timer and no automatic watering:** if a bed is dry, the widget only says so. "Running too long" does not close a valve either.
- **Nobody is called:** if water runs too long, the screen says so, nothing more. For a message to your phone you need a script.
- **The mower in the picture** is not where it really is.
- **Whether it is charging in its station** the widget does not say.

## Related pages

- [Set up house](En-House-Setup.md) — devices, rights, lock and what applies to all house widgets
- [House](En-House-Overview-Widget.md) — the whole house, with terrace and garden beside it
- [Still open](En-House-Open-Items-Widget.md) — also water that runs too long or may still be running

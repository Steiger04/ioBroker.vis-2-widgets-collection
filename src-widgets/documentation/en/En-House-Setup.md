# Set up house

<img src="../img/collection-house-overview.png" alt="House" height="150">

## Description

The house widgets say what is open, on or not locked in your house, where a smoke detector goes off and how the garden is doing. Which lamps, windows, smoke detectors, locks, temperatures and garden devices there are, you enter **once** in the window "Set up house". All house widgets use this one list.

This page describes the window and everything that is the same for all house widgets. Which widget is for what, what you need to know beforehand and a quick start are on [House Widgets](En-House-Widgets.md).

## One list for the whole installation

The list applies to **all projects** of this ioBroker and is stored in the data point `vis-2-widgets-collection.0.house` as JSON text. This means:

- A change takes effect in every house widget, in every project and on every screen, without a reload.
- It does not belong to the project: **Undo** in vis-2 does not take it back, and the export of a project does not contain it.
- If somebody changed the list while your window was open, it asks when you apply: **Reload** drops your changes, **Overwrite** replaces the others.
- If the list comes from a newer version of the adapter, the widgets show what they understand and call it "Incomplete". The window does not change such a list. This also applies if you go back to a version without the garden after setting up the garden.
- Entries that are unusable are missing in the widgets and are counted. Applying removes them.

### Rights

The data point is created so that users of the ioBroker group `user` may **read but not save** it. On a tablet with such a user, the widgets show the house; in the window, ioBroker refuses to apply. The window says so, and your changes stay in it. Sign in as an administrator to set up the house, or give the user the right to write the data point.

Without a login, the user set in the instance of the `web` adapter counts. Whoever wants to switch lamps or lock the door also needs the right to write the data points of the devices.

## The window

On the left there are the cards, on the right the preview of a house widget. If you maximize the window, the preview grows with it. The preview shows what your devices really report and switches nothing. Nothing is saved before **Apply**; until then you take steps back with undo and redo. If the browser gets so narrow that vis-2 folds the attributes away, the window closes too; when you open it again, your changes are still there as long as you do not reload the page.

### Building

- **Type of building:** house, bungalow or flat. It determines the picture and its places.
- **3D pictures:** on by default, for all house widgets on all devices, see [3D pictures](#3d-pictures).
- **Emergency number:** 112 by default. It is shown in the widgets when there is smoke. The widgets do not call.
- **Allow unlocking:** off by default. With it the house widgets may unlock the front door, always after asking.

### 3D pictures

House, Room, Front door, Good night and Garden show their picture like a model in real light, with soft shadows and lamps that light up the wall and the ground. Every picture also exists as a drawing. Both say the same, and you operate both in the same way.

**If you see drawn pictures,** the switch is off, or your device cannot manage 3D pictures. Open **Set up house** on this device: the reason is shown below the switch.

| Reason                                     | What you can do                                                                                                                                                             |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The browser cannot display 3D pictures     | It needs WebGL 2 for them. Try a newer browser                                                                                                                              |
| The browser does not use the graphics chip | Turn on hardware acceleration in the browser settings, restart the browser and choose **Try again**. If the device has no suitable graphics chip, the drawn pictures remain |
| It took too long                           | Close what else keeps the device busy and choose **Try again**. If the reason comes back, the device is too slow                                                            |
| The browser stopped several times          | Choose **Try again** or restart the browser                                                                                                                                 |
| The 3D display could not be loaded         | Choose **Try again**. If that does not help, apply your changes and reload the page                                                                                         |
| A 3D picture could not be made             | Choose **Try again**. If the reason comes back, 3D may be blocked in this browser                                                                                           |

- **Turning them off:** with the switch **3D pictures** in the card "Building" you change all house widgets on all devices to the drawn pictures. The devices then no longer load the part for 3D.
- **When a view opens,** the drawn picture is there first, until the one in 3D is finished. On a device that cannot manage it, the drawn one stays.
- **A device remembers** that it was too slow or does not use the graphics chip, and tries again by itself only after an hour, and after that only once a week. **Try again** does not wait.
- **It remains a picture:** you cannot turn it. A new one is only made when something changes.
- **Without the Internet:** every device makes its pictures itself and loads nothing from the Internet for them.
- **Always drawn** is the picture in the [tile](#size-and-mini-dialog). Light trace and Still open have no such picture.
- **Older version of the adapter:** if you go back to a version without 3D pictures and apply the window there, the list forgets that you had turned them off. After the next update they are on again.

The 3D pictures have been checked in Chrome on a Mac with the M5 Max chip. Other devices and browsers have not been checked yet.

### Rooms and devices

The rooms come from the rooms of ioBroker; you can add your own. The window changes nothing about the rooms of ioBroker, and if you rename a room there later, the name in the list stays as it was.

A room takes any number of devices. Each device has a name and a data point; below it you see what it reports right now.

| Device         | States                                                       | Note                                                                                         |
| -------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Light          | on, off                                                      | For a dimmer, everything above 0 is on. **Stays on** exempts a lamp from all that follows    |
| Window         | closed, tilted, open                                         | Tilted counts as open                                                                        |
| Smoke detector | no smoke, smoke                                              | Smoke comes before everything else in every house widget                                     |
| Lock           | locked, unlocked                                             | see [Lock](#lock)                                                                            |
| Temperature    | a number                                                     | Several in one room are shown by the widget [Room](En-House-Room-Widget.md) as their average |
| Bed            | dry, moist enough; water open, closed                        | see [Garden devices](#garden-devices)                                                        |
| Robot mower    | mowing, returning, in its station, ready, paused, stuck, off | see [Garden devices](#garden-devices)                                                        |
| Rain barrel    | level in percent                                             | see [Garden devices](#garden-devices)                                                        |

- **Stays on** is for lamps that are meant to burn, such as a night light: they are not switched off with the others and do not count as left on.
- **Assigning values:** if it is clear what the values of a data point mean, the assignment is filled in. Otherwise it says "Values not assigned", and you assign them. Until then the device counts as not readable.
- **If a device still lacks something you have to enter,** its row in the list says so: "Values not assigned", "Values for empty and full missing", "Details missing" or "Waters only once you confirm". If several things are missing, the most important one is shown first. Unfold the row and add it.

### Garden devices

A garden device, too, belongs to a room of the list. In ioBroker it needs none: you choose it in the window, for example a room "Garden" that you add for this.

**Bed:** soil moisture and valve are both optional.

| Field                               | Default | Description                                                                                                                       |
| ----------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Soil moisture                       | -       | A number, or only whether the soil is dry                                                                                         |
| Dry below                           | 20 %    | Below it the bed counts as dry. If the sensor reports no percentage, you set the limit yourself; until then nothing is called dry |
| Valve                               | -       | Reports whether the water is running. Without this data point the widgets do not water the bed                                    |
| Data point of the queue             | -       | Only for adapters that water one bed after the other; the search fills it in. While the bed waits, the widgets say "waiting"      |
| Runs too long after (minutes)       | 60      | 1 to 1440. From then on the widgets say that the water is running too long. They close nothing                                    |
| Data point that waters              | -       | With it you choose how the device is told how long: here, before at a data point of its own, or not at all                        |
| Watering time in minutes            | 15      | 1 to 240                                                                                                                          |
| The valve closes by itself, checked | off     | Only with this do the widgets water the bed. If the search has set it up for a known adapter, it is already settled               |
| Data point that stops the water     | -       | Without it the widgets cannot stop the water                                                                                      |
| Time left                           | -       | Without it the widgets say since when the water has been running                                                                  |

**Robot mower:** one data point for what it does, and one each that sends it off and sends it to its station. If it reports errors at a data point of their own, you only assign there what needs help. The battery is optional. If it needs a mowing time, you set 1 to 720 minutes (60 by default).

**Rain barrel:** one data point for the level. If it reports no percentage, you enter the "Value when empty" and the "Value when full". It also works the other way round, for example with a distance sensor.

Which adapters the search knows is described under [Garden adapters](En-House-Garden-Widget.md#garden-adapters).

### Search for devices

The search only runs when you start it. It finds what is in a room or a function of ioBroker or has a smart name there, and lamps that their adapter names as such. It recognises beds, robot mowers and rain barrels by their adapter, see [Garden adapters](En-House-Garden-Widget.md#garden-adapters).

- What it recognises for certain is ticked. What is already in your list stays unchanged and is shown as "already set up".
- Devices without a room are at the bottom; choose a room for them, otherwise they stay out.
- It does not offer groups of lamps, because every lamp would count twice.
- **A group of smoke detectors may appear twice:** as a smoke detector of its own beside the detectors that belong to it, for example with Homematic. The objects give no sure sign of it. Leave the group out if its detectors are in the list one by one.
- **A soil sensor without a valve** is suggested as a bed of its own. If it belongs to a bed with a valve, enter it there by hand and leave the suggestion out.
- **Waters only once you confirm** is shown for a valve that is not certain to close by itself.

### Places in the picture

Every room gets a place in the picture: nine in the house, six in the bungalow, five in the flat. The window places rooms with common names itself, but only in free places. If a place is taken, the two rooms swap. Each type of building remembers its places separately.

A room without a place is not in the picture, but still counts in all lists and counters.

### Places outside

Beside the house there are places for outside: **Terrace beside the house** and **Garden beside the house**, in the flat the **Balcony** instead.

- **Terrace, balcony and garden only appear if a room of the list stands there.** It needs no device. The window places rooms with common names itself.
- With "Not in the picture" you take it out. Its devices still count.
- A contact in such a room is called "door" instead of "window" in the widgets.
- In small pictures there is only the house, because the names could not be read otherwise. The widget [Good night](En-House-Good-Night-Widget.md) always shows the house only.

### Season and weather

The season follows the date and the location in the system settings of ioBroker. Without a location the picture shows a neutral day without a sun and without a season.

| Data point          | Effect                                                                                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Weather             | Clouds, rain, snowfall or hail in the picture. While it rains, the house widgets do not water. If the data point does not name the meaning of its values, you assign them |
| Snow depth          | Snow lies from 1 cm on and not below; nothing else counts then. If the data point names no unit, you choose it                                                            |
| Outdoor temperature | decides, without a snow depth, whether snow stays after a snowfall                                                                                                        |

All three are optional. The widgets never ask a weather service themselves, they only read these data points.

**Snow stays on the ground** without a snow depth only if all of this holds: the last snowfall is at most as many hours ago as you set (0 to 72, 12 by default), it freezes, and it has not rained since. Only the recording knows when it last snowed: **the data point of the weather has to be recorded for this**, by an instance of the adapter `history`, `sql` or `influxdb`. Without a recording the snow is gone as soon as it stops snowing.

**One source for the snow depth** is the adapter `openmeteo-notify` (as of version 0.8.0): for each place it creates the data points `snow_depth` in centimetres, `weathercode` and `temperature` under `openmeteo-notify.0.<place>.current`. Its data come from Open-Meteo. You assign the weather code by hand in the window. Any other data point that reports the snow depth as a number in millimetres, centimetres or metres will do as well.

### Garden

This card appears as soon as there is a bed. You turn on the **winter break** when you have turned off the water for the winter. The house widgets then start no watering; stopping still works. Schedules of the device or of an adapter go on: turn them off there.

## Lock

- **Swapped values:** a lock with `true` and `false` does not always say which value means locked. The window cannot tell whether your lock means it the other way round. Lock the door, look whether the window says "Locked", and turn the assignment around if it does not. If it stays wrong, "Lock" unlocks the door.
- **Checked at the door:** if the data point does not name itself which value means locked, or your assignment differs from it, the house widgets only show the lock. They call it "Not operated yet". Turn on **"Checked at the door: what it reports is right"** in the window once you have checked it; from then on they operate it. If you change the data point or the assignment, you check again.
- **Only confirmed values count:** a lock counts as locked only once it has reported so itself (`ack: true` at the data point). A command alone is not enough. **A lock that never confirms counts as not readable**, even if its data point holds a value. This also applies to your own data points under `0_userdata.0`: your script has to write the state with `ack: true`.
- **Unlocking** is only available with the permission in the window and always asks first. Undo never unlocks.

### Data point for commands

Some locks report at one data point and take their commands at another. For these the lock has the field **Data point for commands**. An invented example:

| Field                   | Data point                 | Values                                                  |
| ----------------------- | -------------------------- | ------------------------------------------------------- |
| Data point              | `demo.0.frontdoor.state`   | `0` = locked, `1` = unlocked                            |
| Data point for commands | `demo.0.frontdoor.command` | `0` = lock, `1` = unlock, `2` opens the door altogether |

- Without this field commands go to the data point that reports the lock. That is enough for most locks.
- With it the widgets write there only. Whether the door is locked is still told by the report alone.
- **The house widgets never open the latch.** A value whose label suggests that (`2` in the example) is not offered.
- If the data point does not name the meaning of its values, you assign them, check them at the door and turn on **"Checked at the door: the commands are right"**.
- The search suggests the data point for commands if it finds one at the same device and the report itself cannot be written.

## Not readable

The house widgets say "All closed", "You can go", "All quiet" or "Sleep well" only if **every** device of the list has reported something readable. A device is not readable if

- it has no data point, or its data point no longer exists in ioBroker,
- its data point is empty or holds a value that is not assigned,
- it is a lock and has never confirmed,
- it is a bed whose valve does not say whether it is open or closed,
- ioBroker does not deliver its value within 12 seconds.

Soil moisture, robot mowers and rain barrels do not count here: they change nothing about whether everything in the house is closed. Their state is shown by the widget [Garden](En-House-Garden-Widget.md).

**Not confirmed** is said of a lamp that counts as off only because somebody told it so: its data point holds a command without a confirmation (`ack: false`). Then, too, the widgets do not say that everything is off. **Incomplete** is shown when entries of the list are missing; what is missing may be open.

The widgets name such devices instead of staying silent. What they cannot recognise is a device that only shows its last value, such as a smoke detector with an empty battery: its data point looks healthy.

## Operating

- **All off** switches off the lamps one after the other and then locks the front door. Lamps with "Stays on" stay on; the widgets then say "1 light stays on" instead of "everything off". The button touches neither water nor robot mowers. Nobody can close the windows. When there is smoke, the widgets do none of this.
- **Undo** brings the lamps back as long as nothing else has changed about them. The door stays locked.
- **A room** is one switch: if one of its lamps is on, all go off, otherwise all go on. A dimmer goes to the brightness the widget saw last, otherwise to its maximum.
- **No response:** if a lamp does not report the new state after 5 seconds or a lock after 20 seconds, it says "No response" with its name. The widgets do not try again on their own.
- **Water and robot mowers** take longer: their devices have two minutes to answer. Until then it says "closing …", for example, and after that "Valve unclear". The water may then still be running.
- **If water runs too long or a valve does not answer,** no house widget says "All closed", "You can go", "All quiet" or "Sleep well". Water that runs as it should changes nothing about it.
- **Only with a connection:** without a connection to ioBroker the widgets say so and operate nothing.

## Fields of the house widgets

| Field                          | Default            | Description                                                                                                                              |
| ------------------------------ | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Set up house                   | -                  | Opens the window. Below it you see how many devices are monitored                                                                        |
| Room `raum`                    | -                  | Only in the widget [Room](En-House-Room-Widget.md): which room of the list                                                               |
| Name `bezeichnung`             | name of the widget | The name in the head                                                                                                                     |
| Layout `ansicht`               | `voll`             | `voll` takes what the size allows; `einfach` stays with the simple layout                                                                |
| Content inset `inhaltsabstand` | 1.5                | Space between the edge of the card and the content, 0 to 4, as with the [room thermostat](En-Heating-Thermostat-Widget.md#widget-values) |

### Size and mini dialog

Every house widget arranges itself by its area: **Full** with everything, **Simple** with what matters most and, when it is small, a **tile** with one value and one line. The size never changes with what your devices report.

The tile operates nothing. A tap on it opens the whole widget in the mini dialog. The dialog takes no tap in the first half second, so that a double tap switches nothing.

### Frame and hidden fields

The house widgets use the **vis-2 Settings** and the **Common Settings** with the [widget frame](En-Home.md#widget-frame), see [Home](En-Home.md). Header and footer of the frame and the hidden common fields behave as with the room thermostat, see [Frame and hidden fields](En-Heating-Thermostat-Widget.md#frame-and-hidden-fields). Colours and font come from the [Theme Studio](En-Theme-Studio.md).

## AI assistant

The AI assistant of vis-2 inserts house widgets, but does not set up the house: you add devices in the window. According to its guide it does not change the list. Example prompts are on the page [AI Assistant](En-AI-Assistant.md#house-widgets).

## Known limits

- **Light trace** is not in the preview of the window; it reads the recording of the saved list.
- **A battery or a lost radio link** is only visible if the data point of the device shows it, see [Not readable](#not-readable). For messages of the devices themselves there are the [Service Messages](En-Heating-Service-Messages-Widget.md).
- **Lamps whose adapter never confirms:** if an adapter writes no value with `ack: true` after switching off, the lamp stays "not confirmed". The house then never says "All quiet", "You can go" or "Sleep well". A data point the device itself reports helps. This does not apply to data points under `0_userdata` and `javascript`: there, what they hold counts.

## Related pages

- [House Widgets](En-House-Widgets.md) — overview, what you need to know and quick start
- [House](En-House-Overview-Widget.md), [Room](En-House-Room-Widget.md), [Front door](En-House-Front-Door-Widget.md), [Good night](En-House-Good-Night-Widget.md), [Light trace](En-House-Light-Trace-Widget.md), [Still open](En-House-Open-Items-Widget.md), [Garden](En-House-Garden-Widget.md)
- [Theme Studio](En-Theme-Studio.md) — colours, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md) — set ID, example prompts and limits

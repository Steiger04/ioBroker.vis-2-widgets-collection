# Heating Widgets

## Description

Seven widgets for the heating of a house, from a single room over all rooms to the manifold of the floor heating, plus maintenance, Boost, holiday and history. This page says which widget is for what, which device technology the widgets work with and how you start. All details are on the pages of the widgets.

## The Seven Widgets

| Widget                                                    | For                                                                                     | Bound through                                         |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| [Room Thermostat](En-Heating-Thermostat-Widget.md)        | See and set the heating of a heating zone: set point on the ring, operating mode, Boost | Set point                                             |
| [Room Overview](En-Heating-Room-Overview-Widget.md)       | All heating zones as cards; a tap opens the room thermostat of the heating zone         | List of heating zones, one set point per heating zone |
| [Floor Heating](En-Heating-Floor-Widget.md)               | Manifold with its heating circuits and the heating zones they heat                      | List of heating zones and circuit list of the valves  |
| [Boost and Holiday](En-Heating-Boost-Holiday-Widget.md)   | Start a Boost and plan a holiday for one heating zone                                   | Set point                                             |
| [History](En-Heating-History-Widget.md)                   | Actual, set point and valve of a heating zone today and over 7 days                     | Actual temperature, recorded by a history adapter     |
| [Device Status](En-Heating-Device-Status-Widget.md)       | One device with messages and condition: radio, battery, configuration, valves           | Reachability                                          |
| [Service Messages](En-Heating-Service-Messages-Widget.md) | Active messages of many devices in one list, faults first                               | List of devices, the reachability per device          |

All seven sit in the palette group "Widget collection · Heating" (set `vis-2-widgets-collection-heating`) and need **vis-2 2.20.5 or newer**.

## Which Devices?

The heating widgets know no device technology. They work with **meanings** such as set point, actual temperature, operating mode or valve opening, which you bind to data points, and translate the device's values into neutral values through a **value mapping**. Any technology whose data points are in ioBroker can be bound this way. How much the widget does for you depends on the technology:

| Technology                                    | What the widget recognises by itself on the pick                                                                                                                                 | What you do yourself                                   |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Homematic IP on a CCU (adapter `hm-rpc`)      | The meanings the device holds as data points, with their value mapping, plus valve state and maintenance data; service messages of the central unit through the Homematic add-on | Bind the valves, choose ambiguous data points by hand  |
| Other technology with ioBroker standard roles | What carries a standard role, e.g. `level.temperature` as set point or `level.mode.thermostat` as operating mode, with its value mapping                                         | Bind the other meanings by hand, complete the mappings |
| Technology without standard roles             | Nothing                                                                                                                                                                          | Bind each meaning by hand and enter its mapping        |

Recognition takes two ways, the role path and the hint table, see [Role Path and Hint Table](En-Heating-Thermostat-Widget.md#role-path-and-hint-table). What neither recognises stays empty; the widget guesses nothing. Once bound, it works the same with every technology.

### Homematic IP

For now the hint table holds only Homematic IP. It recognises a data point by its name and the type of its channel, never by the adapter.

- **Wall thermostat HmIP-WTH-2:** checked against device data of a real installation. The set point is `SET_POINT_TEMPERATURE` in the climate channel (`HEATING_CLIMATECONTROL_TRANSCEIVER`).
- **Floor heating actuator HmIP-FALMOT-C12:** checked against device data of a real installation. Each heating circuit is a channel (`CLIMATECONTROL_FLOOR_TRANSCEIVER`) with valve opening `LEVEL` and valve state `VALVE_STATE`.
- **Radiator thermostat HmIP-eTRV:** The hint table takes it that it holds its climate channel under the same channel type as the wall thermostat; this is not checked against device data. Whether it reports `VALVE_STATE` is an [assumption](En-Heating-Thermostat-Widget.md#assumptions).
- **Radiators:** A heating zone follows one set point, that of the wall thermostat or of a radiator thermostat. You bind the valve opening (`LEVEL`) of each radiator thermostat of the heating zone in the valve list.
- **Floor heating:** The heating zone follows the set point of the wall thermostat that controls the circuits; the circuits are the channels of the floor heating actuator. The multi-pick of the [circuit list](En-Heating-Floor-Widget.md#circuit-list) adds the actuator's circuits in circuit-number order.
- **Homematic add-on:** [Device Status](En-Heating-Device-Status-Widget.md#homematic-add-on) and [Service Messages](En-Heating-Service-Messages-Widget.md#homematic-add-on) read the service messages of the Homematic central unit on request and acknowledge them there.
- **Assumptions:** Some details are derived from the sources and observed on no device, such as the unit of the remaining Boost time. Each page names them under "Assumptions".
- **Not checked:** Homematic IP without a CCU (through the access point) and classic Homematic (BidCos). The entries for thermostat and floor heating actuator hold only for the Homematic IP channel types; what carries standard roles, the role path recognises there too.

### Other Technology

- **Standard roles:** The role path reads only the role and value list of a data point by the ioBroker standard roles, whatever the adapter. Which roles it knows is listed for the [room thermostat](En-Heating-Thermostat-Widget.md#role-path-and-hint-table).
- **By hand:** Without standard roles you choose each data point yourself and enter the value mapping: from the data point's value list or freely, see [Value Mapping](En-Heating-Thermostat-Widget.md#value-mapping).
- **Aliases:** An alias counts by its own role like any other data point. Prefilling the other meanings searches the channel and the device above the chosen data point, see [Prefill When Picking the Set Point](En-Heating-Thermostat-Widget.md#prefill-when-picking-the-set-point).

## Quick Start

1. Drag the **room thermostat** from the palette group "Widget collection · Heating" into the view.
2. In the attribute panel choose the data point of the **set point**, for Homematic IP `SET_POINT_TEMPERATURE` in the thermostat's climate channel.
3. The widget prefills the device's other meanings with their value mapping, name and sub-line, only into empty fields. Info boxes below the set point name what it could not assign unambiguously; you choose that by hand.
4. Under **Add valve** bind the valve opening, e.g. `LEVEL`; the widget prefills the valve state from the same channel.
5. For all rooms drag the **room overview** into the view and choose all set points at once with the [multi-pick](En-Heating-Room-Overview-Widget.md#multi-pick); each becomes a prefilled heating zone.

The history needs a recording, see [Switching On the Recording](En-Heating-History-Widget.md#switching-on-the-recording). The [AI assistant](En-AI-Assistant.md#heating-widgets) also creates the widgets for you.

## What the Widgets Write

- **Room thermostat, room overview, floor heating, Boost and holiday:** only into bound data points of the heating zone's set point source that are writable; never into a valve and never into a circuit.
- **History:** only reads.
- **Device status and service messages:** only display. With the Homematic add-on switched on, a button acknowledges a service message at the central unit.
- **Prefill:** only on the pick in the editor; reading, opening and displaying never write widget data.

## Terms

- **Heating zone:** everything that follows one set point: the set point source, mostly a thermostat, with actual, set point and any number of valves, also from other devices. Two thermostats with their own set points are two heating zones, even in one room.
- **Set point source:** the device whose set point a heating zone follows. Every write of the heating widgets goes there, except the acknowledging of the Homematic add-on.
- **Meaning:** a role in the heating, e.g. set point, actual, operating mode, window or reachability; one data point field per meaning in the panel. An unbound meaning is left out of the display.
- **Value mapping:** which device value stands for which neutral value, e.g. `0` for Auto, plus unit or time format.
- **Prefill:** On the pick of the main meaning the widget fills the other empty fields from the same device, through the role path and the hint table.
- **Size stages:** Each widget arranges its content by its area. Very small, it shows a tile that opens the mini dialog on a tap.

## Common Rules

- **Colors:** The heating widgets have no colour fields of their own; each colouring comes from the theme, see [Colors](En-Heating-Thermostat-Widget.md#colors) for the room thermostat and the [Theme Studio](En-Theme-Studio.md). The Theme Studio button exists only in the palette group "Widget collection"; the theme applies to both groups.
- **Frame:** The heating widgets use the collection's [widget frame](En-Home.md#widget-frame); which common fields they hide is stated on each page.

## Related Pages

- [Home](En-Home.md) — common settings and widget frame
- [Theme Studio](En-Theme-Studio.md) — colors, font and frame presets of all collection widgets
- [AI Assistant](En-AI-Assistant.md#heating-widgets) — set ID and example prompts for the heating widgets

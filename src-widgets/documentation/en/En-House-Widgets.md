# House Widgets

## Description

Seven widgets for the whole house: what is open, on or not locked, where a smoke detector goes off and how the garden is doing. This page says which widget is for what, what you need to know beforehand and how you start. Lamps, windows, smoke detectors, locks, temperatures and garden devices you enter **once** in the window [Set up house](En-House-Setup.md); all seven use this one list.

## The seven widgets

| Widget                                        | What for                                                                  | Start size |
| --------------------------------------------- | ------------------------------------------------------------------------- | ---------- |
| [House](En-House-Overview-Widget.md)          | the whole house as a picture, with counters and "All off"                 | 656 × 576  |
| [Room](En-House-Room-Widget.md)               | one room as its window, with temperature and one switch for all its lamps | 360 × 384  |
| [Front door](En-House-Front-Door-Widget.md)   | on the way out: can I go, and what is left to do?                         | 456 × 592  |
| [Good night](En-House-Good-Night-Widget.md)   | before sleep: a moon that gets fuller the less is open                    | 432 × 576  |
| [Light trace](En-House-Light-Trace-Widget.md) | the last 24 hours: when light was on, a window open, the door unlocked    | 584 × 352  |
| [Still open](En-House-Open-Items-Widget.md)   | a list of what is open or on, and since when                              | 512 × 504  |
| [Garden](En-House-Garden-Widget.md)           | water beds, send robot mowers off, see soil moisture and the rain barrel  | 608 × 544  |

All seven sit in the palette group "Widget collection · House" (set `vis-2-widgets-collection-house`) and need **vis-2 2.20.5 or newer**.

## What you need to know

- **No substitute for an alarm.** The widgets show what your devices report to ioBroker. They replace neither smoke detectors nor an alarm system: they trigger nothing, call nobody and stay silent while no screen is on.
- **Unlocking is no access protection.** The permission in the window only decides whether the house widgets show a button for it. Whoever may write the data point of the lock in ioBroker can unlock it anyway.
- **Check the lock at the door.** If its values are swapped, "Lock" unlocks. That is why the house widgets operate some locks only once you have confirmed the check, see [Lock](En-House-Setup.md#lock).
- **A valve has to close by itself.** The widgets run in the browser and can no longer do it once the tablet goes off. That is why they only water beds for which this is settled, see [Watering with a safe end](En-House-Garden-Widget.md#watering-with-a-safe-end).

## Quick start

1. Put a house widget on a view, for example [House](En-House-Overview-Widget.md), and click **Set up house** in its attributes.
2. Click **Search for devices**, tick what belongs to the house and take it over.
3. Open every room and check what its devices report right now. For the lock, walk to the door once, and for a valve to the bed.
4. Look in the preview whether every room is in its place.
5. Choose **Apply**. All house widgets show the list at once.

Which devices the search finds is described under [Search for devices](En-House-Setup.md#search-for-devices), which garden adapters it knows under [Garden adapters](En-House-Garden-Widget.md#garden-adapters). The light trace needs a [recording](En-House-Light-Trace-Widget.md#recording). The [AI assistant](En-AI-Assistant.md#house-widgets) also creates the widgets for you, the house you set up yourself.

## What the widgets switch

- **House, Front door, Good night:** switch lamps off and lock the door; House also the light of a room. Only House and Front door can unlock, if you have allowed it, and always only after a question.
- **Room:** the lamps of its room, except those with "Stays on".
- **Still open:** lamps off, lock the door and stop the water of a bed; never switch on, unlock or water.
- **Garden:** water beds or stop the water, send robot mowers off or back, switch the light outside.
- **Light trace:** only reads.

Something is only switched when somebody taps. What applies to all of them is described under [Operating](En-House-Setup.md#operating).

## Common rules

- **Size:** every widget arranges itself by its area; small, it becomes a tile, see [Size and mini dialog](En-House-Setup.md#size-and-mini-dialog).
- **3D pictures:** House, Room, Front door, Good night and Garden show their picture in 3D if the device can manage it, otherwise drawn. Why that is so and how you turn it off is described under [3D pictures](En-House-Setup.md#3d-pictures).
- **Colours and font** come from the [Theme Studio](En-Theme-Studio.md).
- **Frame:** the house widgets use the collection's [widget frame](En-Home.md#widget-frame), see [Frame and hidden fields](En-House-Setup.md#frame-and-hidden-fields).

## Related pages

- [Set up house](En-House-Setup.md) — devices, rights, lock and what applies to all house widgets
- [Home](En-Home.md) — common settings and widget frame
- [Theme Studio](En-Theme-Studio.md) — colours, font and frame defaults of all collection widgets
- [AI Assistant](En-AI-Assistant.md#house-widgets) — set ID and example prompts for the house widgets

/**
 * Where the rooms stand in the drawn house (ADR-0147): given by their names, and by the user.
 *
 * @module widgets/families/house/shared/setup/placement
 * @remarks
 * A room whose name fits a Platz has it as long as the Platz is free and nobody has chosen for the room in this
 * Bauform, not even „Nicht im Bild“ ({@link NO_PLACE}). While the window is open that is worked out anew from every
 * state of the working copy, so it follows the name as it is typed and is no step to undo. It is stored with the list,
 * and from then on it is like a Platz the user has chosen: no widget goes by names. Pure.
 */
import { NO_PLACE, type DeviceList, type HouseRoom } from '../deviceList';
import { BUILDING_PLANS, isOutdoors, roomsByPlace, type Place } from '../drawing/places';
import { withRoomChanged } from './houseDraft';
import { roomSortsOf, type RoomSort } from './roomWords';

/**
 * The Platz a room has in the picture.
 *
 * @param list - The device list.
 * @param room - The id of the room.
 * @returns The id of the Platz; `undefined` while it is not in the picture.
 */
export const placeOf = (list: DeviceList, room: string): string | undefined =>
    [...roomsByPlace(list)].find(([, { id }]) => id === room)?.[0];

/** Whether a room of a sort stands at a place by itself. */
const fits = (sort: RoomSort, { id, opening }: Place): boolean =>
    id === sort || (opening !== 'gate' && (isOutdoors(opening) ? opening.outdoors : opening.interior) === sort);

/**
 * The list with the rooms whose name fits a free Platz of the Bauform at it. A name that says nothing else goes
 * before one that does: „Küche“ before „Küche Einliegerwohnung“; else the first in the list. A name that says two
 * things has to mean one Platz with both: „Flur Keller“ has none, or the cellar would stand beside the front door.
 *
 * @param list - The device list.
 * @param language - The language of the system.
 * @returns The list, the same one where there is nothing to place.
 */
export function withPlacesByName(list: DeviceList, language: string): DeviceList {
    const { building, rooms } = list;
    const taken = new Set(roomsByPlace(list).keys());
    const placeFor = (sort: RoomSort): string | undefined =>
        BUILDING_PLANS[building].places.find(place => fits(sort, place))?.id;
    const open = rooms
        .filter(room => room.places[building] === undefined)
        .flatMap(({ id, name }) => {
            const { sorts, alone } = roomSortsOf(name, language);
            const [place, ...others] = new Set(sorts.map(placeFor));
            return place && others.length === 0 ? [{ id, place, alone }] : [];
        });
    const given = new Map<string, string>();
    for (const { id, place } of [...open.filter(({ alone }) => alone), ...open.filter(({ alone }) => !alone)]) {
        if (!taken.has(place)) {
            taken.add(place);
            given.set(id, place);
        }
    }
    const placed = (room: HouseRoom): HouseRoom => {
        const place = given.get(room.id);
        return place ? { ...room, places: { ...room.places, [building]: place } } : room;
    };
    return given.size ? { ...list, rooms: rooms.map(placed) } : list;
}

/**
 * The list with a room at the Platz the user gives it. The room that stood there takes the one it came from; where it
 * came from none, the other is out of the picture.
 *
 * @param list - The device list.
 * @param shown - The same list with the rooms placed by name: what the user sees.
 * @param room - The room, the list's or one of ioBroker's.
 * @param place - The id of the Platz, or {@link NO_PLACE}.
 * @returns The new list.
 */
export function withRoomAt(list: DeviceList, shown: DeviceList, room: HouseRoom, place: string): DeviceList {
    const { building } = list;
    const before = placeOf(shown, room.id) ?? NO_PLACE;
    const other = roomsByPlace(shown).get(place);
    const at = (one: HouseRoom, next: string): HouseRoom => ({ ...one, places: { ...one.places, [building]: next } });
    const given = withRoomChanged(list, room, one => at(one, place));
    return other && other.id !== room.id ? withRoomChanged(given, other, one => at(one, before)) : given;
}

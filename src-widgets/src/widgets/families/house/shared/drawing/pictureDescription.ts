/**
 * The Bildbeschreibung (ADR-0147): what is to be seen in the picture of the house, whatever draws it.
 *
 * @module widgets/families/house/shared/drawing/pictureDescription
 * @remarks
 * Plain data, always written in the same order: two pictures of one size are the same where their descriptions are, so a
 * picture can be made outside of React, kept and found again by it. Compare the content, not the object. It is made from
 * what the widget has worked out already (`roomSituations`, `roomGarden`, `Outdoors`) and judges nothing anew.
 *
 * It holds only what the picture itself shows. No text and no name, nothing that can be tapped, and nothing that lies
 * over the picture: smoke, „?“, rain and snow that fall, the grey of a lost connection. What nobody knows is dark and
 * closed, so it is the same as what is.
 *
 * {@link describeOutside} and {@link describePlace} are the parts any picture of the family is made of. Pure.
 */
import type { Building, DeviceStateOf, HouseRoom } from '../deviceList';
import type { HouseSituation } from '../houseSituation';
import { roomGarden, type RoomGarden } from '../roomGarden';
import { roomSituations, type DoorSituation, type RoomSituation } from '../roomSituations';
import type { Season } from '../season';
import type { DayPhase } from './dayPhase';
import { cloudsOf, seenSun, type Clouds, type LightOutside } from './outside';
import { isGarden, isOutdoors, type Place } from './places';

/** The light, the season and the weather as a picture shows them. */
export interface OutsideDescription {
    readonly phase: DayPhase;
    /** The height of the sun in degrees, to half a degree; only while it is to be seen. */
    readonly sun?: number;
    /** None without a location. */
    readonly season?: Season;
    readonly christmas: boolean;
    readonly clouds: Clouds;
    /** Whether snow lies. */
    readonly snow: boolean;
}

/** What a place shows. A part that is missing is not there, or as at rest: dark, closed. */
export interface PlaceDescription {
    readonly id: string;
    /** `off` only outside the walls, where lamps are seen by day too. */
    readonly light?: DeviceStateOf<'light'>;
    /** Its window, its gate or its door; `closed` only of a garden, whose gate is there where it has a contact. */
    readonly window?: DeviceStateOf<'window'>;
    /** The water that is to be seen in a garden. */
    readonly water?: RoomGarden['seen'];
    /** What the mower of a garden does. */
    readonly mower?: RoomGarden['mower'];
}

/** What is to be seen in the picture of the house. */
export interface HouseDescription {
    readonly building: Building;
    /** Whether it stands small under a large night sky, without what lies beside it. */
    readonly small: boolean;
    readonly outside: OutsideDescription;
    /** Whether the lock of the front door is open. */
    readonly doorUnlocked: boolean;
    /** The places that are there, in the order of the Bauform; one outside the walls only with a room. */
    readonly places: readonly PlaceDescription[];
}

/** A place of a picture with its room and what is known of it. */
export interface RoomAtPlace {
    readonly place: Place;
    /** None where the place is free. */
    readonly room?: HouseRoom;
    /** What its devices say; none without one. */
    readonly state?: RoomSituation;
    /** What its garden devices say; only at the place of the garden. */
    readonly garden?: RoomGarden;
}

/**
 * The rooms at their places with what is known of them: for the picture, its names and what is read aloud alike.
 *
 * @param places - The places of the picture.
 * @param taken - The room of each taken place.
 * @param situation - The Lage des Hauses; none while there is no device.
 * @returns Every place, in their order.
 */
export function roomsAtPlaces(
    places: readonly Place[],
    taken: ReadonlyMap<string, HouseRoom>,
    situation: HouseSituation | undefined,
): readonly RoomAtPlace[] {
    const states = situation && roomSituations(situation);
    return places.map(place => {
        const room = taken.get(place.id);
        const garden = room && situation && isGarden(place.opening) ? roomGarden(situation, room.id) : undefined;
        return { place, room, state: room && states?.get(room.id), garden };
    });
}

/**
 * Describes what it is like outside.
 *
 * @param light - The light outside.
 * @returns What a picture shows of it.
 */
export function describeOutside(light: LightOutside): OutsideDescription {
    const { phase, outside } = light;
    const { season, christmas, snow } = outside;
    const sun = seenSun(light);
    return {
        phase,
        ...(sun === undefined ? {} : { sun }),
        ...(season ? { season } : {}),
        christmas,
        clouds: cloudsOf(outside),
        snow,
    };
}

/**
 * Describes a place.
 *
 * @param at - The place with its room.
 * @param at.place - The place.
 * @param at.place.id - Its id.
 * @param at.place.opening - Its opening.
 * @param at.state - What the devices of the room say.
 * @param at.garden - What its garden devices say.
 * @returns What a picture shows of it.
 */
export function describePlace({ place: { id, opening }, state, garden }: RoomAtPlace): PlaceDescription {
    const { light, window, hasLamp } = state ?? {};
    const lamp = light === 'on' ? light : hasLamp && isOutdoors(opening) ? 'off' : undefined;
    const leaf = window === 'closed' && !isGarden(opening) ? undefined : window;
    return {
        id,
        ...(lamp ? { light: lamp } : {}),
        ...(leaf ? { window: leaf } : {}),
        ...(garden?.seen ? { water: garden.seen } : {}),
        ...(garden?.mower ? { mower: garden.mower } : {}),
    };
}

/** What the picture of the house is described from. */
export interface DescribedHouse {
    readonly building: Building;
    readonly small: boolean;
    readonly light: LightOutside;
    /** What the locks of the front door say; none without a lock. */
    readonly door: DoorSituation | undefined;
    readonly places: readonly RoomAtPlace[];
}

/**
 * Describes the house.
 *
 * @param house - What is known of it.
 * @param house.building - The Bauform.
 * @param house.small - Whether it stands small under the night.
 * @param house.light - The light outside.
 * @param house.door - What the locks of the front door say.
 * @param house.places - The places that are there, with their rooms.
 * @returns What a picture shows of it.
 */
export const describeHouse = ({ building, small, light, door, places }: DescribedHouse): HouseDescription => ({
    building,
    small,
    outside: describeOutside(light),
    doorUnlocked: door === 'unlocked',
    places: places.map(describePlace),
});

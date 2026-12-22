/**
 * What the gerechnetes Bild of a room shows (ADR-0148): the room behind its window, or its place outside.
 *
 * @module widgets/families/house/shared/rendering/roomScene
 * @remarks
 * Its own part of what `renderable` decides for the house. Pure.
 */
import type { OutsideDescription, PlaceDescription } from '../drawing/pictureDescription';
import type { Interior, OutdoorArea } from '../drawing/places';
import type { RoomSituation } from '../roomSituations';
import { seenOutside } from './seenOutside';

/** The window of a room from near. */
export interface RoomWindowScene {
    readonly kind: 'roomWindow';
    readonly outside: OutsideDescription;
    /** What is seen behind it. */
    readonly interior: Interior;
    /** Only while a lamp burns. */
    readonly light?: 'on';
    /** Only while it is reported open. */
    readonly window?: 'tilted' | 'open';
}

/** What is known of a room behind its window. */
export interface RoomWindowDescription extends Pick<RoomSituation, 'light' | 'window'> {
    readonly interior: Interior;
    readonly outside: OutsideDescription;
}

/** The light outside as a wall takes it: there is no sky to see. */
function onWall(outside: OutsideDescription, interior: Interior): OutsideDescription {
    const { sun, clouds, christmas, ...rest } = seenOutside(outside);
    return {
        ...rest,
        ...(sun === undefined || rest.phase !== 'day' ? {} : { sun }),
        christmas: christmas && interior === 'living',
        clouds: clouds === 'closed' ? clouds : 'none',
    };
}

/**
 * The scene of a room behind its window.
 *
 * @param description - What is known of it.
 * @param description.interior - What is seen behind the window.
 * @param description.light - Whether a lamp burns.
 * @param description.window - How open it is.
 * @param description.outside - What it is like outside.
 * @returns The scene.
 */
export const roomWindowSceneOf = ({ interior, light, window, outside }: RoomWindowDescription): RoomWindowScene => ({
    kind: 'roomWindow',
    outside: onWall(outside, interior),
    interior,
    ...(light === 'on' ? { light } : {}),
    ...(window && window !== 'closed' ? { window } : {}),
});

/** What a place outside shows, whichever house it belongs to. */
export type OutdoorState = Omit<PlaceDescription, 'id'>;

/** A place outside from near. */
export interface RoomOutdoorsScene extends OutdoorState {
    readonly kind: 'roomOutdoors';
    readonly place: OutdoorArea['make'];
    readonly outside: OutsideDescription;
}

/** A room from near. */
export type RoomScene = RoomWindowScene | RoomOutdoorsScene;

/** What is known of a room outside the walls. */
export interface RoomOutdoorsDescription {
    readonly place: OutdoorArea['make'];
    readonly state: OutdoorState;
    readonly outside: OutsideDescription;
}

/**
 * The scene of a room outside the walls.
 *
 * @param description - What is known of it.
 * @param description.place - Which place it is.
 * @param description.state - What it shows.
 * @param description.outside - What it is like outside.
 * @returns The scene.
 */
export function roomOutdoorsSceneOf({ place, state, outside }: RoomOutdoorsDescription): RoomOutdoorsScene {
    const { light, window, water, mower } = state;
    return {
        kind: 'roomOutdoors',
        place,
        outside: seenOutside(outside),
        ...(light ? { light } : {}),
        ...(window ? { window } : {}),
        ...(water ? { water } : {}),
        ...(mower ? { mower } : {}),
    };
}

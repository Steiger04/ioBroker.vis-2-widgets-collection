/**
 * What the gerechnetes Bild of the front door from near shows (ADR-0148).
 *
 * @module widgets/families/house/shared/rendering/frontDoorScene
 * @remarks
 * As in the drawing an open lock is all the picture says of it. A lock that is not readable is not in it, as it would
 * look like a locked one: who shows the picture says so over it. Pure.
 */
import type { OutsideDescription } from '../drawing/pictureDescription';
import type { DoorSituation } from '../roomSituations';
import { seenOutside } from './seenOutside';

/** The front door from near. */
export interface FrontDoorScene {
    readonly kind: 'frontDoor';
    readonly outside: OutsideDescription;
    /** Only while its lock is reported open. */
    readonly doorUnlocked?: true;
    /** Only while a light burns in the house. */
    readonly light?: true;
    /** Only while the lamp on the wall burns; it is not seen by day. */
    readonly lamp?: true;
}

/** What is known of the front door. */
export interface FrontDoorDescription {
    /** What its locks say; none without a lock. */
    readonly door: DoorSituation | undefined;
    /** Whether a lamp burns in the house. */
    readonly light: boolean;
    /** Whether the lamp on the wall shows the way out. */
    readonly lamp: boolean;
    readonly outside: OutsideDescription;
}

/** The light outside as a wall takes it: there is no sky to see, and nothing of Christmas. */
function onWall(outside: OutsideDescription): OutsideDescription {
    const { sun, clouds, ...rest } = seenOutside(outside);
    return {
        ...rest,
        ...(sun === undefined || rest.phase !== 'day' ? {} : { sun }),
        christmas: false,
        clouds: clouds === 'closed' ? clouds : 'none',
    };
}

/**
 * The scene of the front door.
 *
 * @param description - What is known of it.
 * @param description.door - What its locks say.
 * @param description.light - Whether a lamp burns in the house.
 * @param description.lamp - Whether the lamp on the wall is to burn.
 * @param description.outside - What it is like outside.
 * @returns The scene.
 */
export const frontDoorSceneOf = ({ door, light, lamp, outside }: FrontDoorDescription): FrontDoorScene => ({
    kind: 'frontDoor',
    outside: onWall(outside),
    ...(door === 'unlocked' ? { doorUnlocked: true } : {}),
    ...(light ? { light: true } : {}),
    ...(lamp && outside.phase !== 'day' ? { lamp: true } : {}),
});

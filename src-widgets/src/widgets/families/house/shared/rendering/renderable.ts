/**
 * Which pictures can be rendered: the one place that decides between the gerechnetes and the gezeichnetes Bild by what is
 * to be seen (ADR-0148).
 *
 * @module widgets/families/house/shared/rendering/renderable
 * @remarks
 * A scene says everything the drawing says or it is not built: what it can not show yet leaves the picture drawn, never
 * something out of it. What makes no difference to the picture is not in its scene either, so a change of it makes no new
 * one. Pure.
 */
import type { Building } from '../deviceList';
import type { HouseDescription, OutsideDescription, PlaceDescription } from '../drawing/pictureDescription';

/** The house from the front. */
export interface HouseScene {
    readonly kind: 'house';
    readonly building: Building;
    /** Only where it stands small under a large sky, whose moon is that of its widget. */
    readonly small?: true;
    readonly outside: OutsideDescription;
    /** Only while the lock of the front door is open. */
    readonly doorUnlocked?: true;
    readonly places: readonly PlaceDescription[];
}

/** What the workshop can build. */
export type BuiltScene = HouseScene;

/** The steps the sun moves in: it climbs one in ten minutes at the most, so no more pictures come of it. */
const SUN_STEP = 2.5;

/** The light outside, as finely as it makes another picture. */
const seenOutside = ({ sun, ...outside }: OutsideDescription): OutsideDescription =>
    sun === undefined ? outside : { ...outside, sun: Math.round(sun / SUN_STEP) * SUN_STEP };

/**
 * The scene of the house.
 *
 * @param description - What is to be seen.
 * @param description.building - The Bauform.
 * @param description.small - Whether it stands small under a large sky.
 * @param description.outside - What it is like outside.
 * @param description.doorUnlocked - Whether the lock of the front door is open.
 * @param description.places - What the places show.
 * @returns The scene.
 */
export function houseSceneOf({ building, small, outside, doorUnlocked, places }: HouseDescription): HouseScene {
    return {
        kind: 'house',
        building,
        ...(small ? { small } : {}),
        outside: seenOutside(outside),
        ...(doorUnlocked ? { doorUnlocked } : {}),
        places,
    };
}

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
import type { HouseDescription, OutsideDescription, PlaceDescription } from '../drawing/pictureDescription';

/** The house from the front. */
export interface HouseScene {
    readonly kind: 'house';
    readonly building: 'house';
    readonly outside: OutsideDescription;
    /** Only while the lock of the front door is open. */
    readonly doorUnlocked?: true;
    readonly places: readonly PlaceDescription[];
}

/** What the workshop can build. */
export type BuiltScene = HouseScene;

/** The steps the sun moves in: it climbs one in ten minutes at the most, so no more pictures come of it. */
const SUN_STEP = 2.5;

/** The light a scene can be in so far: by day, green, clear and without snow. */
function buildableOutside(outside: OutsideDescription): OutsideDescription | undefined {
    const { phase, sun, season, christmas, clouds, snow } = outside;
    if (phase !== 'day' || (season && season !== 'summer') || christmas || clouds !== 'none' || snow) {
        return undefined;
    }
    return sun === undefined ? outside : { ...outside, sun: Math.round(sun / SUN_STEP) * SUN_STEP };
}

/** Whether a place is shown so far: every room behind its window and the garage, whatever they report. */
const isBuildable = ({ id }: PlaceDescription): boolean => id !== 'terrace' && id !== 'garden';

/**
 * The scene of the house.
 *
 * @param description - What is to be seen.
 * @returns The scene; none where the picture stays drawn.
 */
export function houseSceneOf(description: HouseDescription): HouseScene | undefined {
    const { building, small, doorUnlocked, places } = description;
    const outside = buildableOutside(description.outside);
    return building === 'house' && !small && outside && places.every(isBuildable)
        ? { kind: 'house', building, outside, ...(doorUnlocked ? { doorUnlocked } : {}), places }
        : undefined;
}

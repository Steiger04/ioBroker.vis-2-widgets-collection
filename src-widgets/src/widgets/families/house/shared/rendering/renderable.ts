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
import type { FrontDoorScene } from './frontDoorScene';
import { seenOutside } from './seenOutside';

/** The house from the front. */
export interface HouseScene {
    readonly kind: 'house';
    readonly building: 'house';
    readonly outside: OutsideDescription;
    /** Only while the lock of the front door is open. */
    readonly doorUnlocked?: true;
    readonly places: readonly PlaceDescription[];
    /** Only where it stands small under a large night sky: that leaves the place of the moon to the page. */
    readonly small?: true;
}

/** What the workshop can build. */
export type BuiltScene = HouseScene | FrontDoorScene;

/**
 * The scene of the house.
 *
 * @param description - What is to be seen.
 * @returns The scene; none where the picture stays drawn.
 */
export function houseSceneOf(description: HouseDescription): HouseScene | undefined {
    const { building, small, doorUnlocked, places } = description;
    return building === 'house'
        ? {
              kind: 'house',
              building,
              outside: seenOutside(description.outside),
              ...(doorUnlocked ? { doorUnlocked } : {}),
              places,
              ...(small ? { small } : {}),
          }
        : undefined;
}

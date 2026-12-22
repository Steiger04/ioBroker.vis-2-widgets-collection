/**
 * What the gerechnetes Bild of the widget „Garten“ shows (ADR-0148).
 *
 * @module widgets/families/house/shared/rendering/gardenScene
 * @remarks
 * The things come with the places the drawing has them in, so the picture knows nothing of rows and pages. What moves is
 * not in it: whether water runs is seen over the picture, and of a mower that mows only that it is not to stand there.
 * A soil nobody can read looks as any other that is not dry, as in the drawing; its plate says so. Pure.
 */
import type { Building, DeviceStateOf } from '../deviceList';
import type { Spot } from '../drawing/gardenPlan';
import type { MowerLook } from '../drawing/Mower';
import type { OutsideDescription } from '../drawing/pictureDescription';
import { seenOutside } from './seenOutside';

/** A bed. */
export interface BedInScene {
    /** Which one: what is said of it goes with the picture. */
    readonly id: string;
    /** Where it begins. */
    readonly x: number;
    /** Which of the plants grows in it: tomatoes, salad or flowers. */
    readonly plant: 0 | 1 | 2;
    /** Only while its soil is known to be dry. */
    readonly dry?: true;
    /** Only where there is a valve. */
    readonly sprinkler?: true;
}

/** A mower with its station. */
export interface MowerInScene {
    /** Which one: how it drives goes with the picture. */
    readonly id: string;
    readonly look: MowerLook;
    /** Where it stands; of one that mows the middle of its way. */
    readonly at: Spot;
    readonly station: Spot;
    /** How far it goes to each side; only of one that mows. */
    readonly reach?: number;
}

/** A Regentonne. */
export interface BarrelInScene {
    readonly at: Spot;
    /** How much of it is full (%); none while nobody knows. */
    readonly level?: number;
}

/** A place outside that has a room. */
export interface PlaceInScene {
    readonly id: string;
    /** Only where it has a lamp. */
    readonly light?: 'on' | 'off';
    /** Only while its door is known not to be closed. */
    readonly window?: Exclude<DeviceStateOf<'window'>, 'closed'>;
}

/** The garden behind the house, or the balcony of a flat. */
export interface BedsScene {
    readonly kind: 'garden';
    readonly building: Building;
    readonly outside: OutsideDescription;
    readonly places: readonly PlaceInScene[];
    readonly beds: readonly BedInScene[];
    readonly mowers: readonly MowerInScene[];
    readonly barrels: readonly BarrelInScene[];
}

/**
 * The scene of the garden.
 *
 * @param description - What is to be seen.
 * @returns The scene.
 */
export const gardenSceneOf = (description: Omit<BedsScene, 'kind'>): BedsScene => ({
    kind: 'garden',
    ...description,
    // Nothing of Christmas is to be seen there.
    outside: { ...seenOutside(description.outside), christmas: false },
});

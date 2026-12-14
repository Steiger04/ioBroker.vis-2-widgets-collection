/**
 * The facades of the Kompass's house and which of them have sun (ADR-0145 no. 1).
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/facades
 * @remarks
 * The house stands square, its front facing the Hausdrehung, in degrees clockwise from north (180: south). A facade is
 * besonnt while the sun stands above the horizon — above the horizon of the sun times (`widgets/families/datetime/shared/sun`), its edge
 * lifted by the air — and less than 90° off the facade's outward normal; on the horizon or exactly side-on it is not.
 * Pure; all angles in degrees.
 */
import { HORIZON } from '@/widgets/families/datetime/shared/sun';

/** A facade of the house. */
export interface Facade {
    /** The direction its outside faces, clockwise from north, 0 to less than 360. */
    readonly normal: number;
    /** Whether it has sun. */
    readonly lit: boolean;
}

/** An angle in 0 to less than 360. */
const turned = (degrees: number): number => ((degrees % 360) + 360) % 360;

/**
 * How far apart two directions are.
 *
 * @param one - A direction.
 * @param other - Another.
 * @returns The angle between them, 0 to 180.
 */
const apart = (one: number, other: number): number => 180 - Math.abs(turned(one - other) - 180);

/**
 * Whether a facade has sun.
 *
 * @param azimuth - Where the sun stands, clockwise from north.
 * @param height - How high it stands; below the horizon negative.
 * @param normal - The direction the facade's outside faces.
 * @returns Whether it is besonnt.
 */
export const isSunlit = (azimuth: number, height: number, normal: number): boolean =>
    height > HORIZON && apart(azimuth, normal) < 90;

/**
 * The four facades of the house: front, right, back and left, seen from inside, clockwise.
 *
 * @param azimuth - Where the sun stands.
 * @param height - How high it stands.
 * @param rotation - The Hausdrehung: the direction the front faces.
 * @returns The facades.
 */
export const facadesOf = (azimuth: number, height: number, rotation: number): Facade[] =>
    [0, 90, 180, 270].map(side => {
        const normal = turned(rotation + side);
        return { normal, lit: isSunlit(azimuth, height, normal) };
    });

/**
 * The nearest of the eight points of the compass.
 *
 * @param azimuth - A direction, clockwise from north.
 * @returns 0 north, 1 north-east, … 7 north-west.
 */
export const compassPointOf = (azimuth: number): number => Math.floor(turned(azimuth + 22.5) / 45) % 8;

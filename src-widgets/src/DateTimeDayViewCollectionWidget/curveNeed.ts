/**
 * The measures of the Tageskurve in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/curveNeed
 */

/**
 * The curve at Maßstab 1, in px: its height, large and small, the room the sun takes of it above and below the
 * line, the sun and the line.
 */
export const CURVE = {
    ...{ height: 76, small: 48, above: 8, below: 7 },
    ...{ sun: 12, nightSun: 9, rim: 1.5, halo: 36, line: 2.5 },
} as const;

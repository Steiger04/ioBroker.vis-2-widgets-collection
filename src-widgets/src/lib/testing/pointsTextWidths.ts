/**
 * The widths of the texts in a font with narrow letters, for the tests of what the Zeitpunkte have room for: the digits
 * stand upright in their places, the widest value is 7 em, the widest Unterzeile 9 em.
 *
 * @module lib/testing/pointsTextWidths
 */

/** The widest values in em of their size: the longest Abstand („vor 23 Std. 59 Min.“) and „999+“ („vor 999+ Tg.“). */
export const NARROW_POINT_VALUES = { longest: 7, far: 5.5 } as const;

/** The widths by the names the Zeitpunkte measure them under. */
export const NARROW_POINTS_WIDTHS = {
    digit: 0.5,
    digitLeft: 0,
    digitRight: 0,
    colon: 0.2,
    colonRise: 0.1,
    period: 1.5,
    value: Math.max(NARROW_POINT_VALUES.longest, NARROW_POINT_VALUES.far),
    subline: 9,
} as const;

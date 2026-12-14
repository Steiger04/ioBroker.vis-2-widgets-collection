/**
 * The widths of the texts in a font with narrow letters, for the tests of what the Weltzeit has room for: its
 * „00:00“ is 2.2 em wide, the digits stand upright in their places, its widest Unterzeile is 10 em.
 *
 * @module lib/testing/worldClockTextWidths
 */
export const NARROW_WORLD_CLOCK_WIDTHS = {
    digit: 0.5,
    digitLeft: 0,
    digitRight: 0,
    colon: 0.2,
    colonRise: 0.1,
    period: 1.5,
    subline: 10,
} as const;

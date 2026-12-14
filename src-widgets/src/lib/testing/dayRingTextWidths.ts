/**
 * The widths of the texts in a font with narrow letters, for the tests of what the Tagesring has room for: its
 * „00:00“ is 2.2 em wide, the digits stand upright in their places.
 *
 * @module lib/testing/dayRingTextWidths
 */
export const NARROW_RING_WIDTHS = {
    digit: 0.5,
    digitLeft: 0,
    digitRight: 0,
    colon: 0.2,
    colonRise: 0.1,
    period: 1.5,
    date: 12,
    dateShort: 8,
    hours: 1.2,
    sunTime: 3,
    polarDay: 5,
    legendWhen: 4,
    // The widest Lichtphase, „Astronomische Dämmerung“.
    lightPhase: 8.6,
} as const;

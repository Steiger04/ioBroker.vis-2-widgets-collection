/**
 * The widths of the texts of the Wecker in a font with narrow letters, for the tests of what it has room for: its
 * „00:00“ is 2.2 em wide, the digits stand upright in their places; the lines are as wide as their longest text.
 *
 * @module lib/testing/alarmTextWidths
 */
export const NARROW_ALARM_WIDTHS = {
    digit: 0.5,
    digitLeft: 0,
    digitRight: 0,
    colon: 0.2,
    colonRise: 0.1,
    period: 1.5,
    days: 8,
    next: 12,
    meldung: 8,
    key: 1.6,
} as const;

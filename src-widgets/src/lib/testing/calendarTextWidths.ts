/**
 * The widths of the Kalender's texts in em for the tests of what it has room for — the longest of each as the plan
 * counts it: the day in words in full and short (with a year), what follows the day in the head line (the longest
 * Stellmeldung or count of Termine, with its „ · “), and the longest Zeitangabe of a row.
 *
 * @module lib/testing/calendarTextWidths
 */
export const CALENDAR_TEXT_WIDTHS = {
    dayLong: 14,
    dayShort: 9,
    after: 9,
    when: 8.5,
} as const;

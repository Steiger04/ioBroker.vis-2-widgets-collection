/**
 * The widths of the Zeitraum's texts in em for the tests of what it has room for — the longest of each as the plan
 * counts it: the first part of the Lagezeile („Läuft bis ‹Bis›“, „Geplant ab ‹Von›“, its words alone), its second
 * part (\"endete ‹Bis›\" and the words of a duration, an Abstand or a Stellmeldung), the value of a field and the
 * longest Stellmeldung, and the short name of a day on a Wochentag key.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodTextWidths
 */
export const PERIOD_TEXT_WIDTHS = {
    lageFirstLaeuft: 18,
    lageFirstGeplant: 18,
    lageFirstWords: 8,
    secondEndete: 14,
    secondWords: 17,
    value: 11,
    meldung: 10,
    key: 1.6,
} as const;

/**
 * The two styles every Darstellung of Sonne & Mond draws and measures its texts in.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/textStyles
 * @remarks
 * Digits of one width in both, so a time or a date keeps its width from minute to minute.
 */

/** What the lines are drawn in. */
export const LINE_TEXT = { fontWeight: 'fontWeightRegular', fontVariantNumeric: 'lining-nums tabular-nums' } as const;

/** What the names stand in, a little heavier: the phase name, the names of phases, where the sun stands. */
export const NAME_TEXT = { fontWeight: 'fontWeightMedium', fontVariantNumeric: 'lining-nums tabular-nums' } as const;

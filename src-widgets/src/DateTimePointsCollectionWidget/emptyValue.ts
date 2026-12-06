/**
 * When the source of a Zeitpunkte entry reports nothing (ADR-0131): `null`, or the text a binding without a value
 * reports — `''`, `'null'`, `'undefined'`. Such an entry shows the quiet word, no failure. A Zeitpunkt reads a number
 * of zero or less as empty, too; a Restdauer of zero has run out instead. Pure.
 *
 * @module DateTimePointsCollectionWidget/emptyValue
 */

/** The texts a binding without a value reports. */
const EMPTY_TEXTS: readonly string[] = ['', 'null', 'undefined'];

/**
 * Whether a reported value says nothing.
 *
 * @param value - The reported value.
 * @returns Whether it is empty.
 */
export const reportsNothing = (value: unknown): boolean =>
    value === null || (typeof value === 'string' && EMPTY_TEXTS.includes(value.trim()));

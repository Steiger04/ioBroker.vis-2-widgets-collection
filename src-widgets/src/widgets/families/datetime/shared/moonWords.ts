/**
 * The phases of the moon in words, as every widget of the family names them.
 *
 * @module widgets/families/datetime/shared/moonWords
 */
import { translate } from '@/core/util/translate';
import type { MoonName } from './moon';

/** The translation keys of the phases. */
const KEYS: Readonly<Record<MoonName, string>> = {
    new: 'datetime_mond_neumond',
    waxingCrescent: 'datetime_mond_zunehmende_sichel',
    firstQuarter: 'datetime_mond_erstes_viertel',
    waxingGibbous: 'datetime_mond_zunehmend',
    full: 'datetime_mond_vollmond',
    waningGibbous: 'datetime_mond_abnehmend',
    lastQuarter: 'datetime_mond_letztes_viertel',
    waningCrescent: 'datetime_mond_abnehmende_sichel',
};

/**
 * The name of a phase of the moon.
 *
 * @param name - The phase (`widgets/families/datetime/shared/moon`).
 * @returns Its name in the language of the widget.
 */
export const moonWord = (name: MoonName): string => translate(KEYS[name]);

/**
 * The names of every phase, for the width of a line.
 *
 * @returns The names.
 */
export const moonWords = (): string[] => (Object.keys(KEYS) as MoonName[]).map(moonWord);

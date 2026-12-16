/**
 * A text with a count in the form its language asks for: „1 Termin“, „5 Termine“.
 *
 * @module widgets/families/shared/countedText
 * @remarks
 * The catalog keeps one key per plural category (`<key>_one`, `_few`, `_many`, `_other`; `%s` the number). The
 * category comes from `Intl.PluralRules`; a language without a category uses `other` for it.
 */
import { translate } from '@/core/util/translate';

/** The plural categories the catalog keeps; any other (`zero`, `two`) reads as `other`. */
const CATEGORIES: readonly Intl.LDMLPluralRule[] = ['one', 'few', 'many', 'other'];

/** The plural rules and the number format by language, each made once: a list may write its values every minute. */
const rules = new Map<string, Intl.PluralRules>();
const numbers = new Map<string, Intl.NumberFormat>();

/**
 * The plural category of a count in a language, among those the catalog keeps.
 *
 * @param count - The count.
 * @param lang - The language.
 * @returns The category.
 */
export function pluralCategoryOf(count: number, lang: string): Intl.LDMLPluralRule {
    let known = rules.get(lang);
    if (!known) {
        known = new Intl.PluralRules(lang);
        rules.set(lang, known);
    }
    const category = known.select(count);
    return CATEGORIES.includes(category) ? category : 'other';
}

/**
 * A count written as the language writes a number.
 *
 * @param count - The count.
 * @param lang - The language.
 * @returns The text.
 */
export function numberOf(count: number, lang: string): string {
    let known = numbers.get(lang);
    if (!known) {
        known = new Intl.NumberFormat(lang);
        numbers.set(lang, known);
    }
    return known.format(count);
}

/**
 * A count in the form its plural category asks for, from a key per category (`<key>_one`, `<key>_other` …; `%s`
 * the number): „1 Termin“, „5 Termine“.
 *
 * @param key - The key without its category.
 * @param count - The count.
 * @param lang - The language.
 * @returns The text.
 */
export const countedText = (key: string, count: number, lang: string): string =>
    translate(`${key}_${pluralCategoryOf(count, lang)}`, numberOf(count, lang));

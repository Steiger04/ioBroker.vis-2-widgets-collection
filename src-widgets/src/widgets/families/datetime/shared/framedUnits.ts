/**
 * A number of days, hours or minutes as it stands after a framing word („vor 3 Tagen“, „seit 21 Minuten“, „1 Stunde
 * später“): read aloud, in the case that word asks for.
 *
 * @module widgets/families/datetime/shared/framedUnits
 * @remarks
 * `Intl.NumberFormat` writes a unit in one case only, the one it stands in alone („3 Tage“, ru „1 минута“). After a
 * framing word many languages want another: German the dative after „vor“ and „seit“ („3 Tagen“), Russian, Ukrainian
 * and Polish the accusative after „назад“, „тому“, „temu“ and in a duration („1 минуту“, „1 godzinę“). The catalog
 * keeps that one form per unit and plural category (`datetime_vorlesen_gerahmt_{tag,stunde,minute}_{one,few,many,other}`,
 * `%s` the number), and the framing words of a language are chosen to take it. The category comes from
 * `Intl.PluralRules`; a language without a category uses `other` for it.
 *
 * A Wochentag's name is the same: `Intl` writes it as it stands alone („четверг“, „czwartek“), but Russian, Ukrainian
 * and Polish want the genitive after „до“, „с“, „від“, „з“, „od“ and „do“ („до четверга“, „do czwartku“). The catalog
 * keeps the form per day (`datetime_vorlesen_gerahmt_wochentag_{0…6}`, 0 = Sunday), in the other languages the
 * name as it stands alone.
 */
import { translate } from '@/core/util/translate';
import { dateOf, wholeDateFormatOf } from './calendarDay';

/** The units a framing word stands before. */
export type FramedUnit = 'day' | 'hour' | 'minute';

/** The key segment of each unit. */
const UNIT_KEYS: Readonly<Record<FramedUnit, string>> = { day: 'tag', hour: 'stunde', minute: 'minute' };

/** The plural categories the catalog keeps; any other (`zero`, `two`) reads as `other`. */
const CATEGORIES: readonly Intl.LDMLPluralRule[] = ['one', 'few', 'many', 'other'];

/** The plural rules and the number format by language, each made once: a list may write its values every minute. */
const rules = new Map<string, Intl.PluralRules>();
const numbers = new Map<string, Intl.NumberFormat>();

/** The plural category of a count in a language, among those the catalog keeps. */
function categoryOf(count: number, lang: string): Intl.LDMLPluralRule {
    let known = rules.get(lang);
    if (!known) {
        known = new Intl.PluralRules(lang);
        rules.set(lang, known);
    }
    const category = known.select(count);
    return CATEGORIES.includes(category) ? category : 'other';
}

/** A count written as the language writes a number. */
function numberOf(count: number, lang: string): string {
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
    translate(`${key}_${categoryOf(count, lang)}`, numberOf(count, lang));

/**
 * A count of a unit after a framing word, written out in the case it asks for: „3 Tagen“, „1 минуту“.
 *
 * @param unit - The unit.
 * @param count - The count; its plural category picks the form.
 * @param lang - The language.
 * @param written - What stands for the number, e.g. „mehr als 999“; the count as the language writes it by default.
 * @returns The text.
 */
export const framedUnitText = (
    unit: FramedUnit,
    count: number,
    lang: string,
    written = numberOf(count, lang),
): string => translate(`datetime_vorlesen_gerahmt_${UNIT_KEYS[unit]}_${categoryOf(count, lang)}`, written);

/**
 * The name of a Wochentag after a framing word, in the case it asks for: „bis Samstag“, ru „до субботы“.
 *
 * @param day - The Wochentag, 0 = Sunday.
 * @returns The long name.
 */
export const framedWeekdayName = (day: number): string => translate(`datetime_vorlesen_gerahmt_wochentag_${day}`);

/**
 * A date as a formatter writes it, its weekday after a framing word ({@link framedWeekdayName}).
 *
 * @param formatter - A formatter in UTC that writes the weekday long.
 * @param date - The date, in its UTC fields.
 * @returns The text, e.g. ru „субботы, 5 сентября 2026 г.“.
 */
export const framedDateText = (formatter: Intl.DateTimeFormat, date: Date): string =>
    formatter
        .formatToParts(date)
        .map(({ type, value }) => (type === 'weekday' ? framedWeekdayName(date.getUTCDay()) : value))
        .join('');

/**
 * A calendar day whole, with weekday and year, after a framing word: „bis Samstag, 5. September 2026“, ru
 * „до субботы, 5 сентября 2026 г.“.
 *
 * @param day - The day.
 * @param lang - The language.
 * @returns The text after the framing word.
 */
export const framedWholeDateText = (day: number, lang: string): string =>
    framedDateText(wholeDateFormatOf(lang), dateOf(day));

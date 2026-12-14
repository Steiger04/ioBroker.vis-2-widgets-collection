/**
 * The Abstand of a Bezugspunkt: how long it is still ahead, or how long ago it was, in the resolution `auto`
 * (ADR-0131), and the word of today. Shared by the types of the family that count towards a moment (ADR-0122
 * Nachtrag: what two types use lives in the family).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/distance
 * @remarks
 * Ahead of now it stands without a word („42 Min.“, „3 Std. 12 Min.“, „morgen“, „23 Tage“), behind now after the
 * word of its Deutung ({@link Behind}: „vor 3 Min.“, „seit 3 Tg.“, „fertig seit 12 Min.“) — „gestern“ alone, as
 * `Intl` words it —, under a minute behind as „gerade eben“. Under an hour it counts minutes,
 * up to 24 hours hours and minutes (the family's duration, `widgets/families/datetime/shared/durationText`), from 24 hours on the word
 * of the day: calendar days in the widget's zone. Ahead rounds up, behind rounds down. Number and unit come from
 * `Intl.NumberFormat` (`unit`), „heute“, „morgen“, „gestern“ from `Intl.RelativeTimeFormat`; the framing words are
 * keys. From 1000 days on the number stands as „999+“, either way. A calendar day always counts days. Its digits are
 * Latin, so each can stand in a Ziffernplatz.
 *
 * What a screen reader reads ({@link spokenDistanceText}) is the same Abstand written out: long units, never seconds
 * (`sekunden` rounds as `auto`), „mehr als 999 Tage“ for „999+“. Behind now the units stand after their word in the
 * case it asks for, from the catalog's forms (`widgets/families/datetime/shared/framedUnits`: „vor 3 Tagen“, „seit mehr als 999 Tagen“,
 * ru „1 минуту назад“). Pure, but for the catalog.
 */
import { translate } from '@/core/util/translate';
import { calendarDayOf } from '@/widgets/families/datetime/shared/calendarDay';
import { durationText } from '@/widgets/families/datetime/shared/durationText';
import { DAY, HOUR, MINUTE, SECOND } from '@/widgets/families/datetime/shared/durations';
import { framedUnitText } from '@/widgets/families/datetime/shared/framedUnits';
import type { Now } from '@/widgets/families/datetime/shared/now';

/** How an Abstand behind now is worded: „vor …“ (a moment, an update), „seit …“ (a change), „fertig seit …“ (a Restdauer run out). */
export type Behind = 'vor' | 'seit' | 'fertig';

/**
 * How finely an Abstand counts: `auto` minutes, hours and minutes, then days; `tage` always days; `sekunden` ahead
 * the clock form `m:ss` / `h:mm:ss`, behind with seconds under an hour, then as `auto`.
 */
export type Resolution = 'auto' | 'tage' | 'sekunden';

/** The framing word of an Abstand behind now, by how it is worded. */
const BEHIND_WORDS: Readonly<Record<Behind, string>> = {
    vor: 'datetime_abstand_vor',
    seit: 'datetime_abstand_seit',
    fertig: 'datetime_fertig_seit',
};

/** The formatters of the words of a day and of the days in a language. */
interface DayFormatters {
    readonly relative: Intl.RelativeTimeFormat;
    readonly long: Intl.NumberFormat;
    readonly short: Intl.NumberFormat;
}

/** The formatters by language, each made once: a list may write its values every minute in every row. */
const formatters = new Map<string, DayFormatters>();

/** The formatters of the words of a day in a language. */
function dayFormattersOf(lang: string): DayFormatters {
    let known = formatters.get(lang);
    if (!known) {
        known = {
            relative: new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }),
            long: new Intl.NumberFormat(lang, { style: 'unit', unit: 'day', unitDisplay: 'long' }),
            short: new Intl.NumberFormat(lang, { style: 'unit', unit: 'day', unitDisplay: 'short' }),
        };
        formatters.set(lang, known);
    }
    return known;
}

/** From this many days on a distance stands as „999+“. */
const FAR = 1000;

/**
 * A number of days in a unit format; from {@link FAR} on as „999+“, the „+“ right after the digits.
 *
 * @param format - The unit format.
 * @param days - The days, more than 1.
 * @returns The text.
 */
function countOf(format: Intl.NumberFormat, days: number): string {
    if (days < FAR) {
        return format.format(days);
    }
    const parts = format.formatToParts(FAR - 1);
    const last = parts.findLastIndex(({ type }) => type === 'integer');
    return parts.map(({ value }, index) => (index === last ? `${value}+` : value)).join('');
}

/**
 * The word of a distance in calendar days: „heute“, „morgen“, „gestern“ within a day, else the days — ahead in the
 * long form alone („23 Tage“), behind in the short form after its word („vor 3 Tg.“, „seit 3 Tg.“); from 1000 days
 * on „999+“ either way.
 *
 * @param days - The calendar days from today to the Bezugspunkt's day.
 * @param lang - The language.
 * @param behind - How it is worded behind now.
 * @returns The text.
 */
function daysText(days: number, lang: string, behind: Behind = 'vor'): string {
    const { relative, long, short } = dayFormattersOf(lang);
    if (Math.abs(days) <= 1) {
        return relative.format(days, 'day');
    }
    return days > 0 ? countOf(long, days) : translate(BEHIND_WORDS[behind], countOf(short, -days));
}

/**
 * The Abstand from today to a calendar day: always in days, „heute“ all day long.
 *
 * @param day - The calendar day.
 * @param now - The widget's „now“; its zone says which day today is.
 * @param lang - The language.
 * @returns The text.
 */
export const dayDistanceText = (day: number, now: Now, lang: string): string =>
    daysText(day - calendarDayOf(now.at, now.zone), lang);

/** Two digits. */
const twoDigits = (amount: number): string => String(amount).padStart(2, '0');

/**
 * A duration ahead in the clock form: `m:ss`, from an hour on `h:mm:ss`, rounded up to the second. Latin digits,
 * so each can stand in a Ziffernplatz.
 *
 * @param ms - The duration in ms, above zero.
 * @returns The text.
 */
function clockForm(ms: number): string {
    const seconds = Math.ceil(ms / SECOND);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const rest = twoDigits(seconds % 60);
    return hours > 0 ? `${hours}:${twoDigits(minutes)}:${rest}` : `${minutes}:${rest}`;
}

/**
 * Whether an Abstand counts calendar days, which only the zone can tell: always in `tage`, else from 24 hours on.
 *
 * @param ahead - How far the Bezugspunkt lies ahead of now in ms; negative behind.
 * @param resolution - How finely it counts.
 * @returns Whether it does.
 */
export const countsDays = (ahead: number, resolution: Resolution): boolean =>
    resolution === 'tage' || Math.abs(ahead) >= DAY;

/**
 * The Abstand from now to a Bezugspunkt in a resolution.
 *
 * @param at - The Bezugspunkt in ms.
 * @param now - The widget's „now“ in its zone: at the start of its second while the Abstand shows seconds, else of
 *   its minute.
 * @param lang - The language.
 * @param behind - How it is worded behind now; „vor …“ by default.
 * @param resolution - How finely it counts; `auto` by default.
 * @returns The text.
 */
export function distanceText(
    at: number,
    now: Now,
    lang: string,
    behind: Behind = 'vor',
    resolution: Resolution = 'auto',
): string {
    const ahead = at - now.at;
    if (countsDays(ahead, resolution)) {
        return daysText(calendarDayOf(at, now.zone) - calendarDayOf(now.at, now.zone), lang, behind);
    }
    const seconds = resolution === 'sekunden';
    if (ahead > 0) {
        return seconds ? clockForm(ahead) : durationText(ahead, { lang, smallest: 'minute', rounding: 'up' });
    }
    const smallest = seconds && -ahead < HOUR ? 'second' : 'minute';
    return -ahead < MINUTE
        ? translate('datetime_gerade_eben')
        : translate(BEHIND_WORDS[behind], durationText(-ahead, { lang, smallest, rounding: 'down' }));
}

/** „mehr als 999“, the number as the language writes it. */
const moreThanFar = (lang: string): string =>
    translate('datetime_vorlesen_mehr_als', new Intl.NumberFormat(lang).format(FAR - 1));

/**
 * A number of days ahead written out, as it stands alone; from {@link FAR} on „mehr als 999 Tage“.
 *
 * @param days - The days, more than 1.
 * @param lang - The language.
 * @returns The text.
 */
function spokenCountOf(days: number, lang: string): string {
    const { long } = dayFormattersOf(lang);
    if (days < FAR) {
        return long.format(days);
    }
    return long
        .formatToParts(FAR - 1)
        .map(({ type, value }) => (type === 'integer' ? moreThanFar(lang) : value))
        .join('');
}

/**
 * The word of a distance in calendar days written out: within a day as it stands, else the days in long units —
 * behind now after their word, in the case it asks for („vor 3 Tagen“, „seit mehr als 999 Tagen“).
 *
 * @param days - The calendar days from today to the Bezugspunkt's day.
 * @param lang - The language.
 * @param behind - How it is worded behind now.
 * @returns The text.
 */
function spokenDaysText(days: number, lang: string, behind: Behind = 'vor'): string {
    const { relative } = dayFormattersOf(lang);
    if (Math.abs(days) <= 1) {
        return relative.format(days, 'day');
    }
    if (days > 0) {
        return spokenCountOf(days, lang);
    }
    const counted =
        -days < FAR ? framedUnitText('day', -days, lang) : framedUnitText('day', FAR - 1, lang, moreThanFar(lang));
    return translate(BEHIND_WORDS[behind], counted);
}

/**
 * The word of today in a language („heute“), as `Intl` words it.
 *
 * @param lang - The language.
 * @returns The word.
 */
export const todayWord = (lang: string): string => dayFormattersOf(lang).relative.format(0, 'day');

/**
 * The Abstand from today to a calendar day as a screen reader reads it.
 *
 * @param day - The calendar day.
 * @param now - The widget's „now“; its zone says which day today is.
 * @param lang - The language.
 * @returns The text.
 */
export const spokenDayDistanceText = (day: number, now: Now, lang: string): string =>
    spokenDaysText(day - calendarDayOf(now.at, now.zone), lang);

/**
 * The Abstand from now to a Bezugspunkt as a screen reader reads it: {@link distanceText} written out, without
 * seconds — `sekunden` rounds as `auto` does, ahead up, behind down.
 *
 * @param at - The Bezugspunkt in ms.
 * @param now - The widget's „now“ in its zone, as for {@link distanceText}.
 * @param lang - The language.
 * @param behind - How it is worded behind now; „vor …“ by default.
 * @param resolution - How finely it counts; `auto` by default.
 * @returns The text.
 */
export function spokenDistanceText(
    at: number,
    now: Now,
    lang: string,
    behind: Behind = 'vor',
    resolution: Resolution = 'auto',
): string {
    const ahead = at - now.at;
    if (countsDays(ahead, resolution)) {
        return spokenDaysText(calendarDayOf(at, now.zone) - calendarDayOf(now.at, now.zone), lang, behind);
    }
    if (ahead > 0) {
        return durationText(ahead, { lang, smallest: 'minute', rounding: 'up', long: true });
    }
    return -ahead < MINUTE
        ? translate('datetime_gerade_eben')
        : translate(
              BEHIND_WORDS[behind],
              durationText(-ahead, { lang, smallest: 'minute', rounding: 'down', framed: true }),
          );
}

/**
 * Whether an Abstand shows seconds in a resolution: `sekunden` ahead under 24 hours, behind under an hour.
 *
 * @param ahead - How far the Bezugspunkt lies ahead of now in ms; negative behind.
 * @param resolution - How finely it counts.
 * @returns Whether it does.
 */
export const showsSeconds = (ahead: number, resolution: Resolution): boolean =>
    resolution === 'sekunden' && ahead < DAY && -ahead < HOUR;

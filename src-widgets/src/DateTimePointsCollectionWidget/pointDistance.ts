/**
 * The Abstand of a Zeitpunkte row: how long its Bezugspunkt is still ahead, or how long ago it was, in the resolution
 * `auto` (ADR-0131).
 *
 * @module DateTimePointsCollectionWidget/pointDistance
 * @remarks
 * Ahead of now it stands without a word („42 Min.“, „3 Std. 12 Min.“, „morgen“, „23 Tage“), behind now after „vor“
 * („vor 3 Min.“, „gestern“, „vor 3 Tg.“), under a minute behind as „gerade eben“. Under an hour it counts minutes,
 * up to 24 hours hours and minutes (the family's duration, `lib/datetime/durationText`), from 24 hours on the word
 * of the day: calendar days in the widget's zone. Ahead rounds up, behind rounds down. Number and unit come from
 * `Intl.NumberFormat` (`unit`), „heute“, „morgen“, „gestern“ from `Intl.RelativeTimeFormat`; the framing words are
 * keys. From 1000 days on the number stands as „999+“, either way. A calendar day always counts days. Its digits are
 * Latin, so each can stand in a Ziffernplatz. Pure.
 */
import { calendarDayOf } from '../lib/datetime/calendarDay';
import { durationText } from '../lib/datetime/durationText';
import { DAY, MINUTE, SECOND } from '../lib/datetime/durations';
import type { Now } from '../lib/datetime/now';
import { translate } from '../lib/translate';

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
 * long form alone („23 Tage“), behind in the short form after „vor“ („vor 3 Tg.“); from 1000 days on „999+“ either
 * way.
 *
 * @param days - The calendar days from today to the Bezugspunkt's day.
 * @param lang - The language.
 * @returns The text.
 */
function daysText(days: number, lang: string): string {
    const { relative, long, short } = dayFormattersOf(lang);
    if (Math.abs(days) <= 1) {
        return relative.format(days, 'day');
    }
    return days > 0 ? countOf(long, days) : translate('datetime_abstand_vor', countOf(short, -days));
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

/**
 * The Abstand from now to a Bezugspunkt, in the resolution `auto`.
 *
 * @param at - The Bezugspunkt in ms.
 * @param now - The widget's „now“: at the start of its minute, in its zone.
 * @param lang - The language.
 * @returns The text.
 */
export function distanceText(at: number, now: Now, lang: string): string {
    const ahead = at - now.at;
    if (Math.abs(ahead) >= DAY) {
        return daysText(calendarDayOf(at, now.zone) - calendarDayOf(now.at, now.zone), lang);
    }
    if (ahead > 0) {
        return durationText(ahead, { lang, smallest: 'minute', rounding: 'up' });
    }
    return -ahead < MINUTE
        ? translate('datetime_gerade_eben')
        : translate('datetime_abstand_vor', durationText(-ahead, { lang, smallest: 'minute', rounding: 'down' }));
}

/** A „now“ the samples count from: any will do, they ask only for the longest words. */
const SAMPLE_NOW: Now = { at: Date.UTC(2026, 0, 15, 12), zone: 'UTC' };

/**
 * The distances of the samples in ms: the longest duration both ways, under a minute behind, a day, two-digit days and
 * „999+“ both ways.
 */
const SAMPLE_DISTANCES = [DAY - MINUTE, MINUTE - DAY, -SECOND, DAY, -DAY, 88 * DAY, -88 * DAY, 1000 * DAY, -1000 * DAY];

/**
 * The widest Abstände a language writes in the resolution `auto`, for the width a value needs: the plan counts with
 * the widest of them as the browser measures it.
 *
 * @param lang - The language.
 * @returns The texts.
 */
export const distanceSamples = (lang: string): string[] =>
    SAMPLE_DISTANCES.map(distance => distanceText(SAMPLE_NOW.at + distance, SAMPLE_NOW, lang));

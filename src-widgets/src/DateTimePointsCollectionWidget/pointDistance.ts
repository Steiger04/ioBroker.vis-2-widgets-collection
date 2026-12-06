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
 * keys. Its digits are Latin, so each can stand in a Ziffernplatz. Pure.
 */
import { calendarDayOf } from '../lib/datetime/calendarDay';
import { durationText } from '../lib/datetime/durationText';
import { DAY, MINUTE } from '../lib/datetime/durations';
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

/**
 * The word of the day for a Bezugspunkt at least 24 hours away: „heute“, „morgen“, „gestern“ within a calendar day,
 * else the days — ahead in the long form alone („23 Tage“), behind in the short form after „vor“ („vor 3 Tg.“).
 *
 * @param at - The Bezugspunkt in ms.
 * @param now - The widget's „now“; its zone counts the calendar days.
 * @param lang - The language.
 * @returns The text.
 */
function dayWord(at: number, now: Now, lang: string): string {
    const days = calendarDayOf(at, now.zone) - calendarDayOf(now.at, now.zone);
    const { relative, long, short } = dayFormattersOf(lang);
    if (Math.abs(days) <= 1) {
        return relative.format(days, 'day');
    }
    return days > 0 ? long.format(days) : translate('datetime_abstand_vor', short.format(-days));
}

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
        return dayWord(at, now, lang);
    }
    if (ahead > 0) {
        return durationText(ahead, { lang, smallest: 'minute', rounding: 'up' });
    }
    return -ahead < MINUTE
        ? translate('datetime_gerade_eben')
        : translate('datetime_abstand_vor', durationText(-ahead, { lang, smallest: 'minute', rounding: 'down' }));
}

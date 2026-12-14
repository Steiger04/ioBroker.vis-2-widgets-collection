/**
 * The Unterzeile of an Ort: how far its clock is from the widget's zone, and the word of its day where it differs.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/placeSubline
 * @remarks
 * Both come from the zones' offsets at the one „now“, so the day the clocks change is right in the minute it changes.
 * The difference goes to the minute in the family's duration („+8 Std.“, „+4 Std. 30 Min.“, nothing at zero), the word
 * of the day from `Intl.RelativeTimeFormat` („morgen“, „übermorgen“); never a weekday or a date.
 *
 * Read aloud ({@link spokenPlaceSubline}) the difference is written out after its direction („8 Stunden später“,
 * „5 Stunden 30 Minuten früher“), in the case it asks for (uk „на 1 годину пізніше“), the word of the day after it.
 * Pure, but for the catalog.
 */
import { calendarDayOf } from '@/widgets/families/datetime/shared/calendarDay';
import { durationText } from '@/widgets/families/datetime/shared/durationText';
import { HOUR, MINUTE } from '@/widgets/families/datetime/shared/durations';
import { formatterOf } from '@/widgets/families/datetime/shared/formatters';
import { translate } from '@/core/util/translate';

/** Between the difference and the word of the day. */
const BETWEEN = ' · ';

/** The words of a day by language, each formatter made once: every line writes them every minute. */
const dayWords = new Map<string, Intl.RelativeTimeFormat>();

/** „morgen“ for 1, „vorgestern“ for −2, as the browser says it. */
function dayWordOf(days: number, lang: string): string {
    let words = dayWords.get(lang);
    if (!words) {
        words = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
        dayWords.set(lang, words);
    }
    return words.format(days, 'day');
}

/**
 * The clock of a zone at a time, as if it were UTC: its offset added, to the minute.
 *
 * @param at - The time in ms.
 * @param zone - The IANA name of the zone.
 * @returns The wall clock in ms.
 */
function wallClockOf(at: number, zone: string): number {
    const parts = formatterOf('en-US', {
        timeZone: zone,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
    }).formatToParts(at);
    const part = (type: Intl.DateTimeFormatPartTypes): number =>
        Number(parts.find(found => found.type === type)?.value);
    return Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'));
}

/** How far the clock of a zone is ahead of the reference's at a time, to the minute; negative behind. */
function differenceOf(at: number, zone: string, reference: string): number {
    const minute = Math.floor(at / MINUTE) * MINUTE;
    return wallClockOf(minute, zone) - wallClockOf(minute, reference);
}

/**
 * The Unterzeile of an Ort at a time, as a screen reader reads it.
 *
 * @param at - The time in ms.
 * @param zone - The Ort's zone.
 * @param reference - The widget's zone.
 * @param lang - The language.
 * @returns The text, e.g. „8 Stunden später, morgen“; empty for the own time.
 */
export function spokenPlaceSubline(at: number, zone: string, reference: string, lang: string): string {
    const ahead = differenceOf(at, zone, reference);
    const amount = durationText(ahead, { lang, smallest: 'minute', rounding: 'down', framed: true });
    const days = calendarDayOf(at, zone) - calendarDayOf(at, reference);
    return [
        amount && translate(ahead > 0 ? 'datetime_vorlesen_spaeter' : 'datetime_vorlesen_frueher', amount),
        days ? dayWordOf(days, lang) : '',
    ]
        .filter(Boolean)
        .join(', ');
}

/**
 * The Unterzeile of an Ort at a time.
 *
 * @param at - The time in ms.
 * @param zone - The Ort's zone.
 * @param reference - The widget's zone: what the difference and the day are counted from.
 * @param lang - The language.
 * @returns The text, e.g. „+8 Std. · morgen“ or „−6 Std.“; empty for the own time.
 */
export function placeSubline(at: number, zone: string, reference: string, lang: string): string {
    const difference = durationText(differenceOf(at, zone, reference), {
        lang,
        smallest: 'minute',
        rounding: 'down',
        signed: true,
    });
    const days = calendarDayOf(at, zone) - calendarDayOf(at, reference);
    return [difference, days ? dayWordOf(days, lang) : ''].filter(Boolean).join(BETWEEN);
}

/** A difference as wide as one is written: two digits of hours and of minutes, behind the minus. */
const FARTHEST = -(12 * HOUR + 45 * MINUTE);

/**
 * The widest Unterzeilen of a language, for the plan to count: the farthest difference with every word of a day.
 *
 * @param lang - The language.
 * @returns The texts, e.g. „−12 Std. 45 Min. · übermorgen“.
 */
export function widestSublines(lang: string): string[] {
    const difference = durationText(FARTHEST, { lang, smallest: 'minute', rounding: 'down', signed: true });
    return [-2, -1, 1, 2].map(days => `${difference}${BETWEEN}${dayWordOf(days, lang)}`);
}

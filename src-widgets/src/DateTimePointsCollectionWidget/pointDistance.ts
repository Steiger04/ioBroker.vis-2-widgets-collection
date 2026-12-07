/**
 * The Abstand of a Zeitpunkte row: how long its Bezugspunkt is still ahead, or how long ago it was, in the resolution
 * `auto` (ADR-0131).
 *
 * @module DateTimePointsCollectionWidget/pointDistance
 * @remarks
 * Ahead of now it stands without a word („42 Min.“, „3 Std. 12 Min.“, „morgen“, „23 Tage“), behind now after the
 * word of its Deutung ({@link Behind}: „vor 3 Min.“, „seit 3 Tg.“, „fertig seit 12 Min.“) — „gestern“ alone, as
 * `Intl` words it —, under a minute behind as „gerade eben“. Under an hour it counts minutes,
 * up to 24 hours hours and minutes (the family's duration, `lib/datetime/durationText`), from 24 hours on the word
 * of the day: calendar days in the widget's zone. Ahead rounds up, behind rounds down. Number and unit come from
 * `Intl.NumberFormat` (`unit`), „heute“, „morgen“, „gestern“ from `Intl.RelativeTimeFormat`; the framing words are
 * keys. From 1000 days on the number stands as „999+“, either way. A calendar day always counts days. Its digits are
 * Latin, so each can stand in a Ziffernplatz. Pure.
 */
import { calendarDayOf } from '../lib/datetime/calendarDay';
import { durationText } from '../lib/datetime/durationText';
import { DAY, HOUR, MINUTE, SECOND } from '../lib/datetime/durations';
import type { Now } from '../lib/datetime/now';
import { translate } from '../lib/translate';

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

/**
 * Whether an Abstand shows seconds in a resolution: `sekunden` ahead under 24 hours, behind under an hour.
 *
 * @param ahead - How far the Bezugspunkt lies ahead of now in ms; negative behind.
 * @param resolution - How finely it counts.
 * @returns Whether it does.
 */
export const showsSeconds = (ahead: number, resolution: Resolution): boolean =>
    resolution === 'sekunden' && ahead < DAY && -ahead < HOUR;

/** A „now“ the samples count from: any will do, they ask only for the longest words. */
const SAMPLE_NOW: Now = { at: Date.UTC(2026, 0, 15, 12), zone: 'UTC' };

/** The distances of the samples ahead in ms: the longest duration, a day, two-digit days and „999+“. */
const SAMPLES_AHEAD = [DAY - MINUTE, DAY, 88 * DAY, 1000 * DAY];

/** The distances of the samples behind in ms: the longest duration, under a minute, a day, two-digit days and „999+“. */
const SAMPLES_BEHIND = [MINUTE - DAY, -SECOND, -DAY, -88 * DAY, -1000 * DAY];

/** What else the entries show by their settings, beside the Abstände in the resolution `auto`. */
export interface SampledSettings {
    /** An entry counts seconds (`sekunden`). */
    readonly seconds?: boolean;
    /** An entry shows only its word once it is over (`fertig`). */
    readonly words?: boolean;
}

/** The longest clock form ahead and the longest Abstand with seconds behind, in ms from now. */
const SAMPLES_SECONDS = { ahead: DAY - SECOND, behind: SECOND - HOUR } as const;

/**
 * The widest Abstände a language writes by the settings of the entries, for the width a value needs: the plan counts
 * with the widest of them as the browser measures it. Behind now after each word the entries use, with seconds and
 * the words of the end where an entry shows them, so the width follows the settings, never the day.
 *
 * @param lang - The language.
 * @param behinds - The words behind now the entries use; „vor …“ by default.
 * @param settings - What else the entries show.
 * @returns The texts.
 */
export const distanceSamples = (
    lang: string,
    behinds: readonly Behind[] = ['vor'],
    settings: SampledSettings = {},
): string[] => [
    // Each text once: „gerade eben“ and „gestern“ stand alone after every word, and the texts are measured by their text.
    ...new Set([
        ...SAMPLES_AHEAD.map(distance => distanceText(SAMPLE_NOW.at + distance, SAMPLE_NOW, lang)),
        ...behinds.flatMap(behind =>
            SAMPLES_BEHIND.map(distance => distanceText(SAMPLE_NOW.at + distance, SAMPLE_NOW, lang, behind)),
        ),
        ...(settings.seconds
            ? [
                  distanceText(SAMPLE_NOW.at + SAMPLES_SECONDS.ahead, SAMPLE_NOW, lang, 'vor', 'sekunden'),
                  ...behinds.map(behind =>
                      distanceText(SAMPLE_NOW.at + SAMPLES_SECONDS.behind, SAMPLE_NOW, lang, behind, 'sekunden'),
                  ),
              ]
            : []),
        ...(settings.words ? [translate('datetime_vorbei'), translate('datetime_fertig')] : []),
    ]),
];

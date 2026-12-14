/**
 * The Dauer-Pillen of the Zeitraum (ADR-0138 Nr. 7, ADR-0142 Nr. 9): fixed sets per Art, each setting Bis = Von + its
 * duration.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodDurations
 * @remarks
 * Kalendertage 1 day · 1 week · 2 weeks, the Bis day counted in: „1 day“ is Bis on Von, „1 week“ Von + 6 days.
 * Tageszeiten 30 min · 1 h · 8 h, over midnight where it reaches past it. Zeitpunkte 1 h · 1 day · 1 week: an hour
 * in ms, days on the clock of the widget's zone, so a day across the night the clocks change is the same time on the
 * clock the next day. A pill is lit while Bis is what it would set. Pure.
 */
import { DAY, HOUR, MINUTE } from '@/widgets/families/datetime/shared/durations';
import type { FormKind } from '@/widgets/families/datetime/shared/stellwertForms';
import type { StellwertSet } from '@/widgets/families/datetime/shared/stellwerte';
import { clockAt, momentOnClock } from '@/widgets/families/datetime/shared/zoneClock';
import type { Art, PeriodEnd } from './periodLage';

/** One duration of a set. */
export interface Duration {
    /** Stable key; the pill's test hook. */
    readonly key: string;
    readonly unit: 'minute' | 'hour' | 'day' | 'week';
    readonly amount: number;
}

/** The fixed sets per Art. */
export const DURATIONS: Readonly<Record<Art, readonly Duration[]>> = {
    kalendertage: [
        { key: '1day', unit: 'day', amount: 1 },
        { key: '1week', unit: 'week', amount: 1 },
        { key: '2week', unit: 'week', amount: 2 },
    ],
    tageszeiten: [
        { key: '30minute', unit: 'minute', amount: 30 },
        { key: '1hour', unit: 'hour', amount: 1 },
        { key: '8hour', unit: 'hour', amount: 8 },
    ],
    zeitpunkte: [
        { key: '1hour', unit: 'hour', amount: 1 },
        { key: '1day', unit: 'day', amount: 1 },
        { key: '1week', unit: 'week', amount: 1 },
    ],
};

/** The days of a duration counted in days; none for one of minutes or hours. */
const daysOf = ({ unit, amount }: Duration): number | undefined =>
    unit === 'week' ? 7 * amount : unit === 'day' ? amount : undefined;

/** The ms of a duration of minutes or hours. */
const msOf = ({ unit, amount }: Duration): number =>
    amount * (unit === 'minute' ? MINUTE : unit === 'hour' ? HOUR : DAY);

/**
 * The Bis a duration sets from Von.
 *
 * @param von - Von as it reads.
 * @param duration - The duration.
 * @param zone - The widget's zone; none while it is not known.
 * @returns Bis; none without a readable Von, or for days of Zeitpunkte without the zone.
 */
export function bisAfter(von: PeriodEnd, duration: Duration, zone: string | undefined): PeriodEnd | undefined {
    const days = daysOf(duration);
    if (von.kind === 'day') {
        return days === undefined ? undefined : { kind: 'day', day: von.day + days - 1 };
    }
    if (von.kind === 'time') {
        return { kind: 'time', time: (von.time + msOf(duration)) % DAY };
    }
    if (von.kind === 'moment') {
        if (days === undefined) {
            return { kind: 'moment', at: von.at + msOf(duration) };
        }
        return zone === undefined
            ? undefined
            : { kind: 'moment', at: momentOnClock(clockAt(von.at, zone) + days * DAY, zone) };
    }
    return undefined;
}

/**
 * What a user set with an end, for the writing.
 *
 * @param end - The end.
 * @returns The value set; none for an end without a value.
 */
export function setValueOf(end: PeriodEnd): StellwertSet<FormKind> | undefined {
    switch (end.kind) {
        case 'day':
            return { kind: 'kalendertag', day: end.day };
        case 'time':
            return { kind: 'tageszeit', time: end.time };
        case 'moment':
            return { kind: 'zeitpunkt', at: end.at };
        default:
            return undefined;
    }
}

/**
 * Whether two ends say the same.
 *
 * @param a - One end.
 * @param b - The other.
 * @returns Whether they do.
 */
export const sameEnd = (a: PeriodEnd, b: PeriodEnd): boolean =>
    (a.kind === 'day' && b.kind === 'day' && a.day === b.day) ||
    (a.kind === 'time' && b.kind === 'time' && a.time === b.time) ||
    (a.kind === 'moment' && b.kind === 'moment' && a.at === b.at);

/** The unit formatters by language, unit and length, each made once. */
const formatters = new Map<string, Intl.NumberFormat>();

/**
 * A duration in words: on the pill days and weeks long, minutes and hours short („1 week“, „30 min“); for a screen
 * reader every unit long.
 *
 * @param duration - The duration.
 * @param duration.unit - Its unit.
 * @param duration.amount - How many of it.
 * @param lang - The language.
 * @param spoken - Whether it is read aloud.
 * @returns The text.
 */
export function durationLabel({ unit, amount }: Duration, lang: string, spoken = false): string {
    const unitDisplay = spoken || unit === 'day' || unit === 'week' ? 'long' : 'short';
    const key = `${lang} ${unit} ${unitDisplay}`;
    let format = formatters.get(key);
    if (!format) {
        format = new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay });
        formatters.set(key, format);
    }
    return format.format(amount);
}

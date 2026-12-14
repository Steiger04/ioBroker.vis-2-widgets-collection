/**
 * The Gültigkeit and the Lage of a Zeitraum (ADR-0137): the Gültigkeit from Von and Bis alone, the Lage from them,
 * the Wochentage, Aktiv and the widget's „now“ in its zone. Computed, never read or written.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodLage
 * @remarks
 * - **Gültigkeit:** valid when both ends read and Bis lies after Von — Kalendertage on or after Von (one day is a
 *   range), Zeitpunkte strictly after, Tageszeiten whenever they differ (Bis before Von runs over midnight, Bis
 *   `00:00` until midnight). An unreadable end makes it ungültig with its cause, an empty one nicht gesetzt.
 * - **Lage,** in this order: ungültig, nicht gesetzt, aus, then läuft, geplant, vorbei (Kalendertage, Zeitpunkte) or
 *   an keinem Tag (Tageszeiten on no Wochentag). Without a known „now“ only the first three stand (ADR-0138
 *   Nachtrag).
 * - **Kalendertage** run from the start of Von in the zone to the start of the day after Bis: the Bis day counts in.
 * - **Tageszeiten** run from an occurrence of Von on a chosen Wochentag (the day counts for the beginning) to the
 *   next Bis after it, while the clock of the zone shows a time in the range: Von in the gap of the clocks springing
 *   forward occurs as far after it as it lies in it, so 02:00–03:00 does not run that night; on the night the clocks
 *   show an hour twice Von counts the first time and Bis the last, so 01:30–02:30 runs an hour longer.
 *
 * Pure.
 */
import { startOfDay } from '@/widgets/families/datetime/shared/calendarDay';
import { DAY } from '@/widgets/families/datetime/shared/durations';
import { clockAt, momentOnClock } from '@/widgets/families/datetime/shared/zoneClock';
import type { Now } from '@/widgets/families/datetime/shared/now';

/** The Arten of a Zeitraum (ADR-0137 Nr. 1), as stored. */
export const ARTEN = ['kalendertage', 'tageszeiten', 'zeitpunkte'] as const;

/** An Art of a Zeitraum. */
export type Art = (typeof ARTEN)[number];

/**
 * Whether a stored value is an Art this version knows.
 *
 * @param value - The stored `art`.
 * @returns Whether it is.
 */
export const isArt = (value: unknown): value is Art => (ARTEN as readonly unknown[]).includes(value);

/** One end of a Zeitraum as it reads. */
export type PeriodEnd =
    /** Unbound, or bound and reporting nothing. */
    | { readonly kind: 'leer' }
    /** Its value is still awaited. */
    | { readonly kind: 'laedt' }
    /** Its value, its form or the Art does not read. */
    | { readonly kind: 'unlesbar' }
    /** A Zeitpunkt on the clock of a zone not known. */
    | { readonly kind: 'ohneZone' }
    /** A Kalendertag, counted from 1 January 1970. */
    | { readonly kind: 'day'; readonly day: number }
    /** A Tageszeit: ms after midnight on the clock. */
    | { readonly kind: 'time'; readonly time: number }
    /** A Zeitpunkt in ms. */
    | { readonly kind: 'moment'; readonly at: number };

/** Why a Zeitraum is ungültig, in the words of its Lagezeile. */
export type InvalidCause = 'bisVorVon' | 'gleich' | 'vonUnlesbar' | 'bisUnlesbar';

/** The Gültigkeit of a Zeitraum. */
export type PeriodValidity =
    | { readonly kind: 'gueltig' }
    | { readonly kind: 'nichtGesetzt' }
    | { readonly kind: 'ungueltig'; readonly cause: InvalidCause }
    /** An end is still awaited. */
    | { readonly kind: 'laedt' }
    /** An end needs the zone to read. */
    | { readonly kind: 'ohneZone' };

/** The value of an end that reads, as a number to compare: day, ms on the clock, or moment. */
const valueOf = (end: PeriodEnd): number | undefined => {
    switch (end.kind) {
        case 'day':
            return end.day;
        case 'time':
            return end.time;
        case 'moment':
            return end.at;
        default:
            return undefined;
    }
};

/**
 * The Gültigkeit of a Zeitraum, from its values alone (ADR-0137 Nr. 4).
 *
 * @param art - Its Art.
 * @param von - Von as it reads.
 * @param bis - Bis as it reads.
 * @returns The Gültigkeit.
 */
export function periodValidity(art: Art, von: PeriodEnd, bis: PeriodEnd): PeriodValidity {
    if (von.kind === 'unlesbar') {
        return { kind: 'ungueltig', cause: 'vonUnlesbar' };
    }
    if (bis.kind === 'unlesbar') {
        return { kind: 'ungueltig', cause: 'bisUnlesbar' };
    }
    if (von.kind === 'laedt' || bis.kind === 'laedt') {
        return { kind: 'laedt' };
    }
    if (von.kind === 'leer' || bis.kind === 'leer') {
        return { kind: 'nichtGesetzt' };
    }
    const first = valueOf(von);
    const last = valueOf(bis);
    if (first === undefined || last === undefined) {
        return { kind: 'ohneZone' };
    }
    if (first === last) {
        return art === 'kalendertage' ? { kind: 'gueltig' } : { kind: 'ungueltig', cause: 'gleich' };
    }
    return last < first && art !== 'tageszeiten' ? { kind: 'ungueltig', cause: 'bisVorVon' } : { kind: 'gueltig' };
}

/** What the Lage of a Zeitraum is computed from. */
export interface Period {
    readonly art: Art;
    readonly von: PeriodEnd;
    readonly bis: PeriodEnd;
    /** The chosen Wochentage of Tageszeiten, 0 = Sunday; none: every day. Empty: no day (also unreadable ones). */
    readonly weekdays?: readonly number[];
    /** Aktiv is bound and reads off. */
    readonly off: boolean;
}

/** A stretch of time from its start to its end (not counted in), in ms. */
export interface Span {
    readonly start: number;
    readonly end: number;
}

/** The Lage of a Zeitraum. */
export type PeriodLage =
    | { readonly kind: 'ungueltig'; readonly cause: InvalidCause }
    | { readonly kind: 'nichtGesetzt' }
    | { readonly kind: 'aus' }
    /** An end is still awaited. */
    | { readonly kind: 'laedt' }
    /** Valid, but without a known „now“ or zone what needs them cannot be told. */
    | { readonly kind: 'ohneJetzt' }
    | ({ readonly kind: 'laeuft' } & Span)
    | ({ readonly kind: 'geplant' } & Span)
    | ({ readonly kind: 'vorbei' } & Span)
    | { readonly kind: 'keinTag' };

/** The Wochentag of a calendar day, 0 = Sunday: 1 January 1970 was a Thursday. */
const weekdayOf = (day: number): number => (((day + 4) % 7) + 7) % 7;

/**
 * The last moment the clock of a zone shows a time: on the night it shows an hour twice the second time, else as
 * {@link momentOnClock}.
 */
function lastMomentOnClock(clock: number, zone: string): number {
    const before = clock - (clockAt(clock - DAY, zone) - (clock - DAY));
    const after = clock - (clockAt(clock + DAY, zone) - (clock + DAY));
    const shows = [before, after].filter(moment => clockAt(moment, zone) === clock);
    return shows.length ? Math.max(...shows) : momentOnClock(clock, zone);
}

/**
 * The run of Tageszeiten that starts on a calendar day.
 *
 * @param day - The calendar day of the beginning, in the zone.
 * @param von - Von, ms after midnight on the clock.
 * @param bis - Bis, ms after midnight on the clock; at or before Von the next day.
 * @param zone - The zone.
 * @returns Its span; empty where the clocks skip it.
 */
function runOn(day: number, von: number, bis: number, zone: string): Span {
    const endDay = bis > von ? day : day + 1;
    return { start: momentOnClock(day * DAY + von, zone), end: lastMomentOnClock(endDay * DAY + bis, zone) };
}

/**
 * The span of a valid Zeitraum of Kalendertage or Zeitpunkte in a zone.
 *
 * @param von - Von.
 * @param bis - Bis.
 * @param zone - The widget's zone.
 * @returns Its span: Kalendertage up to the start of the day after Bis.
 */
export function spanOf(von: PeriodEnd, bis: PeriodEnd, zone: string): Span | undefined {
    if (von.kind === 'day' && bis.kind === 'day') {
        return { start: startOfDay(von.day, zone), end: startOfDay(bis.day + 1, zone) };
    }
    if (von.kind === 'moment' && bis.kind === 'moment') {
        return { start: von.at, end: bis.at };
    }
    return undefined;
}

/**
 * The Lage of Tageszeiten at a moment: the run that holds it, else the next one on a chosen day.
 *
 * @param von - Von, ms after midnight on the clock.
 * @param bis - Bis.
 * @param days - The chosen Wochentage.
 * @param now - The widget's „now“ and zone.
 * @returns The Lage.
 */
function timesLage(von: number, bis: number, days: readonly number[], now: Now): PeriodLage {
    if (!days.length) {
        return { kind: 'keinTag' };
    }
    const today = Math.floor(clockAt(now.at, now.zone) / DAY);
    for (let day = today - 1; day <= today + 8; day++) {
        if (days.includes(weekdayOf(day))) {
            const run = runOn(day, von, bis, now.zone);
            if (run.start < run.end && now.at < run.end) {
                return run.start <= now.at ? { kind: 'laeuft', ...run } : { kind: 'geplant', ...run };
            }
        }
    }
    return { kind: 'keinTag' };
}

/** Every Wochentag: Tageszeiten without Wochentage run daily. */
const DAILY: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

/**
 * The Lage of a Zeitraum (ADR-0137 Nr. 5, ADR-0138 Nachtrag).
 *
 * @param period - Von, Bis, Wochentage and Aktiv.
 * @param now - The widget's „now“ in its zone; none while it is not known.
 * @returns The Lage.
 */
export function periodLage(period: Period, now: Now | undefined | null): PeriodLage {
    const { art, von, bis, weekdays, off } = period;
    const validity = periodValidity(art, von, bis);
    if (validity.kind === 'ungueltig' || validity.kind === 'nichtGesetzt' || validity.kind === 'laedt') {
        return validity;
    }
    if (off) {
        return { kind: 'aus' };
    }
    if (validity.kind === 'ohneZone' || !now) {
        return { kind: 'ohneJetzt' };
    }
    if (von.kind === 'time' && bis.kind === 'time') {
        return timesLage(von.time, bis.time, weekdays ?? DAILY, now);
    }
    const span = spanOf(von, bis, now.zone);
    if (!span) {
        return { kind: 'ohneJetzt' };
    }
    if (now.at < span.start) {
        return { kind: 'geplant', ...span };
    }
    return now.at < span.end ? { kind: 'laeuft', ...span } : { kind: 'vorbei', ...span };
}

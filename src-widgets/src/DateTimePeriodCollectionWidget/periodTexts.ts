/**
 * The words of the Zeitraum (ADR-0138 Nr. 9 with its Nachtrag): the Lagezeile in its two parts and the values of
 * Von and Bis.
 *
 * @module DateTimePeriodCollectionWidget/periodTexts
 * @remarks
 * - **Values:** a Kalendertag as its date without a zone („Thu, Sep 3“), a Tageszeit as its clock digits by the
 *   Stundenformat, a Zeitpunkt as date and time on the clock of the widget's zone.
 * - **Lagezeile:** läuft „Läuft bis ‹Bis›“ · „noch ‹Dauer›“; geplant „Geplant ab ‹Von›“ · „in ‹Abstand› · ‹Länge›“;
 *   vorbei „Vorbei“ · „endete ‹Bis›“; an keinem Tag, aus, nicht gesetzt alone; ungültig „Ungültig“ · its cause.
 *   Tageszeiten add „täglich“ or the short text of their Wochentage to läuft and geplant. Without a known now only
 *   the Lagen that need no clock stand, the others „–“ (empty while it is awaited).
 * - **Durations:** under a day in hours and minutes, as the family writes a duration (`lib/datetime/durationText`);
 *   from a day on in whole days. The Abstand of geplant from a day on is the calendar day's word of `Intl`
 *   („tomorrow“, „in 3 days“).
 *
 * Pure, but for the catalog.
 */
import { calendarDayOf, dateOf } from '../lib/datetime/calendarDay';
import { durationText } from '../lib/datetime/durationText';
import { DAY, MINUTE } from '../lib/datetime/durations';
import { formatterOf } from '../lib/datetime/formatters';
import type { Reported } from '../lib/datetime/missing';
import type { Now } from '../lib/datetime/now';
import { timeText } from '../lib/datetime/timeAndDate';
import { weekdaysText } from '../lib/datetime/weekdays';
import { translate } from '../lib/translate';
import type { Art, InvalidCause, PeriodEnd, PeriodLage } from './periodLage';

import type { DateTimeClockFieldsRxData } from '../types/field-definitions/date-time-fields';

/** What the words of a Zeitraum are written by. */
export interface PeriodTextSettings {
    readonly lang: string;
    /** The stored Stundenformat. */
    readonly hours: DateTimeClockFieldsRxData['stundenformat'];
    /** The Wochenbeginn, 0 = Sunday. */
    readonly weekStart: number;
}

/** The date of a day or a moment: short weekday, day and short month. */
const dateFormatOf = (lang: string, timeZone: string): Intl.DateTimeFormat =>
    formatterOf(lang, { weekday: 'short', day: 'numeric', month: 'short', timeZone });

/** A time of day as the widget writes it. */
const clockText = (at: number, zone: string, settings: PeriodTextSettings): string =>
    timeText(at, zone, { data: { stundenformat: settings.hours }, lang: settings.lang });

/**
 * The value of an end that reads.
 *
 * @param end - The end.
 * @param zone - The widget's zone; none while it is not known.
 * @param settings - What the words are written by.
 * @returns The text; none for an end without a value, or a Zeitpunkt without the zone.
 */
export function valueText(end: PeriodEnd, zone: string | undefined, settings: PeriodTextSettings): string | undefined {
    switch (end.kind) {
        case 'day':
            return dateFormatOf(settings.lang, 'UTC').format(dateOf(end.day));
        case 'time':
            // A Tageszeit is its clock digits: ms after midnight on no zone's clock.
            return clockText(end.time, 'UTC', settings);
        case 'moment':
            return zone === undefined
                ? undefined
                : `${dateFormatOf(settings.lang, zone).format(end.at)}, ${clockText(end.at, zone, settings)}`;
        default:
            return undefined;
    }
}

/** Whole days in their long unit, „1 day“, „3 days“. */
const daysText = (days: number, lang: string): string => formatterOfUnit(lang, 'day').format(days);

/** The unit formatters by language and unit, each made once. */
const unitFormatters = new Map<string, Intl.NumberFormat>();

/** A formatter of a unit in its long form. */
function formatterOfUnit(lang: string, unit: 'day' | 'week'): Intl.NumberFormat {
    const key = `${lang} ${unit}`;
    let known = unitFormatters.get(key);
    if (!known) {
        known = new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay: 'long' });
        unitFormatters.set(key, known);
    }
    return known;
}

/** A duration under a day, in hours and minutes. */
const shortDuration = (ms: number, lang: string, rounding: 'up' | 'down'): string =>
    durationText(ms, { lang, smallest: 'minute', rounding });

/**
 * How long a running Zeitraum still runs: under a day in hours and minutes rounded up, else in whole days.
 *
 * @param ms - The time left in ms.
 * @param lang - The language.
 * @returns The text.
 */
const leftText = (ms: number, lang: string): string =>
    ms < DAY ? shortDuration(ms, lang, 'up') : daysText(Math.floor(ms / DAY), lang);

/**
 * How long a Zeitraum is: under a day in hours and minutes, else in days and what is left of the last one.
 *
 * @param ms - Its length in ms.
 * @param lang - The language.
 * @returns The text.
 */
const lengthText = (ms: number, lang: string): string => {
    if (ms < DAY) {
        return shortDuration(ms, lang, 'up');
    }
    const days = Math.floor(ms / DAY);
    const rest = ms - days * DAY;
    return rest >= MINUTE ? `${daysText(days, lang)} ${shortDuration(rest, lang, 'up')}` : daysText(days, lang);
};

/** The relative words of a day by language, each made once. */
const relativeFormatters = new Map<string, Intl.RelativeTimeFormat>();

/**
 * How far a beginning lies ahead: under a day „in“ hours and minutes, else the calendar day's word.
 *
 * @param start - The beginning in ms.
 * @param now - The widget's „now“ in its zone.
 * @param lang - The language.
 * @returns The text.
 */
function aheadText(start: number, now: Now, lang: string): string {
    const ms = start - now.at;
    if (ms < DAY) {
        return translate('datetime_lage_in', shortDuration(ms, lang, 'up'));
    }
    let relative = relativeFormatters.get(lang);
    if (!relative) {
        relative = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
        relativeFormatters.set(lang, relative);
    }
    return relative.format(calendarDayOf(start, now.zone) - calendarDayOf(now.at, now.zone), 'day');
}

/** The cause of ungültig in words. */
const CAUSES: Readonly<Record<InvalidCause, string>> = {
    bisVorVon: 'datetime_ursache_bis_vor_von',
    gleich: 'datetime_ursache_gleich',
    vonUnlesbar: 'datetime_ursache_von_unlesbar',
    bisUnlesbar: 'datetime_ursache_bis_unlesbar',
};

/** The Lagezeile in its two parts. */
export interface Lagezeile {
    /** The first part, the Hauptanzeige. */
    readonly first: string;
    /** `neutral`: aus, vorbei, nicht gesetzt in the Neutralstufe; `value`: in the Werttext. */
    readonly firstTone: 'value' | 'neutral';
    /** The usual second part; the Stellmeldung takes its place. */
    readonly second: string;
    /** The cause of ungültig: a Stellmeldung of the second part. */
    readonly cause?: string;
}

/** What the Lagezeile is written from besides the Lage. */
export interface LagezeileInput {
    readonly art: Art | undefined;
    readonly von: PeriodEnd;
    readonly bis: PeriodEnd;
    /** The Wochentage of Tageszeiten; none: every day. */
    readonly weekdays?: readonly number[];
    /** The widget's „now“: none while it is awaited, `null` once it is missing. */
    readonly now: Reported<Now>;
}

/**
 * The Lagezeile of a Zeitraum.
 *
 * @param lage - Its Lage.
 * @param input - Von, Bis, Wochentage and „now“.
 * @param settings - What the words are written by.
 * @returns Its two parts.
 */
export function lagezeile(lage: PeriodLage, input: LagezeileInput, settings: PeriodTextSettings): Lagezeile {
    const { lang } = settings;
    const { now } = input;
    const zone = now ? now.zone : undefined;
    const plain = (first: string, firstTone: Lagezeile['firstTone'] = 'value'): Lagezeile => ({
        first,
        firstTone,
        second: '',
    });
    /** Tageszeiten add „täglich“ or the short text of their Wochentage. */
    const withDays = (first: string): string =>
        input.art === 'tageszeiten'
            ? `${first} · ${
                  input.weekdays
                      ? weekdaysText(input.weekdays, lang, settings.weekStart)
                      : translate('datetime_wochentage_taeglich')
              }`
            : first;
    switch (lage.kind) {
        case 'ungueltig':
            return { ...plain(translate('datetime_lage_ungueltig')), cause: translate(CAUSES[lage.cause]) };
        case 'nichtGesetzt':
            return plain(translate('datetime_stellmeldung_nicht_gesetzt'), 'neutral');
        case 'aus':
            return plain(translate('datetime_lage_aus'), 'neutral');
        case 'laedt':
            return plain('');
        case 'ohneJetzt':
            return plain(now === undefined ? '' : '–');
        case 'keinTag':
            return plain(translate('datetime_lage_kein_tag'));
        case 'laeuft':
            return {
                first: withDays(translate('datetime_lage_laeuft', valueText(input.bis, zone, settings) ?? '–')),
                firstTone: 'value',
                second: now ? translate('datetime_lage_noch', leftText(lage.end - now.at, lang)) : '',
            };
        case 'geplant': {
            const length =
                input.von.kind === 'day' && input.bis.kind === 'day'
                    ? daysText(input.bis.day - input.von.day + 1, lang)
                    : lengthText(lage.end - lage.start, lang);
            return {
                first: withDays(translate('datetime_lage_geplant', valueText(input.von, zone, settings) ?? '–')),
                firstTone: 'value',
                second: now ? `${aheadText(lage.start, now, lang)} · ${length}` : '',
            };
        }
        case 'vorbei':
            return {
                first: translate('datetime_lage_vorbei'),
                firstTone: 'neutral',
                second: translate('datetime_lage_endete', valueText(input.bis, zone, settings) ?? '–'),
            };
    }
}

/**
 * How a widget of the date-and-time family writes and reads out its times and its date, by its own fields: every
 * time by the Stundenformat (ADR-0129), the date by Datumsformat and Datumsmuster (ADR-0128). Also what a time is
 * drawn in and the widths of its Ziffernplätze ({@link module:widgets/families/datetime/shared/Digits}).
 *
 * @module widgets/families/datetime/shared/timeAndDate
 * @remarks
 * It knows the fields of the group „Uhr und Datum“ it reads, the language and the date format of ioBroker,
 * nothing of a type: how a type arranges its clock is its own. No React.
 */
import type { DateTimeClockFieldsRxData } from '@/types/field-definitions/date-time-fields';
import { translate } from '@/core/util/translate';
import { calendarDayOf } from './calendarDay';
import { formatDate, type DateFormat } from './dateFormat';
import type { Now } from '@/widgets/families/shared/now';
import type { MeasuredTexts } from './textWidths';
import { formatTimeOfDay, has12Hours, timeOfDayParts, type TimeOfDayFormat, type TimeOfDayParts } from './timeOfDay';

/** What every text of a time is drawn in: the theme's regular weight, digits on one line (ADR-0129). */
export const TIME_TEXT = {
    fontWeight: 'fontWeightRegular',
    fontVariantNumeric: 'lining-nums tabular-nums',
} as const;

/** The digits of a Tageszeit one sets, large and light: the Uhrzeit-Steller's and the Wecker's (ADR-0136 Nachtrag 2026-12-13). */
export const SET_TIME_TEXT = { ...TIME_TEXT, fontWeight: 'fontWeightLight' } as const;

/** What a widget writes its times and its date by. */
export interface TimeAndDateSettings {
    /** Its fields, read through the Lese-Naht. */
    readonly data: DateTimeClockFieldsRxData;
    /** The language of the widget. */
    readonly lang: string;
    /** The date format of ioBroker; empty while none is set. */
    readonly systemDate?: string;
}

/**
 * How every time in the widget is written.
 *
 * @param settings - What the widget writes by.
 * @param settings.data - Its fields.
 * @param settings.lang - Its language.
 * @returns The format, without the zone.
 */
export const timeFormatOf = ({ data, lang }: TimeAndDateSettings): Omit<TimeOfDayFormat, 'zone'> => ({
    lang,
    hours: data.stundenformat,
});

/**
 * Writes a time of day as the widget does.
 *
 * @param at - The time in ms.
 * @param zone - The IANA name of the zone.
 * @param settings - What the widget writes by.
 * @returns The text, e.g. „14:05“ or „2:05 PM“.
 */
export const timeText = (at: number, zone: string, settings: TimeAndDateSettings): string =>
    formatTimeOfDay(at, { ...timeFormatOf(settings), zone });

/**
 * Writes a time of day as the widget does, in parts, for a clock that draws each in its own size.
 *
 * @param at - The time in ms.
 * @param zone - The IANA name of the zone.
 * @param settings - What the widget writes by.
 * @returns Hours and minutes, the seconds, AM or PM and whether it stands first.
 */
export const timeParts = (at: number, zone: string, settings: TimeAndDateSettings): TimeOfDayParts =>
    timeOfDayParts(at, { ...timeFormatOf(settings), zone });

/**
 * Whether the widget writes its times with AM and PM.
 *
 * @param settings - What the widget writes by.
 * @returns Whether it does.
 */
export const hasPeriod = (settings: TimeAndDateSettings): boolean => has12Hours(timeFormatOf(settings));

/**
 * How the widget writes its date.
 *
 * @param settings - What the widget writes by.
 * @param settings.data - Its fields.
 * @param settings.lang - Its language.
 * @param settings.systemDate - The date format of ioBroker.
 * @param short - Whether names are shortened, where the format has a short form.
 * @returns The format.
 */
export const dateFormatOf = ({ data, lang, systemDate }: TimeAndDateSettings, short = false): DateFormat => ({
    lang,
    name: data.datumsformat,
    pattern: data.datumsmuster,
    system: systemDate,
    short,
});

/**
 * Writes a date as the widget does.
 *
 * @param day - The calendar day (`widgets/families/datetime/shared/calendarDay`).
 * @param settings - What the widget writes by.
 * @param short - Whether names are shortened, where the format has a short form.
 * @returns The text, e.g. „Freitag, 4. September“.
 */
export const dateText = (day: number, settings: TimeAndDateSettings, short = false): string =>
    formatDate(day, dateFormatOf(settings, short));

/**
 * The time of day for a screen reader, without seconds.
 *
 * @param now - The time and its zone; `null`: there is none.
 * @param settings - What the widget writes by.
 * @returns The text.
 */
export const spokenTime = (now: Now | null, settings: TimeAndDateSettings): string =>
    now ? timeText(now.at, now.zone, settings) : translate('datetime_vorlesen_keine_uhrzeit');

/**
 * The whole date for a screen reader, whatever the Datumsformat.
 *
 * @param now - The time and its zone.
 * @param now.at - The time in ms.
 * @param now.zone - The IANA name of the zone.
 * @param lang - The language of the widget.
 * @returns The text.
 */
export const spokenDate = ({ at, zone }: Now, lang: string): string =>
    formatDate(calendarDayOf(at, zone), { lang, name: 'langJahr' });

const DIGITS = [...'0123456789'];

/** A morning and an evening. */
const HALVES = [Date.UTC(2026, 0, 1, 9), Date.UTC(2026, 0, 1, 21)];

/**
 * The widths a time consists of: a Ziffernplatz, how far digits reach out of theirs, the colon and how far it rises to
 * the middle of the digits, AM or PM.
 */
export type TimeText = 'digit' | 'digitLeft' | 'digitRight' | 'colon' | 'colonRise' | 'period';

/** Those of them digits are drawn by ({@link module:widgets/families/datetime/shared/Digits}). */
export type DigitsText = Exclude<TimeText, 'colon' | 'period'>;

/** The sizes of a time at Maßstab 1, in px. */
export interface TimeSizes {
    /** Of hours and minutes. */
    readonly digits: number;
    /** Of AM and PM. */
    readonly period: number;
    /** What hours and minutes are drawn in; left out: as every time. */
    readonly text?: typeof TIME_TEXT | typeof SET_TIME_TEXT;
}

/**
 * The texts the width of a time consists of, for whoever draws its digits in Ziffernplätze. AM and PM are
 * measured whatever the Stundenformat: the names of the texts stay the same.
 *
 * @param settings - What the widget writes by.
 * @param settings.lang - Its language.
 * @param sizes - The sizes the texts are drawn in.
 * @returns The texts.
 */
export const timeTexts = ({ lang }: TimeAndDateSettings, sizes: TimeSizes): MeasuredTexts<TimeText> => ({
    digit: { texts: () => DIGITS, font: sizes.digits, sx: sizes.text ?? TIME_TEXT, fixed: 0.7 },
    digitLeft: { texts: () => DIGITS, font: sizes.digits, sx: sizes.text ?? TIME_TEXT, reach: 'left', fixed: 0 },
    digitRight: { texts: () => DIGITS, font: sizes.digits, sx: sizes.text ?? TIME_TEXT, reach: 'right', fixed: 0 },
    colon: { texts: () => [':'], font: sizes.digits, sx: sizes.text ?? TIME_TEXT, fixed: 0.26 },
    // Capitals are as high as the digits; a canvas would measure the old-style digits of some fonts instead.
    colonRise: { texts: () => ['H', ':'], font: sizes.digits, sx: sizes.text ?? TIME_TEXT, reach: 'up', fixed: 0.1 },
    period: {
        texts: () => HALVES.map(at => timeOfDayParts(at, { lang, zone: 'UTC', hours: 'h12' }).period ?? ''),
        font: sizes.period,
        sx: TIME_TEXT,
        fixed: 1.7,
    },
});

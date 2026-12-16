/**
 * The words of the Kalender: a day in words, the Zeitangabe of a row of the Tagesdetails.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarTexts
 * @remarks
 * The head line follows the language, not `datumsformat` (spec „Was gespeichert wird“). Pure.
 */
import { daysOf, lacksEnd, type Appointment } from '@/widgets/families/datetime/shared/appointments';
import { dateOf } from '@/widgets/families/datetime/shared/calendarDay';
import { weekdayOf } from '@/widgets/families/datetime/shared/monthModel';
import { formatDate } from '@/widgets/families/datetime/shared/dateFormat';
import { formatterOf } from '@/widgets/families/datetime/shared/formatters';
import { formatTimeOfDay, type TimeOfDayFormat } from '@/widgets/families/datetime/shared/timeOfDay';
import { framedDateText, framedWeekdayName } from '@/widgets/families/datetime/shared/framedUnits';
import { countedText } from '@/widgets/families/shared/countedText';
import type { MeasuredTexts } from '@/widgets/families/datetime/shared/textWidths';
import { translate } from '@/core/util/translate';

/** The widths of the Kalender's texts in em that its plan counts with (`calendarPlan`). */
export interface CalendarTextWidths {
    /** The longest day in words in full, with a year: „Donnerstag, 30. September 2027“. */
    readonly dayLong: number;
    /** The longest day in words short, with a year: „Do., 30. Sept. 2027“. */
    readonly dayShort: number;
    /** What follows the day in the head line at its longest: „ · “ and the longest Stellmeldung or count. */
    readonly after: number;
    /** The longest Zeitangabe of a row: „bis Do., 10. Dez.“. */
    readonly when: number;
}

/** The widths while nothing is measured, and for the start size: wide enough for every language. */
export const CALENDAR_FIXED_WIDTHS: CalendarTextWidths = { dayLong: 18, dayShort: 12, after: 13.5, when: 10 };

/** From so many days on, „bis“ names the date: a weekday would be the Blicktag's or lie behind it. */
const WEEK = 7;

/**
 * A day in words, „Mittwoch, 9. Dezember“ or short „Mi., 9. Dez.“; the year only outside the year of today.
 *
 * @param day - The calendar day.
 * @param lang - The language.
 * @param today - Today in the zone of the widget; none while it is not known: then the year stands.
 * @param form - In full or short, as the plan has room for.
 * @param framed - In full after a framing word, its weekday in the case the word asks for (ru „до четверга“).
 * @returns The text.
 */
export function dayInWords(
    day: number,
    lang: string,
    today: number | undefined,
    form: 'lang' | 'kurz' = 'lang',
    framed = false,
): string {
    const year = today === undefined || dateOf(today).getUTCFullYear() !== dateOf(day).getUTCFullYear();
    const name = form === 'lang' ? 'long' : 'short';
    const formatter = formatterOf(lang, {
        weekday: name,
        day: 'numeric',
        month: name,
        ...(year && { year: 'numeric' }),
        timeZone: 'UTC',
    });
    return framed && form === 'lang' ? framedDateText(formatter, dateOf(day)) : formatter.format(dateOf(day));
}

/**
 * The Zeitangabe of a row of the Tagesdetails, from the Blicktag (spec „Kalender“, table „Zeitangabe einer Zeile“):
 * the beginning of a timed Termin that begins on it, „bis“ the end of one that began before and ends on it,
 * „ganztägig“ on the only or last day of an all-day one, „bis“ the last day of one that runs on past it — its weekday,
 * from seven days on its date. After „bis“ never stands „morgen“. The Stundenformat holds, the Datumsformat does not.
 *
 * @param appointment - The Termin, lying on the day.
 * @param day - The Blicktag.
 * @param format - How a time of day is written, in the zone of the widget.
 * @returns The text, e.g. „14:30“, „bis 15:30“, „ganztägig“ or „bis Do“.
 */
export const rowWhen = (appointment: Appointment, day: number, format: TimeOfDayFormat): string =>
    whenOf(appointment, day, format, until =>
        until.ahead < WEEK
            ? formatDate(until.day, { lang: format.lang, name: 'muster', pattern: 'ddd' })
            : formatDate(until.day, { lang: format.lang, name: 'kurz' }),
    );

/**
 * The Zeitangabe of a row as a screen reader reads it (ADR-0143 Nr. 8): as {@link rowWhen}, a later day written out
 * — its whole weekday, from seven days on its weekday, day and month, the year only outside the year of today.
 *
 * @param appointment - The Termin, lying on the day.
 * @param day - The Blicktag.
 * @param format - How a time of day is written, in the zone of the widget.
 * @param today - Today in the zone of the widget; none while it is not known: then the year stands.
 * @returns The text, e.g. „bis Donnerstag“ or „bis Donnerstag, 17. September“.
 */
export const rowWhenSaid = (
    appointment: Appointment,
    day: number,
    format: TimeOfDayFormat,
    today: number | undefined,
): string =>
    whenOf(appointment, day, format, until =>
        until.ahead < WEEK
            ? framedWeekdayName(weekdayOf(until.day))
            : dayInWords(until.day, format.lang, today, 'lang', true),
    );

/** The Zeitangabe of a row, a later day after „bis“ written as `later` writes it. */
function whenOf(
    appointment: Appointment,
    day: number,
    format: TimeOfDayFormat,
    later: (until: { readonly day: number; readonly ahead: number }) => string,
): string {
    const { zone } = format;
    const { firstDay, lastDay } = daysOf(appointment, zone);
    const timed = 'start' in appointment;
    if (timed && (firstDay === day || lacksEnd(appointment))) {
        return formatTimeOfDay(appointment.start, format);
    }
    if (lastDay === day) {
        return timed
            ? translate('datetime_bis', formatTimeOfDay(appointment.end, format))
            : translate('datetime_ganztaegig');
    }
    return translate('datetime_bis', later({ day: lastDay, ahead: lastDay - day }));
}

/**
 * Whether a Termin is over.
 *
 * @param appointment - The Termin.
 * @param now - The time and today of the widget.
 * @param now.at - The time in ms.
 * @param now.today - Today in the zone of the widget.
 * @returns Whether it has ended.
 */
export const isOver = (appointment: Appointment, now: { readonly at: number; readonly today: number }): boolean =>
    'start' in appointment ? appointment.end <= now.at : appointment.lastDay < now.today;

/** A day of every month on every weekday, with a two-digit day: from 22 to 28 of each month of 2027. */
const EVERY_DAY_NAME: readonly number[] = Array.from({ length: 12 * 7 }, (_, index) =>
    Math.floor(Date.UTC(2027, Math.floor(index / 7), 22 + (index % 7)) / 86_400_000),
);

/** The counts of Termine whose words are measured: every plural form of the languages. */
const COUNTS: readonly number[] = [2, 3, 5, 10, 21, 22, 25];

/** The Stellmeldungen of the Kalender (ADR-0143 no. 4). */
const MELDUNGEN: readonly string[] = [
    'datetime_stellmeldung_nicht_gespeichert',
    'datetime_stellmeldung_wahl_unlesbar',
    'datetime_stellmeldung_zeitzone_unbekannt',
];

/**
 * The texts of the Kalender its plan counts with, as the widget measures them: each at its longest in the language,
 * so the size never follows the day, the month or a state.
 *
 * @param lang - The language.
 * @param hours - The Stundenformat.
 * @returns The texts by the names of their widths.
 */
export function calendarTexts(lang: string, hours: unknown): MeasuredTexts<keyof CalendarTextWidths> {
    const format: TimeOfDayFormat = { lang, hours, zone: 'UTC' };
    return {
        dayLong: {
            texts: () => EVERY_DAY_NAME.map(day => dayInWords(day, lang, undefined, 'lang')),
            font: 14,
            fixed: CALENDAR_FIXED_WIDTHS.dayLong,
        },
        dayShort: {
            texts: () => EVERY_DAY_NAME.map(day => dayInWords(day, lang, undefined, 'kurz')),
            font: 14,
            fixed: CALENDAR_FIXED_WIDTHS.dayShort,
        },
        after: {
            texts: () => [
                ...MELDUNGEN.map(key => `\u00a0· ${translate(key)}`),
                ...COUNTS.map(count => `\u00a0· ${countedText('datetime_kalender_termine', count, lang)}`),
            ],
            font: 14,
            fixed: CALENDAR_FIXED_WIDTHS.after,
        },
        when: {
            texts: () => [
                translate('datetime_ganztaegig'),
                translate('datetime_bis', formatTimeOfDay(Date.UTC(2027, 0, 1, 23, 59), format)),
                formatTimeOfDay(Date.UTC(2027, 0, 1, 23, 59), format),
                ...EVERY_DAY_NAME.map(day => translate('datetime_bis', formatDate(day, { lang, name: 'kurz' }))),
                ...EVERY_DAY_NAME.slice(0, 7).map(day =>
                    translate('datetime_bis', formatDate(day, { lang, name: 'muster', pattern: 'ddd' })),
                ),
            ],
            font: 13,
            fixed: CALENDAR_FIXED_WIDTHS.when,
        },
    };
}

/**
 * The words of the Kalender: a day in words, the Zeitangabe of a row of the Tagesdetails.
 *
 * @module DateTimeCalendarCollectionWidget/calendarTexts
 * @remarks
 * The head line follows the language, not `datumsformat` (spec „Was gespeichert wird“). Pure.
 */
import { daysOf, lacksEnd, type Appointment } from '../lib/datetime/appointments';
import { dateOf } from '../lib/datetime/calendarDay';
import { formatDate } from '../lib/datetime/dateFormat';
import { formatterOf } from '../lib/datetime/formatters';
import { formatTimeOfDay, type TimeOfDayFormat } from '../lib/datetime/timeOfDay';
import { translate } from '../lib/translate';

/** From so many days on, „bis“ names the date: a weekday would be the Blicktag's or lie behind it. */
const WEEK = 7;

/**
 * A day in words, „Mittwoch, 9. Dezember“; the year only outside the year of today.
 *
 * @param day - The calendar day.
 * @param lang - The language.
 * @param today - Today in the zone of the widget; none while it is not known: then the year stands.
 * @returns The text.
 */
export function dayInWords(day: number, lang: string, today: number | undefined): string {
    const year = today === undefined || dateOf(today).getUTCFullYear() !== dateOf(day).getUTCFullYear();
    return formatterOf(lang, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        ...(year && { year: 'numeric' }),
        timeZone: 'UTC',
    }).format(dateOf(day));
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
export function rowWhen(appointment: Appointment, day: number, format: TimeOfDayFormat): string {
    const { lang, zone } = format;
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
    const until =
        lastDay - day < WEEK
            ? formatDate(lastDay, { lang, name: 'muster', pattern: 'ddd' })
            : formatDate(lastDay, { lang, name: 'kurz' });
    return translate('datetime_bis', until);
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

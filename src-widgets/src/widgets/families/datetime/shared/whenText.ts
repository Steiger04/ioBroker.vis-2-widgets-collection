/**
 * The Zeitangabe of an appointment: when it is, in front of its title (ADR-0130).
 *
 * @module widgets/families/datetime/shared/whenText
 * @remarks
 * The nearer it is, the less date it carries. The Datumsformat of the widget does not apply to it, its
 * Stundenformat does. After „bis“ never stands „morgen“: Polish would need another case.
 */
import { translate } from '@/core/util/translate';
import { daysOf, lacksEnd, type Appointment } from './appointments';
import { calendarDayOf } from './calendarDay';
import { formatDate, longestDate } from './dateFormat';
import { DAY } from '@/widgets/families/shared/durations';
import type { Now } from '@/widgets/families/shared/now';
import { formatTimeOfDay, longestTimes, type TimeOfDayFormat } from './timeOfDay';

/** From so many days on a weekday would be today's or lie behind it. */
const WEEK = 7;

/** How a Zeitangabe is written. */
export interface WhenFormat extends Omit<TimeOfDayFormat, 'zone'> {
    /** Whether it is read aloud: nothing is shortened then. */
    readonly spoken?: boolean;
}

/** „heute“ for 0, „morgen“ for 1, as the browser says it. */
const wordOf = (days: number, lang: string): string =>
    new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(days, 'day');

const untilText = (end: string): string => translate('datetime_bis', end);

/**
 * „bis 10. September“, as it is read aloud. A whole weekday would need another case in Polish and in Russian, a date
 * does not; Italian elides its article before otto and undici.
 *
 * @param day - The calendar day.
 * @param lang - The language.
 * @returns The text.
 */
export const spokenUntil = (day: number, lang: string): string =>
    translate('datetime_vorlesen_bis_tag', formatDate(day, { lang, name: 'lang', weekday: false })).replace(
        / al (?=(8|11) )/,
        " all'",
    );

const weekdayOf = (day: number, lang: string, pattern = 'ddd'): string =>
    formatDate(day, { lang, name: 'muster', pattern });

/**
 * Writes the Zeitangabe of an appointment that is not over.
 *
 * @param appointment - The appointment.
 * @param now - The time and the zone of the widget.
 * @param now.at - The time.
 * @param now.zone - The zone.
 * @param format - How it is written.
 * @returns The text, e.g. „14:30“, „bis Do“ or „morgen 09:05“; one without an end keeps its time.
 */
export function whenText(appointment: Appointment, { at, zone }: Now, format: WhenFormat): string {
    const { lang, spoken } = format;
    const today = calendarDayOf(at, zone);
    const { firstDay, lastDay } = daysOf(appointment, zone);
    const timed = 'start' in appointment;
    const dayText = (day: number): string =>
        day - today < WEEK
            ? weekdayOf(day, lang, spoken ? 'dddd' : 'ddd')
            : formatDate(day, { lang, name: spoken ? 'lang' : 'kurz' });
    const untilDay = (day: number): string => (spoken ? spokenUntil(day, lang) : untilText(dayText(day)));
    const timeText = (time: number): string => formatTimeOfDay(time, { ...format, zone });

    if (timed ? appointment.start <= at : firstDay <= today) {
        if (timed && lacksEnd(appointment)) {
            // It begins in the minute it lasts, it does not run until its end.
            return timeText(appointment.start);
        }
        if (timed && appointment.end - at < DAY) {
            return untilText(timeText(appointment.end));
        }
        return !timed && lastDay === today ? wordOf(0, lang) : untilDay(lastDay);
    }

    const days = firstDay - today;
    const day = days > 1 ? dayText(firstDay) : wordOf(days, lang);
    if (!timed || days >= WEEK) {
        return day;
    }
    return days ? [day, timeText(appointment.start)].join(spoken ? ', ' : ' ') : timeText(appointment.start);
}

/**
 * The longest Zeitangaben, for whoever measures their width.
 *
 * @param format - How they are written.
 * @returns The parts of one that ends in a date and of one that ends in a time, each with everything it may
 *   read.
 */
export function longestWhen(format: WhenFormat): { readonly whenDay: string[][]; readonly whenTime: string[][] } {
    const { lang } = format;
    const until = untilText('');
    return {
        whenDay: [[until], ...longestDate({ lang, name: 'kurz' })],
        whenTime: [
            [until, `${wordOf(1, lang)} `, ...Array.from({ length: WEEK }, (_day, day) => `${weekdayOf(day, lang)} `)],
            longestTimes(format),
        ],
    };
}

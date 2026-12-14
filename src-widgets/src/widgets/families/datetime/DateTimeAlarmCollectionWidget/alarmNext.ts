/**
 * The Nächste-Zeile of the Wecker (ADR-0136 no. 8): the day of its Nächstes Auftreten and, under 24 hours, how far it
 * is ahead.
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/alarmNext
 * @remarks
 * The day is „heute“ or „morgen“ as `Intl` words it, else the name of the weekday; under 24 hours the Abstand
 * follows as the Zeitpunkte write it ahead, hours and minutes (`widgets/families/datetime/shared/durationText`). Counted by the minute: the
 * minute the alarm stands in has begun, so its next occurrence lies ahead; the text changes only on the change of
 * the minute. Pure, but for the catalog.
 */
import { translate } from '@/core/util/translate';
import { calendarDayOf } from '@/widgets/families/datetime/shared/calendarDay';
import { DAY, MINUTE } from '@/widgets/families/datetime/shared/durations';
import { durationText } from '@/widgets/families/datetime/shared/durationText';
import type { Now } from '@/widgets/families/datetime/shared/now';
import { weekdayName } from '@/widgets/families/datetime/shared/weekdays';
import { nextOccurrence } from '@/widgets/families/datetime/shared/zoneClock';

/** The Wochentag of a calendar day, 0 = Sunday: 1 January 1970 was a Thursday. */
const weekdayOf = (day: number): number => (((day + 4) % 7) + 7) % 7;

/**
 * The Nächste-Zeile.
 *
 * @param minutes - The Tageszeit in minutes after midnight.
 * @param days - Its Wochentage, 0 = Sunday; none: every day; empty: no day.
 * @param now - The widget's „now“ and zone.
 * @param lang - The language.
 * @returns The text, e.g. „morgen · in 16 Std. 25 Min.“ or „Montag“; empty on no day.
 */
export const nextLineText = (minutes: number, days: readonly number[] | undefined, now: Now, lang: string): string =>
    worded(minutes, days, now, lang, false);

/**
 * The Nächste-Zeile as a screen reader reads it (ADR-0143 Nr. 8): the Abstand in long
 * units after the catalog's „in“.
 *
 * @param minutes - The Tageszeit in minutes after midnight.
 * @param days - Its Wochentage, 0 = Sunday; none: every day; empty: no day.
 * @param now - The widget's „now“ and zone.
 * @param lang - The language.
 * @returns The text, e.g. „morgen, in 16 Stunden 25 Minuten“ or „Montag“; empty on no day.
 */
export const nextLineSaid = (minutes: number, days: readonly number[] | undefined, now: Now, lang: string): string =>
    worded(minutes, days, now, lang, true);

/** The Nächste-Zeile, shown or read aloud. */
function worded(minutes: number, days: readonly number[] | undefined, now: Now, lang: string, spoken: boolean): string {
    const minute = Math.floor(now.at / MINUTE) * MINUTE;
    const at = nextOccurrence(minutes * MINUTE, { at: minute + 1, zone: now.zone }, days);
    if (at === undefined) {
        return '';
    }
    const day = calendarDayOf(at, now.zone);
    const ahead = day - calendarDayOf(minute, now.zone);
    const word =
        ahead <= 1
            ? new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(ahead, 'day')
            : weekdayName(weekdayOf(day), lang, 'lang');
    const distance = at - minute;
    if (distance >= DAY) {
        return word;
    }
    const format = { lang, smallest: 'minute', rounding: 'up', framed: spoken } as const;
    return translate(
        spoken ? 'datetime_vorlesen_wecker_naechste' : 'datetime_wecker_naechste',
        word,
        durationText(distance, format),
    );
}

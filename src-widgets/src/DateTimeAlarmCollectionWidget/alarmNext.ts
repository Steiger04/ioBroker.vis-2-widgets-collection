/**
 * The Nächste-Zeile of the Wecker (ADR-0136 no. 8): the day of its Nächstes Auftreten and, under 24 hours, how far it
 * is ahead.
 *
 * @module DateTimeAlarmCollectionWidget/alarmNext
 * @remarks
 * The day is „heute“ or „morgen“ as `Intl` words it, else the short name of the weekday; under 24 hours the Abstand
 * follows as the Zeitpunkte write it ahead, hours and minutes (`lib/datetime/durationText`). Counted by the minute: the
 * minute the alarm stands in has begun, so its next occurrence lies ahead; the text changes only on the change of
 * the minute. Pure, but for the catalog.
 */
import { translate } from '../lib/translate';
import { calendarDayOf } from '../lib/datetime/calendarDay';
import { DAY, MINUTE } from '../lib/datetime/durations';
import { durationText } from '../lib/datetime/durationText';
import type { Now } from '../lib/datetime/now';
import { weekdayName } from '../lib/datetime/weekdays';
import { nextOccurrence } from '../lib/datetime/zoneClock';

/** The Wochentag of a calendar day, 0 = Sunday: 1 January 1970 was a Thursday. */
const weekdayOf = (day: number): number => (((day + 4) % 7) + 7) % 7;

/**
 * The Nächste-Zeile.
 *
 * @param minutes - The Tageszeit in minutes after midnight.
 * @param days - Its Wochentage, 0 = Sunday; none: every day; empty: no day.
 * @param now - The widget's „now“ and zone.
 * @param lang - The language.
 * @returns The text, e.g. „morgen · in 16 Std. 25 Min.“ or „Mo“; empty on no day.
 */
export function nextLineText(minutes: number, days: readonly number[] | undefined, now: Now, lang: string): string {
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
            : weekdayName(weekdayOf(day), lang, 'kurz');
    const distance = at - minute;
    return distance < DAY
        ? translate(
              'datetime_wecker_naechste',
              word,
              durationText(distance, { lang, smallest: 'minute', rounding: 'up' }),
          )
        : word;
}

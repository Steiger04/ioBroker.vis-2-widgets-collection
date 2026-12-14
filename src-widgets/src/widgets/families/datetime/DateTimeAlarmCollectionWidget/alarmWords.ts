/**
 * What the lines of the Wecker may say in a language: the texts its plan measures, so that the widest one counts and
 * the size never follows a value (ADR-0122, ADR-0143 Nr. 4).
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/alarmWords
 * @remarks
 * Asked for when they are drawn: there are no translations yet while the widget types load. Pure, but for the catalog.
 */
import { translate } from '@/core/util/translate';
import { HOUR, MINUTE } from '@/widgets/families/datetime/shared/durations';
import { durationText } from '@/widgets/families/datetime/shared/durationText';
import { weekdayName, weekdaysText } from '@/widgets/families/datetime/shared/weekdays';

/** The minutes whose words may be the longest beside the hours: one, two (plural forms), five and 59. */
const MINUTES = [1, 2, 5, 59];

/** Days a week, 0 = Sunday. */
const WEEK = [0, 1, 2, 3, 4, 5, 6];

/**
 * Every short text of the Wochentage that may be the longest: every day, no day, the weekend and the days apart from
 * each other, which no run joins.
 *
 * @param lang - The language.
 * @param start - The Wochenbeginn, 0 = Sunday.
 * @returns The texts.
 */
export const alarmDaysWords = (lang: string, start: number): string[] => [
    weekdaysText(WEEK, lang, start),
    weekdaysText([], lang, start),
    weekdaysText([0, 6], lang, start),
    ...WEEK.flatMap(day => [
        weekdaysText([day, (day + 2) % 7, (day + 4) % 7].sort(), lang, start),
        weekdaysText([day, (day + 2) % 7, (day + 4) % 7, (day + 6) % 7].sort(), lang, start),
    ]),
];

/**
 * Every Nächste-Zeile that may be the longest: today and tomorrow with every Abstand under a day, and each weekday.
 *
 * @param lang - The language.
 * @returns The texts.
 */
export function alarmNextWords(lang: string): string[] {
    const relative = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
    const words = [relative.format(0, 'day'), relative.format(1, 'day')];
    const distances = Array.from({ length: 24 }, (_, hours) => hours).flatMap(hours =>
        MINUTES.map(minutes =>
            durationText(hours * HOUR + minutes * MINUTE, { lang, smallest: 'minute', rounding: 'up' }),
        ),
    );
    return [
        ...words.flatMap(word => distances.map(distance => translate('datetime_wecker_naechste', word, distance))),
        ...WEEK.map(day => weekdayName(day, lang, 'lang')),
    ];
}

/**
 * The short names of the days, as the Wochentag keys write them.
 *
 * @param lang - The language.
 * @returns The texts.
 */
export const alarmKeyWords = (lang: string): string[] => WEEK.map(day => weekdayName(day, lang, 'kurz'));

/**
 * Every Stellmeldung of the Wecker.
 *
 * @returns The texts.
 */
export const alarmMeldungWords = (): string[] => [
    translate('datetime_stellmeldung_nicht_gespeichert'),
    translate('datetime_stellmeldung_nicht_gesetzt'),
    translate('datetime_wecker_uhrzeit_unlesbar'),
    translate('datetime_wecker_aus'),
    translate('datetime_wecker_tage_nicht_gesetzt'),
    translate('datetime_wecker_tage_unlesbar'),
];

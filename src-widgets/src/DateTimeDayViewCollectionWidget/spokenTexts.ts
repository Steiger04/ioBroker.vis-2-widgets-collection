/**
 * The texts a screen reader gets of the Tagesblick, written out.
 *
 * @module DateTimeDayViewCollectionWidget/spokenTexts
 */
import { calendarDayOf, daySpanOf, isoWeekOf } from '../lib/datetime/calendarDay';
import { formatDate } from '../lib/datetime/dateFormat';
import { moonNameOf, type MoonName } from '../lib/datetime/moon';
import type { Now } from '../lib/datetime/now';
import { formatTimeOfDay } from '../lib/datetime/timeOfDay';
import { translate } from '../lib/translate';
import { timeFormatOf } from './clockNeed';
import type { Content, DayViewSettings } from './dayViewPart';

/** The time of day, without seconds; `null`: there is none. */
export const spokenTime = (now: Now | null, settings: DayViewSettings): string =>
    now
        ? formatTimeOfDay(now.at, { ...timeFormatOf(settings), zone: now.zone })
        : translate('datetime_vorlesen_keine_uhrzeit');

/** The whole date, whatever the Datumsformat. */
export const spokenDate = ({ at, zone }: Now, lang: string): string =>
    formatDate(calendarDayOf(at, zone), { lang, name: 'langJahr' });

/** The phases of the moon in words. */
const MOON: Readonly<Record<MoonName, () => string>> = {
    new: () => translate('datetime_mond_neumond'),
    waxingCrescent: () => translate('datetime_mond_zunehmende_sichel'),
    firstQuarter: () => translate('datetime_mond_erstes_viertel'),
    waxingGibbous: () => translate('datetime_mond_zunehmend'),
    full: () => translate('datetime_mond_vollmond'),
    waningGibbous: () => translate('datetime_mond_abnehmend'),
    lastQuarter: () => translate('datetime_mond_letztes_viertel'),
    waningCrescent: () => translate('datetime_mond_abnehmende_sichel'),
};

/** The date with what stands beside it. */
export function spokenDateLine(now: Now, lang: string, { week, moon }: Content): string {
    const { from, to } = daySpanOf(now);
    return [
        spokenDate(now, lang),
        week && translate('datetime_vorlesen_kalenderwoche', String(isoWeekOf(calendarDayOf(now.at, now.zone)))),
        moon && MOON[moonNameOf(from, to)](),
    ]
        .filter(Boolean)
        .join(', ');
}

/** Sunrise, sunset and the length of the day; what is not given there is not, the length is then left out. */
export const spokenSunTimes = (rise: string | undefined, set: string | undefined, length: string | false): string =>
    [
        rise ? translate('datetime_vorlesen_sonnenaufgang', rise) : translate('datetime_vorlesen_kein_sonnenaufgang'),
        set ? translate('datetime_vorlesen_sonnenuntergang', set) : translate('datetime_vorlesen_kein_sonnenuntergang'),
        length && translate('datetime_vorlesen_tageslaenge', length),
    ]
        .filter(Boolean)
        .join(', ');

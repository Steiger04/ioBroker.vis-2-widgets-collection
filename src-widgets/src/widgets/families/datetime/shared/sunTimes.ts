/**
 * Sunrise and sunset as a widget of the family writes them: the times of the day, or the name of a polar day.
 *
 * @module widgets/families/datetime/shared/sunTimes
 * @remarks
 * The Tagesblick and the Tagesring write them alike, for the eye and for a screen reader. The sun may rise or set
 * twice a day: the next that is still to come counts, after the last of them the last.
 */
import { translate } from '@/core/util/translate';
import type { Reported } from '@/widgets/families/shared/missing';
import type { DaySun } from './sunCore';
import { timeText, type TimeAndDateSettings } from './timeAndDate';

/** Sunrise and sunset of a day, written. */
export interface WrittenSunTimes {
    /** When the sun rises; nothing on a day it does not. */
    readonly rise: string | undefined;
    /** When it sets. */
    readonly set: string | undefined;
    /** The name of the polar day or the polar night on a day it does neither; else nothing. */
    readonly polar: string | undefined;
}

/**
 * Writes sunrise and sunset of a day.
 *
 * @param daySun - The sun of the day (`widgets/families/datetime/shared/sunCore`), or none.
 * @param settings - What the widget writes by.
 * @returns The times; nothing of them without a sun.
 */
export function sunTimesOf(daySun: Reported<DaySun>, settings: TimeAndDateSettings): WrittenSunTimes {
    if (!daySun) {
        return { rise: undefined, set: undefined, polar: undefined };
    }
    const { day, now } = daySun;
    const written = (times: readonly number[]): string | undefined => {
        const at = times.find(time => time > now.at) ?? times[times.length - 1];
        return at === undefined ? undefined : timeText(at, now.zone, settings);
    };
    const rise = written(day.rises);
    const set = written(day.sets);
    const polar = rise || set ? undefined : translate(day.light ? 'datetime_polartag' : 'datetime_polarnacht');
    return { rise, set, polar };
}

/**
 * The names of the polar day and the polar night.
 *
 * @returns Both, for the width of a line.
 */
export const polarNames = (): string[] => [translate('datetime_polartag'), translate('datetime_polarnacht')];

/**
 * Sunrise, sunset and the length of the day for a screen reader; what is not given there is not, the length is
 * then left out.
 *
 * @param rise - When the sun rises.
 * @param set - When it sets.
 * @param length - The length of the day, written out; `false` without it.
 * @returns The text.
 */
export const spokenSunTimes = (rise: string | undefined, set: string | undefined, length: string | false): string =>
    [
        rise ? translate('datetime_vorlesen_sonnenaufgang', rise) : translate('datetime_vorlesen_kein_sonnenaufgang'),
        set ? translate('datetime_vorlesen_sonnenuntergang', set) : translate('datetime_vorlesen_kein_sonnenuntergang'),
        length && translate('datetime_vorlesen_tageslaenge', length),
    ]
        .filter(Boolean)
        .join(', ');

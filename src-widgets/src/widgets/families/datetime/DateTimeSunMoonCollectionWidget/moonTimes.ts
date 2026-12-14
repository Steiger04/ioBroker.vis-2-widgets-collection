/**
 * Moonrise and moonset of a day, or that the moon stays up or down all of it.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/moonTimes
 * @remarks
 * As with the sun (`widgets/families/datetime/shared/sun`): where the height over the place (`widgets/families/datetime/shared/moonPosition`) crosses the
 * horizon, so the drawing and the times beside it fit. The horizon of the moon is where its upper edge stands 34′
 * below the line, lifted by the air: its centre then stands that and its radius low, as almanacs count it. The moon
 * rises about 50 minutes later each day, so some days have no moonrise or no moonset, and near the poles it may
 * stay up or down for days. Pure.
 */
import { daySpanOf } from '@/widgets/families/datetime/shared/calendarDay';
import { MINUTE, SECOND } from '@/widgets/families/datetime/shared/durations';
import { moonPosition } from '@/widgets/families/datetime/shared/moonPosition';
import type { Now } from '@/widgets/families/datetime/shared/now';
import type { GeoPoint } from '@/widgets/families/datetime/shared/sun';

/** The lift of the air at the horizon, in degrees. */
const REFRACTION = 34 / 60;

/** The radius of the moon, in km. */
const MOON_RADIUS = 1737.4;

/** The steps the day is searched in: shorter than the moon can rise and set again. */
const STEP = 5 * MINUTE;

/** The moon of a day. */
export interface MoonTimes {
    /** When it rises, in ms, to the minute as almanacs give it: mostly once, but never or twice is possible. */
    readonly rises: readonly number[];
    /** When it sets. */
    readonly sets: readonly number[];
    /** On a day it neither rises nor sets: whether it stays up or down all of it; else nothing. */
    readonly allDay: 'up' | 'down' | undefined;
}

/** How far the upper edge of the moon stands over its horizon, in degrees. */
function aboveHorizon(at: number, place: GeoPoint): number {
    const { height, distance } = moonPosition(at, place);
    return height + REFRACTION + Math.asin(MOON_RADIUS / distance) * (180 / Math.PI);
}

/**
 * Moonrise and moonset of a day.
 *
 * @param from - When the day starts, in ms.
 * @param to - When it ends.
 * @param place - The place.
 * @returns Its moonrises and moonsets, and on a day without either whether the moon stays up.
 */
export function moonTimesOf(from: number, to: number, place: GeoPoint): MoonTimes {
    const rises: number[] = [];
    const sets: number[] = [];
    const startsUp = aboveHorizon(from, place) >= 0;
    let before = from;
    let up = startsUp;
    while (before < to) {
        const after = Math.min(before + STEP, to);
        const upAfter = aboveHorizon(after, place) >= 0;
        if (upAfter !== up) {
            // Halve the step down to a second, then give the minute.
            let [low, high] = [before, after];
            while (high - low > SECOND) {
                const middle = (low + high) / 2;
                if (aboveHorizon(middle, place) >= 0 === up) {
                    low = middle;
                } else {
                    high = middle;
                }
            }
            (upAfter ? rises : sets).push(Math.round(high / MINUTE) * MINUTE);
        }
        before = after;
        up = upAfter;
    }
    const allDay = rises.length || sets.length ? undefined : startsUp ? 'up' : 'down';
    return { rises, sets, allDay };
}

/**
 * Moonrise and moonset of the calendar day of a moment, in its zone.
 *
 * @param now - The moment and the zone whose calendar day counts.
 * @param place - The place.
 * @returns Its moonrises and moonsets ({@link moonTimesOf}).
 */
export function moonTimesOn(now: Now, place: GeoPoint): MoonTimes {
    const { from, to } = daySpanOf(now);
    return moonTimesOf(from, to, place);
}

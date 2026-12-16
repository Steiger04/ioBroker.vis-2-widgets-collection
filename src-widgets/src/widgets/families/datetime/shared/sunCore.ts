/**
 * The sun of a calendar day at a place: its daylight, how much of the day has passed and how high the sun stands.
 *
 * @module widgets/families/datetime/shared/sunCore
 * @remarks
 * Worked out from a moment, a zone and a point, without React: the sun of a widget (`widgets/families/datetime/shared/daySun`) reads
 * it with the widget's zone and its Standort, any other place with its own zone and point. Working out the daylight
 * of a day takes about 0.17 ms, so a keeper does it once per place and calendar day.
 */
import { daySpanOf } from './calendarDay';
import type { Now } from '@/widgets/families/shared/now';
import { daylightOf, sunHeight, type Daylight, type GeoPoint } from '@/widgets/families/shared/sun';

/** The sun of a calendar day at a place, and now. */
export interface DaySun {
    /** The daylight of the calendar day; the same object while the day and the place are. */
    readonly day: Daylight & {
        /** When the day starts, in ms: 23, 24 or 25 hours before it ends. */
        readonly from: number;
        /** When it ends. */
        readonly to: number;
        /** The place it is the daylight of. */
        readonly place: GeoPoint;
    };
    /** The time it is. */
    readonly now: Now;
    /** How much of the day has passed, 0 to 1. */
    readonly passed: number;
    /** How high the sun stands now, in degrees, below the horizon negative. */
    readonly height: number;
}

/**
 * A keeper of the sun: it works the daylight out once for each place and calendar day, and again only for the next
 * day of that place. Places are told apart as objects.
 *
 * @returns The sun at a place on the calendar day of a moment in its zone.
 */
export function keepDaySun(): (now: Now, place: GeoPoint) => DaySun {
    const kept = new WeakMap<GeoPoint, DaySun['day']>();
    return ({ at, zone }, place) => {
        const { from, to, passed } = daySpanOf({ at, zone });
        let day = kept.get(place);
        if (day?.from !== from || day.to !== to) {
            day = { ...daylightOf(from, to, place), from, to, place };
            kept.set(place, day);
        }
        return { day, now: { at, zone }, passed, height: sunHeight(at, place) };
    };
}

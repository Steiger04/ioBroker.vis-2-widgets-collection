/**
 * The sun of a widget: of the calendar day it shows, at its Standort, and how high it stands now.
 *
 * @module lib/datetime/daySun
 * @remarks
 * Everything that draws the sun reads it here, so loading, missing and keeping it are settled once: no part
 * puts the time, the Standort, the calendar day and the formula of `lib/datetime/sun` together itself.
 */
import { useMemo } from 'react';

import { daySpanOf } from './calendarDay';
import { useLocation } from './location';
import type { Reported } from './missing';
import { useNow, type Now } from './now';
import { daylightOf, sunHeight, type Daylight, type GeoPoint } from './sun';

/** The sun of a widget: of the calendar day it shows, at its Standort, and now. */
export interface DaySun {
    /** The daylight of the calendar day the widget shows; the same object while the day and the place are. */
    readonly day: Daylight & {
        /** When the day starts, in ms: 23, 24 or 25 hours before it ends. */
        readonly from: number;
        /** When it ends. */
        readonly to: number;
        /** The Standort it is the daylight of. */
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
 * The sun of the widget, by the rule for what is missing (`lib/datetime/missing`).
 *
 * @returns The sun; `undefined` while there is no time or the Standort is awaited, `null` without a Standort.
 */
export function useDaySun(): Reported<DaySun> {
    const now = useNow('minute');
    const { point } = useLocation();
    const { from, to, passed } = now ? daySpanOf(now) : {};
    const day = useMemo(
        () =>
            point && from !== undefined && to !== undefined
                ? { ...daylightOf(from, to, point), from, to, place: point }
                : undefined,
        [point, from, to],
    );
    const at = now?.at;
    const zone = now?.zone;
    return useMemo(() => {
        if (at === undefined || zone === undefined || passed === undefined || point === undefined) {
            return undefined;
        }
        return day ? { day, now: { at, zone }, passed, height: sunHeight(at, day.place) } : null;
    }, [day, at, zone, passed, point]);
}

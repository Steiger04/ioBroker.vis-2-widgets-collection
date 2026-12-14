/**
 * Day and night of an Ort: the sun at the principal place of the zone it shows, over its calendar day.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/placeSun
 * @remarks
 * Never a Standort and never „7 to 19“: the principal place of the zone (`principalPlaces`) or nothing. An Ort without
 * a zone of its own shows the widget's, so it takes that zone's principal place. A zone without one (`UTC`, `Etc/*`,
 * an offset, a zone newer than the table) has a day but no sun: never night. Pure.
 */
import { daySpanOf } from '@/widgets/families/datetime/shared/calendarDay';
import type { Now } from '@/widgets/families/datetime/shared/now';
import { HORIZON, type GeoPoint } from '@/widgets/families/datetime/shared/sun';
import { keepDaySun } from '@/widgets/families/datetime/shared/sunCore';
import { principalPlaceOf } from './principalPlaces';

/** The calendar day of an Ort and its sun now. */
export interface PlaceSun {
    /** The day from midnight to midnight in the zone, in ms; with the principal place if the zone has one. */
    readonly day: { readonly from: number; readonly to: number; readonly place?: GeoPoint };
    /** How much of the day has passed, 0 to 1. */
    readonly passed: number;
    /**
     * Whether the sun stands below the horizon at the principal place: always in the polar night, never in the polar
     * day, never without a principal place.
     */
    readonly night: boolean;
}

/**
 * A keeper of the sun of an Ort: it works the daylight of the principal place out once for each calendar day.
 *
 * @returns The day and the sun of the zone of a moment.
 */
export function keepPlaceSun(): (now: Now) => PlaceSun {
    const sunAt = keepDaySun();
    return now => {
        const place = principalPlaceOf(now.zone);
        if (!place) {
            const { from, to, passed } = daySpanOf(now);
            return { day: { from, to }, passed, night: false };
        }
        const { day, passed, height } = sunAt(now, place);
        return { day, passed, night: height < HORIZON };
    };
}

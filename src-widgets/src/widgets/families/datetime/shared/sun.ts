/**
 * The sun over a place: how high it stands, in which direction, and when it rises and sets.
 *
 * @module widgets/families/datetime/shared/sun
 * @remarks
 * One formula gives the height at any time; sunrise and sunset are where it crosses {@link HORIZON}. So
 * whatever is drawn from the height fits the times beside it, and days without a sunrise or with two
 * sunsets need no rule of their own. The formula is the low-accuracy one of Jean Meeus, „Astronomical
 * Algorithms“: good to a minute, to two where the sun only grazes the horizon. Pure.
 */
import { DAY, MINUTE } from './durations';

/** A place on the earth, in degrees north and east. */
export interface GeoPoint {
    readonly latitude: number;
    readonly longitude: number;
}

/** The height of the sun's centre at sunrise and sunset, in degrees: its edge, lifted by the air. */
export const HORIZON = -0.833;

const DEGREE = Math.PI / 180;
export const sin = (degrees: number): number => Math.sin(degrees * DEGREE);
export const cos = (degrees: number): number => Math.cos(degrees * DEGREE);
const tan = (degrees: number): number => Math.tan(degrees * DEGREE);

/** The centuries since noon of 1 January 2000, which every term below counts in. */
export const centuriesOf = (at: number): number => (at - Date.UTC(2000, 0, 1, 12)) / (36525 * DAY);

/** The apparent longitude of the sun on the ecliptic, in degrees. */
export function sunLongitude(centuries: number): number {
    const mean = 280.46646 + 36000.76983 * centuries;
    const anomaly = 357.52911 + 35999.05029 * centuries;
    const center =
        (1.914602 - 0.004817 * centuries) * sin(anomaly) + 0.019993 * sin(2 * anomaly) + 0.000289 * sin(3 * anomaly);
    const node = 125.04 - 1934.136 * centuries;
    return mean + center - 0.00569 - 0.00478 * sin(node);
}

/**
 * How high the sun stands.
 *
 * @param at - The time in ms.
 * @param place - The place.
 * @param place.latitude - Its latitude.
 * @param place.longitude - Its longitude.
 * @returns The height of its centre in degrees, below the horizon negative.
 */
export function sunHeight(at: number, { latitude, longitude }: GeoPoint): number {
    const { hourAngle, declination } = sunInTheSky(at, longitude);
    return Math.asin(sin(latitude) * sin(declination) + cos(latitude) * cos(declination) * cos(hourAngle)) / DEGREE;
}

/**
 * Where the sun stands as seen from a place: its compass direction.
 *
 * @param at - The time in ms.
 * @param place - The place.
 * @param place.latitude - Its latitude.
 * @param place.longitude - Its longitude.
 * @returns The azimuth of its centre in degrees, clockwise from north, 0 to less than 360.
 */
export function sunAzimuth(at: number, { latitude, longitude }: GeoPoint): number {
    const { hourAngle, declination } = sunInTheSky(at, longitude);
    return azimuthOf(hourAngle, declination, latitude);
}

/**
 * The compass direction of a body in the sky.
 *
 * @param hourAngle - Its hour angle in degrees, west of the meridian positive.
 * @param declination - Its declination in degrees.
 * @param latitude - The latitude of the place.
 * @returns The azimuth in degrees, clockwise from north, 0 to less than 360.
 */
export function azimuthOf(hourAngle: number, declination: number, latitude: number): number {
    const south = Math.atan2(sin(hourAngle), cos(hourAngle) * sin(latitude) - tan(declination) * cos(latitude));
    return (((south / DEGREE + 180) % 360) + 360) % 360;
}

/** Mean sidereal time at Greenwich, in degrees: the earth's turn against the stars. */
export const siderealTimeOf = (centuries: number): number => 280.46061837 + 360.98564736629 * 36525 * centuries;

/** The hour angle and the declination of the sun at a time, seen from a longitude, in degrees. */
function sunInTheSky(at: number, longitude: number): { hourAngle: number; declination: number } {
    const centuries = centuriesOf(at);
    const sun = sunLongitude(centuries);
    const tilt = 23.4393 - 0.013 * centuries;
    const ascension = Math.atan2(cos(tilt) * sin(sun), cos(sun)) / DEGREE;
    const declination = Math.asin(sin(tilt) * sin(sun)) / DEGREE;
    return { hourAngle: siderealTimeOf(centuries) + longitude - ascension, declination };
}

/** The daylight of a day: when the sun rises and sets, and how long it is up. */
export interface Daylight {
    /** When it rises, in ms, to the minute as almanacs give it: mostly once, but never or twice is possible. */
    readonly rises: readonly number[];
    /** When it sets. */
    readonly sets: readonly number[];
    /** How long it is up, in ms: all of the day under the midnight sun, nothing in the polar night. */
    readonly light: number;
}

/**
 * The daylight of a day.
 *
 * @param from - When the day starts, in ms.
 * @param to - When it ends.
 * @param place - The place.
 * @returns Its sunrises, its sunsets and its light.
 */
export function daylightOf(from: number, to: number, place: GeoPoint): Daylight {
    const rises: number[] = [];
    const sets: number[] = [];
    let light = 0;
    let height = sunHeight(from, place) - HORIZON;
    for (let at = from; at < to; at += MINUTE) {
        const next = sunHeight(at + MINUTE, place) - HORIZON;
        if (height >= 0 !== next >= 0) {
            const crossing = height / (height - next) < 0.5 ? at : at + MINUTE;
            (next >= 0 ? rises : sets).push(crossing);
            light += next >= 0 ? at + MINUTE - crossing : crossing - at;
        } else if (next >= 0) {
            light += MINUTE;
        }
        height = next;
    }
    return { rises, sets, light };
}

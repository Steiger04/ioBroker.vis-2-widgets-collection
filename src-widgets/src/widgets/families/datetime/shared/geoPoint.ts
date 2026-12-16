/**
 * Reads a place on the earth from what is stored for it: the fields of a widget, or ioBroker's system settings.
 *
 * @module widgets/families/datetime/shared/geoPoint
 */
import optionalNumber from '@/core/util/optionalNumber';
import type { GeoPoint } from './sun';

/** The furthest a place is from the equator and from Greenwich, in degrees. */
export const FURTHEST = { latitude: 90, longitude: 180 } as const;

/**
 * Reads a coordinate.
 *
 * @param value - What is stored or bound: a number, or a text that names one, also with a comma.
 * @param furthest - Its largest amount ({@link FURTHEST}).
 * @returns The degrees, or nothing.
 */
export function coordinateOf(value: unknown, furthest: number): number | undefined {
    const degrees = optionalNumber(typeof value === 'string' ? value.replace(',', '.') : value);
    return degrees !== undefined && Math.abs(degrees) <= furthest ? degrees : undefined;
}

/**
 * Whether two coordinates are 0/0: that is no place, but what empty fields are stored as.
 *
 * @param latitude - What is stored as the latitude.
 * @param longitude - What is stored as the longitude.
 * @returns Whether both are 0.
 */
export const isNowhere = (latitude: unknown, longitude: unknown): boolean =>
    coordinateOf(latitude, 0) === 0 && coordinateOf(longitude, 0) === 0;

/**
 * Reads a place.
 *
 * @param latitude - What is stored as its latitude.
 * @param longitude - What is stored as its longitude.
 * @returns The place, or nothing.
 */
export function geoPointOf(latitude: unknown, longitude: unknown): GeoPoint | undefined {
    const north = coordinateOf(latitude, FURTHEST.latitude);
    const east = coordinateOf(longitude, FURTHEST.longitude);
    return north === undefined || east === undefined || isNowhere(latitude, longitude)
        ? undefined
        : { latitude: north, longitude: east };
}

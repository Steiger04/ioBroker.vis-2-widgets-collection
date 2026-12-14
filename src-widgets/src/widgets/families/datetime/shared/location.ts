/**
 * The Standort of a widget: the place whose sun it shows.
 *
 * @module widgets/families/datetime/shared/location
 */
import { createContext, useContext } from 'react';

import optionalNumber from '@/lib/helper/optionalNumber';
import type { Reported } from './missing';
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

/** The Standort a widget shows the sun of. */
export interface WidgetPlace {
    /** Where it is set: at the widget, in ioBroker's system settings or nowhere. */
    readonly source: 'widget' | 'system' | 'none';
    /** The place; nothing while it is awaited, missing or not set. */
    readonly point: Reported<GeoPoint>;
    /** Whether there is a sun to show and no place to show it for; not while one is awaited, or typed. */
    readonly isMissed: boolean;
}

/** The Standort, as `widgets/families/datetime/shared/WidgetLocation` settles it. */
export const LocationContext = createContext<WidgetPlace>({ source: 'none', point: null, isMissed: false });

/** The Standort of the widget. */
export const useLocation = (): WidgetPlace => useContext(LocationContext);

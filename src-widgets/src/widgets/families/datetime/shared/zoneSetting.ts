/**
 * The one rule that settles a zone setting, for the widget's `zeitzone` and for the zone of an Ort
 * (ADR-0129, Nachtrag „a zone per Ort“ no. 4).
 *
 * @module widgets/families/datetime/shared/zoneSetting
 * @remarks
 * Not set: its fallback. A zone the browser knows: that zone, by the name as given (an old name the browser takes,
 * `US/Eastern`, is no unknown zone). Anything else: unknown, no time — never silently the fallback.
 *
 * Only `zeitzone` can be bound, so only it waits for its value (`widgets/families/datetime/shared/WidgetTime`); the zone of an Ort
 * that the browser does not know has no time at once.
 */
import { useContext } from 'react';

import { isNotSet, type Reported } from '@/widgets/families/shared/missing';
import { ZoneContext } from '@/widgets/families/shared/now';
import { isZone } from './zones';

/**
 * Settles a zone setting.
 *
 * @param value - The setting as the widget reads it.
 * @param stored - The setting as the project stores it: a binding counts as set, even one that delivers nothing.
 * @param fallback - What holds while it is not set.
 * @returns The fallback, the zone's name, or `null` for a zone that is unknown.
 */
export function settleZone<T>(value: unknown, stored: unknown, fallback: T): T | string | null {
    if (isNotSet(value, stored)) {
        return fallback;
    }
    return isZone(value) ? value : null;
}

/**
 * The zone of an Ort, for the clock of its line: stand it around the line as its `ZoneContext`. Time source, clock
 * difference and beat stay the widget's, for all its zones.
 *
 * @param value - The zone setting of the Ort as the widget reads it.
 * @param stored - The setting as the project stores it.
 * @returns The zone of the widget while the Ort has none (awaited or missing as that is), the Ort's own zone, or
 *   `null` for one the browser does not know.
 */
export function usePlaceZone(value: unknown, stored: unknown): Reported<string> {
    return settleZone(value, stored, useContext(ZoneContext));
}

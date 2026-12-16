/**
 * Whether and what a data point has reported (guard rail „Gemeldet statt behauptet“).
 *
 * @module widgets/families/heating/shared/dataPointReading
 * @remarks
 * The values map is the host's — per subscribed id `<id>.val`, `.ack`, `.ts`, `.lc` and `.q`. A data
 * point has not reported yet when its quality says so (`q = 0x20`, the device's substitute value, as a
 * HomeMatic device holds it until its first report) — never judged by the value itself. A data point
 * without a value has no `<id>.val`, or the host's placeholder for a state without a value
 * (`val = 'null'` with `q = 0`). There is no age and no threshold for stale values: after a restart
 * the last reported value stands.
 */
import type { VisRxWidgetStateValues } from '@iobroker/types-vis-2';

import type { DeviceValue } from './valueMapping';

/** The quality of a substitute value from the device: the data point has not reported yet. */
export const NOT_YET_REPORTED_QUALITY = 0x20;

/** Whether and what a data point has reported. */
export type DataPointState =
    /** It has no value (none in the values map, or the host's placeholder). */
    | { readonly kind: 'noValue'; readonly id: string }
    /** It holds the device's substitute value (`q = 0x20`). */
    | { readonly kind: 'notReported'; readonly id: string }
    /** It has reported: the value, when it last changed and when it was last reported. */
    | {
          readonly kind: 'reported';
          readonly id: string;
          readonly value: DeviceValue;
          /** `<id>.lc` — when the value last changed, if the host knows. */
          readonly lc: number | undefined;
          /** `<id>.ts` — when the value was last reported, if the host knows. */
          readonly ts: number | undefined;
      };

/**
 * Reads what a data point has reported.
 *
 * @param values - The host's values map.
 * @param id - The id of the data point.
 * @returns Whether and what it has reported.
 */
export function readDataPoint(values: VisRxWidgetStateValues, id: string): DataPointState {
    const value: unknown = values[`${id}.val`];
    const quality: unknown = values[`${id}.q`];
    if (quality === NOT_YET_REPORTED_QUALITY) {
        return { kind: 'notReported', id };
    }
    if (value === undefined || value === null || (value === 'null' && (quality ?? 0) === 0)) {
        return { kind: 'noValue', id };
    }
    if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
        return { kind: 'noValue', id };
    }
    const lc: unknown = values[`${id}.lc`];
    const ts: unknown = values[`${id}.ts`];
    return {
        kind: 'reported',
        id,
        value,
        lc: typeof lc === 'number' ? lc : undefined,
        ts: typeof ts === 'number' ? ts : undefined,
    };
}

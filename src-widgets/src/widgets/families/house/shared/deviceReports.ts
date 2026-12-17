/**
 * What the data points of the device list have answered, and reading one answer (ADR-0147).
 *
 * @module widgets/families/house/shared/deviceReports
 * @remarks
 * `houseWatch` gathers the answers, the Lage des Hauses and that of the garden are worked out of them. Pure.
 */
import type { VisRxWidgetStateValues } from '@iobroker/types-vis-2';

import { readDataPoint, type DataPointState } from '@/widgets/families/shared/dataPointReading';

/** The unit of a percentage, as the objects of data points name it. */
export const PERCENT = '%';

/** What a data point of the house answered. */
export interface DeviceReport {
    /** Its state; `null` without one. */
    readonly state: ioBroker.State | null;
    /** While {@link state} is a command: what the device has confirmed last, as far as it was seen. */
    readonly confirmed?: ioBroker.State;
    /** Whether its object is there and could be read. */
    readonly exists: boolean;
    /** The unit its object names. */
    readonly unit?: string;
    /** What its object says of the data point. */
    readonly common?: PointCommon;
}

/** What is read of the object of a data point. */
export type PointCommon = Partial<Pick<ioBroker.StateCommon, 'type' | 'role' | 'write' | 'max' | 'states' | 'custom'>>;

/** The answers by data point; one that has not answered yet is missing. */
export type DeviceReports = Readonly<Record<string, DeviceReport | undefined>>;

/**
 * Whether and what a data point of the house has reported, read as the families read the host's values.
 *
 * @param oid - The data point.
 * @param state - Its state; `null` or `undefined` without one.
 * @returns What it has reported.
 */
export function readState(oid: string, state: ioBroker.State | null | undefined): DataPointState {
    const values = {
        [`${oid}.val`]: state?.val,
        [`${oid}.q`]: state?.q ?? 0,
        [`${oid}.lc`]: state?.lc,
        [`${oid}.ts`]: state?.ts,
    } as VisRxWidgetStateValues;
    return readDataPoint(values, oid);
}

/** Where users and scripts keep states of their own: nobody confirms a value there. */
const OWN_STATES = ['0_userdata.', 'javascript.'] as const;

/**
 * Whether a data point is one of the user's own.
 *
 * @param oid - The data point.
 * @returns Whether it is: what stands there is the report, confirmed or not.
 */
export const isOwnState = (oid: string): boolean => OWN_STATES.some(start => oid.startsWith(start));

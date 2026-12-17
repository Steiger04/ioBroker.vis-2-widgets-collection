/**
 * What the data points of the device list have answered (ADR-0147).
 *
 * @module widgets/families/house/shared/deviceReports
 * @remarks
 * `houseWatch` gathers the answers, `deviceWord` says what a device has said in one; the Lage des Hauses and that of the
 * garden are worked out of that. Pure.
 */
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

/**
 * The steps of setting up a garden device: what each one makes of it (ADR-0147).
 *
 * @module widgets/families/house/shared/setup/gardenDraft
 * @remarks
 * A garden device has several data points, each bound on its own. What was set of a data point goes with it: the next
 * one may say the opposite, in another unit. Pure.
 */
import { valueListOf } from '@/widgets/families/shared/mappingEncoding';
import type { BedDevice, BedMoisture } from '../gardenDevices';

/**
 * Whether a data point can only be read as an Einstufung: its values are no numbers.
 *
 * @param common - The `common` of its object; `undefined` where it could not be read.
 * @returns Whether it can.
 */
export const isOnlyRated = (common: ioBroker.StateCommon | null | undefined): boolean => common?.type === 'boolean';

/**
 * A Beet whose moisture is read at another data point: as an Einstufung where the object gives its values names, else
 * as a number.
 *
 * @param bed - The Beet.
 * @param oid - The id of the data point.
 * @param common - The `common` of its object; `undefined` where it could not be read.
 * @returns The Beet.
 */
export const withMoistureFrom = (bed: BedDevice, oid: string, common: ioBroker.StateCommon | undefined): BedDevice => ({
    ...bed,
    moisture: { oid, ...(isOnlyRated(common) || (common && valueListOf(common)?.length) ? { mapping: {} } : {}) },
});

/**
 * A Beet without moisture.
 *
 * @param bed - The Beet.
 * @returns The Beet.
 */
export function withoutMoisture(bed: BedDevice): BedDevice {
    const { moisture: _before, ...rest } = bed;
    return rest;
}

/**
 * A Beet whose moisture reads as a number below which it is dry.
 *
 * @param bed - The Beet.
 * @param dryBelow - The number; `undefined` for the default.
 * @returns The Beet.
 */
export const withMoistureNumber = (bed: BedDevice, dryBelow?: number): BedDevice =>
    bed.moisture
        ? { ...bed, moisture: { oid: bed.moisture.oid, ...(dryBelow === undefined ? {} : { dryBelow }) } }
        : bed;

/**
 * A Beet whose moisture reads only as dry or not.
 *
 * @param bed - The Beet.
 * @param mapping - Which values mean what; empty while that is still to be said.
 * @returns The Beet.
 */
export const withMoistureRating = (bed: BedDevice, mapping: NonNullable<BedMoisture['mapping']> = {}): BedDevice =>
    bed.moisture ? { ...bed, moisture: { oid: bed.moisture.oid, mapping } } : bed;

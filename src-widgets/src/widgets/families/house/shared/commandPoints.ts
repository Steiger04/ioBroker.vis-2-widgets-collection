/**
 * What holds for every data point the family writes to (ADR-0147), whatever device it belongs to.
 *
 * @module widgets/families/house/shared/commandPoints
 * @remarks
 * Pure; nothing is written here.
 */
import isOidReadOnly from '@/core/state/isOidReadOnly';
import type { DeviceValue } from '@/widgets/families/shared/valueMapping';
import type { ListedDevice } from './deviceList';
import type { PointCommon } from './deviceReports';

/** A value on its way to a data point. */
export interface DeviceCommand {
    readonly oid: string;
    readonly value: DeviceValue;
}

/** A role that belongs to a door, not to a lamp. */
const DOOR_ROLE = /(^|\.)(lock|door)(\.|$)/;

/**
 * Whether a data point can be written.
 *
 * @param common - What its object says; missing while it can not be read.
 * @returns Whether it can.
 */
export const isWritable = (common: PointCommon | undefined): boolean =>
    common !== undefined && !isOidReadOnly({ write: common.write });

/**
 * Whether a data point belongs to a door: a lock of the list reports or takes its commands there, or its object is a
 * lock's.
 *
 * @param oid - The data point.
 * @param common - What its object says.
 * @param devices - The devices of the list.
 * @returns Whether nothing but a lock may write there.
 */
export const isDoorPoint = (oid: string, common: PointCommon | undefined, devices: readonly ListedDevice[]): boolean =>
    devices.some(device => device.kind === 'lock' && (device.oid === oid || device.command?.oid === oid)) ||
    DOOR_ROLE.test(common?.role ?? '');

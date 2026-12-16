/**
 * What is written to bring a device of the house into a state (ADR-0147): the value for its data point, or why there
 * is none.
 *
 * @module widgets/families/house/shared/deviceCommands
 * @remarks
 * Guard rail „the front door never opens unintentionally“. Every value the family writes is read back by what is
 * stored with the device before it leaves: a value that would not stand for the wanted state is no command. A value
 * that could open a door is one only where unlocking was asked for, whatever the list calls the device: a data point
 * a lock of the list reads as anything but locked, one whose value list names it so, or a „lamp“ whose object is a
 * lock's. The stored Wertezuordnung stays the only thing that says what a value means (ADR-0119); what the object
 * says is only ever a reason not to write.
 *
 * Pure; nothing is written here.
 */
import isOidReadOnly from '@/core/state/isOidReadOnly';
import { convertToOidType } from '@/core/state/useValueState';
import optionalNumber from '@/core/util/optionalNumber';
import { valueListOf } from '@/widgets/families/shared/mappingEncoding';
import { deviceValueOfNeutral, type DeviceValue } from '@/widgets/families/shared/valueMapping';
import type { DeviceStateOf, HouseDevice } from './deviceList';
import { deviceStateOf, type DeviceSituation } from './houseSituation';

import type { OidType } from '@/types';

/** A state a device can be brought into. */
export type CommandedState = DeviceStateOf<'light'> | DeviceStateOf<'lock'>;

/** A value on its way to a data point. */
export interface DeviceCommand {
    readonly oid: string;
    readonly value: DeviceValue;
}

/** The brightness of a dimmer whose object names no maximum: ioBroker's scale for it is percent. */
const FULL_BRIGHTNESS = 100;

/** A role that belongs to a door, not to a lamp. */
const DOOR_ROLE = /(^|\.)(lock|door)(\.|$)/;

/** A label that calls a value the open one of a lock. */
const OPENING_LABEL = /unlock|open|aufgeschlossen|aufschl|entriegel|offen|öffn/i;

/** The value a device's state is written as, before it takes the type of its data point. */
function storedValue(
    device: HouseDevice,
    to: CommandedState,
    { common }: DeviceSituation,
    brightness: number | undefined,
): DeviceValue | undefined {
    switch (device.kind) {
        case 'light': {
            const { mapping } = device;
            if (mapping && 'dimmer' in mapping) {
                return to === 'off' ? 0 : (brightness ?? optionalNumber(common?.max) ?? FULL_BRIGHTNESS);
            }
            return to === 'on' || to === 'off' ? deviceValueOfNeutral(mapping, to) : undefined;
        }
        case 'lock':
            return to === 'locked' || to === 'unlocked' ? deviceValueOfNeutral(device.mapping, to) : undefined;
        default:
            return undefined;
    }
}

/**
 * Whether a value could open a door.
 *
 * @param value - The value in the type of its data point.
 * @param target - The device it is written to.
 * @param devices - Every device of the house.
 * @returns Whether it is not safe to write without having been asked.
 */
function mayOpenADoor(value: DeviceValue, target: DeviceSituation, devices: readonly DeviceSituation[]): boolean {
    const {
        device: { kind, oid },
        common,
    } = target;
    const locks = devices.filter(({ device }) => device.kind === 'lock' && device.oid === oid);
    if (kind !== 'lock' && (locks.length > 0 || DOOR_ROLE.test(common?.role ?? ''))) {
        return true;
    }
    const isUnlocking = ({ device }: DeviceSituation): boolean =>
        device.kind === 'lock' &&
        (deviceStateOf(device, value) !== 'locked' ||
            !!device.mapping?.unlocked?.some(one => String(one) === String(value)));
    const label = (common && valueListOf(common as ioBroker.StateCommon))?.find(
        ([one]) => String(one) === String(value),
    )?.[1];
    return locks.some(isUnlocking) || (kind === 'lock' && !!label && OPENING_LABEL.test(label));
}

/** What a command depends on beyond the device. */
export interface CommandInputs {
    /** Every device of the house: one of them may share the data point. */
    readonly devices: readonly DeviceSituation[];
    /** The value to write instead of the one that is stored for the state: what the device reported before. */
    readonly value?: DeviceValue;
    /** The brightness a dimmer goes to when it is switched on; left out, its maximum. */
    readonly brightness?: number;
}

/**
 * The command that brings a device into a state.
 *
 * @param target - The device.
 * @param to - The state; `unlocked` only where the user was asked and said yes.
 * @param inputs - What it depends on beyond the device, see {@link CommandInputs}.
 * @returns The command; `undefined` where the device can not be operated: no data point or none that can be read,
 *   write-protected, or no value that stands for the state and for nothing else.
 */
export function commandOf(
    target: DeviceSituation,
    to: CommandedState,
    inputs: CommandInputs,
): DeviceCommand | undefined {
    const { device, common } = target;
    const { devices, value, brightness } = inputs;
    if (!device.oid || !common || isOidReadOnly({ write: common.write })) {
        return undefined;
    }
    const raw = value ?? storedValue(device, to, target, brightness);
    const written = raw === undefined ? undefined : convertToOidType(raw, common.type as OidType | undefined);
    if (written === undefined || deviceStateOf(device, written) !== to) {
        return undefined;
    }
    return to !== 'unlocked' && mayOpenADoor(written, target, devices)
        ? undefined
        : { oid: device.oid, value: written };
}

/**
 * The Lage des Hauses (ADR-0147): what the devices of the list really report — the one place it is worked
 * out, for every house widget and for the window's preview.
 *
 * @module widgets/families/house/shared/houseSituation
 * @remarks
 * Guard rail „no false reassurance“: missing data is never a good state. The house is `calm` only when
 * every device of the list has reported something readable, nothing is open, no smoke is reported and the
 * list itself was understood as a whole. A device that has not answered yet is `pending`: the house is
 * `loading`, and neither calm nor out of order. Without a connection the answers are the last known ones, and
 * the house is not calm either. A device without a data point, without a value, with a
 * value its Wertezuordnung does not know, or whose object is gone is `unreadable`.
 *
 * A lamp that „stays on“ counts as a lamp, not as an open one. Pure.
 */
import type { VisRxWidgetStateValues } from '@iobroker/types-vis-2';

import optionalNumber from '@/core/util/optionalNumber';
import { readDataPoint } from '@/widgets/families/shared/dataPointReading';
import { neutralOfDeviceValue, type DeviceValue } from '@/widgets/families/shared/valueMapping';
import {
    DEVICE_STATES,
    type DeviceKind,
    type DeviceListReading,
    type DeviceStateOf,
    type HouseDevice,
    type HouseRoom,
    type MappedKind,
} from './deviceList';

/** What a data point of the house answered. */
export interface DeviceReport {
    /** Its state; `null` without one. */
    readonly state: ioBroker.State | null;
    /** Whether its object is there and could be read. */
    readonly exists: boolean;
    /** The unit its object names. */
    readonly unit?: string;
}

/** The answers by data point; one that has not answered yet is missing. */
export type DeviceReports = Readonly<Record<string, DeviceReport | undefined>>;

/** The neutral state of a device: one of its Geräteart, or the number of a temperature. */
export type DeviceState = DeviceStateOf<MappedKind> | number;

/** One device in the Lage des Hauses. */
export interface DeviceSituation {
    readonly device: HouseDevice;
    /** Its room; `undefined` when the list does not have it. */
    readonly room: HouseRoom | undefined;
    /** Its neutral state; `undefined` when it reports nothing readable, or has not answered yet. */
    readonly state: DeviceState | undefined;
    /** Whether its data point has not answered yet. */
    readonly pending?: true;
    /** When its value last changed (ms). */
    readonly since?: number;
    /** The unit of a temperature. */
    readonly unit?: string;
}

/** The Gerätearten a house can have open, in the order they are named. */
export const OPEN_KINDS = ['window', 'lock', 'light'] as const;

/** A Geräteart that can be open. */
export type OpenKind = (typeof OPEN_KINDS)[number];

/** How many devices of a Geräteart there are, are open, report nothing readable and have not answered yet. */
export interface KindCount {
    readonly total: number;
    readonly open: number;
    readonly unreadable: number;
    readonly unknown: number;
}

/** The Lage des Hauses. */
export interface HouseSituation {
    /** Every device of the list, in its order. */
    readonly devices: readonly DeviceSituation[];
    /** What is open: windows open or tilted, unlocked locks, lamps on — in this order. */
    readonly open: readonly DeviceSituation[];
    readonly counts: Readonly<Record<OpenKind, KindCount>>;
    /** The smoke detectors that report smoke. */
    readonly smoke: readonly DeviceSituation[];
    /** The devices that report nothing readable. */
    readonly unreadable: readonly DeviceSituation[];
    /** Whether a device has not answered yet. */
    readonly loading: boolean;
    /** Whether the answers are of now; without a connection they are the last ones known. */
    readonly current: boolean;
    /** Whether everything is closed and off, as every device of the list has said. */
    readonly calm: boolean;
}

/** The state of each Geräteart that is not open. */
const CLOSED: Readonly<Record<OpenKind, DeviceState>> = { window: 'closed', lock: 'locked', light: 'off' };

/**
 * The neutral state a device value stands for, by what is stored with the device.
 *
 * @param device - The device.
 * @param value - What its data point reports.
 * @returns The state; `undefined` when the value says nothing the device's Wertezuordnung knows.
 */
export function deviceStateOf(device: HouseDevice, value: DeviceValue): DeviceState | undefined {
    if (device.kind === 'temperature') {
        return optionalNumber(value);
    }
    const { mapping } = device;
    if (mapping && 'dimmer' in mapping) {
        const brightness = optionalNumber(value);
        return brightness === undefined || brightness < 0 ? undefined : brightness > 0 ? 'on' : 'off';
    }
    return neutralOfDeviceValue<DeviceStateOf<MappedKind>>(mapping, DEVICE_STATES[device.kind], value);
}

/** Works out one device. */
function situationOfDevice(
    device: HouseDevice,
    room: HouseRoom | undefined,
    report: DeviceReport | undefined,
): DeviceSituation {
    if (!device.oid) {
        return { device, room, state: undefined };
    }
    if (!report) {
        return { device, room, state: undefined, pending: true };
    }
    const { state, exists, unit } = report;
    const { oid } = device;
    // The host's values map as the families read it, of this one data point.
    const values = {
        [`${oid}.val`]: state?.val,
        [`${oid}.q`]: state?.q ?? 0,
        [`${oid}.lc`]: state?.lc,
        [`${oid}.ts`]: state?.ts,
    } as VisRxWidgetStateValues;
    const point = readDataPoint(values, oid);
    if (!exists || point.kind !== 'reported') {
        return { device, room, state: undefined };
    }
    return {
        device,
        room,
        state: deviceStateOf(device, point.value),
        ...(point.lc === undefined ? {} : { since: point.lc }),
        ...(unit && device.kind === 'temperature' ? { unit } : {}),
    };
}

/** Whether a device is open: not in the closed state of its Geräteart. */
const isOpen = ({ device, state }: DeviceSituation): boolean =>
    state !== undefined &&
    (OPEN_KINDS as readonly DeviceKind[]).includes(device.kind) &&
    state !== CLOSED[device.kind as OpenKind] &&
    !(device.kind === 'light' && device.staysOn);

/**
 * Works out the Lage des Hauses.
 *
 * @param reading - The device list as it was read.
 * @param reports - What its data points have answered so far.
 * @param current - Whether the answers are of now: the connection stands and all were read since.
 * @returns The Lage.
 */
export function houseSituation(
    reading: Extract<DeviceListReading, { kind: 'list' }>,
    reports: DeviceReports,
    current: boolean,
): HouseSituation {
    const { list, newer, dropped } = reading;
    const rooms = new Map(list.rooms.map(room => [room.id, room]));
    const devices = list.devices.map(device => situationOfDevice(device, rooms.get(device.room), reports[device.oid]));
    const isUnreadable = ({ state, pending }: DeviceSituation): boolean => state === undefined && !pending;

    const ofKind = (kind: DeviceKind): DeviceSituation[] => devices.filter(({ device }) => device.kind === kind);
    const countOf = (kind: OpenKind): KindCount => {
        const all = ofKind(kind);
        return {
            total: all.length,
            open: all.filter(isOpen).length,
            unreadable: all.filter(isUnreadable).length,
            unknown: all.filter(({ pending }) => pending).length,
        };
    };
    const open = OPEN_KINDS.flatMap(kind => ofKind(kind).filter(isOpen));
    const counts = { window: countOf('window'), lock: countOf('lock'), light: countOf('light') };
    const smoke = ofKind('smoke').filter(({ state }) => state === 'smoke');
    const unreadable = devices.filter(isUnreadable);
    const loading = devices.some(({ pending }) => pending);
    return {
        devices,
        open,
        counts,
        smoke,
        unreadable,
        loading,
        current,
        calm:
            current &&
            !newer &&
            !dropped &&
            !loading &&
            !unreadable.length &&
            !smoke.length &&
            !open.length &&
            OPEN_KINDS.some(kind => counts[kind].total > 0),
    };
}

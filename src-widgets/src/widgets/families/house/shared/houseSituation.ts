/**
 * The Lage des Hauses (ADR-0147): what the devices of the list really report — the one place it is worked
 * out, for every house widget and for the window's preview.
 *
 * @module widgets/families/house/shared/houseSituation
 * @remarks
 * Guard rail „no false reassurance“: missing data is never a good state. The house is `calm` only when
 * every device of the house has reported something readable, nothing is open, no smoke is reported and the
 * list itself was understood as a whole. A device that has not answered yet is `pending`: the house is
 * `loading`, and neither calm nor out of order. Without a connection the answers are the last known ones, and
 * the house is not calm either. A device without a data point, without a value, with a
 * value its Wertezuordnung does not know, or whose object is gone is `unreadable`.
 *
 * What a device says is what it confirms (`ack`). A value without it is a command somebody has given: the lock
 * stays as it has reported itself last, and one that has reported nothing yet is unreadable, however the command
 * reads. A lamp does the same, but one that has confirmed nothing is shown as it was told, so that it can be operated:
 * it is `unconfirmed`, and the house is not calm on its word. The data points of scripts and those a user keeps himself
 * are the exception: nobody confirms a value there, so it is the report.
 *
 * A lamp that „stays on“ counts as a lamp, not as an open one.
 *
 * The garden devices of the list are worked out beside it (`gardenSituation`) and are none of `devices`: „alles zu, alles
 * aus“ says nothing of a dry Beet, a mower or a Regentonne, so one that reports nothing readable does not take it back.
 * Water is the exception: the house is calm only while no valve is in trouble (`valves`).
 *
 * {@link houseSituation} is the only way to a Lage, and it hands out none that is not finished: what is known beyond the
 * reports goes in with them. Pure.
 */
import optionalNumber from '@/core/util/optionalNumber';
import type { DataPointState } from '@/widgets/families/shared/dataPointReading';
import { neutralOfDeviceValue, type DeviceValue } from '@/widgets/families/shared/valueMapping';
import {
    DEVICE_STATES,
    isGardenDevice,
    type DeviceListReading,
    type DeviceStateOf,
    type HouseDevice,
    type HouseKind,
    type HouseRoom,
    type MappedKind,
} from './deviceList';
import { isOwnState, readState, type DeviceReport, type DeviceReports, type PointCommon } from './deviceReports';
import { gardenPointsOf } from './gardenDevices';
import type { DeviceAnswers } from './houseWatch';
import {
    gardenSituation,
    NOTHING_BEYOND,
    reportedGarden,
    type BeyondReports,
    type GardenSituation,
    type ReportedGarden,
} from './gardenSituation';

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
    /** Whether its state is only what the lamp was told: it has confirmed nothing. */
    readonly unconfirmed?: true;
    /** When its value last changed (ms). */
    readonly since?: number;
    /** The unit of a temperature. */
    readonly unit?: string;
    /** The report its state is read from. */
    readonly report?: ioBroker.State;
    /** What its object says of the data point; missing while it can not be read. */
    readonly common?: PointCommon;
    /** Whether a lamp is on a data point of the garden, such as a valve: only the garden operates that. */
    readonly ofGarden?: true;
    /** What the object of a lock's command point says of it; missing while it can not be read. */
    readonly commandPoint?: PointCommon;
}

/** The Gerätearten a house can have open, in the order they are named. */
export const OPEN_KINDS = ['window', 'lock', 'light'] as const;

/** A Geräteart that can be open. */
export type OpenKind = (typeof OPEN_KINDS)[number];

/**
 * How many devices of a Geräteart there are, are open, report nothing readable, have not answered yet, and are off on
 * nobody's word but the command.
 */
export interface KindCount {
    readonly total: number;
    readonly open: number;
    readonly unreadable: number;
    readonly unknown: number;
    readonly unconfirmed: number;
}

/** The Lage des Hauses. */
export interface HouseSituation {
    /** Every device of the house, in the order of the list; those of the garden are in {@link garden}. */
    readonly devices: readonly DeviceSituation[];
    /** What is open: windows open or tilted, unlocked locks, lamps on — in this order. */
    readonly open: readonly DeviceSituation[];
    readonly counts: Readonly<Record<OpenKind, KindCount>>;
    /** The lamps that burn and „stay on“: not open, but not off either. */
    readonly staying: readonly DeviceSituation[];
    /** The smoke detectors that report smoke. */
    readonly smoke: readonly DeviceSituation[];
    /** The devices that report nothing readable. */
    readonly unreadable: readonly DeviceSituation[];
    /** The lamps that were told to be off and have confirmed nothing; not those that „stay on“. */
    readonly unconfirmed: readonly DeviceSituation[];
    /**
     * Whether the list is known only in part: it is of a newer version, or has entries nobody can use. What is missing
     * may be open, so nothing is said to be closed or off as a whole.
     */
    readonly incomplete: boolean;
    /** Whether a device has not answered yet; of the garden only the valves count. */
    readonly loading: boolean;
    /**
     * Whether the answers are of now; without a connection they are the last ones known. What the garden shows beyond its
     * valves holds nothing up: that is in `garden.current`.
     */
    readonly current: boolean;
    /** Whether everything is closed and off, as every device of the house has said, and no valve is in trouble. */
    readonly calm: boolean;
    /** What the garden devices of the list say. */
    readonly garden: GardenSituation;
}

/**
 * How much of the house is open: the devices, and the valves that are open when they should not be, or may be.
 *
 * @param situation - The Lage des Hauses.
 * @param situation.open - What is open of the house.
 * @param situation.garden - The garden.
 * @returns The number.
 */
export const openCount = ({ open, garden }: Pick<HouseSituation, 'open' | 'garden'>): number =>
    open.length + garden.valves.open.length;

/**
 * How many devices report nothing readable that the calm of the house needs: its own, and the valves.
 *
 * @param situation - The Lage des Hauses.
 * @param situation.unreadable - Those of the house.
 * @param situation.garden - The garden.
 * @returns The number.
 */
export const unreadableCount = ({ unreadable, garden }: Pick<HouseSituation, 'unreadable' | 'garden'>): number =>
    unreadable.length + garden.valves.unreadable.length;

/**
 * Whether a valve does not answer, runs too long or can not be read.
 *
 * @param situation - The Lage des Hauses.
 * @param situation.garden - The garden.
 * @param situation.garden.valves - Its valves.
 * @returns Whether one does.
 */
export const hasValveTrouble = ({ garden: { valves } }: Pick<HouseSituation, 'garden'>): boolean =>
    valves.open.length + valves.unreadable.length > 0;

/**
 * Whether a valve has not answered yet: water may be running.
 *
 * @param situation - The Lage des Hauses.
 * @param situation.garden - The garden.
 * @returns Whether one has not.
 */
export const isWaterAwaited = ({ garden }: { readonly garden: Pick<ReportedGarden, 'beds'> }): boolean =>
    garden.beds.some(({ water }) => water.kind === 'pending');

/**
 * Whether there is something to say of the house: a device, a list known only in part, or a valve nobody may overlook.
 *
 * @param situation - The Lage des Hauses.
 * @returns Whether there is.
 */
export const isToldOf = (situation: HouseSituation): boolean =>
    situation.devices.length > 0 || situation.incomplete || hasValveTrouble(situation);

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

/**
 * What a device itself has reported: never a command it has not carried out.
 *
 * @param device - The device.
 * @param report - What its data point answered.
 * @param report.state - Its state.
 * @param report.confirmed - What the device has confirmed last.
 * @returns The state; `null` when the device has said nothing.
 */
function reportedBy(
    device: HouseDevice,
    { state, confirmed }: Pick<DeviceReport, 'state' | 'confirmed'>,
): ioBroker.State | null {
    const { kind, oid } = device;
    if (!state || state.ack) {
        return state;
    }
    if (kind === 'lock') {
        return confirmed ?? null;
    }
    return kind === 'light' && !isOwnState(oid) ? (confirmed ?? state) : state;
}

/** Whether and what the device itself has reported, with the state it is read from. */
function readReport(
    device: HouseDevice,
    report: Pick<DeviceReport, 'state' | 'confirmed'>,
): { readonly state: ioBroker.State | null; readonly point: DataPointState } {
    const state = reportedBy(device, report);
    return { state, point: readState(device.oid, state) };
}

/**
 * The neutral state a device had reported, for a report of any time: recorded ones are read like those of now.
 *
 * @param device - The device.
 * @param report - What its data point held.
 * @param report.state - Its state.
 * @param report.confirmed - What the device had confirmed last.
 * @returns The state; `undefined` when it says nothing readable.
 */
export function stateInReport(
    device: HouseDevice,
    report: Pick<DeviceReport, 'state' | 'confirmed'>,
): DeviceState | undefined {
    const { point } = readReport(device, report);
    return point.kind === 'reported' ? deviceStateOf(device, point.value) : undefined;
}

/** Works out one device. */
function situationOfDevice(device: HouseDevice, room: HouseRoom | undefined, reports: DeviceReports): DeviceSituation {
    const report = reports[device.oid];
    const told = device.kind === 'lock' && device.command ? reports[device.command.oid] : undefined;
    const commandPoint = told?.exists && told.common ? { commandPoint: told.common } : {};
    if (!device.oid) {
        return { device, room, state: undefined };
    }
    if (!report) {
        return { device, room, state: undefined, pending: true };
    }
    const { exists, unit, common } = report;
    const { state, point } = readReport(device, report);
    const about = { ...(exists && common ? { common } : {}), ...commandPoint };
    if (!exists || point.kind !== 'reported') {
        return { device, room, state: undefined, ...about };
    }
    return {
        device,
        room,
        ...about,
        ...(state ? { report: state } : {}),
        ...(device.kind === 'light' && state?.ack === false && !isOwnState(device.oid) ? { unconfirmed: true } : {}),
        state: deviceStateOf(device, point.value),
        ...(point.lc === undefined ? {} : { since: point.lc }),
        ...(unit && device.kind === 'temperature' ? { unit } : {}),
    };
}

/** Whether a device is open: not in the closed state of its Geräteart. */
const isOpen = ({ device, state }: DeviceSituation): boolean =>
    state !== undefined &&
    (OPEN_KINDS as readonly HouseKind[]).includes(device.kind) &&
    state !== CLOSED[device.kind as OpenKind] &&
    !(device.kind === 'light' && device.staysOn);

/** A device list that could be read. */
type ListReading = Extract<DeviceListReading, { kind: 'list' }>;

/** The house as its devices report it. */
interface ReportedHouse extends Omit<HouseSituation, 'garden' | 'calm'> {
    readonly garden: ReportedGarden;
    /** Whether the house is calm but for its valves. */
    readonly calmBesidesValves: boolean;
}

/** What was read last of some answers, with the list and the moment it is of, and the Lage of nothing but that. */
const lastRead = new WeakMap<
    DeviceReports,
    Omit<DeviceAnswers, 'reports'> & {
        readonly reading: ListReading;
        readonly reported: ReportedHouse;
        readonly situation: HouseSituation;
    }
>();

/**
 * Works out the Lage des Hauses. The same answers are read once, whoever asks: who shows the house and who operates it
 * hear the same.
 *
 * @param reading - The device list as it was read.
 * @param answers - What its data points have answered so far.
 * @param beyond - What is known beyond that: what the garden was told, what has gone past its time, the rain. It can only
 *   take the calm of the house away.
 * @returns The Lage.
 */
export function houseSituation(
    reading: ListReading,
    answers: DeviceAnswers,
    beyond: BeyondReports = NOTHING_BEYOND,
): HouseSituation {
    const { reports, current, allCurrent } = answers;
    let known = lastRead.get(reports);
    if (known?.reading !== reading || known.current !== current || known.allCurrent !== allCurrent) {
        const reported = reportedHouse(reading, answers);
        known = { reading, current, allCurrent, reported, situation: finished(reported, NOTHING_BEYOND) };
        lastRead.set(reports, known);
    }
    return beyond === NOTHING_BEYOND ? known.situation : finished(known.reported, beyond);
}

/** The Lage of a house whose devices were read. */
function finished({ calmBesidesValves, ...reported }: ReportedHouse, beyond: BeyondReports): HouseSituation {
    const garden = gardenSituation(reported.garden, beyond);
    return { ...reported, garden, calm: calmBesidesValves && !hasValveTrouble({ garden }) };
}

/** What the devices of a list report. */
function reportedHouse(reading: ListReading, { reports, current, allCurrent }: DeviceAnswers): ReportedHouse {
    const { list, newer, dropped } = reading;
    const rooms = new Map(list.rooms.map(room => [room.id, room]));
    const gardenPoints = new Set(list.devices.filter(isGardenDevice).flatMap(gardenPointsOf));
    const devices = list.devices.flatMap((device): DeviceSituation[] => {
        if (isGardenDevice(device)) {
            return [];
        }
        const one = situationOfDevice(device, rooms.get(device.room), reports);
        return [device.kind === 'light' && gardenPoints.has(device.oid) ? { ...one, ofGarden: true } : one];
    });
    const isUnreadable = ({ state, pending }: DeviceSituation): boolean => state === undefined && !pending;

    const isUnconfirmed = (one: DeviceSituation): boolean =>
        !!one.unconfirmed && one.state === 'off' && !(one.device.kind === 'light' && one.device.staysOn);

    const ofKind = (kind: HouseKind): DeviceSituation[] => devices.filter(({ device }) => device.kind === kind);
    const countOf = (kind: OpenKind): KindCount => {
        const all = ofKind(kind);
        return {
            total: all.length,
            open: all.filter(isOpen).length,
            unreadable: all.filter(isUnreadable).length,
            unknown: all.filter(({ pending }) => pending).length,
            unconfirmed: all.filter(isUnconfirmed).length,
        };
    };
    const open = OPEN_KINDS.flatMap(kind => ofKind(kind).filter(isOpen));
    const counts = { window: countOf('window'), lock: countOf('lock'), light: countOf('light') };
    const staying = ofKind('light').filter(one => one.state === 'on' && !isOpen(one));
    const smoke = ofKind('smoke').filter(({ state }) => state === 'smoke');
    const unreadable = devices.filter(isUnreadable);
    const unconfirmed = devices.filter(isUnconfirmed);
    const incomplete = newer || dropped > 0;
    const garden = reportedGarden(list.devices, rooms, reports, {
        current: allCurrent,
        incomplete,
        winterBreak: list.winterBreak,
    });
    const loading = devices.some(({ pending }) => pending) || isWaterAwaited({ garden });
    return {
        devices,
        open,
        counts,
        staying,
        smoke,
        unreadable,
        unconfirmed,
        incomplete,
        loading,
        current,
        calmBesidesValves:
            current &&
            !incomplete &&
            !loading &&
            !unreadable.length &&
            !unconfirmed.length &&
            !smoke.length &&
            !open.length &&
            OPEN_KINDS.some(kind => counts[kind].total > 0),
        garden,
    };
}

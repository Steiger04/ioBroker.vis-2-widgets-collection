/**
 * What the mowers of the list say (ADR-0147), a part of the Lage of the garden (`gardenSituation`).
 *
 * @module widgets/families/house/shared/mowerSituation
 * @remarks
 * A mower may have two data points for what it does, because many report on one what they are at and on another that
 * something is wrong. The second one goes first as far as its values are assigned; a value nobody has assigned leaves
 * the state, as not every „error“ of a device needs somebody: a break for the rain, an empty battery.
 *
 * Guard rail „no false reassurance“: what is not known is no state. One that idles and does not say where is `ready`,
 * never „in the station“. Where a data point takes the commands as well, only what the mower has confirmed counts, also
 * where nobody ever does: what it was told is no report.
 *
 * Pure.
 */
import optionalNumber from '@/core/util/optionalNumber';
import type { DataPointState } from '@/widgets/families/shared/dataPointReading';
import { neutralOfDeviceValue } from '@/widgets/families/shared/valueMapping';
import type { HouseRoom, ListedDevice } from './deviceList';
import { readState, type DeviceReport, type DeviceReports } from './deviceReports';
import type { Commanding } from './gardenCommands';
import { GARDEN_STATES, gardenPointsOf, type MappedPoint, type MowerDevice, type MowerState } from './gardenDevices';
import { dockOf, goOf } from './mowerCommands';
import type { MowerOrder } from './mowerOrder';

/** What a data point says a mower does. */
type Said =
    | { readonly kind: 'state'; readonly state: MowerState }
    /** Nothing readable; `value` is what it says instead, where nobody has assigned it. */
    | { readonly kind: 'unreadable'; readonly value?: ioBroker.StateValue }
    /** It has not answered yet. */
    | { readonly kind: 'pending' };

/** What is known of what a mower does. */
export type MowerActivity =
    | Said
    /** The mower has data points, but none that says it. */
    | { readonly kind: 'unreported' }
    /** The mower has no data point at all. */
    | { readonly kind: 'unbound' };

/** What is known of the battery of a mower. */
export type MowerBattery =
    | {
          readonly kind: 'number';
          /** In whole percent. */
          readonly value: number;
      }
    | { readonly kind: 'unreadable' }
    | { readonly kind: 'pending' };

/** A mower as its data points report it. */
export interface ReportedMower {
    readonly device: MowerDevice;
    /** Its room; `undefined` when the list does not have it. */
    readonly room: HouseRoom | undefined;
    readonly activity: MowerActivity;
    /** Whether the data point that would say that it is stuck says nothing readable. */
    readonly faultUnknown?: true;
    /** Its battery; missing without a data point. */
    readonly battery?: MowerBattery;
    /**
     * Since when its data points have said what they say now, the later of the two (ms). That one is read again and says
     * the same is no news: many are asked once a minute.
     */
    readonly since?: number;
    /** What sends it off and to its station, or why it can not be done; missing where it is not bound. */
    readonly go?: Commanding;
    readonly dock?: Commanding;
}

/** A mower in the Lage of the garden. */
export interface MowerSituation extends ReportedMower {
    /** What it was told and has not done yet ({@link mowerOrder}); missing where there is nothing of the kind. */
    readonly order?: MowerOrder;
}

/** What a data point of a mower holds that comes from the mower itself; none where its object is gone. */
function stateAt(
    { go, dock }: MowerDevice,
    oid: string,
    { state, confirmed, exists }: DeviceReport,
): ioBroker.State | null | undefined {
    const isTold = [go?.oid, go?.duration?.oid, dock?.oid].includes(oid);
    return !exists ? null : isTold && !state?.ack ? confirmed : state;
}

/** What a data point of a mower has reported. */
const reportedAt = (device: MowerDevice, oid: string, report: DeviceReport): DataPointState =>
    readState(oid, stateAt(device, oid, report));

/** Since when the data points of a mower have said what they say now (ms). */
function sinceOf(device: MowerDevice, reports: DeviceReports): number | undefined {
    const changes = [device.state, device.error].flatMap(point => {
        const report = point && reports[point.oid];
        return (report && stateAt(device, point.oid, report)?.lc) ?? [];
    });
    return changes.length ? Math.max(...changes) : undefined;
}

/** What a data point says the mower does. */
function saidAt(device: MowerDevice, { oid, mapping }: MappedPoint<MowerState>, reports: DeviceReports): Said {
    const report = reports[oid];
    if (!report) {
        return { kind: 'pending' };
    }
    const point = reportedAt(device, oid, report);
    if (point.kind !== 'reported') {
        return { kind: 'unreadable' };
    }
    const state = neutralOfDeviceValue(mapping, GARDEN_STATES.mower, point.value);
    return state ? { kind: 'state', state } : { kind: 'unreadable', value: point.value };
}

/** What is known of the battery. */
function batteryAt(device: MowerDevice, oid: string, reports: DeviceReports): MowerBattery {
    const report = reports[oid];
    if (!report) {
        return { kind: 'pending' };
    }
    const point = reportedAt(device, oid, report);
    const value = point.kind === 'reported' ? optionalNumber(point.value) : undefined;
    return value === undefined || value < 0 || value > 100
        ? { kind: 'unreadable' }
        : { kind: 'number', value: Math.floor(value) };
}

/**
 * Works out one mower.
 *
 * @param device - The mower.
 * @param room - Its room.
 * @param reports - What the data points have answered so far.
 * @param devices - The devices of the list.
 * @returns What it says and what it can be told, before anything is known of what it was told.
 */
export function reportedMower(
    device: MowerDevice,
    room: HouseRoom | undefined,
    reports: DeviceReports,
    devices: readonly ListedDevice[],
): ReportedMower {
    const { state, error, battery } = device;
    const since = sinceOf(device, reports);
    const go = goOf(device, reports, devices);
    const dock = dockOf(device, reports, devices);
    const fault = error && saidAt(device, error, reports);
    const activity = ((): MowerActivity => {
        if (fault?.kind === 'state' || fault?.kind === 'pending') {
            return fault;
        }
        return state
            ? saidAt(device, state, reports)
            : { kind: gardenPointsOf(device).length ? 'unreported' : 'unbound' };
    })();
    return {
        device,
        room,
        activity,
        ...(fault?.kind === 'unreadable' && fault.value === undefined ? { faultUnknown: true } : {}),
        ...(battery ? { battery: batteryAt(device, battery, reports) } : {}),
        ...(since === undefined ? {} : { since }),
        ...(go ? { go } : {}),
        ...(dock ? { dock } : {}),
    };
}

/**
 * The state of a mower.
 *
 * @param mower - The mower.
 * @param mower.activity - What is known of what it does.
 * @returns The state; `undefined` where nobody knows.
 */
export const mowerState = ({ activity }: Pick<ReportedMower, 'activity'>): MowerState | undefined =>
    activity.kind === 'state' ? activity.state : undefined;

/**
 * Whether a mower needs somebody: it is stuck or reports an error.
 *
 * @param mower - The mower.
 * @returns Whether it does.
 */
export const isStuck = (mower: ReportedMower): boolean => mowerState(mower) === 'stuck';

/** The states of a mower that does what it is for, or waits for it. */
const AT_WORK: readonly (MowerState | undefined)[] = ['mowing', 'returning', 'docked', 'ready'];

/**
 * Whether a mower does what it is for, or waits for it: nobody has stopped it or turned it off.
 *
 * @param mower - The mower.
 * @returns Whether it does.
 */
export const isAtWork = (mower: ReportedMower): boolean => AT_WORK.includes(mowerState(mower));

/**
 * Whether a mower leaves open what it should say. One whose state is not bound is not asked for it.
 *
 * @param mower - The mower.
 * @param mower.activity - What is known of what it does.
 * @param mower.battery - What is known of its battery.
 * @param mower.faultUnknown - Whether nobody knows if it is stuck.
 * @returns Whether it does.
 */
export const isInDoubt = ({ activity, battery, faultUnknown }: ReportedMower): boolean =>
    !['state', 'unreported'].includes(activity.kind) || battery?.kind === 'unreadable' || !!faultUnknown;

/**
 * Whether a data point of a mower that is shown has not answered yet.
 *
 * @param mower - The mower.
 * @param mower.activity - What is known of what it does.
 * @param mower.battery - What is known of its battery.
 * @returns Whether one has not.
 */
export const isAwaited = ({ activity, battery }: ReportedMower): boolean =>
    activity.kind === 'pending' || battery?.kind === 'pending';

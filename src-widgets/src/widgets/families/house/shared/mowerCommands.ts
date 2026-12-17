/**
 * What is written to send a mower off and to its station (ADR-0147), or why there is nothing that could be.
 *
 * @module widgets/families/house/shared/mowerCommands
 * @remarks
 * The same rules as for the water (`gardenCommands`) where they hold for both: the data point is there, can be written
 * and is none of a door, and the value arrives as it was meant. A mower ends by itself, so it needs no safe end. But one
 * whose word for „mowing“ or „at the station“ nobody knows is not sent there: nobody would ever hear that it went.
 *
 * Pure; nothing is written here.
 */
import { neutralOfDeviceValue } from '@/widgets/families/shared/valueMapping';
import type { DeviceCommand } from './commandPoints';
import type { ListedDevice } from './deviceList';
import type { DeviceReports } from './deviceReports';
import { arriving, durationCommand, firstLack, isSame, lackOf, type Commanding } from './gardenCommands';
import { GARDEN_STATES, type GardenStateOf, type MowerDevice } from './gardenDevices';

type MowerState = GardenStateOf<'mower'>;

/** What a mower reports once it has been sent off. */
export const WENT_OFF: readonly MowerState[] = ['mowing'];

/** What a mower reports once it has been sent to its station. */
export const WENT_HOME: readonly MowerState[] = ['returning', 'docked'];

/** Whether a value stands for another state than it is to bring about, where it is written to what reports the mower. */
const meansOther = (
    { state, error }: MowerDevice,
    { oid, value }: DeviceCommand,
    wanted: readonly MowerState[],
): boolean =>
    [state, error].some(point => {
        const means = point?.oid === oid ? neutralOfDeviceValue(point.mapping, GARDEN_STATES.mower, value) : undefined;
        return means !== undefined && !wanted.includes(means);
    });

/** Whether nothing would ever report one of some states of a mower. */
const isUnheard = ({ state, error }: MowerDevice, wanted: readonly MowerState[]): boolean =>
    !wanted.some(one => state?.mapping?.[one]?.length || error?.mapping?.[one]?.length);

/**
 * What sends a mower off, for as long as the list says where the mower is told so.
 *
 * @param mower - The mower.
 * @param reports - What the data points have answered.
 * @param devices - The devices of the list.
 * @returns The command or why there is none; `undefined` where none is bound. Whether it is the time to send it off is
 *   not asked here.
 */
export function goOf(
    mower: MowerDevice,
    reports: DeviceReports,
    devices: readonly ListedDevice[],
): Commanding | undefined {
    const { state, error, battery, go, dock } = mower;
    if (!go) {
        return undefined;
    }
    const place = { reports, devices };
    const { duration } = go;
    const lacks = firstLack(lackOf(go.oid, place), duration && lackOf(duration.oid, place));
    if (lacks) {
        return { lacks };
    }
    const value = arriving(go, place);
    const others = [go.oid, dock?.oid, state?.oid, error?.oid, battery];
    if (value === undefined || (duration && others.includes(duration.oid))) {
        return { lacks: 'value' };
    }
    const command = { oid: go.oid, value };
    if (isSame(command, dock) || meansOther(mower, command, WENT_OFF)) {
        return { lacks: 'value' };
    }
    const timed = duration && durationCommand(duration.oid, duration.minutes, duration, place);
    if (duration && !timed) {
        return { lacks: 'duration' };
    }
    return isUnheard(mower, WENT_OFF)
        ? { lacks: 'unreported' }
        : {
              command: {
                  ...(timed ? { first: timed.command } : {}),
                  command,
                  ...(timed ? { lasts: timed.lasts } : {}),
              },
          };
}

/**
 * What sends a mower to its station.
 *
 * @param mower - The mower.
 * @param reports - What the data points have answered.
 * @param devices - The devices of the list.
 * @returns The command or why there is none; `undefined` where none is bound.
 */
export function dockOf(
    mower: MowerDevice,
    reports: DeviceReports,
    devices: readonly ListedDevice[],
): Commanding | undefined {
    const { go, dock } = mower;
    if (!dock) {
        return undefined;
    }
    const place = { reports, devices };
    const lacks = lackOf(dock.oid, place);
    if (lacks) {
        return { lacks };
    }
    const value = arriving(dock, place);
    const command = value === undefined ? undefined : { oid: dock.oid, value };
    if (!command || isSame(command, go) || go?.duration?.oid === dock.oid || meansOther(mower, command, WENT_HOME)) {
        return { lacks: 'value' };
    }
    return isUnheard(mower, WENT_HOME) ? { lacks: 'unreported' } : { command: { command } };
}

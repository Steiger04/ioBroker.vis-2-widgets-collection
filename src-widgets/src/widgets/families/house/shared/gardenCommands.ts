/**
 * What is written to water a Beet and to stop the water (ADR-0147), or why there is nothing that could be; and what
 * holds for every command of a garden device (`mowerCommands` goes by it, too).
 *
 * @module widgets/families/house/shared/gardenCommands
 * @remarks
 * Guard rail „no water without a safe end“: the widgets run in a browser and can not close a valve once the tablet is
 * off. This is the only place the start of water comes from; without `ends` in the list there is none, on no way. Nor is there one
 * where nobody could tell whether the water runs, where the duration would be 0 or not arrive as it was meant, and
 * where the value would stand for something else. Stopping asks for none of it: it is there as soon as its data point
 * can be written — but where a duration would stay in the device, only together with setting that to 0. A stop without it
 * would open the valve again after that time, and then nothing closes it.
 *
 * What is missing has a name ({@link Lack}), so the window can say it from the same source the widget goes by.
 *
 * Pure; nothing is written here.
 */
import { convertToOidType } from '@/core/state/useValueState';
import optionalNumber from '@/core/util/optionalNumber';
import { neutralOfDeviceValue, type DeviceValue } from '@/widgets/families/shared/valueMapping';
import { isDoorPoint, isWritable, type DeviceCommand } from './commandPoints';
import type { ListedDevice } from './deviceList';
import type { DeviceReports } from './deviceReports';
import {
    GARDEN_STATES,
    type BedDevice,
    type SeparateDuration,
    type ValueCommand,
    type WrittenDuration,
} from './gardenDevices';

import type { OidType } from '@/types';

/** What is written to a garden device for one thing it is to do. */
export interface GardenCommand {
    /** Written before: without it the {@link command} is not sent. */
    readonly first?: DeviceCommand;
    readonly command: DeviceCommand;
    /** How long the device runs by it (min), where it is told so: less than the list says where it takes no more. */
    readonly lasts?: number;
}

/** Why a command that is bound can not be given. */
export type Lack =
    /** A data point has not answered yet. */
    | 'pending'
    /** A data point is not there or can not be read. */
    | 'missing'
    /** A data point can not be written. */
    | 'locked'
    /** A data point belongs to a door. */
    | 'door'
    /** A value does not stand for what it is meant for, or is another one by the time it arrives. */
    | 'value'
    /** No duration can be written that the device would take. */
    | 'duration'
    /** Nothing would report that it was done: whether the valve is open, or where the mower goes. */
    | 'unreported'
    /** Nobody has said that the water ends without this browser. */
    | 'unsafe'
    /** The duration that would stay can not be set to 0 before: the valve would open again after it. */
    | 'standing';

/** A command, or why there is none. */
export type Commanding = { readonly command: GardenCommand } | { readonly lacks: Lack };

/** Where a command is worked out. */
export interface CommandPlace {
    readonly reports: DeviceReports;
    /** The devices of the list: one of them may be a lock on the same data point. */
    readonly devices: readonly ListedDevice[];
}

/**
 * A value in the type of its data point.
 *
 * @param command - The data point and the value for it.
 * @param command.oid - The data point.
 * @param command.value - The value.
 * @param place - Where the command is worked out.
 * @param place.reports - What the data points have answered.
 * @returns The value as it is written; `undefined` where it would be another one then.
 */
export function arriving({ oid, value }: ValueCommand, { reports }: CommandPlace): DeviceValue | undefined {
    const written = convertToOidType(value, reports[oid]?.common?.type as OidType | undefined);
    return written !== undefined && String(written) === String(value) ? written : undefined;
}

/**
 * Why nothing can be written to a data point.
 *
 * @param oid - The data point.
 * @param place - Where the command is worked out.
 * @param place.reports - What the data points have answered.
 * @param place.devices - The devices of the list.
 * @returns The reason; `undefined` where it can be written.
 */
export function lackOf(oid: string, { reports, devices }: CommandPlace): Lack | undefined {
    const report = reports[oid];
    if (!report) {
        return 'pending';
    }
    if (!report.exists || !report.common) {
        return 'missing';
    }
    if (isDoorPoint(oid, report.common, devices)) {
        return 'door';
    }
    return isWritable(report.common) ? undefined : 'locked';
}

/**
 * The first of some reasons.
 *
 * @param lacks - The reasons.
 * @returns The one to see to first.
 */
export const firstLack = (...lacks: readonly (Lack | undefined)[]): Lack | undefined =>
    (['pending', 'missing', 'door', 'locked'] as const).find(one => lacks.includes(one));

/**
 * The number a duration is written as.
 *
 * @param minutes - How long (min).
 * @param written - How the device takes it.
 * @param written.unit - The unit.
 * @param written.max - The longest it takes.
 * @param written.step - The steps it counts in.
 * @returns The number, never 0: at least one step, at most the longest; `undefined` where there is none between them,
 *   or nobody has said the unit.
 */
function durationNumber(minutes: number, { unit, max = Infinity, step }: WrittenDuration): number | undefined {
    if (!unit) {
        return undefined;
    }
    const wanted = Math.min(unit === 's' ? minutes * 60 : minutes, max);
    // Steps of a tenth are none of a computer: a little more than the wanted one is still it.
    const number = step ? Number((Math.max(1, Math.floor(wanted / step + 1e-9)) * step).toFixed(6)) : wanted;
    return number > 0 && number <= max ? number : undefined;
}

/** A number in the form a duration is written. */
const durationValue = (number: number, { written }: WrittenDuration): DeviceValue =>
    written === 'text' ? String(number) : number;

/**
 * The command that writes how long a device is to run.
 *
 * @param oid - The data point.
 * @param minutes - How long (min).
 * @param written - How the device takes it.
 * @param place - Where the command is worked out.
 * @returns The command and how long that is (min); `undefined` where there is no duration the device would take.
 */
export function durationCommand(
    oid: string,
    minutes: number,
    written: WrittenDuration,
    place: CommandPlace,
): { readonly command: DeviceCommand; readonly lasts: number } | undefined {
    const number = durationNumber(minutes, written);
    const value = number === undefined ? undefined : arriving({ oid, value: durationValue(number, written) }, place);
    return number === undefined || value === undefined
        ? undefined
        : { command: { oid, value }, lasts: written.unit === 's' ? number / 60 : number };
}

/**
 * What a value means to the valve, where it is written to the data point that reports it.
 *
 * @returns The state; `undefined` where it is another data point, `null` where it stands for none.
 */
function valveMeaning({ valve }: BedDevice, { oid, value }: DeviceCommand): 'open' | 'closed' | null | undefined {
    return valve?.oid === oid ? (neutralOfDeviceValue(valve.mapping, GARDEN_STATES.valve, value) ?? null) : undefined;
}

/**
 * Whether two commands are the same one.
 *
 * @param one - A command.
 * @param other - Another one.
 * @returns Whether they write the same value to the same data point.
 */
export const isSame = (one: ValueCommand | undefined, other: ValueCommand | undefined): boolean =>
    !!one && !!other && one.oid === other.oid && String(one.value) === String(other.value);

/** The data point of a duration that has its own. */
const ownDuration = ({ start }: BedDevice): SeparateDuration | undefined =>
    start?.form === 'separate' ? start.duration : undefined;

/**
 * What waters a Beet, for as long as the list says.
 *
 * @param bed - The Beet.
 * @param reports - What the data points have answered.
 * @param devices - The devices of the list.
 * @returns The command or why there is none; `undefined` where no start is bound. Whether it is the time to water, for
 *   one because the valve is closed, is not asked here.
 */
export function startOf(
    bed: BedDevice,
    reports: DeviceReports,
    devices: readonly ListedDevice[],
): Commanding | undefined {
    const { start, stop, valve, minutes } = bed;
    if (!start) {
        return undefined;
    }
    const place = { reports, devices };
    const own = ownDuration(bed);
    const lacks = firstLack(lackOf(start.oid, place), own && lackOf(own.oid, place));
    if (lacks) {
        return { lacks };
    }
    let first: DeviceCommand | undefined;
    let command: DeviceCommand;
    let lasts: number | undefined;
    if (start.form === 'duration') {
        const timed = durationCommand(start.oid, minutes, start.duration, place);
        if (!timed) {
            return { lacks: 'duration' };
        }
        ({ command, lasts } = timed);
    } else {
        const value = arriving(start, place);
        if (value === undefined || (own && [start.oid, stop?.oid, valve?.oid].includes(own.oid))) {
            return { lacks: 'value' };
        }
        command = { oid: start.oid, value };
        const timed = own && durationCommand(own.oid, minutes, own, place);
        if (own && !timed) {
            return { lacks: 'duration' };
        }
        first = timed?.command;
        lasts = timed?.lasts;
    }
    const means = valveMeaning(bed, command);
    if (isSame(command, stop) || (means !== undefined && means !== 'open')) {
        return { lacks: 'value' };
    }
    if (!valve?.mapping?.open?.length || !valve.mapping.closed?.length) {
        return { lacks: 'unreported' };
    }
    return start.ends
        ? { command: { ...(first ? { first } : {}), command, ...(lasts === undefined ? {} : { lasts }) } }
        : { lacks: 'unsafe' };
}

/**
 * What sets a duration that would stay in the device to 0.
 *
 * @param bed - The Beet; its stop needs it.
 * @param place - Where the command is worked out.
 * @returns The command, or why there is none.
 */
function resetOf(bed: BedDevice, place: CommandPlace): { readonly command: DeviceCommand } | { readonly lacks: Lack } {
    const own = ownDuration(bed);
    if (!own?.oid) {
        return { lacks: 'standing' };
    }
    const lacks = lackOf(own.oid, place);
    if (lacks) {
        return { lacks: lacks === 'pending' ? lacks : 'standing' };
    }
    const value = arriving({ oid: own.oid, value: durationValue(0, own) }, place);
    return value === undefined ? { lacks: 'standing' } : { command: { oid: own.oid, value } };
}

/** Whether a value would water a Beet instead of stopping the water. */
function wouldWater(bed: BedDevice, command: DeviceCommand): boolean {
    const { start } = bed;
    const means = valveMeaning(bed, command);
    return (
        (means !== undefined && means !== 'closed') ||
        ownDuration(bed)?.oid === command.oid ||
        (start?.form === 'duration'
            ? start.oid === command.oid && (optionalNumber(command.value) ?? 0) > 0
            : isSame(start, command))
    );
}

/**
 * What stops the water of a Beet.
 *
 * @param bed - The Beet.
 * @param reports - What the data points have answered.
 * @param devices - The devices of the list.
 * @returns The command or why there is none; `undefined` where no stop is bound.
 */
export function stopOf(
    bed: BedDevice,
    reports: DeviceReports,
    devices: readonly ListedDevice[],
): Commanding | undefined {
    const { stop } = bed;
    if (!stop) {
        return undefined;
    }
    const place = { reports, devices };
    const lacks = lackOf(stop.oid, place);
    if (lacks) {
        return { lacks };
    }
    const value = arriving(stop, place);
    if (value === undefined || wouldWater(bed, { oid: stop.oid, value })) {
        return { lacks: 'value' };
    }
    const command = { oid: stop.oid, value };
    if (!stop.resetsDuration) {
        return { command: { command } };
    }
    const reset = resetOf(bed, place);
    return 'command' in reset ? { command: { first: reset.command, command } } : reset;
}

/**
 * The steps of setting up a garden device: what each one makes of it (ADR-0147).
 *
 * @module widgets/families/house/shared/setup/gardenDraft
 * @remarks
 * A garden device has several data points, each bound on its own. What was set of a data point goes with it: the next
 * one may say the opposite, in another unit.
 *
 * Guard rail „no water without a safe end“: that a start ends by itself was said of that very start. Whatever changes it
 * takes that back, also where it came from the search; only {@link withSafeEnd} gives it. Pure.
 */
import { valueListOf } from '@/widgets/families/shared/mappingEncoding';
import { isEmptyMapping } from '@/widgets/families/shared/valueMapping';
import {
    WATERING_MINUTES,
    type BedDevice,
    type BedMoisture,
    type MappedPoint,
    type SeparateDuration,
    type ValueCommand,
    type WateringStart,
    type WrittenDuration,
} from '../gardenDevices';
import { commandAt, lacksUnit, lacksValue, writtenDurationOf } from './commandDraft';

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

/** The parts of a Beet that can be left out. */
export type BedPart = 'moisture' | 'valve' | 'start' | 'stop' | 'remaining' | 'queue';

/**
 * A Beet without one of its parts. The queue belongs to its valve and goes with it.
 *
 * @param bed - The Beet.
 * @param part - The part.
 * @returns The Beet.
 */
export function withoutBedPart(bed: BedDevice, part: BedPart): BedDevice {
    const { [part]: _before, ...rest } = bed;
    return part === 'valve' ? withoutBedPart(rest, 'queue') : rest;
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

/**
 * A Beet whose valve reports at a data point with a Wertezuordnung. Another data point leaves the queue of the one before.
 *
 * @param bed - The Beet.
 * @param oid - The id of the data point.
 * @param mapping - Which values mean what; none while that is still to be said.
 * @returns The Beet.
 */
export const withValveAt = (
    bed: BedDevice,
    oid: string,
    mapping?: MappedPoint<'open' | 'closed'>['mapping'],
): BedDevice => ({
    ...(oid === bed.valve?.oid ? bed : withoutBedPart(bed, 'queue')),
    valve: { oid, ...(mapping && !isEmptyMapping(mapping) ? { mapping } : {}) },
});

/** A duration whose data point is still to be chosen. */
const UNCHOSEN = { oid: '', ...writtenDurationOf(undefined) } as const;

/** A start in one of its forms, without its safe end. */
function startIn(
    form: WateringStart['form'],
    command: ValueCommand,
    common: ioBroker.StateCommon | undefined,
    separate: SeparateDuration = UNCHOSEN,
): WateringStart {
    switch (form) {
        case 'duration':
            return { form, oid: command.oid, duration: writtenDurationOf(common) };
        case 'separate':
            return { form, oid: command.oid, value: command.value, duration: separate };
        case 'open':
            return { form, oid: command.oid, value: command.value };
    }
}

/** Whether a data point looks like one that takes a duration: a plain number, or one whose unit is that of a time. */
const takesDuration = (common: ioBroker.StateCommon | undefined): boolean =>
    !!common &&
    !valueListOf(common)?.length &&
    (common.type === 'number' || (common.type === 'string' && !lacksUnit(writtenDurationOf(common))));

/**
 * A Beet that is watered by another data point. A duration with a data point of its own stays.
 *
 * @param bed - The Beet.
 * @param oid - The id of the data point.
 * @param common - The `common` of its object; `undefined` where it could not be read.
 * @returns The Beet.
 */
export function withStartAt(bed: BedDevice, oid: string, common: ioBroker.StateCommon | undefined): BedDevice {
    const separate = bed.start?.form === 'separate' ? bed.start.duration : undefined;
    const form = separate ? 'separate' : takesDuration(common) ? 'duration' : 'open';
    return { ...bed, start: startIn(form, commandAt(oid, common), common, separate) };
}

/**
 * A Beet whose start takes its duration in another form.
 *
 * @param bed - The Beet.
 * @param form - The form.
 * @param common - The `common` of the data point that starts it; `undefined` where it could not be read.
 * @returns The Beet.
 */
export function withStartForm(
    bed: BedDevice,
    form: WateringStart['form'],
    common: ioBroker.StateCommon | undefined,
): BedDevice {
    const { start } = bed;
    if (!start || start.form === form) {
        return bed;
    }
    const command = start.form === 'duration' ? commandAt(start.oid, common) : start;
    return { ...bed, start: startIn(form, command, common) };
}

/**
 * A Beet that is watered by another value.
 *
 * @param bed - The Beet.
 * @param value - The value.
 * @returns The Beet.
 */
export function withStartValue(bed: BedDevice, value: ValueCommand['value']): BedDevice {
    const { start } = bed;
    return !start || start.form === 'duration'
        ? bed
        : {
              ...bed,
              start: startIn(
                  start.form,
                  { oid: start.oid, value },
                  undefined,
                  start.form === 'separate' ? start.duration : undefined,
              ),
          };
}

/**
 * A Beet whose duration is written to another data point of its own.
 *
 * @param bed - The Beet; its start takes the duration there.
 * @param oid - The id of the data point; `undefined` takes it out.
 * @param common - The `common` of its object; `undefined` where it could not be read.
 * @returns The Beet.
 */
export const withStartDurationAt = (
    bed: BedDevice,
    oid: string | undefined,
    common?: ioBroker.StateCommon,
): BedDevice =>
    bed.start?.form === 'separate'
        ? {
              ...bed,
              start: startIn('separate', bed.start, undefined, oid ? { oid, ...writtenDurationOf(common) } : UNCHOSEN),
          }
        : bed;

/**
 * A Beet whose duration is written in another way.
 *
 * @param bed - The Beet.
 * @param change - What is changed of it.
 * @returns The Beet.
 */
export function withWrittenDuration(bed: BedDevice, change: Partial<WrittenDuration>): BedDevice {
    const { start } = bed;
    if (!start || start.form === 'open') {
        return bed;
    }
    const { ends: _said, ...rest } = start;
    return { ...bed, start: { ...rest, duration: { ...start.duration, ...change } } as WateringStart };
}

/**
 * A Beet of which the user says that its valve closes by itself, or takes that back.
 *
 * @param bed - The Beet.
 * @param isSafe - Whether it does.
 * @returns The Beet.
 */
export function withSafeEnd(bed: BedDevice, isSafe: boolean): BedDevice {
    if (!bed.start) {
        return bed;
    }
    const { ends: _before, ...start } = bed.start;
    return { ...bed, start: isSafe ? { ...start, ends: 'confirmed' } : start };
}

/**
 * Whether it is still to be said of a start what it writes, and where.
 *
 * @param start - The start.
 * @returns Whether it is.
 */
export const isStartOpen = (start: WateringStart): boolean =>
    (start.form !== 'duration' && lacksValue(start)) ||
    (start.form !== 'open' && lacksUnit(start.duration)) ||
    (start.form === 'separate' && !start.duration.oid);

/**
 * A Beet whose water is stopped by another command. What was said of the data point before goes with it. A switch that
 * waters is turned off to stop.
 *
 * @param bed - The Beet.
 * @param command - The command.
 * @returns The Beet.
 */
export function withStop(bed: BedDevice, command: ValueCommand): BedDevice {
    const { start, stop } = bed;
    if (stop?.oid === command.oid) {
        return { ...bed, stop: { ...stop, value: command.value } };
    }
    const isSwitch =
        command.value === true && start?.oid === command.oid && start.form !== 'duration' && start.value === true;
    return { ...bed, stop: { oid: command.oid, value: isSwitch ? false : command.value } };
}

/**
 * A Beet of whose stop something else is said.
 *
 * @param bed - The Beet.
 * @param said - What is said: whether it stops every Beet of the device, or whether the duration goes back to 0 first.
 * @param isSo - Whether it is so.
 * @returns The Beet.
 */
export function withStopSaid(bed: BedDevice, said: 'stopsAll' | 'resetsDuration', isSo: boolean): BedDevice {
    if (!bed.stop) {
        return bed;
    }
    const { [said]: _before, ...stop } = bed.stop;
    return { ...bed, stop: isSo ? { ...stop, [said]: true } : stop };
}

/** The forms in which a device says how long its water still runs. */
type RemainingForm = NonNullable<BedDevice['remaining']>['form'];

/**
 * A Beet that says at a data point how long its water still runs, in the form its object names.
 *
 * @param bed - The Beet.
 * @param oid - The id of the data point.
 * @param common - The `common` of its object; `undefined` where it could not be read.
 * @returns The Beet; the form may be open ({@link lacksForm}).
 */
export function withRemainingAt(bed: BedDevice, oid: string, common: ioBroker.StateCommon | undefined): BedDevice {
    const duration = writtenDurationOf(common);
    const form = lacksUnit(duration) ? undefined : duration.unit;
    // Only the working copy ever lacks it: the list is read without such a data point.
    return { ...bed, remaining: { oid, ...(form ? { form } : ({} as { form: RemainingForm })) } };
}

/**
 * Whether it is still to be said in which form the rest is reported.
 *
 * @param remaining - The data point.
 * @returns Whether it is.
 */
export const lacksForm = (remaining: NonNullable<BedDevice['remaining']>): boolean =>
    !(remaining.form as RemainingForm | undefined);

/**
 * How long a Beet can be watered by its start.
 *
 * @param duration - How the duration is written.
 * @param duration.unit - The unit.
 * @param duration.max - The longest the data point takes.
 * @param duration.step - The steps it counts in.
 * @returns The range in minutes, and the steps in it.
 */
export function wateringRange({ unit, max = Infinity, step = 1 }: WrittenDuration): {
    readonly min: number;
    readonly max: number;
    readonly step: number;
} {
    const per = unit === 's' ? 60 : 1;
    const steps = Math.max(1, Math.ceil(step / per));
    return {
        min: steps,
        max: Math.max(steps, Math.min(WATERING_MINUTES.max, Math.floor(max / per))),
        step: steps,
    };
}

/**
 * How long a Beet is watered, as the widgets tell its device.
 *
 * @param bed - The Beet.
 * @param bed.start - What waters it.
 * @param bed.minutes - How long it is to be watered.
 * @returns The minutes, within what the data point takes; `undefined` where the device is told no duration.
 */
export function wateredFor({ start, minutes }: BedDevice): number | undefined {
    if (!start || start.form === 'open' || isStartOpen(start)) {
        return undefined;
    }
    const { min, max } = wateringRange(start.duration);
    return Math.max(min, Math.min(max, minutes));
}

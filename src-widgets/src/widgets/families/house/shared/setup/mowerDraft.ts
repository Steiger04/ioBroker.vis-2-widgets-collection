/**
 * The steps of setting up a robot mower: what each one makes of it (ADR-0147).
 *
 * @module widgets/families/house/shared/setup/mowerDraft
 * @remarks
 * Each data point is bound on its own, and what was set of one goes with it: the next one may say the opposite. Pure.
 */
import { isEmptyMapping } from '@/widgets/families/shared/valueMapping';
import {
    MOWING_MINUTES,
    type MappedPoint,
    type MowerDevice,
    type MowerStart,
    type ValueCommand,
} from '../gardenDevices';
import type { MowerState } from '../mowerSituation';
import { writtenDurationOf } from './commandDraft';

/** The parts of a mower that can be left out. */
export type MowerPart = 'state' | 'error' | 'battery' | 'go' | 'dock';

/** The parts with a Wertezuordnung. */
export type MappedPart = Extract<MowerPart, 'state' | 'error'>;

/** The duration of a start with a data point of its own. */
type Duration = NonNullable<MowerStart['duration']>;

/**
 * A mower without one of its parts.
 *
 * @param mower - The mower.
 * @param part - The part.
 * @returns The mower.
 */
export function withoutPart(mower: MowerDevice, part: MowerPart): MowerDevice {
    const { [part]: _before, ...rest } = mower;
    return rest;
}

/**
 * A mower that says what it does, or its errors, at a data point with a Wertezuordnung.
 *
 * @param mower - The mower.
 * @param part - Which of the two.
 * @param oid - The id of the data point.
 * @param mapping - Which values mean what; none while that is still to be said.
 * @returns The mower.
 */
export const withReportAt = (
    mower: MowerDevice,
    part: MappedPart,
    oid: string,
    mapping?: MappedPoint<MowerState>['mapping'],
): MowerDevice => ({ ...mower, [part]: { oid, ...(mapping && !isEmptyMapping(mapping) ? { mapping } : {}) } });

/**
 * A mower that is sent off with another command. How long it mows is told at a data point of its own and stays.
 *
 * @param mower - The mower.
 * @param command - The command.
 * @returns The mower.
 */
export const withGo = (mower: MowerDevice, command: ValueCommand): MowerDevice => ({
    ...mower,
    go: { ...command, ...(mower.go?.duration ? { duration: mower.go.duration } : {}) },
});

/**
 * A mower that is told at a data point of its own how long to mow, before it is sent off.
 *
 * @param mower - The mower; it has a command that sends it off.
 * @param oid - The id of the data point.
 * @param common - The `common` of its object; `undefined` where it could not be read.
 * @returns The mower.
 */
export const withDurationAt = (
    mower: MowerDevice,
    oid: string,
    common: ioBroker.StateCommon | undefined,
): MowerDevice =>
    mower.go
        ? {
              ...mower,
              go: {
                  ...mower.go,
                  duration: {
                      oid,
                      ...writtenDurationOf(common),
                      minutes: mower.go.duration?.minutes ?? MOWING_MINUTES.standard,
                  },
              },
          }
        : mower;

/**
 * A mower whose duration is changed.
 *
 * @param mower - The mower.
 * @param change - What is changed of it.
 * @returns The mower.
 */
export const withDuration = (mower: MowerDevice, change: Partial<Duration>): MowerDevice =>
    mower.go?.duration ? { ...mower, go: { ...mower.go, duration: { ...mower.go.duration, ...change } } } : mower;

/**
 * A mower that is not told how long to mow.
 *
 * @param mower - The mower.
 * @returns The mower.
 */
export const withoutDuration = (mower: MowerDevice): MowerDevice =>
    mower.go ? { ...mower, go: { oid: mower.go.oid, value: mower.go.value } } : mower;

/**
 * The longest a mower can be told to mow.
 *
 * @param duration - How it is told.
 * @param duration.unit - The unit.
 * @param duration.max - The longest the data point takes.
 * @returns The minutes.
 */
export const longestMowing = ({ unit, max = Infinity }: Duration): number =>
    Math.max(MOWING_MINUTES.min, Math.min(MOWING_MINUTES.max, Math.floor(unit === 's' ? max / 60 : max)));

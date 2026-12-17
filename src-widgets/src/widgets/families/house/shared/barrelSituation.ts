/**
 * What the Regentonnen of the list say (ADR-0147), a part of the Lage of the garden (`gardenSituation`).
 *
 * @module widgets/families/house/shared/barrelSituation
 * @remarks
 * A level is the share of the barrel that is full. A sensor that measures a distance or a depth says it only with the
 * values it reports when the barrel is empty and when it is full, which may be the smaller one; without both of them
 * nothing but a percentage is a level.
 *
 * Guard rail „no false reassurance“: what is not known is no level, least of all an empty barrel. A sensor wavers around
 * the two values, so a little beyond them is empty or full; further away it is no level at all. Pure.
 */
import optionalNumber from '@/core/util/optionalNumber';
import type { HouseRoom } from './deviceList';
import { PERCENT, readState, type DeviceReports } from './deviceReports';
import type { BarrelDevice } from './gardenDevices';

/** How far beyond empty and full a sensor may waver, as a share of the way between them. */
const WAVERS = 0.1;

/** What is known of the level of a Regentonne. */
export type BarrelLevel =
    | {
          readonly kind: 'percent';
          /** From 0 to 100. */
          readonly percent: number;
      }
    /** It reports no level; `value` is what it says instead. */
    | { readonly kind: 'unreadable'; readonly value?: ioBroker.StateValue }
    /** It has not answered yet. */
    | { readonly kind: 'pending' }
    /** The Regentonne has no data point. */
    | { readonly kind: 'unbound' };

/** A Regentonne in the Lage of the garden. */
export interface BarrelSituation {
    readonly device: BarrelDevice;
    /** Its room; `undefined` when the list does not have it. */
    readonly room: HouseRoom | undefined;
    readonly level: BarrelLevel;
}

/**
 * What a Regentonne reports when it is empty and when it is full.
 *
 * @param level - How its level is read.
 * @param level.empty - What it reports when it is empty.
 * @param level.full - What it reports when it is full.
 * @returns The two values; `undefined` without both, or where they do not tell empty from full.
 */
export const rangeOf = ({
    empty,
    full,
}: NonNullable<BarrelDevice['level']>): { readonly empty: number; readonly full: number } | undefined =>
    empty !== undefined && full !== undefined && empty !== full ? { empty, full } : undefined;

/** The level a number stands for (%); `undefined` where it stands for none. */
function percentOf(level: NonNullable<BarrelDevice['level']>, value: number, unit: string): number | undefined {
    const range = rangeOf(level);
    if (!range) {
        return unit === PERCENT && value >= 0 && value <= 100 ? value : undefined;
    }
    const share = (value - range.empty) / (range.full - range.empty);
    return share < -WAVERS || share > 1 + WAVERS
        ? undefined
        : // Takes the noise off the division: 0.58 of it are 58 %.
          Math.round(Math.min(1, Math.max(0, share)) * 1e6) / 1e4;
}

/** What is known of a level. */
function levelOf({ level }: BarrelDevice, reports: DeviceReports): BarrelLevel {
    if (!level) {
        return { kind: 'unbound' };
    }
    const report = reports[level.oid];
    if (!report) {
        return { kind: 'pending' };
    }
    const point = readState(level.oid, report.state);
    if (!report.exists || point.kind !== 'reported') {
        return { kind: 'unreadable' };
    }
    const number = optionalNumber(point.value);
    const percent = number === undefined ? undefined : percentOf(level, number, report.unit?.trim() ?? '');
    return percent === undefined ? { kind: 'unreadable', value: point.value } : { kind: 'percent', percent };
}

/**
 * Works out one Regentonne.
 *
 * @param device - The Regentonne.
 * @param room - Its room.
 * @param reports - What the data points have answered so far.
 * @returns What it says.
 */
export const barrelSituation = (
    device: BarrelDevice,
    room: HouseRoom | undefined,
    reports: DeviceReports,
): BarrelSituation => ({ device, room, level: levelOf(device, reports) });

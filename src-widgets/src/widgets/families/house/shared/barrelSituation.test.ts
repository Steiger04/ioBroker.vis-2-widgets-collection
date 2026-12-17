/**
 * The Regentonnen in the Lage of the garden (ADR-0147): a level is a share of the barrel, and one nobody can read is
 * never an empty one.
 */
import { describe, expect, it } from 'vitest';

import type { DeviceReport } from './deviceReports';
import type { BarrelDevice, BedDevice, GardenDevice } from './gardenDevices';
import { gardenSituation, reportedGarden, type GardenSituation } from './gardenSituation';

const barrel = (level?: BarrelDevice['level']): BarrelDevice => ({
    id: 'butt',
    room: 'yard',
    name: 'Butt',
    kind: 'barrel',
    ...(level ? { level } : {}),
});
const POINT = { oid: 'demo.0.level' };
const said = (val: ioBroker.StateValue, unit?: string): DeviceReport => ({
    state: { val, ack: true, ts: 2000, lc: 1000, from: 'demo', q: 0 },
    exists: true,
    ...(unit ? { unit } : {}),
});
const garden = (
    devices: readonly GardenDevice[],
    reports: Readonly<Record<string, DeviceReport | undefined>>,
): GardenSituation =>
    gardenSituation(
        reportedGarden(devices, new Map([['yard', { id: 'yard', name: 'Yard', places: {} }]]), reports, {
            current: true,
            incomplete: false,
        }),
    );
const levelOf = (device: BarrelDevice, report?: DeviceReport): unknown =>
    garden([device], { [POINT.oid]: report }).barrels[0].level;

describe('the level of a Regentonne', () => {
    it.each([
        [72, 72],
        ['72.9', 72.9],
        [0, 0],
        [100, 100],
    ])('is the number of a data point in percent: %j', (value, percent) => {
        expect(levelOf(barrel(POINT), said(value, '%'))).toEqual({ kind: 'percent', percent });
    });

    it.each([
        ['a distance, small when full', { empty: 120, full: 20 }, 45, 75],
        ['a depth', { empty: 0, full: 1.6 }, 0.4, 25],
        ['a depth as text', { empty: 0, full: 1.6 }, '0.8', 50],
        ['a scale that does not begin at 0', { empty: 4, full: 20 }, 4, 0],
        ['a little less than empty', { empty: 120, full: 20 }, 123, 0],
        ['a little more than full', { empty: 120, full: 20 }, 14, 100],
    ])('is a share by the values when empty and when full: %s', (_what, range, value, percent) => {
        expect(levelOf(barrel({ ...POINT, ...range }), said(value, 'cm'))).toEqual({ kind: 'percent', percent });
    });

    it('goes by these two values in percent as well', () => {
        expect(levelOf(barrel({ ...POINT, empty: 10, full: 90 }), said(50, '%'))).toEqual({
            kind: 'percent',
            percent: 50,
        });
    });

    it.each([
        ['nothing', null, '%'],
        ['a text', 'error', '%'],
        ['more than all', 130, '%'],
        ['less than nothing', -1, '%'],
        ['a number that is no percentage', 43, 'cm'],
        ['a number without a unit', 43, undefined],
    ])('is not readable, and never 0, where it reports %s', (_what, value, unit) => {
        expect(levelOf(barrel(POINT), said(value, unit))).toMatchObject({ kind: 'unreadable' });
    });

    it('keeps what it says instead, for who sets it up', () => {
        expect(levelOf(barrel(POINT), said(43, 'cm'))).toEqual({ kind: 'unreadable', value: 43 });
        expect(levelOf(barrel(POINT), said(null, '%'))).toEqual({ kind: 'unreadable' });
    });

    it.each([
        ['far from both values', { empty: 120, full: 20 }, 655],
        ['the 0 of a sensor that fails', { empty: 120, full: 20 }, 0],
    ])('is not readable %s', (_what, range, value) => {
        expect(levelOf(barrel({ ...POINT, ...range }), said(value, 'cm'))).toMatchObject({ kind: 'unreadable' });
    });

    it.each([[{ empty: 120 }], [{ full: 20 }], [{ empty: 20, full: 20 }]])('is no share by %j', range => {
        expect(levelOf(barrel({ ...POINT, ...range }), said(50, 'cm'))).toMatchObject({ kind: 'unreadable' });
        expect(levelOf(barrel({ ...POINT, ...range }), said(50, '%'))).toEqual({ kind: 'percent', percent: 50 });
    });

    it('tells apart that it has not answered, is gone and has no data point', () => {
        expect(levelOf(barrel(POINT))).toEqual({ kind: 'pending' });
        expect(levelOf(barrel(POINT), { state: null, exists: false })).toEqual({ kind: 'unreadable' });
        expect(levelOf(barrel())).toEqual({ kind: 'unbound' });
    });
});

describe('the garden with a Regentonne', () => {
    const bed: BedDevice = {
        id: 'herbs',
        room: 'yard',
        name: 'Herbs',
        kind: 'bed',
        moisture: { oid: 'demo.0.soil' },
        minutes: 15,
        tooLongAfter: 60,
    };
    const soil = { 'demo.0.soil': said(40, '%') };

    it('is good only while the level can be read, whatever it is', () => {
        expect(garden([bed, barrel(POINT)], { ...soil, [POINT.oid]: said(0, '%') }).good).toBe(true);
        expect(garden([bed, barrel(POINT)], { ...soil, [POINT.oid]: said(null, '%') }).good).toBe(false);
        expect(garden([bed, barrel()], soil).good).toBe(false);
    });

    it('is loading until the level has answered', () => {
        expect(garden([barrel(POINT)], {}).loading).toBe(true);
        expect(garden([barrel(POINT)], { [POINT.oid]: said(7, '%') }).loading).toBe(false);
    });

    it('is nothing to call good with a level alone', () => {
        expect(garden([barrel(POINT)], { [POINT.oid]: said(90, '%') }).good).toBe(false);
    });
});

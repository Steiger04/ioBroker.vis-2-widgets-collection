import { describe, expect, it } from 'vitest';

import type { DeviceList, HouseDevice } from './deviceList';
import type { DeviceReports } from './deviceReports';
import { houseSituation } from './houseSituation';
import { doorSituation, roomSituations } from './roomSituations';

const lamp = (id: string, more: object = {}): HouseDevice => ({
    id,
    room: 'galley',
    name: id,
    kind: 'light',
    oid: id,
    mapping: { on: [true], off: [false] },
    ...more,
});
const sash = (id: string): HouseDevice => ({
    id,
    room: 'galley',
    name: id,
    kind: 'window',
    oid: id,
    mapping: { closed: [0], tilted: [1], open: [2] },
});
const detector = (id: string): HouseDevice => ({
    id,
    room: 'galley',
    name: id,
    kind: 'smoke',
    oid: id,
    mapping: { clear: [false], smoke: [true] },
});
const lock = (id: string): HouseDevice => ({
    id,
    room: 'porch',
    name: id,
    kind: 'lock',
    oid: id,
    mapping: { locked: [true], unlocked: [false] },
});

/** The Lage of some devices that report these values; one that is left out has not answered, `null` has no value. */
const situationOf = (
    devices: HouseDevice[],
    values: Record<string, ioBroker.StateValue>,
    current = true,
): ReturnType<typeof houseSituation> => {
    const list: DeviceList = {
        version: 1,
        building: 'house',
        emergencyNumber: '112',
        unlockAllowed: false,
        rooms: [
            { id: 'galley', name: 'Galley', places: {} },
            { id: 'porch', name: 'Porch', places: {} },
        ],
        devices,
        weather: { snowHours: 12 },
    };
    const reports: DeviceReports = Object.fromEntries(
        Object.entries(values).map(([id, val]) => [
            id,
            { state: { val, ack: true, q: 0 } as ioBroker.State, exists: true },
        ]),
    );
    return houseSituation({ kind: 'list', list, newer: false, dropped: 0 }, { reports, current, allCurrent: current });
};
const galleyOf = (...args: Parameters<typeof situationOf>): unknown =>
    roomSituations(situationOf(...args)).get('galley');

describe('several devices make one picture of a room', () => {
    it('is lit as soon as one lamp burns, also one that stays on', () => {
        const lamps = [lamp('a'), lamp('b', { staysOn: true })];

        expect(galleyOf(lamps, { a: false, b: true })).toMatchObject({ light: 'on' });
        expect(galleyOf(lamps, { a: false, b: false })).toMatchObject({ light: 'off' });
    });

    it('shows the most open of its windows: open before tilted before closed', () => {
        const windows = [sash('a'), sash('b'), sash('c')];

        expect(galleyOf(windows, { a: 0, b: 1, c: 2 })).toMatchObject({ window: 'open' });
        expect(galleyOf(windows, { a: 0, b: 1, c: 0 })).toMatchObject({ window: 'tilted' });
        expect(galleyOf(windows, { a: 0, b: 0, c: 0 })).toMatchObject({ window: 'closed' });
    });

    it('reports smoke as soon as one detector does', () => {
        expect(galleyOf([detector('a'), detector('b')], { a: false, b: true })).toMatchObject({ smoke: 'smoke' });
        expect(galleyOf([detector('a'), detector('b')], { a: false, b: false })).toMatchObject({ smoke: 'clear' });
    });

    it('says nothing of a Geräteart the room has no device of', () => {
        expect(galleyOf([lamp('a')], { a: true })).toEqual({
            light: 'on',
            hasLamp: true,
            unreadable: 0,
            devices: 1,
        });
    });

    it('knows of a lamp whatever it reports', () => {
        expect(galleyOf([lamp('a')], { a: null })).toMatchObject({ hasLamp: true });
        expect(galleyOf([lamp('a')], { a: true }, false)).toMatchObject({ hasLamp: true });
        expect(galleyOf([sash('a')], { a: 0 })).not.toHaveProperty('hasLamp');
    });
});

describe('no false reassurance', () => {
    it('does not call a room closed or dark while one of its devices is not readable', () => {
        expect(galleyOf([sash('a'), sash('b'), lamp('c'), lamp('d')], { a: 0, b: null, c: false, d: null })).toEqual({
            hasLamp: true,
            unreadable: 2,
            devices: 4,
        });
    });

    it('still says what is open beside one that is not readable', () => {
        expect(galleyOf([sash('a'), sash('b')], { a: 1, b: null })).toMatchObject({ window: 'tilted', unreadable: 1 });
    });

    it('says nothing of one that has not answered yet', () => {
        expect(galleyOf([lamp('a'), lamp('b')], { a: false })).toEqual({ hasLamp: true, unreadable: 0, devices: 2 });
    });

    it('takes back everything but smoke without a connection', () => {
        const devices = [lamp('a'), sash('b'), detector('c')];

        expect(galleyOf(devices, { a: false, b: 0, c: false }, false)).toEqual({
            hasLamp: true,
            unreadable: 0,
            devices: 3,
        });
        expect(galleyOf(devices, { a: false, b: 0, c: true }, false)).toEqual({
            smoke: 'smoke',
            hasLamp: true,
            unreadable: 0,
            devices: 3,
        });
    });
});

describe('the front door', () => {
    it.each<[string, HouseDevice[], Record<string, ioBroker.StateValue>, boolean, string | undefined]>([
        ['no lock', [], {}, true, undefined],
        ['locked', [lock('a'), lock('b')], { a: true, b: true }, true, 'locked'],
        ['one of two unlocked', [lock('a'), lock('b')], { a: true, b: false }, true, 'unlocked'],
        ['one of two not readable', [lock('a'), lock('b')], { a: true, b: null }, true, 'unreadable'],
        ['not answered yet', [lock('a')], {}, true, 'unknown'],
        ['without a connection', [lock('a')], { a: true }, false, 'unknown'],
    ])('%s', (_case, devices, values, current, expected) => {
        expect(doorSituation(situationOf(devices, values, current))).toBe(expected);
    });
});

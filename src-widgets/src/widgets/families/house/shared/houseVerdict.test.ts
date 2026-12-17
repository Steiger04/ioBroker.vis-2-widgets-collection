/**
 * What comes first of all that can be said of a house: the order every widget goes by.
 */
import { describe, expect, it } from 'vitest';

import type { DeviceList, ListedDevice } from './deviceList';
import type { DeviceReport, DeviceReports } from './deviceReports';
import { houseSituation, type HouseSituation } from './houseSituation';
import { houseVerdict, isAllOff } from './houseVerdict';

const said = (val: ioBroker.StateValue, ack = true): DeviceReport => ({
    state: { val, ack, ts: 2000, lc: 1000, from: 'demo', q: 0 },
    exists: true,
});
const DEVICES: readonly ListedDevice[] = [
    { id: 'w', room: 'r', name: 'W', kind: 'window', oid: 'demo.0.w', mapping: { closed: [0], open: [1] } },
    { id: 'l', room: 'r', name: 'L', kind: 'light', oid: 'demo.0.l', mapping: { on: [true], off: [false] } },
    { id: 's', room: 'r', name: 'S', kind: 'smoke', oid: 'demo.0.s', mapping: { clear: [false], smoke: [true] } },
    {
        id: 'b',
        room: 'r',
        name: 'B',
        kind: 'bed',
        valve: { oid: 'demo.0.v', mapping: { open: [true], closed: [false] } },
        minutes: 15,
        tooLongAfter: 60,
    },
];
const CALM: DeviceReports = {
    'demo.0.w': said(0),
    'demo.0.l': said(false),
    'demo.0.s': said(false),
    'demo.0.v': said(false),
};
const house = (
    reports: DeviceReports = {},
    { current = true, dropped = 0, devices = DEVICES }: Partial<Scene> = {},
): HouseSituation =>
    houseSituation(
        {
            kind: 'list',
            list: {
                version: 1,
                building: 'house',
                emergencyNumber: '112',
                unlockAllowed: false,
                rooms: [{ id: 'r', name: 'R', places: {} }],
                devices: [...devices],
                weather: { snowHours: 12 },
            } satisfies DeviceList,
            newer: false,
            dropped,
        },
        { reports: { ...CALM, ...reports }, current, allCurrent: current },
    );
interface Scene {
    current: boolean;
    dropped: number;
    devices: readonly ListedDevice[];
}

const SMOKE = { 'demo.0.s': said(true) };
const OPEN = { 'demo.0.w': said(1) };
const UNREADABLE = { 'demo.0.l': said('?') };
const AWAITED = { 'demo.0.w': undefined };

describe('what is said of a house first', () => {
    it.each<[string, DeviceReports, Partial<Scene>]>([
        ['notSetUp', {}, { devices: [], current: false }],
        ['smoke', { ...SMOKE, ...OPEN, ...UNREADABLE }, { current: false }],
        ['disconnected', { ...OPEN, ...UNREADABLE }, { current: false, dropped: 1 }],
        ['open', { ...OPEN, ...UNREADABLE }, { dropped: 1 }],
        ['doubt', { ...UNREADABLE, ...AWAITED }, {}],
        ['doubt', { 'demo.0.l': said(false, false) }, {}],
        ['doubt', { 'demo.0.v': said('?') }, {}],
        ['doubt', AWAITED, { dropped: 1 }],
        ['reading', AWAITED, {}],
        ['reading', { 'demo.0.v': undefined }, {}],
        ['calm', {}, {}],
        ['nothing', {}, { devices: DEVICES.filter(({ kind }) => kind === 'smoke') }],
    ])('is %s: %j %j', (says, reports, scene) => {
        expect(houseVerdict(house(reports, scene)).says).toBe(says);
    });

    it('counts what is left of everything', () => {
        expect(houseVerdict(house()).left).toBe(0);
        expect(houseVerdict(house({ ...OPEN, ...UNREADABLE, 'demo.0.v': undefined }, { dropped: 3 })).left).toBe(4);
    });
});

describe('whether the lamps are off', () => {
    it('does not ask for a window', () => {
        expect(isAllOff(house(OPEN), ['light'])).toBe(true);
    });

    it.each<[string, DeviceReports, Partial<Scene>]>([
        ['a lamp is on', { 'demo.0.l': said(true) }, {}],
        ['a lamp can not be read', UNREADABLE, {}],
        ['a lamp has confirmed nothing', { 'demo.0.l': said(false, false) }, {}],
        ['a lamp has not answered', { 'demo.0.l': undefined }, {}],
        ['a valve has not answered', { 'demo.0.v': undefined }, {}],
        ['a valve can not be read', { 'demo.0.v': said('?') }, {}],
        ['the list has a gap', {}, { dropped: 1 }],
        ['the connection is lost', {}, { current: false }],
        ['there is none', {}, { devices: DEVICES.filter(({ kind }) => kind !== 'light') }],
    ])('is not said while %s', (_why, reports, scene) => {
        expect(isAllOff(house(reports, scene), ['light'])).toBe(false);
    });
});

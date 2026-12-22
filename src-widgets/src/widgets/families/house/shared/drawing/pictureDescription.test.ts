/**
 * The Bildbeschreibung (ADR-0147): the same Lage gives the same description, and what changes nothing of the picture
 * changes nothing in it.
 */
import { describe, expect, it } from 'vitest';

import type { DeviceList, ListedDevice } from '../deviceList';
import type { DeviceReport } from '../deviceReports';
import { houseSituation } from '../houseSituation';
import { doorSituation } from '../roomSituations';
import { NEUTRAL, type LightOutside, type Outside } from './outside';
import { describeHouse, roomsAtPlaces, type HouseDescription } from './pictureDescription';
import { BUILDING_PLANS, roomsByPlace } from './places';

const report = (val: ioBroker.StateValue, ts = 1_800_000_000_000): DeviceReport => ({
    state: { val, ack: true, ts, lc: ts, from: 'system.adapter.demo.0' },
    exists: true,
});

const devicesOf = (room: string): ListedDevice[] => [
    { id: `${room}-l`, room, name: 'Lamp', kind: 'light', oid: `${room}.light`, mapping: { on: [true], off: [false] } },
    {
        id: `${room}-w`,
        room,
        name: 'Window',
        kind: 'window',
        oid: `${room}.window`,
        mapping: { closed: [0], tilted: [1], open: [2] },
    },
    {
        id: `${room}-s`,
        room,
        name: 'Detector',
        kind: 'smoke',
        oid: `${room}.smoke`,
        mapping: { clear: [false], smoke: [true] },
    },
    { id: `${room}-t`, room, name: 'Sensor', kind: 'temperature', oid: `${room}.temperature` },
];

const HOUSE: DeviceList = {
    version: 2,
    building: 'house',
    emergencyNumber: '112',
    unlockAllowed: false,
    rooms: [
        { id: 'galley', name: 'Galley', places: { house: 'lowerLeft' } },
        { id: 'orchard', name: 'Orchard', places: { house: 'garden' } },
        { id: 'shed', name: 'Shed', places: {} },
    ],
    devices: [
        ...devicesOf('galley'),
        ...devicesOf('orchard'),
        ...devicesOf('shed'),
        {
            id: 'lock',
            room: 'shed',
            name: 'Lock',
            kind: 'lock',
            oid: 'lock',
            mapping: { locked: ['LOCKED'], unlocked: ['UNLOCKED'] },
        },
        {
            id: 'robbi',
            room: 'orchard',
            name: 'Robbi',
            kind: 'mower',
            state: { oid: 'mower', mapping: { mowing: [1], docked: [2], stuck: [3] } },
        },
    ],
    weather: { snowHours: 12 },
};

const VALUES: Readonly<Record<string, ioBroker.StateValue>> = {
    ...Object.fromEntries(
        ['galley', 'orchard', 'shed'].flatMap(room => [
            [`${room}.light`, false],
            [`${room}.window`, 0],
            [`${room}.smoke`, false],
            [`${room}.temperature`, 20],
        ]),
    ),
    lock: 'LOCKED',
    mower: 2,
};

/** What is told from the Lage at rest: closed, dark, on a clear day in summer. */
interface Told {
    readonly values?: Readonly<Record<string, ioBroker.StateValue>>;
    readonly outside?: Partial<Outside>;
    readonly light?: Partial<LightOutside>;
    readonly list?: Partial<DeviceList>;
    readonly current?: boolean;
    readonly ts?: number;
}

/** From what the devices report to the description, as the picture does it. */
function described({ values, outside, light, list, current = true, ts }: Told = {}): HouseDescription {
    const house = { ...HOUSE, ...list };
    const reports = Object.fromEntries(
        Object.entries({ ...VALUES, ...values }).map(([id, value]) => [id, report(value, ts)]),
    );
    const situation = houseSituation(
        { kind: 'list', list: house, newer: false, dropped: 0 },
        { reports, current, allCurrent: current },
    );
    return describeHouse({
        building: house.building,
        small: false,
        light: { phase: 'day', sun: 40, outside: { ...NEUTRAL, season: 'summer', ...outside }, ...light },
        door: doorSituation(situation),
        places: roomsAtPlaces(BUILDING_PLANS[house.building].places, roomsByPlace(house), situation),
    });
}

/** What a picture made from the description may be kept by. */
const keyOf = (description: HouseDescription): string => JSON.stringify(description);

describe('what the picture shows', () => {
    it('is told place by place, the unknown as dark and closed', () => {
        const { places, doorUnlocked } = described({
            values: { 'galley.light': true, 'galley.window': 1, 'orchard.light': true, mower: 1, lock: 'UNLOCKED' },
        });
        const told = places.filter(place => Object.keys(place).length > 1);

        expect(told).toEqual([
            { id: 'lowerLeft', light: 'on', window: 'tilted' },
            { id: 'garden', light: 'on', window: 'closed', mower: 'mowing' },
        ]);
        expect(doorUnlocked).toBe(true);
    });

    it('is plain data', () => {
        const description = described({ values: { 'galley.light': true, mower: 1 } });

        expect(JSON.parse(JSON.stringify(description))).toEqual(description);
    });
});

describe('the same Lage', () => {
    it('gives the same description', () => {
        expect(keyOf(described())).toBe(keyOf(described()));
    });

    it.each<[string, Told]>([
        ['a temperature', { values: { 'galley.temperature': 27 } }],
        ['a report that says what was known', { ts: 1_800_000_900_000 }],
        ['a lamp of a room without a place', { values: { 'shed.light': true } }],
        ['a lamp nobody can read: it stays dark', { values: { 'galley.light': 'odd' } }],
        ['a window nobody can read: it stays closed', { values: { 'galley.window': 77 } }],
        ['smoke: it lies over the picture', { values: { 'galley.smoke': true } }],
        ['the name of a room', { list: { rooms: HOUSE.rooms.map(room => ({ ...room, name: `${room.name}!` })) } }],
        ['the emergency number', { list: { emergencyNumber: '911' } }],
    ])('for the picture is one with %s', (_what, told) => {
        expect(keyOf(described(told))).toBe(keyOf(described()));
    });

    it.each<[string, Told, Told]>([
        ['rain that turns to hail', { outside: { weather: 'rain' } }, { outside: { weather: 'hail' } }],
        ['a clear sky and one nobody knows', { outside: { weather: 'clear' } }, {}],
        [
            'the sun behind clouds',
            { light: { sun: 20 }, outside: { weather: 'rain' } },
            { outside: { weather: 'rain' } },
        ],
        ['the sun below the horizon', { light: { phase: 'night', sun: -20 } }, { light: { phase: 'night', sun: -30 } }],
    ])('for the picture is %s', (_what, one, other) => {
        expect(keyOf(described(one))).toBe(keyOf(described(other)));
    });
});

describe('another picture', () => {
    it.each<[string, Told]>([
        ['a lamp', { values: { 'galley.light': true } }],
        ['a tilted window', { values: { 'galley.window': 1 } }],
        ['an open window', { values: { 'galley.window': 2 } }],
        ['the front door', { values: { lock: 'UNLOCKED' } }],
        ['a mower', { values: { mower: 3 } }],
        ['a gate nobody can read: it is not there', { values: { 'orchard.window': 77 } }],
        ['a room outside without a lamp', { list: { devices: HOUSE.devices.filter(({ id }) => id !== 'orchard-l') } }],
        ['the Bauform', { list: { building: 'bungalow' } }],
        ['the evening', { light: { phase: 'evening' } }],
        ['the sun on its way', { light: { sun: 30 } }],
        ['the season', { outside: { season: 'autumn' } }],
        ['snow that lies', { outside: { snow: true } }],
        ['clouds', { outside: { weather: 'clouds' } }],
        ['a closed sky', { outside: { weather: 'rain' } }],
        ['Christmas', { outside: { christmas: true } }],
    ])('comes with %s', (_what, told) => {
        expect(keyOf(described(told))).not.toBe(keyOf(described()));
    });

    it('comes with a lost connection once, whatever the devices had said', () => {
        const open = { 'galley.light': true, 'galley.window': 2 };

        expect(keyOf(described({ values: open, current: false }))).not.toBe(keyOf(described({ values: open })));
        expect(keyOf(described({ values: open, current: false }))).toBe(keyOf(described({ current: false })));
    });
});

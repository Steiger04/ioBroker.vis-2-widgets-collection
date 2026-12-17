/**
 * The lanes of the Lichtspur: from what the devices recorded and have reported since to when light burnt, a window was
 * open and the front door was not locked.
 */
import { describe, expect, it } from 'vitest';

import type { HouseDevice, HouseRoom } from '@/widgets/families/house/shared/deviceList';
import type { RecordedPoint } from '@/widgets/families/house/shared/recording';
import { HOUR } from '@/widgets/families/shared/durations';

import {
    lanesOf,
    momentOf,
    needsRecording,
    observe,
    recordedTrack,
    unobserved,
    type Known,
    type Track,
} from './lightTrace';

const DAY = { start: 0, end: 24 * HOUR };
const ROOMS: readonly HouseRoom[] = [
    { id: 'galley', name: 'Galley', places: {} },
    { id: 'library', name: 'Library', places: {} },
    { id: 'porch', name: 'Porch', places: {} },
];
const lantern: HouseDevice = {
    id: 'lantern',
    room: 'galley',
    name: 'Lantern',
    kind: 'light',
    oid: 'demo.0.lantern',
    mapping: { on: [true], off: [false] },
};
const reading: HouseDevice = {
    id: 'reading',
    room: 'library',
    name: 'Reading lamp',
    kind: 'light',
    oid: 'demo.0.reading',
    mapping: { dimmer: true },
};
const skylight: HouseDevice = {
    id: 'skylight',
    room: 'library',
    name: 'Skylight',
    kind: 'window',
    oid: 'demo.0.skylight',
    mapping: { closed: [false], open: [true] },
};
const lock: HouseDevice = {
    id: 'lock',
    room: 'porch',
    name: 'Lock',
    kind: 'lock',
    oid: 'demo.0.lock',
    mapping: { locked: ['LOCKED'], unlocked: ['UNLOCKED'] },
};

/** A recording from the hours and the values of its records. */
const read = (device: HouseDevice, ...records: [number, RecordedPoint['value'], 'command'?][]): Known => ({
    observed: [],
    recording: {
        kind: 'read',
        until: DAY.end,
        track: recordedTrack(
            device,
            records.map(([hour, value, command]) => ({ ts: hour * HOUR, value, ...(command && { command: true }) })),
            DAY.end,
        ),
    },
});
/** The lanes of these devices alone. */
const lanes = (...known: [HouseDevice, Known][]): ReturnType<typeof lanesOf> => lanesOf(ROOMS, new Map(known), DAY);
/** A track as hours. */
const hours = (track: Track | undefined): unknown[] | undefined =>
    track?.map(({ from, to, state }) => [from / HOUR, to / HOUR, state ?? '?']);

describe('what a recording says of a day', () => {
    it('starts the day with the last value before it, however old', () => {
        const [lane] = lanes([lantern, read(lantern, [-200, true], [6, false], [20, true])]);

        expect(lane.name).toBe('Galley');
        expect(hours(lane.light)).toEqual([
            [0, 6, 'on'],
            [6, 20, 'off'],
            [20, 24, 'on'],
        ]);
    });

    it('knows nothing before the first record, and nothing while no value or one nobody has assigned was recorded', () => {
        const [lane] = lanes([
            lantern,
            read(lantern, [2, false], [4, undefined], [5, false], [8, 'broken'], [10, true], [11, false]),
        ]);

        expect(hours(lane.light)).toEqual([
            [0, 2, '?'],
            [2, 4, 'off'],
            [4, 5, '?'],
            [5, 8, 'off'],
            [8, 10, '?'],
            [10, 11, 'on'],
            [11, 24, 'off'],
        ]);
    });

    it('takes the command to lock for no report of the lock, as the living one does', () => {
        const [lane] = lanes([
            lock,
            read(lock, [-1, 'UNLOCKED'], [3, 'LOCKED', 'command'], [5, 'LOCKED'], [9, 'UNLOCKED'], [10, 'LOCKED']),
        ]);

        expect(lane.kind).toBe('door');
        expect(hours(lane.door)).toEqual([
            [0, 5, 'unlocked'],
            [5, 9, 'locked'],
            [9, 10, 'unlocked'],
            [10, 24, 'locked'],
        ]);
    });

    it('believes a lamp at its word that never confirms anything', () => {
        const [lane] = lanes([lantern, read(lantern, [-1, false, 'command'], [3, true, 'command'])]);

        expect(hours(lane.light)).toEqual([
            [0, 3, 'off'],
            [3, 24, 'on'],
        ]);
    });
});

describe('a lane', () => {
    it('is lit as soon as one lamp of the room burns, and dark only while every lamp is known to be off', () => {
        const second = { ...lantern, id: 'second' };
        const [lane] = lanes(
            [lantern, read(lantern, [-1, false], [4, true], [8, false])],
            [second, read(second, [2, false], [6, true], [10, false])],
        );

        expect(hours(lane.light)).toEqual([
            [0, 2, '?'],
            [2, 4, 'off'],
            [4, 10, 'on'],
            [10, 24, 'off'],
        ]);
    });

    it('holds lamps and windows of its room apart', () => {
        const [lane] = lanes(
            [reading, read(reading, [-1, 0], [5, 30], [6, 70], [7, 0])],
            [skylight, read(skylight, [-1, false], [9, true], [10, false])],
        );

        expect(lane.name).toBe('Library');
        expect(hours(lane.light)).toEqual([
            [0, 5, 'off'],
            [5, 7, 'on'],
            [7, 24, 'off'],
        ]);
        expect(hours(lane.window)).toEqual([
            [0, 9, 'closed'],
            [9, 10, 'open'],
            [10, 24, 'closed'],
        ]);
    });

    it('stands in the order of the rooms, then what has no room, then the front door', () => {
        const stray = { ...lantern, id: 'stray', room: 'gone' };
        const known = (device: HouseDevice): [HouseDevice, Known] => [device, read(device, [-1, undefined])];

        expect(
            lanes(known(lock), known(stray), known(reading), known(lantern)).map(({ id, kind }) => [id, kind]),
        ).toEqual([
            ['galley', 'room'],
            ['library', 'room'],
            ['', 'roomless'],
            ['', 'door'],
        ]);
    });

    it('tells not recorded, not to be had, still being read and never on apart', () => {
        const silent = (known: Known): string | undefined => lanes([lantern, known])[0].silent;

        expect(silent({ observed: [], recording: { kind: 'none' } })).toBe('none');
        expect(silent({ observed: [], recording: { kind: 'failed' } })).toBe('failed');
        expect(silent({ observed: [] })).toBe('loading');
        expect(silent(read(lantern, [-1, false]))).toBeUndefined();
    });

    it('speaks for its other lamps where one of them is not recorded, and never says that all were off', () => {
        const second = { ...lantern, id: 'second' };
        const [lane] = lanes(
            [lantern, read(lantern, [-1, false], [4, true], [8, false])],
            [second, { observed: [], recording: { kind: 'none' } }],
        );

        expect(lane.silent).toBeUndefined();
        expect(lane.gaps.map(({ device: { id }, why }) => [id, why])).toEqual([['second', 'none']]);
        expect(hours(lane.light)).toEqual([
            [0, 4, '?'],
            [4, 8, 'on'],
            [8, 24, '?'],
        ]);
    });
});

describe('what the devices have reported since', () => {
    it('needs no recording while a value has stood since before the day', () => {
        const observed = observe([], { state: 'off', since: -50 * HOUR }, 24 * HOUR);

        expect(needsRecording({ observed }, DAY)).toBe(false);
        expect(hours(lanes([lantern, { observed }])[0].light)).toEqual([[0, 24, 'off']]);
        expect(lanes([lantern, { observed }])[0].silent).toBeUndefined();
    });

    it('goes on from the recording without reading it again', () => {
        const first = observe([], { state: 'off', since: 6 * HOUR }, 20 * HOUR);
        const observed = observe(first, { state: 'on', since: 22 * HOUR }, 22 * HOUR);
        const known = { ...read(lantern, [-1, false], [4, true], [6, false]), observed };

        expect(needsRecording(known, DAY)).toBe(false);
        expect(hours(lanes([lantern, known])[0].light)).toEqual([
            [0, 4, 'off'],
            [4, 6, 'on'],
            [6, 22, 'off'],
            [22, 24, 'on'],
        ]);
    });

    it('starts where it was seen when nobody says since when', () => {
        const observed = observe([], { state: undefined }, 20 * HOUR);

        expect(observe(observed, { state: undefined }, 21 * HOUR)).toBe(observed);
        expect(hours(lanes([lantern, { ...read(lantern, [-1, true]), observed }])[0].light)).toEqual([
            [0, 20, 'on'],
            [20, 24, '?'],
        ]);
        // A time of change after now, or none at all, tells nothing.
        expect(observe([], { state: 'on', since: 0 }, 20 * HOUR)[0].from).toBe(20 * HOUR);
        expect(observe([], { state: 'on', since: 99 * HOUR }, 20 * HOUR)[0].from).toBe(20 * HOUR);
    });

    it('knows nothing of a lost connection until it is read, unless the value has stood all along', () => {
        const before = unobserved(observe([], { state: 'off', since: -5 * HOUR }, 10 * HOUR), 12 * HOUR);
        const stood = observe(before, { state: 'off', since: -5 * HOUR }, 15 * HOUR);
        const changed = observe(before, { state: 'off', since: 14 * HOUR }, 15 * HOUR);

        expect(needsRecording({ observed: stood }, DAY)).toBe(false);
        expect(needsRecording({ observed: changed }, DAY)).toBe(true);
        expect(hours(lanes([lantern, { observed: changed, recording: { kind: 'failed' } }])[0].light)).toEqual([
            [0, 12, 'off'],
            [12, 14, '?'],
            [14, 24, 'off'],
        ]);
    });
});

describe('a moment of the day', () => {
    it('says in which rooms light burnt, what was open, and of what nobody knows', () => {
        const day = lanes(
            [lantern, read(lantern, [-1, true], [6, false])],
            [reading, read(reading, [4, 0])],
            [skylight, read(skylight, [-1, true], [5, false])],
            [lock, read(lock, [-1, 'UNLOCKED'], [7, 'LOCKED'])],
        );

        const at = (hour: number): unknown => {
            const { light, window, door } = momentOf(day, hour * HOUR);
            const ids = (found: readonly { id: string }[]): string[] => found.map(({ id }) => id);
            return { on: ids(light.open), unknown: ids(light.unknown), open: ids(window.open), door };
        };
        expect(at(3)).toEqual({ on: ['galley'], unknown: ['library'], open: ['library'], door: 'unlocked' });
        expect(at(6)).toEqual({ on: [], unknown: [], open: [], door: 'unlocked' });
        expect(at(24)).toEqual({ on: [], unknown: [], open: [], door: 'locked' });
    });
});

import { describe, expect, it } from 'vitest';

import { pointsOf, type DeviceList, type HouseDevice } from '../deviceList';
import type { BedDevice } from '../gardenDevices';
import {
    findsView,
    firstChoice,
    type DeviceFind,
    type GardenFind,
    type FindsView,
    type SearchResult,
} from './deviceFinds';
import { EMPTY_HOUSE } from './houseDraft';

const ATTIC = { id: 'enum.rooms.attic', name: 'Attic' };
const CELLAR = { id: 'enum.rooms.cellar', name: 'Cellar' };

const lamp = (last: string, room?: string): DeviceFind => ({
    kind: 'light',
    oid: `demo.0.${last}.on`,
    states: [`demo.0.${last}.on`, `demo.0.${last}.level`],
    name: 'Lamp',
    mapping: { on: [true], off: [false] },
    ...(room ? { room } : {}),
});
const HATCH: DeviceFind = { kind: 'window', oid: 'demo.0.hatch', states: ['demo.0.hatch'], name: 'Hatch' };
const resultOf = (...finds: DeviceFind[]): SearchResult => ({ finds, rooms: [ATTIC, CELLAR] });

const viewOf = (result: SearchResult, list: DeviceList, choice = firstChoice(result, list)): FindsView =>
    findsView(result, choice, list, ({ oid }) => `id of ${oid}`);

/** The lamp `a`, set up and then made the user's own. */
const OWN: HouseDevice = {
    id: 'own',
    room: 'mine',
    name: 'Cave light',
    kind: 'light',
    oid: 'demo.0.a.level',
    mapping: { dimmer: true },
    staysOn: true,
};
const HOUSE: DeviceList = {
    ...EMPTY_HOUSE,
    rooms: [{ id: 'mine', name: 'Cave', source: CELLAR.id, places: {} }],
    devices: [OWN],
};

describe('a first search', () => {
    it('ticks what has a room, and adds it with its room, data point and mapping', () => {
        const view = viewOf(resultOf(lamp('a', ATTIC.id), lamp('b', ATTIC.id), lamp('c')), EMPTY_HOUSE);

        expect(view.chosen).toBe(2);
        expect(view.list.rooms).toEqual([{ ...ATTIC, source: ATTIC.id, places: {} }]);
        expect(view.list.devices).toEqual([
            {
                id: 'id of demo.0.a.on',
                room: ATTIC.id,
                name: 'Lamp',
                kind: 'light',
                oid: 'demo.0.a.on',
                mapping: { on: [true], off: [false] },
            },
            expect.objectContaining({ name: 'Lamp 2', oid: 'demo.0.b.on' }),
        ]);
        expect(view.roomless.map(({ find, ticked }) => [find.oid, ticked])).toEqual([['demo.0.c.on', false]]);
    });

    it('adds a lock with its command point', () => {
        const command = { oid: 'demo.0.target', mapping: { locked: [0], unlocked: [1] } };
        const bolt: DeviceFind = {
            kind: 'lock',
            oid: 'demo.0.bolt',
            states: [],
            name: 'Bolt',
            room: ATTIC.id,
            command,
        };

        expect(viewOf(resultOf(bolt), EMPTY_HOUSE).list.devices).toEqual([expect.objectContaining({ command })]);
    });

    it('never makes up a mapping, and adds no device without a room', () => {
        const result = resultOf({ ...HATCH, room: ATTIC.id }, lamp('c'));
        const { list } = viewOf(result, EMPTY_HOUSE, { ticked: new Set([HATCH.oid, 'demo.0.c.on']), rooms: {} });

        expect(list.devices.flatMap(pointsOf)).toEqual([HATCH.oid]);
        expect(list.devices[0]).not.toHaveProperty('mapping');
    });

    it('adds a find without a room to the one it is given', () => {
        const result = resultOf(lamp('c'));
        const view = viewOf(result, EMPTY_HOUSE, {
            ticked: new Set(['demo.0.c.on']),
            rooms: { 'demo.0.c.on': CELLAR.id },
        });

        expect(view.list.devices.map(({ room }) => room)).toEqual([CELLAR.id]);
        // It stays where the user has given it the room.
        expect(view.roomless).toHaveLength(1);
        expect(view.groups).toEqual([]);
    });
});

describe('a repeated search', () => {
    it('knows a device by any of its data points and leaves it as it is', () => {
        const result = resultOf(lamp('a', ATTIC.id), lamp('b', ATTIC.id));
        const all = viewOf(result, HOUSE, { ticked: new Set(['demo.0.a.on', 'demo.0.b.on']), rooms: {} });

        expect(all.groups.map(({ room, rows }) => [room.name, rows.map(({ taken }) => taken?.name)])).toEqual([
            ['Cave', ['Cave light']],
            ['Attic', [undefined]],
        ]);
        expect(all.chosen).toBe(1);
        expect(all.list.devices[0]).toBe(OWN);
        expect(all.list.devices).toHaveLength(2);
    });

    it('ticks nothing of its own accord: what is not there may be left out on purpose', () => {
        const view = viewOf(resultOf(lamp('a', ATTIC.id), lamp('b', ATTIC.id)), HOUSE);

        expect(view.chosen).toBe(0);
        expect(view.list).toBe(HOUSE);
    });

    it('puts a find into the room of the list that comes from its own', () => {
        const result = resultOf(lamp('b', CELLAR.id));
        const view = viewOf(result, HOUSE);

        expect(view.groups.map(({ room }) => room.name)).toEqual(['Cave']);
        expect(view.list.rooms).toBe(HOUSE.rooms);
        expect(view.list.devices[1].room).toBe('mine');
    });
});

describe('a find of the garden', () => {
    const START = { ends: 'adapter', form: 'separate', oid: 'demo.0.run', value: true } as const;
    const BED: GardenFind = {
        kind: 'bed',
        oid: 'demo.0.open',
        states: ['demo.0.open', 'demo.0.run', 'demo.0.minutes'],
        name: 'Herbs',
        room: ATTIC.id,
        parts: {
            kind: 'bed',
            valve: { oid: 'demo.0.open', mapping: { open: [true], closed: [false] } },
            start: { ...START, duration: { oid: 'demo.0.minutes', unit: 'min', written: 'number' } },
            stop: { oid: 'demo.0.stopAll', value: true, stopsAll: true },
            minutes: 15,
            tooLongAfter: 60,
        },
    };
    const TANK: GardenFind = {
        kind: 'barrel',
        oid: 'demo.0.level',
        states: ['demo.0.level'],
        name: 'Tank',
        room: ATTIC.id,
        parts: { kind: 'barrel', level: { oid: 'demo.0.level' } },
    };
    /** A Beet the user has set up with a data point of the find. */
    const mine = (parts: Partial<BedDevice>): BedDevice => ({
        id: 'mine',
        room: 'mine',
        name: 'My herbs',
        kind: 'bed',
        minutes: 40,
        tooLongAfter: 90,
        ...parts,
    });

    it('is added with all its data points', () => {
        const { list } = viewOf(resultOf(BED, TANK), EMPTY_HOUSE);

        expect(list.devices).toEqual([
            { ...BED.parts, id: 'id of demo.0.open', room: ATTIC.id, name: 'Herbs' },
            { ...TANK.parts, id: 'id of demo.0.level', room: ATTIC.id, name: 'Tank' },
        ]);
    });

    it('is the one of the list that has one of its own data points, and that one stays as it is', () => {
        const own = mine({ moisture: { oid: 'demo.0.soil' }, valve: { oid: 'demo.0.run' } });
        const list: DeviceList = { ...HOUSE, devices: [own] };
        const view = viewOf(resultOf(BED), list, { ticked: new Set([BED.oid]), rooms: {} });

        expect(view.groups.flatMap(({ rows }) => rows.map(({ taken }) => taken))).toEqual([own]);
        expect(view.list).toBe(list);
    });

    it('is not the one that only has the stop of all Beete in common with it', () => {
        const list: DeviceList = { ...HOUSE, devices: [mine({ stop: { oid: 'demo.0.stopAll', value: true } })] };

        expect(viewOf(resultOf(BED), list).groups[0].rows[0].taken).toBeUndefined();
    });

    it('is never a device of the house, nor the other way round', () => {
        const list: DeviceList = {
            ...HOUSE,
            devices: [{ ...OWN, oid: 'demo.0.run' }, mine({ valve: { oid: 'demo.0.b.on' } })],
        };
        const view = viewOf(resultOf(BED, lamp('b', ATTIC.id)), list);

        expect(view.groups.flatMap(({ rows }) => rows.map(({ taken }) => taken))).toEqual([undefined, undefined]);
    });
});

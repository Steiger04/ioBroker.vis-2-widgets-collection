import { describe, expect, it } from 'vitest';

import { pointsOf, type DeviceList, type HouseDevice } from '../deviceList';
import { findsView, firstChoice, type DeviceFind, type FindsView, type SearchResult } from './deviceFinds';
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

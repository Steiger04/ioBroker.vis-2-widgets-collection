/**
 * The working copy of the house in „Haus einrichten“: what each step of the user makes of the device list.
 */
import { describe, expect, it } from 'vitest';

import type { DeviceList, HouseDevice, LockDevice } from '../deviceList';
import {
    boundTo,
    EMPTY_HOUSE,
    withoutRoom,
    roomEntriesOf,
    toldAt,
    withCommandMapping,
    withDevice,
    withDeviceChanged,
    withDeviceIn,
    withMapping,
    withoutDevice,
    withRoom,
    type OfferedRoom,
} from './houseDraft';

const GALLEY: OfferedRoom = { id: 'enum.rooms.galley', name: 'Galley' };

const house = (part: Partial<DeviceList>): DeviceList => ({ ...EMPTY_HOUSE, ...part });

const lamp = (id: string, room: string, part: Partial<HouseDevice> = {}): HouseDevice => ({
    id,
    room,
    name: id,
    kind: 'light',
    oid: '',
    ...part,
});

describe('the rooms', () => {
    it('are those of the house first, then those ioBroker offers, each once', () => {
        const stored = house({
            rooms: [
                { id: 'attic', name: 'Attic', places: {} },
                { ...GALLEY, name: 'Kitchen', source: GALLEY.id, places: {} },
            ],
            devices: [lamp('a', 'attic'), lamp('b', 'gone')],
        });

        const entries = roomEntriesOf(stored, [GALLEY, { id: 'enum.rooms.porch', name: 'Porch' }]);

        expect(entries.map(({ room, devices }) => [room?.name, devices.map(({ id }) => id)])).toEqual([
            ['Attic', ['a']],
            ['Kitchen', []],
            ['Porch', []],
            // A device whose room the house does not have stays in sight.
            [undefined, ['b']],
        ]);
    });

    it('of ioBroker enter the house with their first device, under the id they have there', () => {
        const [entry] = roomEntriesOf(EMPTY_HOUSE, [GALLEY]);

        const next = withDevice(EMPTY_HOUSE, entry.room!, 'light', { id: 'd1', name: 'Light Galley' });

        expect(next.rooms).toEqual([{ id: GALLEY.id, name: 'Galley', source: GALLEY.id, places: {} }]);
        expect(next.devices).toEqual([{ id: 'd1', room: GALLEY.id, name: 'Light Galley', kind: 'light', oid: '' }]);
        expect(EMPTY_HOUSE.devices).toEqual([]);
    });

    it('go with their devices', () => {
        const stored = house({
            rooms: [{ id: 'attic', name: 'Attic', places: {} }],
            devices: [lamp('a', 'attic'), lamp('b', 'cellar')],
        });

        expect(withoutRoom(stored, 'attic')).toEqual(house({ devices: [lamp('b', 'cellar')] }));
    });

    it('are renamed without losing their place', () => {
        const stored = house({ rooms: [{ id: 'attic', name: 'Attic', places: { house: 'top' } }] });

        expect(withRoom(stored, { ...stored.rooms[0], name: 'Loft' }).rooms).toEqual([
            { id: 'attic', name: 'Loft', places: { house: 'top' } },
        ]);
    });
});

describe('the devices', () => {
    it('get a name of their own in the room', () => {
        const room = { id: 'attic', name: 'Attic', places: {} };
        const once = withDevice(EMPTY_HOUSE, room, 'window', { id: 'd1', name: 'Window Attic' });
        const twice = withDevice(once, room, 'window', { id: 'd2', name: 'Window Attic' });

        expect(twice.devices.map(({ name }) => name)).toEqual(['Window Attic', 'Window Attic 2']);
    });

    it('are changed and removed one by one', () => {
        const stored = house({ devices: [lamp('a', 'x'), lamp('b', 'x')] });

        expect(withDeviceChanged(stored, 'b', device => ({ ...device, name: 'Reading lamp' })).devices[1].name).toBe(
            'Reading lamp',
        );
        expect(withoutDevice(stored, 'a').devices.map(({ id }) => id)).toEqual(['b']);
    });

    it('move to a room, which then belongs to the house', () => {
        const stored = house({ devices: [lamp('a', 'gone')] });
        const [{ room }] = roomEntriesOf(stored, [GALLEY]);

        const next = withDeviceIn(stored, 'a', room!);

        expect(next.devices[0].room).toBe(GALLEY.id);
        expect(next.rooms.map(({ name }) => name)).toEqual(['Galley']);
    });

    it('lose the word of the user with another data point and with another mapping: it was about the one before', () => {
        const bolt: HouseDevice = {
            id: 'bolt',
            room: 'x',
            name: 'Bolt',
            kind: 'lock',
            oid: 'demo.0.bolt',
            mapping: { locked: [1], unlocked: [0] },
            checked: true,
        };
        const common = { role: 'switch.lock', type: 'boolean' } as ioBroker.StateCommon;

        expect(boundTo(bolt, 'demo.0.other', common)).toEqual({
            ...lamp('bolt', 'x', { kind: 'lock', name: 'Bolt' }),
            oid: 'demo.0.other',
            mapping: { locked: [false], unlocked: [true] },
        });
        expect(withMapping(bolt, { locked: [0], unlocked: [1] })).not.toHaveProperty('checked');
        expect(withMapping(bolt, undefined)).not.toHaveProperty('checked');
    });

    it('keep their command point with another report, but not the word of the user on it', () => {
        const bolt: LockDevice = {
            id: 'bolt',
            room: 'x',
            name: 'Bolt',
            kind: 'lock',
            oid: 'demo.0.bolt',
            mapping: { locked: [1], unlocked: [0] },
            checked: true,
            command: { oid: 'demo.0.target', mapping: { locked: [7], unlocked: [8] }, checked: true },
        };
        const target = {
            type: 'number',
            role: 'state',
            states: { 0: 'LOCKED', 1: 'UNLOCKED', 2: 'OPEN' },
        } as unknown as ioBroker.StateCommon;

        expect(boundTo(bolt, 'demo.0.other', undefined)).toMatchObject({
            command: { oid: 'demo.0.target', mapping: { locked: [7], unlocked: [8] } },
        });
        expect((boundTo(bolt, 'demo.0.other', undefined) as LockDevice).command).not.toHaveProperty('checked');
        expect(toldAt(bolt, 'demo.0.lever', target)).toEqual({
            ...bolt,
            command: { oid: 'demo.0.lever', mapping: { locked: [0], unlocked: [1] } },
        });
        expect(withCommandMapping(bolt, { locked: [8], unlocked: [7] })).toEqual({
            ...bolt,
            command: { oid: 'demo.0.target', mapping: { locked: [8], unlocked: [7] } },
        });
    });

    it('take the mapping of the data point chosen, and lose that of the one before', () => {
        const bound = lamp('a', 'x', { oid: 'demo.0.old', mapping: { on: [1], off: [0] }, staysOn: true });
        const common = { role: 'switch.light', type: 'boolean' } as ioBroker.StateCommon;

        expect(boundTo(bound, 'demo.0.new', common)).toEqual({
            ...lamp('a', 'x', { staysOn: true }),
            oid: 'demo.0.new',
            mapping: { on: [true], off: [false] },
        });
        expect(boundTo(bound, 'demo.0.other', undefined)).toEqual({
            ...lamp('a', 'x', { staysOn: true }),
            oid: 'demo.0.other',
        });
    });

    it('of a room temperature need no mapping', () => {
        const sensor: HouseDevice = { id: 't', room: 'x', name: 'Sensor', kind: 'temperature', oid: '' };

        expect(
            boundTo(sensor, 'demo.0.t', { role: 'value.temperature', type: 'number' } as ioBroker.StateCommon),
        ).toEqual({ ...sensor, oid: 'demo.0.t' });
    });
});

/**
 * Reading the garden devices of the stored device list (ADR-0147; Rückfall-Regel, ADR-0115): their whole form comes
 * back, a part nobody can use reads as unset, and of a command nothing half is left.
 */
import { describe, expect, it } from 'vitest';

import { pointsOf, readDeviceList, type DeviceList, type ListedDevice } from './deviceList';
import type { BarrelDevice, BedDevice, MowerDevice } from './gardenDevices';

/** What a stored list reads as. */
const listOf = (stored: object): { list: DeviceList; dropped: number } => {
    const reading = readDeviceList(JSON.stringify(stored));
    if (reading.kind !== 'list') {
        throw new Error(`read as ${reading.kind}`);
    }
    return reading;
};
const oneOf = <Read extends ListedDevice>(device: object): Read => {
    const { list, dropped } = listOf({ devices: [{ id: 'g1', room: 'r1', name: 'Herbs', ...device }] });
    expect(dropped).toBe(0);
    return list.devices[0] as Read;
};
const bed = (part: object = {}): BedDevice => oneOf({ kind: 'bed', ...part });
const mower = (part: object = {}): MowerDevice => oneOf({ kind: 'mower', ...part });
const barrel = (part: object = {}): BarrelDevice => oneOf({ kind: 'barrel', ...part });

const HERBS: BedDevice = {
    id: 'g1',
    room: 'r1',
    name: 'Herbs',
    kind: 'bed',
    moisture: { oid: 'demo.0.soil', dryBelow: 25 },
    valve: { oid: 'demo.0.valve', mapping: { open: ['MANUAL', 'SCHEDULED'], closed: ['CLOSED'] } },
    start: {
        form: 'duration',
        oid: 'demo.0.water',
        duration: { unit: 's', written: 'text', max: 3600, step: 60 },
        ends: 'adapter',
    },
    stop: { oid: 'demo.0.water', value: 'STOP', stopsAll: true },
    remaining: { oid: 'demo.0.rest', form: 'clock' },
    queue: { oid: 'demo.0.queue', mapping: { waiting: ['wait', 'break'] } },
    minutes: 10,
    tooLongAfter: 45,
};

describe('a Beet of the stored list', () => {
    it('reads back with all its data points', () => {
        const { name: _name, ...stored } = HERBS;
        expect(bed(stored)).toEqual(HERBS);
        expect(pointsOf(HERBS)).toEqual(['demo.0.soil', 'demo.0.valve', 'demo.0.water', 'demo.0.rest', 'demo.0.queue']);
    });

    it('reads without any as a Beet with the defaults', () => {
        const read = bed();
        expect(read).toEqual({ id: 'g1', room: 'r1', name: 'Herbs', kind: 'bed', minutes: 15, tooLongAfter: 60 });
        expect(pointsOf(read)).toEqual([]);
    });

    it('tells a moisture that is a number from one that only says dry or not', () => {
        expect(bed({ moisture: { oid: 'demo.0.soil' } }).moisture).toEqual({ oid: 'demo.0.soil' });
        // Still to be assigned, and no number all the same.
        expect(bed({ moisture: { oid: 'demo.0.soil', mapping: {} } }).moisture).toEqual({
            oid: 'demo.0.soil',
            mapping: {},
        });
        expect(bed({ moisture: { oid: 'demo.0.soil', mapping: { dry: [1, 2], moist: [3] } } }).moisture).toEqual({
            oid: 'demo.0.soil',
            mapping: { dry: [1, 2], moist: [3] },
        });
    });

    it.each([
        ['moisture', { mapping: { dry: [true] } }],
        ['moisture', { oid: 'demo.0.*' }],
        ['valve', 'demo.0.valve'],
        ['stop', { oid: 'demo.0.stop' }],
        ['stop', { oid: 'demo.0.stop', value: null }],
        ['stop', { value: false }],
        ['remaining', { oid: 'demo.0.rest', form: 'hours' }],
    ])('reads %s = %j as unset', (part, stored) => {
        expect(bed({ [part]: stored })).not.toHaveProperty(part);
    });

    it.each([
        ['minutes', 0, 15],
        ['minutes', '20', 15],
        ['minutes', 20, 20],
        ['tooLongAfter', -5, 60],
        ['tooLongAfter', 90, 90],
    ])('reads %s = %j as %j', (part, stored, read) => {
        expect(bed({ [part]: stored })).toHaveProperty(part, read);
    });

    it.each([
        [{ form: 'duration', oid: 'demo.0.water', duration: { unit: 'min', written: 'number' } }],
        [
            {
                form: 'separate',
                oid: 'demo.0.on',
                value: true,
                duration: { oid: 'demo.0.time', unit: 's', written: 'number' },
                ends: 'confirmed',
            },
        ],
        [{ form: 'open', oid: 'demo.0.on', value: 'OPEN', ends: 'confirmed' }],
    ])('reads the start %j', start => {
        expect(bed({ start }).start).toEqual(start);
    });

    it.each([
        ['no form', { oid: 'demo.0.on', value: true, ends: 'confirmed' }],
        ['no data point', { form: 'open', value: true, ends: 'confirmed' }],
        ['no value', { form: 'open', oid: 'demo.0.on', ends: 'confirmed' }],
        ['no unit', { form: 'duration', oid: 'demo.0.water', duration: { written: 'number' }, ends: 'adapter' }],
        [
            // It would open the valve without a duration, on the word that it closes after one.
            'no data point of its duration',
            { form: 'separate', oid: 'demo.0.on', value: true, duration: { unit: 's', written: 'number' } },
        ],
    ])('reads a start with %s as none at all', (_what, start) => {
        expect(bed({ start })).not.toHaveProperty('start');
    });

    it('takes nobody at a word that is none: water stays off', () => {
        const { start } = bed({ start: { form: 'open', oid: 'demo.0.on', value: true, ends: true } });
        expect(start).toEqual({ form: 'open', oid: 'demo.0.on', value: true });
    });

    it('follows the data point of a separate duration too', () => {
        const start = {
            form: 'separate',
            oid: 'demo.0.on',
            value: true,
            duration: { oid: 'demo.0.time', unit: 's', written: 'number' },
        };
        expect(pointsOf(bed({ start }))).toEqual(['demo.0.on', 'demo.0.time']);
    });
});

describe('a mower of the stored list', () => {
    const ROVER: MowerDevice = {
        id: 'g1',
        room: 'r1',
        name: 'Herbs',
        kind: 'mower',
        state: { oid: 'demo.0.state', mapping: { mowing: ['MOW'], docked: ['HOME', 'CHARGE'], ready: ['IDLE'] } },
        error: { oid: 'demo.0.error', mapping: { stuck: [9], paused: [5] } },
        battery: 'demo.0.battery',
        go: {
            oid: 'demo.0.command',
            value: 'START',
            duration: { oid: 'demo.0.time', unit: 'min', written: 'number', minutes: 180 },
        },
        dock: { oid: 'demo.0.command', value: 'PARK' },
    };

    it('reads back with all its data points, each followed once', () => {
        expect(mower(ROVER)).toEqual(ROVER);
        expect(pointsOf(ROVER)).toEqual([
            'demo.0.state',
            'demo.0.error',
            'demo.0.battery',
            'demo.0.command',
            'demo.0.time',
        ]);
    });

    it('keeps what can be used of a broken one', () => {
        expect(mower({ state: { oid: 'demo.0.state', mapping: 3 }, battery: 7, go: { value: 1 }, dock: [] })).toEqual({
            id: 'g1',
            room: 'r1',
            name: 'Herbs',
            kind: 'mower',
            state: { oid: 'demo.0.state' },
        });
    });

    it('drops a „Los“ whose duration nobody can use', () => {
        expect(mower({ go: { ...ROVER.go, duration: { oid: 'demo.0.time' } } })).not.toHaveProperty('go');
    });
});

describe('a Regentonne of the stored list', () => {
    it.each([
        [{ oid: 'demo.0.level' }],
        // A sensor in the lid: the nearer the water, the fuller.
        [{ oid: 'demo.0.distance', empty: 140, full: 12 }],
    ])('reads back its level %j', level => {
        expect(barrel({ level }).level).toEqual(level);
        expect(pointsOf(barrel({ level }))).toEqual([level.oid]);
    });

    it('reads a level at empty that is no number as unset', () => {
        expect(barrel({ level: { oid: 'demo.0.level', empty: '0', full: 100 } }).level).toEqual({
            oid: 'demo.0.level',
            full: 100,
        });
    });
});

describe('the garden in the device list', () => {
    it.each([
        [undefined, undefined],
        [true, true],
        ['true', undefined],
    ])('reads winterBreak = %j as %j', (winterBreak, read) => {
        expect(listOf({ winterBreak }).list.winterBreak).toBe(read);
    });

    it('leaves out one entry nobody can use and keeps the devices beside it', () => {
        const { list, dropped } = listOf({
            devices: [
                { kind: 'bed', name: 'no id' },
                HERBS,
                { id: 'g2', kind: 'pond' },
                { id: 'g3', kind: 'barrel', room: '', name: 'Butt' },
            ],
        });
        expect(list.devices.map(({ id }) => id)).toEqual(['g1', 'g3']);
        expect(dropped).toBe(2);
    });
});

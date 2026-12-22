/**
 * Reading the stored device list (ADR-0147; Rückfall-Regel, ADR-0115): an unusable entry is left out and
 * counted, the rest counts; the cases a widget has to tell apart come out apart.
 */
import { describe, expect, it } from 'vitest';

import { readDeviceList, type DeviceList, type DeviceListReading, type LockDevice } from './deviceList';

/** The list of a reading that has one. */
const listOf = (stored: unknown): Extract<DeviceListReading, { kind: 'list' }> => {
    const reading = readDeviceList(typeof stored === 'string' ? stored : JSON.stringify(stored));
    if (reading.kind !== 'list') {
        throw new Error(`read as ${reading.kind}`);
    }
    return reading;
};

/** A whole list as the window stores it. */
const STORED: DeviceList = {
    version: 1,
    building: 'bungalow',
    emergencyNumber: '144',
    unlockAllowed: true,
    rooms: [
        { id: 'r1', name: 'Kombüse', source: 'enum.rooms.galley', places: { house: 'bottomLeft', flat: 'left' } },
        { id: 'r2', name: 'Werkstatt', places: {} },
    ],
    devices: [
        {
            id: 'd1',
            room: 'r1',
            name: 'Bullauge',
            kind: 'window',
            oid: 'demo.0.porthole',
            mapping: { closed: [0], tilted: [1], open: [2] },
        },
        { id: 'd2', room: 'r2', name: 'Strahler', kind: 'light', oid: 'demo.0.spot', mapping: { dimmer: true } },
        {
            id: 'd3',
            room: 'r2',
            name: 'Aquarium',
            kind: 'light',
            oid: 'demo.0.tank',
            mapping: { on: [true], off: [false] },
            staysOn: true,
        },
        { id: 'd4', room: 'r1', name: 'Fühler', kind: 'temperature', oid: '' },
        {
            id: 'd5',
            room: 'r2',
            name: 'Riegel',
            kind: 'lock',
            oid: 'demo.0.bolt',
            mapping: { locked: [1], unlocked: [0] },
            checked: true,
            command: { oid: 'demo.0.target', mapping: { locked: [0], unlocked: [1] }, checked: true },
        },
    ],
    weather: {
        condition: { oid: 'demo.0.sky', mapping: { clear: ['sunny'], snow: ['snow'] } },
        snowDepth: 'demo.0.snow',
        snowDepthUnit: 'mm',
        outdoorTemperature: 'demo.0.outside',
        snowHours: 24,
    },
};

describe('readDeviceList', () => {
    it('reads back what the window stored, also that of version 1', () => {
        expect(listOf(STORED)).toEqual({ kind: 'list', list: STORED, newer: false, dropped: 0 });
    });

    it.each([undefined, null, ''])('reads a data point without a value (%j) as missing', stored => {
        expect(readDeviceList(stored)).toEqual({ kind: 'missing' });
    });

    it.each(['{"version":1,', '[]', '"house"', '17', 'null', 17, true, {}])(
        'reads %j as unreadable: it is no list, and no missing one',
        stored => {
            expect(readDeviceList(stored)).toEqual({ kind: 'unreadable' });
        },
    );

    it('reads an empty object as a list without devices, with the defaults', () => {
        expect(listOf({}).list).toEqual({
            version: 2,
            building: 'house',
            emergencyNumber: '112',
            unlockAllowed: false,
            rooms: [],
            devices: [],
            weather: { snowHours: 12 },
        });
        expect(listOf({}).dropped).toBe(0);
    });

    it.each([
        ['building', 'castle', 'house'],
        ['emergencyNumber', '   ', '112'],
        ['emergencyNumber', null, '112'],
        // Typed by hand without its quotes: it is still the number to call.
        ['emergencyNumber', 911, '911'],
        ['unlockAllowed', 'true', false],
        ['version', 'x', 2],
    ] as const)('reads %s = %j as %j and keeps the rest', (key, stored, read) => {
        const { list, dropped } = listOf({ ...STORED, [key]: stored });

        expect(list).toEqual({ ...STORED, [key]: read });
        expect(dropped).toBe(0);
    });

    it.each([
        [-1, 12],
        [73, 12],
        ['24', 12],
        [0, 0],
        [72, 72],
    ])('reads snowHours %j as %j', (stored, read) => {
        expect(listOf({ weather: { snowHours: stored } }).list.weather.snowHours).toBe(read);
    });

    it('reads no unit of the snow depth it does not know', () => {
        const { weather } = listOf({ weather: { snowDepth: 'demo.0.snow', snowDepthUnit: 'inch' } }).list;

        expect(weather).toEqual({ snowDepth: 'demo.0.snow', snowHours: 12 });
    });

    it('tells a newer list apart and reads what it knows of it', () => {
        const { list, newer } = listOf({ ...STORED, version: 3, shutters: [] });

        expect(newer).toBe(true);
        expect(list.devices).toEqual(STORED.devices);
        expect(list.version).toBe(3);
    });

    it('leaves out unusable rooms and devices, counts them and keeps the others', () => {
        const { list, dropped } = listOf({
            ...STORED,
            rooms: [null, { name: 'no id' }, ...STORED.rooms, { id: 'r1', name: 'a second r1' }],
            devices: [
                'lamp',
                { id: 'x1', room: 'r1', name: 'Shutter', kind: 'shutter', oid: 'demo.0.shutter' },
                { room: 'r1', name: 'no id', kind: 'light', oid: 'demo.0.noid' },
                ...STORED.devices,
                { ...STORED.devices[0], name: 'a second d1' },
            ],
        });

        expect(list).toEqual(STORED);
        expect(dropped).toBe(7);
    });

    it.each(['rooms', 'devices'])('counts %s that are no list, so the house does not read as empty', key => {
        expect(listOf({ [key]: { d1: {} } }).dropped).toBe(1);
    });

    it('keeps a device whose room is gone, so it still counts', () => {
        const { list, dropped } = listOf({ ...STORED, rooms: [] });

        expect(list.devices).toEqual(STORED.devices);
        expect(dropped).toBe(0);
    });

    it('keeps a device with broken parts and reads those as unset', () => {
        const { list, dropped } = listOf({
            devices: [
                { id: 'd1', kind: 'window', oid: 7, mapping: 'x', name: 3, room: null, staysOn: true },
                { id: 'd2', kind: 'light', oid: ' demo.0.spot ', mapping: { dimmer: 'yes' }, staysOn: 'yes' },
            ],
        });

        expect(list.devices).toEqual([
            { id: 'd1', room: '', name: '', kind: 'window', oid: '' },
            { id: 'd2', room: '', name: '', kind: 'light', oid: 'demo.0.spot' },
        ]);
        expect(dropped).toBe(0);
    });

    it.each([
        [undefined, undefined],
        [false, false],
        [true, undefined],
        ['false', undefined],
        [0, undefined],
    ])('reads renderedPictures = %j as %j: they are off only where that is stored', (renderedPictures, read) => {
        const { list, dropped } = listOf({ ...STORED, renderedPictures });
        expect(list).toEqual({ ...STORED, ...(read === undefined ? {} : { renderedPictures: read }) });
        expect(dropped).toBe(0);
    });

    it.each([undefined, false, 'true', 1])('reads checked = %j of a lock as not checked', checked => {
        const { devices } = listOf({ devices: [{ id: 'd1', kind: 'lock', oid: 'demo.0.bolt', checked }] }).list;

        expect(devices[0]).not.toHaveProperty('checked');
    });

    it.each([
        ['x', undefined],
        [{ mapping: { locked: [0] } }, undefined],
        [{ oid: 'demo.0.*' }, undefined],
        [{ oid: 'demo.0.target', mapping: 'x', checked: 'yes' }, { oid: 'demo.0.target' }],
    ])('reads the command point %j of a lock as %j', (command, read) => {
        const { devices } = listOf({ devices: [{ id: 'd1', kind: 'lock', oid: 'demo.0.bolt', command }] }).list;

        expect((devices[0] as LockDevice).command).toEqual(read);
    });

    it('reads a pattern as no data point: it would name many', () => {
        const { list } = listOf({ devices: [{ id: 'd1', kind: 'light', oid: 'demo.0.*' }] });

        expect(list.devices[0]).toHaveProperty('oid', '');
    });
});

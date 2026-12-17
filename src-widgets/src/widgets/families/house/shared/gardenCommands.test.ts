/**
 * What is written to water a Beet and to stop it (ADR-0147): no water without a safe end, never a duration of 0, and
 * always a way to stop.
 */
import { describe, expect, it } from 'vitest';

import type { HouseDevice } from './deviceList';
import type { DeviceReports, PointCommon } from './deviceReports';
import type { BedDevice, WateringStart, WateringStop, WrittenDuration } from './gardenDevices';
import { startOf, stopOf } from './gardenCommands';

const bed = (part: Partial<BedDevice> = {}): BedDevice => ({
    id: 'herbs',
    room: 'yard',
    name: 'Herbs',
    kind: 'bed',
    valve: { oid: 'demo.0.valve', mapping: { open: [true], closed: [false] } },
    minutes: 15,
    tooLongAfter: 60,
    ...part,
});

/** Data points that are there and can be written, unless told otherwise; `null`: without an object. */
const points = (of: Readonly<Record<string, PointCommon | null>> = {}): DeviceReports =>
    Object.fromEntries(
        Object.entries({
            'demo.0.valve': { type: 'boolean', write: false },
            'demo.0.run': {},
            'demo.0.minutes': { type: 'number' },
            'demo.0.halt': { type: 'boolean' },
            ...of,
        } as Record<string, PointCommon | null>).map(([oid, common]) => [
            oid,
            { state: null, exists: common !== null, ...(common ? { common } : {}) },
        ]),
    );

const asValue = (duration: Partial<WrittenDuration> = {}): WateringStart => ({
    form: 'duration',
    oid: 'demo.0.run',
    duration: { unit: 'min', written: 'number', ...duration },
    ends: 'confirmed',
});
const SEPARATE: WateringStart = {
    form: 'separate',
    oid: 'demo.0.run',
    value: true,
    duration: { oid: 'demo.0.minutes', unit: 'min', written: 'number' },
    ends: 'confirmed',
};
const OPEN: WateringStart = { form: 'open', oid: 'demo.0.run', value: true, ends: 'confirmed' };
const HALT: WateringStop = { oid: 'demo.0.halt', value: true };

describe('watering a Beet', () => {
    it.each([
        ['the duration as the value', asValue()],
        ['a duration of its own', SEPARATE],
        ['opening alone', OPEN],
    ])('has no start without a safe end: %s', (_form, { ends: _ends, ...start }) => {
        expect(startOf(bed({ start: start as WateringStart }), points(), [])).toEqual({ lacks: 'unsafe' });
        expect(startOf(bed({ start: { ...start, ends: 'adapter' } as WateringStart }), points(), [])).toHaveProperty(
            'command',
        );
    });

    it('writes no duration of which nobody has said the unit', () => {
        expect(startOf(bed({ start: asValue({ unit: undefined }) }), points(), [])).toEqual({ lacks: 'duration' });
    });

    it.each<[string, Partial<WrittenDuration>, number, number | string]>([
        ['minutes', { unit: 'min' }, 15, 15],
        ['seconds', { unit: 's' }, 15, 900],
        ['text', { unit: 's', written: 'text' }, 15, '900'],
        ['no more than the device takes', { unit: 's', max: 600 }, 15, 600],
        ['in its steps', { unit: 'min', step: 10 }, 25, 20],
        ['in its steps below the most it takes', { unit: 's', max: 1000, step: 300 }, 60, 900],
        ['at least one step', { unit: 'min', step: 10 }, 5, 10],
    ])('writes the duration as the value: %s', (_name, duration, minutes, value) => {
        expect(startOf(bed({ start: asValue(duration), minutes }), points(), [])).toMatchObject({
            command: { command: { oid: 'demo.0.run', value } },
        });
    });

    it('writes the duration in the type of its data point', () => {
        expect(startOf(bed({ start: asValue() }), points({ 'demo.0.run': { type: 'string' } }), [])).toEqual({
            command: { command: { oid: 'demo.0.run', value: '15' }, lasts: 15 },
        });
    });

    it('never starts with a duration of 0, or with one that does not fit', () => {
        expect(startOf(bed({ start: asValue({ max: 5, step: 10 }) }), points(), [])).toEqual({ lacks: 'duration' });
        const onSwitch = points({ 'demo.0.run': { type: 'boolean' } });
        expect(startOf(bed({ start: asValue() }), onSwitch, [])).toEqual({ lacks: 'duration' });
    });

    it('writes a duration of its own before the start', () => {
        expect(startOf(bed({ start: SEPARATE }), points(), [])).toEqual({
            command: {
                first: { oid: 'demo.0.minutes', value: 15 },
                command: { oid: 'demo.0.run', value: true },
                lasts: 15,
            },
        });
    });

    it('knows how long the water runs where the device takes less than the list says', () => {
        expect(startOf(bed({ start: asValue({ unit: 's', max: 600 }) }), points(), [])).toMatchObject({
            command: { lasts: 10 },
        });
    });

    it('opens only', () => {
        expect(startOf(bed({ start: OPEN }), points(), [])).toEqual({
            command: { command: { oid: 'demo.0.run', value: true } },
        });
    });

    it('may start on the data point that reports the valve, when the value opens it', () => {
        const onValve = (value: boolean): BedDevice => bed({ start: { ...OPEN, oid: 'demo.0.valve', value } });
        const writable = points({ 'demo.0.valve': { type: 'boolean' } });
        expect(startOf(onValve(true), writable, [])).toHaveProperty('command');
        expect(startOf(onValve(false), writable, [])).toEqual({ lacks: 'value' });
    });

    it.each<[string, BedDevice, DeviceReports, string]>([
        ['nothing reports the valve', bed({ valve: undefined, start: OPEN }), points(), 'unreported'],
        [
            'nobody says what the valve reports',
            bed({ valve: { oid: 'demo.0.valve' }, start: OPEN }),
            points(),
            'unreported',
        ],
        ['the data point is gone', bed({ start: OPEN }), points({ 'demo.0.run': null }), 'missing'],
        ['the duration is gone', bed({ start: SEPARATE }), points({ 'demo.0.minutes': null }), 'missing'],
        ['it is write-protected', bed({ start: OPEN }), points({ 'demo.0.run': { write: false } }), 'locked'],
        [
            'the duration is write-protected',
            bed({ start: SEPARATE }),
            points({ 'demo.0.minutes': { write: false } }),
            'locked',
        ],
        ['it has not answered yet', bed({ start: OPEN }), {}, 'pending'],
        [
            'the value changes on its way',
            bed({ start: { ...OPEN, value: 1 } }),
            points({ 'demo.0.run': { type: 'boolean' } }),
            'value',
        ],
        ['stopping is the same', bed({ start: OPEN, stop: { oid: 'demo.0.run', value: true } }), points(), 'value'],
        [
            'the duration has no data point of its own',
            bed({ start: { ...SEPARATE, oid: 'demo.0.minutes' } as WateringStart }),
            points(),
            'value',
        ],
        ['it belongs to a door', bed({ start: OPEN }), points({ 'demo.0.run': { role: 'switch.lock' } }), 'door'],
    ])('can not start while %s', (_why, device, reports, lacks) => {
        expect(startOf(device, reports, [])).toEqual({ lacks });
    });

    it('never writes to the front door', () => {
        const lock = { id: 'lock', room: '', name: '', kind: 'lock', oid: 'demo.0.run' } as HouseDevice;
        expect(startOf(bed({ start: OPEN }), points(), [lock])).toEqual({ lacks: 'door' });
        const toHalt = { ...lock, oid: 'demo.0.halt' } as HouseDevice;
        expect(stopOf(bed({ stop: HALT }), points(), [toHalt])).toEqual({ lacks: 'door' });
    });

    it('has nothing to say of a Beet without a start', () => {
        expect(startOf(bed(), points(), [])).toBeUndefined();
        expect(stopOf(bed(), points(), [])).toBeUndefined();
    });
});

describe('stopping the water', () => {
    it('is always there once it is bound, however the start stands', () => {
        const command = { command: { command: { oid: 'demo.0.halt', value: true } } };
        expect(stopOf(bed({ stop: HALT }), points(), [])).toEqual(command);
        expect(stopOf(bed({ stop: HALT, valve: undefined }), points(), [])).toEqual(command);
        expect(stopOf(bed({ stop: HALT, start: { ...OPEN, ends: undefined } }), points(), [])).toEqual(command);
    });

    it('sets a duration that would stay to 0 before', () => {
        const stop = { ...HALT, resetsDuration: true } as const;
        expect(stopOf(bed({ start: SEPARATE, stop }), points(), [])).toEqual({
            command: {
                first: { oid: 'demo.0.minutes', value: 0 },
                command: { oid: 'demo.0.halt', value: true },
            },
        });
        const asText = { ...SEPARATE, duration: { ...SEPARATE.duration, written: 'text' } } as WateringStart;
        const reports = points({ 'demo.0.minutes': { type: 'string' } });
        expect(stopOf(bed({ start: asText, stop }), reports, [])).toMatchObject({
            command: { first: { oid: 'demo.0.minutes', value: '0' } },
        });
    });

    it.each<[string, PointCommon | null]>([
        ['is write-protected', { type: 'number', write: false }],
        ['is gone', null],
        ['belongs to a door', { type: 'number', role: 'lock.timer' }],
        ['does not take a 0', { type: 'boolean' }],
    ])('is not there where a duration that would stay %s: the valve would open again', (_why, common) => {
        const stop = { ...HALT, resetsDuration: true } as const;
        expect(stopOf(bed({ start: SEPARATE, stop }), points({ 'demo.0.minutes': common }), [])).toEqual({
            lacks: 'standing',
        });
    });

    it('is not there either where the list does not say any more which duration would stay', () => {
        const stop = { ...HALT, resetsDuration: true } as const;
        expect(stopOf(bed({ stop }), points(), [])).toEqual({ lacks: 'standing' });
        expect(stopOf(bed({ start: OPEN, stop }), points(), [])).toEqual({ lacks: 'standing' });
    });

    it('waits for the duration that would stay', () => {
        const stop = { ...HALT, resetsDuration: true } as const;
        const { 'demo.0.minutes': _unheard, ...reports } = points();
        expect(stopOf(bed({ start: SEPARATE, stop }), reports, [])).toEqual({ lacks: 'pending' });
    });

    it('takes a value that stands beside the durations on the data point of the start', () => {
        const stop = { oid: 'demo.0.run', value: 'STOP_UNTIL_NEXT_TASK' };
        expect(stopOf(bed({ start: asValue({ written: 'text' }), stop }), points(), [])).toEqual({
            command: { command: stop },
        });
        const zero = { oid: 'demo.0.run', value: '0' };
        expect(stopOf(bed({ start: asValue({ written: 'text' }), stop: zero }), points(), [])).toHaveProperty(
            'command',
        );
    });

    it('never writes what would water instead', () => {
        expect(stopOf(bed({ start: asValue(), stop: { oid: 'demo.0.run', value: 5 } }), points(), [])).toEqual({
            lacks: 'value',
        });
        const onValve = bed({ stop: { oid: 'demo.0.valve', value: true } });
        expect(stopOf(onValve, points({ 'demo.0.valve': { type: 'boolean' } }), [])).toEqual({ lacks: 'value' });
    });

    it.each<[string, DeviceReports, string]>([
        ['missing', points({ 'demo.0.halt': null }), 'missing'],
        ['write-protected', points({ 'demo.0.halt': { write: false } }), 'locked'],
        ['still silent', {}, 'pending'],
    ])('is not there while its data point is %s', (_why, reports, lacks) => {
        expect(stopOf(bed({ stop: HALT }), reports, [])).toEqual({ lacks });
    });
});

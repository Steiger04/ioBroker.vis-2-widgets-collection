/**
 * What is known of the water of a Beet (ADR-0147): „off“ only when the valve itself has said so, and how long it runs
 * only from the device.
 */
import { describe, expect, it } from 'vitest';

import { waterOf } from './bedWater';
import type { DeviceReport, DeviceReports } from './deviceReports';
import type { BedDevice } from './gardenDevices';

const VALVE = { oid: 'demo.0.valve', mapping: { open: ['MANUAL', 'SCHEDULED'], closed: ['CLOSED'] } };
const bed = (part: Partial<BedDevice> = {}): BedDevice => ({
    id: 'herbs',
    room: 'yard',
    name: 'Herbs',
    kind: 'bed',
    valve: VALVE,
    minutes: 15,
    tooLongAfter: 60,
    ...part,
});
const said = (val: ioBroker.StateValue, part: Partial<ioBroker.State> = {}): DeviceReport => ({
    state: { val, ack: true, ts: 2000, lc: 1000, from: 'demo', q: 0, ...part },
    exists: true,
});
const waterWith = (valve: DeviceReport | undefined, more: DeviceReports = {}, part: Partial<BedDevice> = {}): unknown =>
    waterOf(bed(part), { 'demo.0.valve': valve, ...more });

describe('the water of a Beet', () => {
    it('runs or is off as the valve reports, whoever opened it', () => {
        expect(waterWith(said('CLOSED'))).toEqual({ kind: 'closed', since: 1000, at: 2000 });
        expect(waterWith(said('MANUAL'))).toEqual({ kind: 'open', since: 1000, at: 2000 });
        expect(waterWith(said('SCHEDULED'))).toMatchObject({ kind: 'open' });
    });

    it('is awaited until the valve answers, and none without a valve', () => {
        expect(waterWith(undefined)).toEqual({ kind: 'pending' });
        expect(waterOf(bed({ valve: undefined }), {})).toEqual({ kind: 'none' });
    });

    it.each<[string, DeviceReport, unknown]>([
        ['a value nobody has assigned', said('HELD'), { kind: 'unreadable', value: 'HELD' }],
        ['no value', { state: null, exists: true }, { kind: 'unreadable' }],
        ['no object', { ...said('CLOSED'), exists: false }, { kind: 'unreadable' }],
        ['a substitute value', said('CLOSED', { q: 0x20 }), { kind: 'unreadable' }],
        ['nothing but a command', said('CLOSED', { ack: false }), { kind: 'unreadable' }],
    ])('is not called off with %s', (_what, report, water) => {
        expect(waterWith(report)).toEqual(water);
    });

    it('is not readable where a Beet can be stopped and nothing reports the valve', () => {
        const stop = { oid: 'demo.0.halt', value: true };
        expect(waterOf(bed({ valve: undefined, stop }), {})).toEqual({ kind: 'unreadable' });
    });

    it('goes by what the valve confirmed last while it is told something', () => {
        const told = { ...said('CLOSED', { ack: false }), confirmed: said('MANUAL').state! };
        expect(waterWith(told)).toMatchObject({ kind: 'open' });
    });

    describe('on a data point of the user', () => {
        const own = { oid: '0_userdata.0.valve', mapping: VALVE.mapping };
        const written = { '0_userdata.0.valve': said('CLOSED', { ack: false }) };

        it('takes a value nobody confirms for the report', () => {
            expect(waterOf(bed({ valve: own }), written)).toMatchObject({ kind: 'closed' });
        });

        it('takes none for it that is also how the valve is told', () => {
            const stop = { oid: own.oid, value: 'CLOSED' };
            expect(waterOf(bed({ valve: own, stop }), written)).toEqual({ kind: 'unreadable' });
        });
    });

    describe('in the queue of its adapter', () => {
        const queue = { oid: 'demo.0.queue', mapping: { waiting: ['wait', 'break'] } };
        const queued = (val: ioBroker.StateValue, valve = 'CLOSED', part: Partial<BedDevice> = {}): unknown =>
            waterWith(said(valve), { 'demo.0.queue': said(val, { ts: 4000, lc: 3000 }) }, { queue, ...part });

        it('waits while its valve is closed, and is off once it waits no more', () => {
            expect(queued('wait')).toEqual({ kind: 'waiting', since: 3000, at: 4000 });
            expect(queued('break')).toMatchObject({ kind: 'waiting' });
            // When it left the queue is a report of being closed as well.
            expect(queued('off')).toEqual({ kind: 'closed', since: 1000, at: 4000 });
        });

        it('runs or is in doubt by its valve alone', () => {
            expect(queued('wait', 'MANUAL')).toMatchObject({ kind: 'open' });
            expect(queued('off', 'MANUAL')).toMatchObject({ kind: 'open' });
            expect(queued('wait', 'HELD')).toEqual({ kind: 'unreadable', value: 'HELD' });
        });

        it('is not called off before it has said whether it waits', () => {
            expect(waterWith(said('CLOSED'), {}, { queue })).toEqual({ kind: 'pending' });
            const gone = { 'demo.0.queue': { state: null, exists: false } };
            expect(waterWith(said('CLOSED'), gone, { queue })).toMatchObject({ kind: 'closed' });
        });

        it('says anew that it waits where its adapter has only confirmed what it was told', () => {
            const stop = { oid: 'demo.0.run', value: '0' };
            const told = (part: Partial<ioBroker.State>): unknown =>
                waterWith(
                    said('CLOSED'),
                    { 'demo.0.queue': said('wait', { ts: 4000, lc: 3000 }), 'demo.0.run': said('0', part) },
                    { queue, stop },
                );
            expect(told({ ts: 9000, ack: false })).toMatchObject({ kind: 'waiting', at: 4000 });
            expect(told({ ts: 9000 })).toMatchObject({ kind: 'waiting', at: 9000 });
        });
    });

    it('is not told by a rest nobody has said the form of', () => {
        const rest = { 'demo.0.left': said(7) };
        expect(waterWith(said('MANUAL'), rest, { remaining: { oid: 'demo.0.left' } })).not.toHaveProperty('remaining');
    });

    describe('how long it still runs', () => {
        const left = (val: ioBroker.StateValue, form: 's' | 'min' | 'clock', valve = 'MANUAL'): unknown =>
            (
                waterWith(said(valve), { 'demo.0.left': said(val) }, { remaining: { oid: 'demo.0.left', form } }) as {
                    remaining?: number;
                }
            ).remaining;

        it.each([
            [90, 's', 90],
            ['90', 's', 90],
            [12, 'min', 720],
            ['12', 'min', 720],
            ['12:30', 'clock', 750],
            ['01:2:05', 'clock', 3725],
        ] as const)('is read from the device: %j in %s → %d s', (val, form, seconds) => {
            expect(left(val, form)).toBe(seconds);
        });

        it.each([
            ['', 'min'],
            ['-', 'clock'],
            ['null', 'min'],
            [null, 's'],
            [0, 's'],
            [-5, 's'],
            ['00:00', 'clock'],
            ['12', 'clock'],
            [true, 's'],
        ] as const)('is none with %j in %s', (val, form) => {
            expect(left(val, form)).toBeUndefined();
        });

        it('is none while the valve is closed', () => {
            expect(left(90, 's', 'CLOSED')).toBeUndefined();
        });
    });

    describe('that was told to stop', () => {
        const stop = { oid: 'demo.0.halt', value: true };
        const told = (halt: DeviceReport, valve = said('MANUAL')): unknown =>
            (waterWith(valve, { 'demo.0.halt': halt }, { stop }) as { told?: number }).told;

        it('knows since when, also from another widget', () => {
            expect(told(said(true, { ack: false, ts: 5000 }))).toBe(5000);
        });

        it.each<[string, DeviceReport]>([
            ['the command was carried out', said(true, { ts: 5000 })],
            ['it was given before the valve opened', said(true, { ack: false, ts: 900 })],
            ['something else was written there', said(false, { ack: false, ts: 5000 })],
            ['nothing was written', { state: null, exists: true }],
        ])('is not on its way where %s', (_what, halt) => {
            expect(told(halt)).toBeUndefined();
        });

        it('is off once the valve says so, whatever was told', () => {
            expect(
                waterWith(said('CLOSED'), { 'demo.0.halt': said(true, { ack: false, ts: 5000 }) }, { stop }),
            ).toEqual({
                kind: 'closed',
                since: 1000,
                at: 2000,
            });
        });
    });
});

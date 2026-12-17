/**
 * What is written to send a mower off and to its station (ADR-0147): each command its own value, how long it mows before
 * that, and nothing where the mower would take it for something else or nobody would hear of it.
 */
import { describe, expect, it } from 'vitest';

import type { HouseDevice } from './deviceList';
import type { DeviceReports, PointCommon } from './deviceReports';
import type { MowerDevice, MowerStart } from './gardenDevices';
import { dockOf, goOf } from './mowerCommands';

const STATE = { oid: 'demo.0.state', mapping: { mowing: [7], docked: [1], paused: [34], stuck: [9] } };
const mower = (part: Partial<MowerDevice> = {}): MowerDevice => ({
    id: 'dolly',
    room: 'yard',
    name: 'Dolly',
    kind: 'mower',
    state: STATE,
    ...part,
});

/** Data points that are there and can be written, unless told otherwise; `null`: without an object. */
const points = (of: Readonly<Record<string, PointCommon | null>> = {}): DeviceReports =>
    Object.fromEntries(
        Object.entries({
            'demo.0.state': { type: 'number', write: false },
            'demo.0.action': { type: 'number' },
            'demo.0.home': { type: 'boolean' },
            'demo.0.minutes': { type: 'number' },
            ...of,
        } as Record<string, PointCommon | null>).map(([oid, common]) => [
            oid,
            { state: null, exists: common !== null, ...(common ? { common } : {}) },
        ]),
    );

const GO: MowerStart = { oid: 'demo.0.action', value: 1 };
const HOME = { oid: 'demo.0.action', value: 3 };
const TIMED: MowerStart = {
    ...GO,
    duration: { oid: 'demo.0.minutes', unit: 'min', written: 'number', minutes: 90 },
};

describe('sending a mower off and to its station', () => {
    it('writes the value of each, to one data point or to two', () => {
        const one = mower({ go: GO, dock: HOME });
        expect(goOf(one, points(), [])).toEqual({ command: { command: { oid: 'demo.0.action', value: 1 } } });
        expect(dockOf(one, points(), [])).toEqual({ command: { command: { oid: 'demo.0.action', value: 3 } } });
        expect(dockOf(mower({ dock: { oid: 'demo.0.home', value: true } }), points(), [])).toEqual({
            command: { command: { oid: 'demo.0.home', value: true } },
        });
    });

    it('is there only as far as it is bound', () => {
        expect(goOf(mower({ dock: HOME }), points(), [])).toBeUndefined();
        expect(dockOf(mower({ go: GO }), points(), [])).toBeUndefined();
    });

    it('writes the value in the type of its data point', () => {
        const text = points({ 'demo.0.action': { type: 'string' } });
        expect(goOf(mower({ go: GO }), text, [])).toMatchObject({ command: { command: { value: '1' } } });
    });

    it.each<[string, Partial<MowerDevice>, DeviceReports, object]>([
        ['it has not answered', { go: GO }, {}, { lacks: 'pending' }],
        ['it is not there', { go: GO }, points({ 'demo.0.action': null }), { lacks: 'missing' }],
        ['it can not be written', { go: GO }, points({ 'demo.0.action': { write: false } }), { lacks: 'locked' }],
        ['it belongs to a door', { go: GO }, points({ 'demo.0.action': { role: 'switch.lock' } }), { lacks: 'door' }],
        [
            'the value is none of its type',
            { go: GO },
            points({ 'demo.0.action': { type: 'boolean' } }),
            { lacks: 'value' },
        ],
        ['both commands are the same', { go: GO, dock: GO }, points(), { lacks: 'value' }],
        [
            'the value is another state of the mower',
            { go: { oid: STATE.oid, value: 1 } },
            points({ 'demo.0.state': { type: 'number' } }),
            { lacks: 'value' },
        ],
        [
            'nothing would say that it mows',
            { go: GO, state: { ...STATE, mapping: { docked: [1] } } },
            points(),
            { lacks: 'unreported' },
        ],
        ['nothing says what it does', { go: GO, state: undefined }, points(), { lacks: 'unreported' }],
    ])('sends it nowhere when %s', (_what, part, reports, lacks) => {
        expect(goOf(mower(part), reports, [])).toEqual(lacks);
    });

    it('sends it to no station whose value would have it mow, or that nothing would report', () => {
        const both = points({ 'demo.0.state': { type: 'number' } });
        expect(dockOf(mower({ dock: { oid: STATE.oid, value: 7 } }), both, [])).toEqual({ lacks: 'value' });
        expect(dockOf(mower({ dock: { oid: STATE.oid, value: 1 } }), both, [])).toHaveProperty('command');
        const never = mower({ dock: HOME, state: { ...STATE, mapping: { mowing: [7] } } });
        expect(dockOf(never, points(), [])).toEqual({ lacks: 'unreported' });
        expect(dockOf(mower({ go: TIMED, dock: { oid: 'demo.0.minutes', value: 3 } }), points(), [])).toEqual({
            lacks: 'value',
        });
    });

    it('writes to no data point of a lock of the list', () => {
        const lock: HouseDevice = { id: 'door', room: 'yard', name: 'Door', kind: 'lock', oid: 'demo.0.action' };
        expect(goOf(mower({ go: GO }), points(), [lock])).toEqual({ lacks: 'door' });
        expect(dockOf(mower({ dock: HOME }), points(), [lock])).toEqual({ lacks: 'door' });
    });
});

describe('how long a mower is to mow', () => {
    it('is written before it is sent off', () => {
        expect(goOf(mower({ go: TIMED }), points(), [])).toEqual({
            command: {
                first: { oid: 'demo.0.minutes', value: 90 },
                command: { oid: 'demo.0.action', value: 1 },
                lasts: 90,
            },
        });
    });

    it.each<[string, Partial<NonNullable<MowerStart['duration']>>, PointCommon | null, object]>([
        ['its data point is gone', {}, null, { lacks: 'missing' }],
        ['its data point can not be written', {}, { write: false }, { lacks: 'locked' }],
        ['the mower takes none of that length', { max: 10, step: 60 }, {}, { lacks: 'duration' }],
        ['it is where the mower is sent off', { oid: 'demo.0.action' }, {}, { lacks: 'value' }],
    ])('sends it nowhere when %s', (_what, change, common, lacks) => {
        const go = { ...TIMED, duration: { ...TIMED.duration!, ...change } };
        expect(goOf(mower({ go }), points({ 'demo.0.minutes': common }), [])).toEqual(lacks);
    });
});

/**
 * What the mowers of the list say (ADR-0147): which of their two data points counts, and that nothing nobody knows is
 * taken for a state or called good.
 */
import { describe, expect, it } from 'vitest';

import type { DeviceReport, DeviceReports } from './deviceReports';
import type { BedDevice, GardenDevice, MowerDevice } from './gardenDevices';
import { gardenSituation, reportedGarden, type GardenSituation } from './gardenSituation';

const STATE = 'demo.0.state';
const ERROR = 'demo.0.error';
const BATTERY = 'demo.0.battery';

/** A mower like those that say with a second data point that they are stuck. */
const mower = (part: Partial<MowerDevice> = {}): MowerDevice => ({
    id: 'dolly',
    room: 'yard',
    name: 'Dolly',
    kind: 'mower',
    state: { oid: STATE, mapping: { mowing: [7, 2], returning: [30], docked: [1], ready: [0], stuck: [9] } },
    ...part,
});
const withError: Partial<MowerDevice> = { error: { oid: ERROR, mapping: { stuck: [1, 2], paused: ['PAUSED'] } } };
const said = (val: ioBroker.StateValue, more: Partial<ioBroker.State> = {}): DeviceReport => ({
    state: { val, ack: true, ts: 2000, lc: 1000, from: 'demo', q: 0, ...more },
    exists: true,
});
const NOTHING: DeviceReport = { state: null, exists: true };
const garden = (
    devices: readonly GardenDevice[],
    reports: DeviceReports,
    known = { current: true, incomplete: false },
): GardenSituation =>
    gardenSituation(
        reportedGarden(devices, new Map([['yard', { id: 'yard', name: 'Yard', places: {} }]]), reports, known),
    );
const only = (device: MowerDevice, reports: DeviceReports): GardenSituation['mowers'][number] =>
    garden([device], reports).mowers[0];

describe('what a mower does', () => {
    it.each<[ioBroker.StateValue, object]>([
        [7, { kind: 'state', state: 'mowing' }],
        ['2', { kind: 'state', state: 'mowing' }],
        [30, { kind: 'state', state: 'returning' }],
        [1, { kind: 'state', state: 'docked' }],
        [0, { kind: 'state', state: 'ready' }],
        // Nobody has said what it means.
        [105, { kind: 'unreadable', value: 105 }],
    ])('is what its Wertezuordnung says of %j', (value, activity) => {
        expect(only(mower(), { [STATE]: said(value) })).toMatchObject({ activity });
    });

    it('is not known without a value, without its object, or while nobody has assigned its values', () => {
        expect(only(mower(), { [STATE]: NOTHING }).activity).toEqual({ kind: 'unreadable' });
        expect(only(mower(), { [STATE]: { ...said(7), exists: false } }).activity).toEqual({ kind: 'unreadable' });
        expect(only(mower({ state: { oid: STATE } }), { [STATE]: said(7) }).activity).toEqual({
            kind: 'unreadable',
            value: 7,
        });
    });

    it('is awaited until its data points answer', () => {
        expect(only(mower(), {}).activity).toEqual({ kind: 'pending' });
        // It may be stuck: that is said by the other one.
        expect(only(mower(withError), { [STATE]: said(7) }).activity).toEqual({ kind: 'pending' });
    });

    it('tells one whose state is not bound from one without any data point', () => {
        expect(only(mower({ state: undefined, battery: BATTERY }), { [BATTERY]: said(80) }).activity).toEqual({
            kind: 'unreported',
        });
        expect(only(mower({ state: undefined }), {}).activity).toEqual({ kind: 'unbound' });
    });
});

describe('the second data point of a mower', () => {
    it.each<[string, ioBroker.StateValue, string]>([
        ['it says stuck', 1, 'stuck'],
        ['it says paused', 'PAUSED', 'paused'],
        // Like a break for the rain or an empty battery: an error to the device, and nobody is needed.
        ['its value is not assigned', 5, 'mowing'],
        ['there is no error', 0, 'mowing'],
    ])('goes first as far as its values are assigned: %s', (_what, value, state) => {
        const { activity, faultUnknown } = only(mower(withError), { [STATE]: said(7), [ERROR]: said(value) });
        expect(activity).toEqual({ kind: 'state', state });
        expect(faultUnknown).toBeUndefined();
    });

    it('leaves the state, but not its word for it, when nothing can be read from it', () => {
        const one = only(mower(withError), { [STATE]: said(7), [ERROR]: NOTHING });
        expect(one).toMatchObject({ activity: { kind: 'state', state: 'mowing' }, faultUnknown: true });
        expect(garden([mower(withError)], { [STATE]: said(7), [ERROR]: NOTHING }).good).toBe(false);
    });

    it('is enough to know that it is stuck', () => {
        const device = mower({ ...withError, state: undefined });
        expect(only(device, { [ERROR]: said(1) }).activity).toEqual({ kind: 'state', state: 'stuck' });
        expect(only(device, { [ERROR]: said(0) }).activity).toEqual({ kind: 'unreported' });
    });
});

describe('a data point that also takes the commands', () => {
    const sameOne = mower({ go: { oid: STATE, value: 7 } });

    it('says what the mower has confirmed, never what it was told', () => {
        const told = said(7, { ack: false });
        expect(only(sameOne, { [STATE]: { ...told, confirmed: said(1).state! } }).activity).toEqual({
            kind: 'state',
            state: 'docked',
        });
        expect(only(sameOne, { [STATE]: told }).activity).toEqual({ kind: 'unreadable' });
    });

    it('is no report of the user’s own state either, only one that takes no command is', () => {
        const own = '0_userdata.0.mower';
        const told = { [own]: said(7, { ack: false }) };
        const state = { oid: own, mapping: { mowing: [7] } };
        expect(only(mower({ state, go: { oid: own, value: 7 } }), told).activity).toEqual({ kind: 'unreadable' });
        expect(only(mower({ state }), told).activity).toEqual({ kind: 'state', state: 'mowing' });
    });
});

describe('when a mower last said something else', () => {
    it.each<[string, ioBroker.State, ioBroker.State, number]>([
        ['its state', said(7, { lc: 3000 }).state!, said(5, { lc: 1000 }).state!, 3000],
        // Both may have been read at one time: that the error went is news, too.
        ['its errors', said(7, { lc: 1000 }).state!, said(0, { lc: 2500 }).state!, 2500],
    ])('is the last change of %s', (_what, state, error, since) => {
        const reports = { [STATE]: { state, exists: true }, [ERROR]: { state: error, exists: true } };
        expect(only(mower(withError), reports).since).toBe(since);
    });

    it('is not when it was told something', () => {
        const told = { ...said(7, { ack: false, lc: 9000 }), confirmed: said(1).state! };
        expect(only(mower({ go: { oid: STATE, value: 7 } }), { [STATE]: told }).since).toBe(1000);
    });
});

describe('the battery of a mower', () => {
    it.each<[string, DeviceReport | undefined, object]>([
        ['in whole percent', said(63.8), { kind: 'number', value: 63 }],
        ['from a text', said('40'), { kind: 'number', value: 40 }],
        ['not above 100', said(255), { kind: 'unreadable' }],
        ['not from words', said('low'), { kind: 'unreadable' }],
        ['not without a value', NOTHING, { kind: 'unreadable' }],
        ['once it has answered', undefined, { kind: 'pending' }],
    ])('is known %s', (_what, report, battery) => {
        const reports = { [STATE]: said(1), ...(report && { [BATTERY]: report }) };
        expect(only(mower({ battery: BATTERY }), reports).battery).toEqual(battery);
    });

    it('is nothing to speak of without a data point', () => {
        expect(only(mower(), { [STATE]: said(1) })).not.toHaveProperty('battery');
    });
});

describe('a garden with mowers', () => {
    const bed: BedDevice = {
        id: 'herbs',
        room: 'yard',
        name: 'Herbs',
        kind: 'bed',
        moisture: { oid: 'demo.0.herbs' },
        minutes: 15,
        tooLongAfter: 60,
    };
    const wet = { 'demo.0.herbs': { ...said(40), unit: '%' } };
    const all = { state: { oid: STATE, mapping: { mowing: [7], paused: [3], off: [13], stuck: [9] } } };

    it.each<[string, readonly GardenDevice[], DeviceReports, boolean]>([
        ['one that mows', [mower(all)], { [STATE]: said(7) }, true],
        ['one that is stuck beside moist beds', [bed, mower(all)], { ...wet, [STATE]: said(9) }, false],
        ['one that is not readable beside them', [bed, mower(all)], { ...wet, [STATE]: said(77) }, false],
        ['one without a data point beside them', [bed, mower({ state: undefined })], wet, false],
        [
            'one whose battery is not readable',
            [bed, mower({ ...all, battery: BATTERY })],
            { ...wet, [STATE]: said(7), [BATTERY]: NOTHING },
            false,
        ],
        // Somebody has seen to it that it stands: no harm, but nothing to go by either.
        ['one that is off beside moist beds', [bed, mower(all)], { ...wet, [STATE]: said(13) }, true],
        ['nothing but one that is off', [mower(all)], { [STATE]: said(13) }, false],
        ['nothing but one that is paused', [mower(all)], { [STATE]: said(3) }, false],
    ])('is good or not with %s', (_what, devices, reports, good) => {
        expect(garden(devices, reports).good).toBe(good);
    });

    it('waits for their answers, and knows their rooms in the order of the list', () => {
        expect(garden([mower()], {}).loading).toBe(true);
        expect(garden([mower({ battery: BATTERY })], { [STATE]: said(1) }).loading).toBe(true);
        const { mowers, loading, total } = garden([mower(), mower({ id: 'rex', room: 'gone' })], { [STATE]: said(1) });
        expect(loading).toBe(false);
        expect(total).toBe(2);
        expect(mowers.map(({ device, room }) => [device.id, room?.name])).toEqual([
            ['dolly', 'Yard'],
            ['rex', undefined],
        ]);
    });
});

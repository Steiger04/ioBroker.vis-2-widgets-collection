/**
 * Whether a value nobody has confirmed counts, for each who can speak at a data point.
 */
import { describe, expect, it } from 'vitest';

import type { ListedDevice } from './deviceList';
import type { DeviceReport } from './deviceReports';
import { wordOf, type Speaker } from './deviceWord';

const OWN = '0_userdata.0.p';
const ADAPTER = 'demo.0.p';

const state = (val: ioBroker.StateValue, ack: boolean, more: Partial<ioBroker.State> = {}): ioBroker.State => ({
    val,
    ack,
    ts: 2000,
    lc: 1000,
    from: 'demo',
    ...more,
});
const held = (val: ioBroker.StateValue, ack: boolean, more?: Partial<DeviceReport>): DeviceReport => ({
    state: state(val, ack),
    exists: true,
    ...more,
});
const COMMAND = held('told', false);
const AFTER_WORD = held('told', false, { confirmed: state('said', true) });

const base = { id: 'd', room: 'r', name: 'D' };
const lock = (oid: string): Speaker => ({ ...base, kind: 'lock', oid });
const light = (oid: string): Speaker => ({ ...base, kind: 'light', oid });
const window = (oid: string): Speaker => ({ ...base, kind: 'window', oid });
const bed = (valve: string, start = 'demo.0.start'): Speaker =>
    ({ ...base, kind: 'bed', valve: { oid: valve }, start: { oid: start } }) as ListedDevice;
const mower = (stateOid: string, dock = 'demo.0.dock'): Speaker =>
    ({ ...base, kind: 'mower', state: { oid: stateOid }, dock: { oid: dock } }) as ListedDevice;
const soil = (oid: string): Speaker => ({ ...base, kind: 'bed', moisture: { oid } }) as ListedDevice;
const WEATHER: Speaker = { kind: 'weather' };

/** What is heard: the value, or nothing. */
const heard = (speaker: Speaker, oid: string, report: DeviceReport): unknown => {
    const word = wordOf(speaker, oid, { [oid]: report });
    return word.kind === 'reported' ? word.value : word.kind;
};

describe('a value nobody has confirmed', () => {
    it.each<[string, Speaker, string, unknown, unknown]>([
        // who speaks, and where; what is heard of a command alone, and of one after a word
        ['a lock', lock(ADAPTER), ADAPTER, 'silent', 'said'],
        ['a lock at a data point of the user', lock(OWN), OWN, 'silent', 'said'],
        ['a lamp', light(ADAPTER), ADAPTER, 'told', 'said'],
        ['a lamp at a data point of the user', light(OWN), OWN, 'told', 'told'],
        ['a window', window(ADAPTER), ADAPTER, 'told', 'told'],
        ['a valve', bed(ADAPTER), ADAPTER, 'silent', 'said'],
        ['a valve at a data point of the user', bed(OWN), OWN, 'told', 'told'],
        ['a valve that is told there as well', bed(OWN, OWN), OWN, 'silent', 'said'],
        ['the soil of a Beet', soil(ADAPTER), ADAPTER, 'told', 'told'],
        ['a mower', mower(ADAPTER), ADAPTER, 'told', 'told'],
        ['a mower that is told there as well', mower(OWN, OWN), OWN, 'silent', 'said'],
        ['the weather', WEATHER, ADAPTER, 'told', 'told'],
    ])('of %s', (_who, speaker, oid, alone, afterAWord) => {
        expect([heard(speaker, oid, COMMAND), heard(speaker, oid, AFTER_WORD)]).toEqual([alone, afterAWord]);
    });

    it('goes with a lamp that was heard by it, and with nobody else', () => {
        const unconfirmed = (speaker: Speaker, oid: string, report: DeviceReport): unknown =>
            (wordOf(speaker, oid, { [oid]: report }) as { unconfirmed?: true }).unconfirmed;

        expect(unconfirmed(light(ADAPTER), ADAPTER, COMMAND)).toBe(true);
        expect(unconfirmed(light(ADAPTER), ADAPTER, AFTER_WORD)).toBeUndefined();
        expect(unconfirmed(light(OWN), OWN, COMMAND)).toBeUndefined();
        expect(unconfirmed(window(ADAPTER), ADAPTER, COMMAND)).toBeUndefined();
    });
});

describe('the word of a device', () => {
    it('is awaited until the data point has answered', () => {
        expect(wordOf(WEATHER, ADAPTER, {})).toEqual({ kind: 'pending' });
    });

    it.each<[string, DeviceReport]>([
        ['its object is gone', held('said', true, { exists: false })],
        ['it has no state', { state: null, exists: true }],
    ])('is none where %s', (_why, report) => {
        expect(wordOf(WEATHER, ADAPTER, { [ADAPTER]: report })).toEqual({ kind: 'silent' });
    });

    it('is none while it holds the substitute value of the device, whose time is known all the same', () => {
        const said = state(0, true, { q: 0x20 });

        expect(wordOf(WEATHER, ADAPTER, { [ADAPTER]: { state: said, exists: true } })).toEqual({
            kind: 'silent',
            said,
        });
    });

    it('comes with the time and the unit', () => {
        expect(wordOf(WEATHER, ADAPTER, { [ADAPTER]: held(7, true, { unit: 'cm' }) })).toMatchObject({
            kind: 'reported',
            value: 7,
            since: 1000,
            unit: 'cm',
        });
    });
});

/**
 * The Lage of the garden (ADR-0147): what the soil of each Beet says, and that nothing is called good nobody knows.
 */
import { describe, expect, it } from 'vitest';

import type { DeviceReport, DeviceReports } from './deviceReports';
import type { BedDevice, GardenDevice } from './gardenDevices';
import { gardenSituation, reportedGarden, urgentFirst, type GardenSituation } from './gardenSituation';

const bed = (id: string, part: Partial<BedDevice> = {}): BedDevice => ({
    id,
    room: 'yard',
    name: id,
    kind: 'bed',
    moisture: { oid: `demo.0.${id}` },
    minutes: 15,
    tooLongAfter: 60,
    ...part,
});
const watered = (id: string, part: Partial<BedDevice> = {}): BedDevice =>
    bed(id, { valve: { oid: 'demo.0.v', mapping: { open: [true], closed: [false] } }, ...part });
const said = (val: ioBroker.StateValue, unit?: string): DeviceReport => ({
    state: { val, ack: true, ts: 2000, lc: 1000, from: 'demo', q: 0 },
    exists: true,
    ...(unit ? { unit } : {}),
});
const ROOMS = new Map([['yard', { id: 'yard', name: 'Yard', places: {} }]]);
const garden = (
    devices: readonly GardenDevice[],
    reports: DeviceReports,
    known: { current: boolean; incomplete: boolean } = { current: true, incomplete: false },
): GardenSituation => gardenSituation(reportedGarden(devices, ROOMS, reports, known));
const soilOf = (device: BedDevice, report: DeviceReport | undefined): unknown =>
    garden([device], report ? { [device.moisture!.oid]: report } : {}).beds[0].soil;

describe('the soil of a Beet', () => {
    it.each([
        [14, true],
        ['19.9', true],
        [20, false],
        [42, false],
    ])('is dry below 20 %% unless the user says otherwise: %j → %j', (value, dry) => {
        expect(soilOf(bed('herbs'), said(value, '%'))).toEqual({
            kind: 'number',
            value: Number(value),
            unit: '%',
            dry,
            since: 1000,
        });
    });

    it('goes by the threshold of the user', () => {
        const herbs = bed('herbs', { moisture: { oid: 'demo.0.herbs', dryBelow: 35 } });
        expect(soilOf(herbs, said(30, '%'))).toMatchObject({ dry: true });
        expect(soilOf(herbs, said(35, '%'))).toMatchObject({ dry: false });
    });

    it('does not judge a number that is no percentage by the threshold for percent', () => {
        expect(soilOf(bed('herbs'), said(512))).toEqual({ kind: 'number', value: 512, unit: '', since: 1000 });
        const set = bed('herbs', { moisture: { oid: 'demo.0.herbs', dryBelow: 600 } });
        expect(soilOf(set, said(512, 'mV'))).toMatchObject({ value: 512, unit: 'mV', dry: true });
    });

    it('is dry or not with a Wertezuordnung, without a number', () => {
        const rated = bed('herbs', { moisture: { oid: 'demo.0.herbs', mapping: { dry: [1, 2], moist: [3, 4] } } });
        expect(soilOf(rated, said(2, '%'))).toEqual({ kind: 'rated', dry: true, since: 1000 });
        expect(soilOf(rated, said('3'))).toEqual({ kind: 'rated', dry: false, since: 1000 });
        expect(soilOf(rated, said(0))).toEqual({ kind: 'unreadable', value: 0 });
    });

    it.each([100.4, 118, 150])('is wet where a sensor reports %d percent, and shown as 100', value => {
        expect(soilOf(bed('herbs'), said(value, '%'))).toMatchObject({ kind: 'number', value: 100, dry: false });
    });

    it.each([
        ['no value', { state: null, exists: true }],
        ['no object', { ...said(42, '%'), exists: false }],
        ['a text', said('wet', '%')],
        ['a switch', said(true, '%')],
        ['less than nothing', said(-1, '%')],
        ['what a byte says where nothing was measured', said(255, '%')],
        ['more than a sensor is off by', said(151, '%')],
    ])('is not readable with %s', (_what, report) => {
        expect(soilOf(bed('herbs'), report)).toEqual({ kind: 'unreadable' });
    });

    it('is awaited until its data point answers', () => {
        expect(soilOf(bed('herbs'), undefined)).toEqual({ kind: 'pending' });
    });

    it('tells a Beet without moisture from one without any data point', () => {
        const { beds } = garden(
            [
                bed('valve', { moisture: undefined, valve: { oid: 'demo.0.valve' } }),
                bed('new', { moisture: undefined }),
            ],
            {},
        );
        expect(beds.map(({ soil }) => soil)).toEqual([{ kind: 'unmeasured' }, { kind: 'unbound' }]);
    });
});

describe('the Lage of the garden', () => {
    const wet = { 'demo.0.a': said(42, '%'), 'demo.0.b': said(38, '%') };

    it('is good when every Beet that is measured has enough water', () => {
        const sound = garden([bed('a'), bed('b'), watered('c', { moisture: undefined })], {
            ...wet,
            'demo.0.v': said(false),
        });
        expect(sound).toMatchObject({ good: true, loading: false });
    });

    it('stays good while a Beet is watered as it should be', () => {
        expect(garden([bed('a'), watered('b')], { ...wet, 'demo.0.v': said(true) }).good).toBe(true);
    });

    it('waits for the valves, too', () => {
        expect(garden([watered('a')], wet)).toMatchObject({ good: false, loading: true });
    });

    it('keeps a Beet dry while it is watered, until its sensor says otherwise', () => {
        const reports = { 'demo.0.a': said(5, '%'), 'demo.0.v': said(true) };
        expect(garden([watered('a')], reports).beds[0]).toMatchObject({ soil: { dry: true }, water: { kind: 'open' } });
    });

    it('knows what a Beet can be told, and why not', () => {
        const start = { form: 'open', oid: 'demo.0.run', value: true } as const;
        const stop = { oid: 'demo.0.run', value: false };
        const point = { state: null, exists: true, common: { type: 'boolean' as const } };
        const reports = { ...wet, 'demo.0.v': said(false), 'demo.0.run': point };
        expect(garden([watered('a', { start, stop })], reports).beds[0]).toMatchObject({
            start: { lacks: 'unsafe' },
            stop: { command: { command: { oid: 'demo.0.run', value: false } } },
        });
        expect(garden([watered('a')], reports).beds[0]).not.toHaveProperty('stop');
    });

    it.each<[string, readonly GardenDevice[], DeviceReports, { current: boolean; incomplete: boolean }?]>([
        ['nothing is measured', [bed('a', { moisture: undefined, valve: { oid: 'demo.0.v' } })], {}],
        ['there is no Beet', [], {}],
        ['one is dry', [bed('a'), bed('b')], { ...wet, 'demo.0.b': said(3, '%') }],
        ['one is not readable', [bed('a'), bed('b')], { ...wet, 'demo.0.b': { state: null, exists: true } }],
        ['one has not answered', [bed('a'), bed('b')], { 'demo.0.a': said(42, '%') }],
        ['one has no data point', [bed('a'), bed('b', { moisture: undefined })], wet],
        ['a number is nothing to go by', [bed('a'), bed('b')], { ...wet, 'demo.0.b': said(512) }],
        ['a valve says nothing readable', [watered('a')], { ...wet, 'demo.0.v': said('stuck') }],
        ['there is no connection', [bed('a')], wet, { current: false, incomplete: false }],
        ['the list is known in part', [bed('a')], wet, { current: true, incomplete: true }],
    ])('is not called good when %s', (_what, devices, reports, known) => {
        expect(garden(devices, reports, known).good).toBe(false);
    });

    it('names the room of a Beet, and keeps the order of the list', () => {
        const { beds } = garden([bed('b'), bed('a', { room: 'gone' })], wet);
        expect(beds.map(({ device, room }) => [device.id, room?.name])).toEqual([
            ['b', 'Yard'],
            ['a', undefined],
        ]);
    });
});

describe('urgentFirst', () => {
    it('puts the dry ones first, then those nobody knows about, each in the order of the list', () => {
        const { beds } = garden([bed('a'), bed('b'), bed('c'), bed('d'), bed('e')], {
            'demo.0.a': said(50, '%'),
            'demo.0.b': { state: null, exists: true },
            'demo.0.c': said(9, '%'),
            'demo.0.d': said(60, '%'),
            'demo.0.e': said(4, '%'),
        });
        expect(urgentFirst(beds).map(({ device }) => device.id)).toEqual(['c', 'e', 'b', 'a', 'd']);
    });
});

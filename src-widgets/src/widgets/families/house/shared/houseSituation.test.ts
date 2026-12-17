/**
 * The Lage des Hauses (ADR-0147): what the devices of the list really report, in one place — and never
 * „everything closed“ while a device has not said so.
 */
import { describe, expect, it } from 'vitest';

import type { DeviceList, HouseDevice } from './deviceList';
import type { DeviceReport, DeviceReports } from './deviceReports';
import type { BedDevice, GardenDevice } from './gardenDevices';
import { NOTHING_TOLD, type GardenOrders } from './gardenActions';
import type { BeyondReports } from './gardenSituation';
import { deviceStateOf, houseSituation } from './houseSituation';
import { lateWaterAt } from './valves';

const SINCE = 1_800_000_000_000;

/** What a data point with an object reports. */
const report = (val: ioBroker.StateValue, unit?: string): DeviceReport => ({
    state: { val, ack: true, ts: SINCE + 5000, lc: SINCE, from: 'system.adapter.demo.0' },
    exists: true,
    ...(unit ? { unit } : {}),
});

const WINDOW: HouseDevice = {
    id: 'w1',
    room: 'r1',
    name: 'Bullauge',
    kind: 'window',
    oid: 'demo.0.porthole',
    mapping: { closed: [0], tilted: [1], open: [2] },
};
const LAMP: HouseDevice = {
    id: 'l1',
    room: 'r1',
    name: 'Laterne',
    kind: 'light',
    oid: 'demo.0.lantern',
    mapping: { on: [true], off: [false] },
};
const SMOKE: HouseDevice = {
    id: 's1',
    room: 'r1',
    name: 'Melder',
    kind: 'smoke',
    oid: 'demo.0.smoke',
    mapping: { clear: [false], smoke: [true] },
};
const LOCK: HouseDevice = {
    id: 'k1',
    room: 'r2',
    name: 'Luke',
    kind: 'lock',
    oid: 'demo.0.hatch',
    mapping: { locked: ['LOCKED'], unlocked: ['UNLOCKED'] },
};
const TEMPERATURE: HouseDevice = {
    id: 't1',
    room: 'r2',
    name: 'Fühler',
    kind: 'temperature',
    oid: 'demo.0.temperature',
};
const ALL = [WINDOW, LAMP, SMOKE, LOCK, TEMPERATURE];

/** Every device reports, and nothing is open. */
const QUIET: DeviceReports = {
    'demo.0.porthole': report(0),
    'demo.0.lantern': report(false),
    'demo.0.smoke': report(false),
    'demo.0.hatch': report('LOCKED'),
    'demo.0.temperature': report(19.5, '°C'),
};

const houseOf = (devices: DeviceList['devices']): DeviceList => ({
    version: 1,
    building: 'house',
    emergencyNumber: '112',
    unlockAllowed: false,
    rooms: [
        { id: 'r1', name: 'Kombüse', places: {} },
        { id: 'r2', name: 'Werkstatt', places: {} },
    ],
    devices,
    weather: { snowHours: 12 },
});
const situationOf = (
    devices: DeviceList['devices'],
    reports: DeviceReports,
    doubt: { newer?: boolean; dropped?: number } = {},
    current = true,
    beyond?: BeyondReports,
): ReturnType<typeof houseSituation> =>
    houseSituation(
        { kind: 'list', list: houseOf(devices), newer: false, dropped: 0, ...doubt },
        { reports, current, allCurrent: current },
        beyond,
    );

describe('deviceStateOf', () => {
    const dimmer: HouseDevice = { ...LAMP, mapping: { dimmer: true } };

    it.each([
        [WINDOW, 1, 'tilted'],
        [WINDOW, 2, 'open'],
        [LAMP, true, 'on'],
        [SMOKE, true, 'smoke'],
        [LOCK, 'UNLOCKED', 'unlocked'],
        [dimmer, 1, 'on'],
        [dimmer, 0.5, 'on'],
        [dimmer, '40', 'on'],
        [dimmer, 0, 'off'],
        [TEMPERATURE, 19.5, 19.5],
        [TEMPERATURE, '19.5', 19.5],
        [TEMPERATURE, 0, 0],
    ] as const)('reads $kind reporting %j as %j', (device, value, state) => {
        expect(deviceStateOf(device, value)).toBe(state);
    });

    it.each([
        [dimmer, true],
        [dimmer, ''],
        [dimmer, -1],
        [{ ...LAMP, mapping: undefined }, true],
        [WINDOW, 3],
        [TEMPERATURE, 'warm'],
        [TEMPERATURE, ''],
        [TEMPERATURE, true],
    ] as const)('never guesses: %j reporting %j has no state', (device, value) => {
        expect(deviceStateOf(device as HouseDevice, value)).toBeUndefined();
    });
});

describe('houseSituation', () => {
    it('is calm when every device has reported and nothing is open', () => {
        const situation = situationOf(ALL, QUIET);

        expect(situation.calm).toBe(true);
        expect(situation.open).toEqual([]);
        expect(situation.unreadable).toEqual([]);
        expect(situation.counts).toEqual({
            window: { total: 1, open: 0, unreadable: 0, unknown: 0, unconfirmed: 0 },
            lock: { total: 1, open: 0, unreadable: 0, unknown: 0, unconfirmed: 0 },
            light: { total: 1, open: 0, unreadable: 0, unknown: 0, unconfirmed: 0 },
        });
    });

    it('gives each device its room, its state and since when', () => {
        const { devices } = situationOf(ALL, QUIET);

        expect(devices[0]).toMatchObject({
            device: WINDOW,
            room: { id: 'r1', name: 'Kombüse', places: {} },
            state: 'closed',
            since: SINCE,
        });
        expect(devices[4]).toMatchObject({ state: 19.5, unit: '°C', room: { name: 'Werkstatt' } });
    });

    // The guard rail „no false reassurance“, per Geräteart.
    describe.each(ALL.map(device => ({ kind: device.kind, device })))('a $kind that is not readable', ({ device }) => {
        it.each<[string, DeviceReport]>([
            ['without a value', { state: null, exists: true }],
            ['whose value is empty', report(null)],
            [
                'with the substitute value of a device that never reported',
                { ...report(0), state: { ...report(0).state!, q: 0x20 } },
            ],
            ['with an unknown value', report('???')],
            ['without its object', { ...QUIET[device.oid]!, exists: false }],
        ])('%s is named and keeps the house from being calm', (_case, silent) => {
            const situation = situationOf(ALL, { ...QUIET, [device.oid]: silent });

            expect(situation.calm).toBe(false);
            expect(situation.open).toEqual([]);
            expect(situation.unreadable.map(entry => entry.device)).toEqual([device]);
        });

        it('without a data point is named and keeps the house from being calm', () => {
            const situation = situationOf([...ALL, { ...device, id: 'x', oid: '' }], QUIET);

            expect(situation.calm).toBe(false);
            expect(situation.loading).toBe(false);
            expect(situation.unreadable.map(entry => entry.device.id)).toEqual(['x']);
        });
    });

    it('claims nothing while a device has not answered yet', () => {
        const { 'demo.0.hatch': _hatch, ...rest } = QUIET;
        const situation = situationOf(ALL, rest);

        expect(situation.loading).toBe(true);
        expect(situation.calm).toBe(false);
        expect(situation.unreadable).toEqual([]);
        expect(situation.counts.lock).toEqual({ total: 1, open: 0, unreadable: 0, unknown: 1, unconfirmed: 0 });
        expect(situation.counts.window.unknown).toBe(0);
    });

    it('counts and names what is open: windows, then locks, then lamps', () => {
        const second: HouseDevice = { ...WINDOW, id: 'w2', oid: 'demo.0.skylight' };
        const situation = situationOf([LAMP, LOCK, WINDOW, second, SMOKE], {
            ...QUIET,
            'demo.0.porthole': report(1),
            'demo.0.skylight': report(2),
            'demo.0.lantern': report(true),
            'demo.0.hatch': report('UNLOCKED'),
        });

        expect(situation.open.map(({ device }) => device.id)).toEqual(['w1', 'w2', 'k1', 'l1']);
        expect(situation.counts.window).toEqual({ total: 2, open: 2, unreadable: 0, unknown: 0, unconfirmed: 0 });
        expect(situation.calm).toBe(false);
    });

    it('does not count a lamp that stays on as open, but still wants to hear from it', () => {
        const tank: HouseDevice = { ...LAMP, id: 'l2', oid: 'demo.0.tank', staysOn: true };

        const lit = situationOf([...ALL, tank], { ...QUIET, 'demo.0.tank': report(true) });
        expect(lit.counts.light).toEqual({ total: 2, open: 0, unreadable: 0, unknown: 0, unconfirmed: 0 });
        expect(lit.calm).toBe(true);

        const silent = situationOf([...ALL, tank], { ...QUIET, 'demo.0.tank': { state: null, exists: true } });
        expect(silent.calm).toBe(false);
    });

    it('names the smoke and is not calm with it', () => {
        const situation = situationOf(ALL, { ...QUIET, 'demo.0.smoke': report(true) });

        expect(situation.smoke.map(({ room }) => room?.name)).toEqual(['Kombüse']);
        expect(situation.open).toEqual([]);
        expect(situation.calm).toBe(false);
    });

    it('names the smoke before every device has answered', () => {
        expect(situationOf(ALL, { 'demo.0.smoke': report(true) }).smoke).toHaveLength(1);
    });

    it.each([{ newer: true }, { dropped: 1 }])('is not calm on a list it knows only in part: %j', doubt => {
        expect(situationOf(ALL, QUIET, doubt).calm).toBe(false);
    });

    it('is not calm on answers from before the connection was lost', () => {
        expect(situationOf(ALL, QUIET, {}, false).calm).toBe(false);
    });

    it('is not calm where nothing can be open: no window, no lock, no lamp', () => {
        expect(situationOf([SMOKE, TEMPERATURE], QUIET).calm).toBe(false);
    });

    it('counts a device whose room the list does not have', () => {
        const stray: HouseDevice = { ...WINDOW, room: 'gone' };
        const situation = situationOf([stray], { 'demo.0.porthole': report(2) });

        expect(situation.open).toMatchObject([{ device: stray, room: undefined, state: 'open', since: SINCE }]);
    });
});

describe('a command nobody has carried out yet', () => {
    const ordered = (val: ioBroker.StateValue, confirmed?: ioBroker.StateValue): DeviceReport => ({
        state: { val, ack: false, ts: SINCE + 9000, lc: SINCE + 9000, from: 'system.adapter.web.0' },
        exists: true,
        ...(confirmed === undefined ? {} : { confirmed: report(confirmed).state! }),
    });
    const stateOf = (device: HouseDevice, asked: DeviceReport): { state: unknown; since: unknown } => {
        const [{ state, since }] = situationOf([device], { [device.oid]: asked }).devices;
        return { state, since };
    };

    it('leaves the lock as it has reported itself last', () => {
        expect(stateOf(LOCK, ordered('LOCKED', 'UNLOCKED'))).toEqual({ state: 'unlocked', since: SINCE });
        expect(stateOf(LOCK, ordered('UNLOCKED', 'LOCKED'))).toEqual({ state: 'locked', since: SINCE });
    });

    it('says nothing of a lock that has reported nothing itself', () => {
        expect(stateOf(LOCK, ordered('LOCKED')).state).toBeUndefined();
        expect(situationOf([LOCK], { [LOCK.oid]: ordered('LOCKED') }).calm).toBe(false);
    });

    it('leaves a lamp as it has reported itself last', () => {
        expect(stateOf(LAMP, ordered(false, true))).toEqual({ state: 'on', since: SINCE });
    });

    it('of a lamp that has confirmed nothing is shown, but the house is not calm on it', () => {
        const situation = situationOf(ALL, { ...QUIET, [LAMP.oid]: ordered(false) });

        expect(situation.devices[1].state).toBe('off');
        expect(situation.unconfirmed.map(({ device }) => device)).toEqual([LAMP]);
        expect(situation.counts.light).toEqual({ total: 1, open: 0, unreadable: 0, unknown: 0, unconfirmed: 1 });
        expect(situation.calm).toBe(false);
        // One that is on is open, whoever says so.
        expect(situationOf(ALL, { ...QUIET, [LAMP.oid]: ordered(true) }).unconfirmed).toEqual([]);
    });

    it.each(['0_userdata.0.lamp', 'javascript.0.lamp'])('is the word of a data point of the user: %s', oid => {
        const situation = situationOf([{ ...LAMP, oid }], { [oid]: ordered(false) });

        expect(situation.unconfirmed).toEqual([]);
        expect(situation.calm).toBe(true);
    });

    it('counts for a lamp that never confirms anything', () => {
        expect(stateOf(LAMP, ordered(false)).state).toBe('off');
        const own: HouseDevice = { ...LAMP, oid: '0_userdata.0.lamp' };
        expect(stateOf(own, ordered(false, true)).state).toBe('off');
    });
});

describe('the water of the garden', () => {
    const MINUTE = 60_000;
    const BED: BedDevice = {
        id: 'b1',
        room: 'r2',
        name: 'Kräuter',
        kind: 'bed',
        moisture: { oid: 'demo.0.soil' },
        valve: { oid: 'demo.0.valve', mapping: { open: [true], closed: [false] } },
        stop: { oid: 'demo.0.halt', value: true },
        minutes: 15,
        tooLongAfter: 30,
    };
    const MOWER: GardenDevice = { id: 'm1', room: 'r2', name: 'Mo', kind: 'mower', state: { oid: 'demo.0.mower' } };
    const BARREL: GardenDevice = { id: 't1', room: 'r2', name: 'To', kind: 'barrel', level: { oid: 'demo.0.level' } };
    const watered = (
        valve: DeviceReport | undefined,
        more: DeviceReports = {},
        beyond?: BeyondReports,
    ): ReturnType<typeof houseSituation> =>
        situationOf(
            [...ALL, BED],
            { ...QUIET, 'demo.0.soil': report(42, '%'), 'demo.0.valve': valve, ...more },
            {},
            true,
            beyond,
        );
    const at = (
        valve: DeviceReport,
        now: number,
        told: GardenOrders = NOTHING_TOLD,
    ): ReturnType<typeof houseSituation> =>
        watered(valve, {}, { told, late: lateWaterAt(watered(valve).garden.beds, now), rains: false });

    it('leaves the house calm while it is off, and while it runs as it should', () => {
        expect(watered(report(false)).calm).toBe(true);
        const running = at(report(true), SINCE + 30 * MINUTE - 1);
        expect(running.calm).toBe(true);
        expect(running.garden.valves).toMatchObject({ open: [], unreadable: [] });
    });

    it('keeps the house from being calm from the time on that the bed sets, whoever opened the valve', () => {
        const late = at(report(true), SINCE + 30 * MINUTE);
        expect(late.calm).toBe(false);
        expect(late.garden.valves.open).toMatchObject([{ bed: { device: BED }, why: 'tooLong' }]);
        // It is told to close: until it says that it did, the water runs too long.
        const closing = at(report(true), SINCE + 30 * MINUTE, {
            asked: new Map([['b1', 'stop']]),
            silent: new Map(),
        });
        expect(closing.garden.valves.open).toMatchObject([{ why: 'tooLong', bed: { status: { kind: 'closing' } } }]);
    });

    it('judges no water of which nobody knows since when it runs', () => {
        const { lc: _lc, ...state } = report(true).state!;
        const unknown = at({ exists: true, state: state as ioBroker.State }, SINCE + 1000 * MINUTE);
        expect(unknown.garden.valves.open).toEqual([]);
    });

    it('keeps the house from being calm while a valve does not answer', () => {
        const silent = at(report(false), SINCE, { asked: new Map(), silent: new Map([['b1', 'stop']]) });
        expect(silent.calm).toBe(false);
        expect(silent.garden.valves.open).toMatchObject([{ why: 'unclear', bed: { status: { kind: 'unclear' } } }]);
    });

    it.each<[string, DeviceReport]>([
        ['nothing', { state: null, exists: true }],
        ['a value nobody has assigned', report('???')],
        ['nothing any more, its object is gone', { ...report(false), exists: false }],
    ])('names a valve that reports %s and is not calm with it', (_what, valve) => {
        const situation = watered(valve);
        expect(situation.calm).toBe(false);
        expect(situation.loading).toBe(false);
        expect(situation.garden.valves.unreadable).toMatchObject([{ device: BED }]);
        expect(situation.unreadable).toEqual([]);
    });

    it('claims nothing while a valve has not answered yet', () => {
        const situation = watered(undefined);
        expect(situation.calm).toBe(false);
        expect(situation.loading).toBe(true);
        expect(situation.garden.valves.unreadable).toEqual([]);
    });

    it('is all the garden has to do with the calm of the house', () => {
        const dry = watered(report(false), { 'demo.0.soil': report(2, '%') });
        expect(dry.calm).toBe(true);
        expect(watered(report(false), { 'demo.0.soil': { state: null, exists: false } }).calm).toBe(true);
        expect(watered(report(false), { 'demo.0.soil': undefined }).calm).toBe(true);
        const still = situationOf([...ALL, MOWER, BARREL], { ...QUIET, 'demo.0.mower': report('STUCK') });
        expect(still.calm).toBe(true);
        expect(still.loading).toBe(false);
    });
});

it('is worked out once for the same list and the same answers', () => {
    const reading = { kind: 'list', list: houseOf(ALL), newer: false, dropped: 0 } as const;
    const reports = { ...QUIET };

    const answers = { reports, current: true, allCurrent: true };
    expect(houseSituation(reading, answers)).toBe(houseSituation(reading, { ...answers }));
    expect(houseSituation(reading, { ...answers, allCurrent: false }).garden.current).toBe(false);
    expect(houseSituation(reading, { ...answers, current: false }).current).toBe(false);
    expect(houseSituation(reading, { ...answers, reports: { ...QUIET } })).not.toBe(houseSituation(reading, answers));
});

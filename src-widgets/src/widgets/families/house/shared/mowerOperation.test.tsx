/**
 * Sending a mower off and to its station (ADR-0147), over an ioBroker whose mowers answer, keep silent or refuse: only
 * what is bound, never one that is stuck, and it is where it says it is, not where it was sent.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, DEMO_SINCE, mountInHouse, settled, type HouseScene, type HouseServer } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import type { GardenDeed } from './gardenActions';
import type { MowerDevice } from './gardenDevices';
import { useHouseOperation, type HouseOperation } from './HouseOperation';
import { mowerState, type MowerSituation } from './mowerSituation';
import { useHouse } from './House';

beforeEach(() => {
    speak('en');
    vi.useFakeTimers();
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const MINUTE = 60_000;
/** The values of the invented mower. */
const VALUES = { mowing: 7, returning: 30, docked: 1, ready: 0, paused: 34, stuck: 9, off: 13 } as const;
type State = keyof typeof VALUES;
const GO = { oid: 'demo.0.dolly.action', value: 1 };
const DOCK = { oid: 'demo.0.dolly.action', value: 3 };
const mower = (part: Partial<MowerDevice> = {}): MowerDevice => ({
    id: 'dolly',
    room: 'yard',
    name: 'Dolly',
    kind: 'mower',
    state: {
        oid: 'demo.0.dolly.state',
        mapping: Object.fromEntries(Object.entries(VALUES).map(([state, value]) => [state, [value]])),
    },
    go: GO,
    dock: DOCK,
    ...part,
});
const TIMED: Partial<MowerDevice> = {
    go: { ...GO, duration: { oid: 'demo.0.dolly.minutes', unit: 'min', written: 'number', minutes: 90 } },
};
const WITH_ERROR: Partial<MowerDevice> = { error: { oid: 'demo.0.dolly.error', mapping: { stuck: [1] } } };

const pass = async (ms: number): Promise<void> => {
    await act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
};
const said = (): string | null | undefined => document.querySelector('[aria-live="polite"]')?.textContent;

interface Operated {
    server: HouseServer;
    now: () => HouseOperation;
    /** What can be had of the mower. */
    offers: () => GardenDeed[];
    tap: (does: GardenDeed) => Promise<void>;
    reports: (state: State) => Promise<void>;
    state: () => string | undefined;
    written: () => string[];
    asked: () => Record<string, string>;
    silent: () => string[];
}

async function operate(
    state: State | number | null,
    device: MowerDevice = mower(),
    scene: HouseScene = {},
): Promise<Operated> {
    let operation: HouseOperation | undefined;
    let mowers: readonly MowerSituation[] = [];
    const Content = (): null => {
        operation = useHouseOperation();
        const house = useHouse();
        mowers = house.kind === 'list' ? house.situation.garden.mowers : [];
        return null;
    };
    const { server } = await mountInHouse(<Content />, {
        list: { ...DEMO_HOUSE, devices: [...DEMO_HOUSE.devices, device] },
        ...scene,
        values: { 'demo.0.dolly.state': typeof state === 'string' ? VALUES[state] : state, ...scene.values },
        before: one => {
            one.holdObject('demo.0.dolly.action', { type: 'number' });
            one.holdObject('demo.0.dolly.minutes', { type: 'number' });
            scene.before?.(one);
        },
    });
    const now = (): HouseOperation => operation as HouseOperation;
    return {
        server,
        now,
        offers: () => (['go', 'dock'] as const).filter(does => now().garden(does, ['dolly'])),
        tap: async does => {
            await act(async () => {
                now().garden(does, ['dolly'])?.run();
                await Promise.resolve();
            });
            await settled();
        },
        reports: next => server.report('demo.0.dolly.state', VALUES[next]),
        state: () => mowerState(mowers[0]),
        written: () => server.writes.map(({ id, value }) => `${id.slice(13)} ${String(value)}`),
        asked: () =>
            Object.fromEntries(
                mowers.flatMap(({ device: { id }, order }) => (order && order !== 'silent' ? [[id, order]] : [])),
            ),
        silent: () => mowers.filter(({ order }) => order === 'silent').map(({ device: { id } }) => id),
    };
}

describe('what can be had of a mower', () => {
    it.each<[State | number | null, GardenDeed[]]>([
        ['docked', ['go']],
        ['returning', ['go']],
        ['ready', ['go', 'dock']],
        ['paused', ['go', 'dock']],
        ['mowing', ['dock']],
        // Somebody has to go there.
        ['stuck', []],
        ['off', []],
        // Nobody knows what it does: not where it would go from either.
        [105, []],
        [null, []],
    ])('goes by what it does: %s', async (state, deeds) => {
        expect((await operate(state)).offers()).toEqual(deeds);
    });

    it('is only what is bound', async () => {
        expect((await operate('docked', mower({ go: undefined }))).offers()).toEqual([]);
        expect((await operate('mowing', mower({ dock: undefined }))).offers()).toEqual([]);
        expect((await operate('paused', mower({ go: undefined }))).offers()).toEqual(['dock']);
    });

    it('is nothing once its second data point says that it is stuck', async () => {
        const { server, offers } = await operate('docked', mower(WITH_ERROR), { values: { 'demo.0.dolly.error': 0 } });
        expect(offers()).toEqual(['go']);
        await server.report('demo.0.dolly.error', 1);
        expect(offers()).toEqual([]);
    });

    it('is the way home alone while nobody can read whether it is stuck', async () => {
        const { offers, reports } = await operate('paused', mower(WITH_ERROR), {
            values: { 'demo.0.dolly.error': null },
        });
        expect(offers()).toEqual(['dock']);
        await reports('docked');
        expect(offers()).toEqual([]);
    });
});

describe('sending a mower off and back', () => {
    it('writes one value each to the same data point, and it is only where it says', async () => {
        const { tap, reports, state, written, asked } = await operate('docked');
        await tap('go');
        expect(written()).toEqual(['action 1']);
        expect(state()).toBe('docked');
        expect(asked()).toEqual({ dolly: 'go' });
        expect(said()).toBe('');

        await reports('mowing');
        expect(state()).toBe('mowing');
        expect(asked()).toEqual({});
        expect(said()).toBe('Mowing: Dolly');

        await pass(MINUTE);
        await tap('dock');
        expect(written()).toEqual(['action 1', 'action 3']);
        expect(state()).toBe('mowing');
        await reports('returning');
        expect(asked()).toEqual({});
        expect(said()).toBe('Back to the station: Dolly');
    });

    it('writes how long it is to mow before', async () => {
        const { tap, written } = await operate('docked', mower(TIMED));
        await tap('go');
        await pass(1000);
        expect(written()).toEqual(['minutes 90', 'action 1']);
    });

    it('does not send it off when ioBroker does not take how long', async () => {
        const { server, tap, written, asked } = await operate('docked', mower(TIMED));
        server.refuseWritesOf('demo.0.dolly.minutes');
        await tap('go');
        await pass(1000);
        expect(written()).not.toContain('action 1');
        expect(asked()).toEqual({});
        expect(said()).toBe('Did not set off: Dolly');
    });

    it('counts a double tap once, and turns none around with it', async () => {
        const { tap, reports, written } = await operate('docked');
        await tap('go');
        await tap('go');
        await reports('mowing');
        await tap('dock');
        expect(written()).toEqual(['action 1']);
    });

    it('can not be had without a connection', async () => {
        const { server, now, tap, written } = await operate('docked');
        await server.disconnect();
        expect(now().garden('go', ['dolly'])?.held).toBe('connection');
        await tap('go');
        expect(written()).toEqual([]);
    });
});

describe('a mower that does not react', () => {
    it('is named, also when it only says again where it is, until it says something else', async () => {
        const { server, tap, reports, state, silent, asked } = await operate('docked');
        await tap('go');
        await pass(MINUTE);
        // Asked once a minute it says the same again: that is no answer.
        await server.report('demo.0.dolly.state', VALUES.docked, { lc: DEMO_SINCE });
        await pass(MINUTE);
        expect(asked()).toEqual({});
        expect(silent()).toEqual(['dolly']);
        expect(state()).toBe('docked');
        expect(said()).toBe('No response: Dolly');

        await reports('mowing');
        expect(silent()).toEqual([]);
    });

    it('can be told again', async () => {
        const { tap, written, silent } = await operate('docked');
        await tap('go');
        await pass(2 * MINUTE);
        await tap('go');
        expect(written()).toEqual(['action 1', 'action 1']);
        expect(silent()).toEqual([]);
    });

    it('did not set off when it says that something else has come of it', async () => {
        const { tap, reports, silent } = await operate('docked');
        await tap('go');
        await reports('stuck');
        await pass(2 * MINUTE);
        expect(silent()).toEqual([]);
        expect(said()).toBe('Did not set off: Dolly');
    });
});

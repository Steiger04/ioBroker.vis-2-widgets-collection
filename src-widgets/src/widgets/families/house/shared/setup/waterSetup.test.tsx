/**
 * The water of a Beet in „Haus einrichten“, from the open window to the stored device list: its valve, what waters it
 * and what stops it. Guard rail: nothing is a safe end but what the user has confirmed of this very start, and the
 * window says why the widgets do not water.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The data point browser while it is open. */
const { browser } = vi.hoisted(() => ({
    browser: { onOk: undefined as ((selected: string) => void) | undefined },
}));
vi.mock('@iobroker/gui-components', async importOriginal => ({
    ...(await importOriginal<object>()),
    SelectID: ({ onOk }: { onOk: (selected: string) => void }) => {
        browser.onOk = onOk;
        return null;
    },
}));

import { DEMO_HOUSE, DEMO_SINCE, settled, type HouseServer, type MountedHouseWidget } from '@/testing/houseScene';
import { choose, dialog, open, press, pressable, storedIn, turn, type } from '@/testing/houseSetupScene';
import { speak } from '@/testing/hostLanguage';
import type { BedDevice } from '../gardenDevices';

beforeEach(() => speak('en'));
afterEach(() => {
    vi.restoreAllMocks();
    browser.onOk = undefined;
});

const VALVE = 'demo.0.valve';
const RUN = 'demo.0.run';
const SWITCH = 'demo.0.switch';
const TIME = 'demo.0.time';
const HALT = 'demo.0.halt';
const LEFT = 'demo.0.left';
const LEVEL = 'demo.0.level';

/** The invented watering of the window. */
const OBJECTS: Readonly<Record<string, Record<string, unknown>>> = {
    [VALVE]: { name: 'Valve', type: 'number', states: { 0: 'Shut', 1: 'Flowing' } },
    [RUN]: { name: 'Run', type: 'number', unit: 's', max: 3600, write: true },
    [SWITCH]: { name: 'Switch', type: 'boolean', write: true },
    [TIME]: { name: 'Time', type: 'number', unit: 'min', max: 60, step: 5, write: true },
    [HALT]: { name: 'Halt', type: 'boolean', write: true },
    [LEFT]: { name: 'Left', type: 'number', unit: 'min' },
};
const REPORTING = { oid: VALVE, mapping: { open: [1], closed: [0] } } as const;
const BY_DURATION = {
    form: 'duration',
    oid: RUN,
    duration: { unit: 's', written: 'number', max: 3600 },
} as const;

/** Opens the window over a Beet whose details are open. */
async function openBed(
    part: Partial<BedDevice> = {},
    {
        values = {},
        objects = {},
        beside = [],
        before,
    }: {
        values?: Readonly<Record<string, ioBroker.StateValue>>;
        objects?: Readonly<Record<string, Record<string, unknown>>>;
        /** The Beete beside it. */
        beside?: readonly BedDevice[];
        before?: (server: HouseServer) => void;
    } = {},
): Promise<MountedHouseWidget> {
    const mounted = await open({
        list: {
            ...DEMO_HOUSE,
            devices: [
                ...DEMO_HOUSE.devices,
                { id: 'herbs', room: 'galley', name: 'Herbs', kind: 'bed', minutes: 15, tooLongAfter: 60, ...part },
                ...beside,
            ],
        },
        before: server => {
            Object.entries({ ...OBJECTS, ...objects }).forEach(([id, common]) => server.holdObject(id, common));
            before?.(server);
        },
        values: { [VALVE]: 0, ...values },
    });
    await press('Galley');
    await press('Herbs');
    return mounted;
}
/** Picks a data point for a field. */
async function bind(label: string, id: string): Promise<void> {
    await press(`Choose data point: ${label}`);
    act(() => browser.onOk?.(id));
    await settled();
}
const herbs = (): string => dialog()!.querySelector('[data-house-device="herbs"]')!.textContent ?? '';
const group = (label: string): HTMLElement => dialog()!.querySelector(`[role="group"][aria-label="${label}"]`)!;
const bedOf = (server: HouseServer): BedDevice =>
    storedIn(server).devices.find(device => device.kind === 'bed') as BedDevice;

const START = 'Data point that waters';
const DURATION = 'Data point of the watering time';
const STOP = 'Data point that stops the water';
const SAFE = 'The valve closes by itself, checked';
const UNSAFE = 'as long as nobody has confirmed that the valve closes by itself';

describe('the valve of a Beet', () => {
    it('says like the widgets that it does not answer to a stop of long ago', async () => {
        await openBed(
            { valve: REPORTING, stop: { oid: HALT, value: true } },
            {
                values: { [VALVE]: 1 },
                before: server => server.hold(HALT, true, { ack: false, ts: DEMO_SINCE + 1, lc: DEMO_SINCE + 1 }),
            },
        );
        expect(group('Valve').textContent).toContain('Reports right now: valve does not answer');
    });

    it('says like the widgets that its water runs too long', async () => {
        // It has run since long ago, and the Beet allows an hour.
        await openBed({ valve: REPORTING, tooLongAfter: 60 }, { values: { [VALVE]: 1 } });
        expect(group('Valve').textContent).toMatch(/Reports right now: water running.*, too long/);
    });

    it('is bound, asked what its values mean, and says what it reports as the widgets will', async () => {
        const { server } = await openBed({}, { values: { [VALVE]: 1 } });
        await bind('Valve', VALVE);
        expect(pressable('Herbs')!.textContent).toContain('Values not assigned');
        expect(group('Valve').textContent).toContain('Reports right now: 1. This value is not assigned.');
        await press('Apply');
        expect(bedOf(server).valve).toEqual({ oid: VALVE });
    });

    it('says in its row what is still missing, one after the other', async () => {
        const row = (): string => pressable('Herbs')!.textContent ?? '';
        await openBed({
            valve: REPORTING,
            queue: { oid: LEVEL },
            start: BY_DURATION,
        });
        expect(row()).toContain('Values not assigned');

        await press('Remove data point: Data point of the queue');
        expect(row()).toContain('Waters only once you confirm');

        // A number: nobody knows which one stops the water.
        await bind(STOP, RUN);
        expect(row()).toContain('Details missing');

        await press('Remove data point: Data point that stops the water');
        expect(row()).toContain('Waters only once you confirm');

        await turn(SAFE);
        expect(row()).toContain('2 data points');
    });

    it('says how long the water still runs with it', async () => {
        await openBed(
            { valve: REPORTING, remaining: { oid: LEFT, form: 'min' } },
            { values: { [VALVE]: 1, [LEFT]: 7 } },
        );
        expect(group('Valve').textContent).toContain('Reports right now: water running, 7 min left');
    });

    it('says since when it runs by the clock, also while the window stays open', async () => {
        const opened = new Date(2026, 5, 10, 23, 50).getTime();
        vi.useFakeTimers({ now: new Date(2026, 5, 10, 23, 59) });
        try {
            await openBed(
                { valve: REPORTING },
                { before: server => server.hold(VALVE, 1, { lc: opened }), values: { [VALVE]: 1 } },
            );
            expect(group('Valve').textContent).toContain('water running since 11:50 PM');
            await act(async () => void (await vi.advanceTimersByTimeAsync(2 * 60_000)));
            // It is the next day by now.
            expect(group('Valve').textContent).toMatch(/water running since .*10.*11:50 PM/);
        } finally {
            vi.useRealTimers();
        }
    });
});

describe('the queue of an adapter that waters one after the other', () => {
    const QUEUE = 'demo.0.queue';
    const LABEL = 'Data point of the queue';
    const queue = { oid: QUEUE, mapping: { waiting: ['wait', 'break'] } } as const;
    const objects = { [QUEUE]: { name: 'Queue', type: 'string' } };

    it('stands in the window only where the search has bound it', async () => {
        await openBed({ valve: REPORTING });
        expect(group(LABEL)).toBeNull();
    });

    it('is what the valve reports while the Beet waits, and can be taken out', async () => {
        const { server } = await openBed({ valve: REPORTING, queue }, { objects, values: { [QUEUE]: 'wait' } });
        expect(group('Valve').textContent).toContain('Reports right now: waiting for water');
        await press(`Remove data point: ${LABEL}`);
        expect(group(LABEL)).toBeNull();
        expect(group('Valve').textContent).toContain('Reports right now: water off');
        await press('Apply');
        expect(bedOf(server)).not.toHaveProperty('queue');
    });

    it('goes with its valve', async () => {
        const { server } = await openBed({ valve: REPORTING, queue }, { objects });
        await bind('Valve', SWITCH);
        await press('Apply');
        expect(bedOf(server)).not.toHaveProperty('queue');
    });
});

describe('from when on water runs too long', () => {
    const TOO_LONG = 'Runs too long after (minutes)';

    it('is asked where there is a valve, and stored with the Beet', async () => {
        const { server } = await openBed();
        expect(herbs()).not.toContain(TOO_LONG);
        await bind('Valve', VALVE);
        type(TOO_LONG, '90');
        await settled();
        await press('Apply');
        expect(bedOf(server).tooLongAfter).toBe(90);
    });

    it('is warned of where the Beet itself is watered for as long', async () => {
        await openBed({
            valve: REPORTING,
            start: { ...BY_DURATION, ends: 'confirmed' },
            minutes: 30,
            tooLongAfter: 31,
        });
        expect(group('Valve').textContent).not.toContain('is watered for');
        type(TOO_LONG, '30');
        await settled();
        expect(group('Valve').textContent).toContain('This bed is watered for 30 min');
    });
});

describe('what waters a Beet', () => {
    it('is no safe end by its duration alone: that has to be confirmed', async () => {
        const { server } = await openBed({ valve: REPORTING });
        await bind(START, RUN);
        expect(herbs()).toContain(UNSAFE);
        await press('Apply');
        expect(bedOf(server).start).toEqual(BY_DURATION);
    });

    it('is watered once the user has confirmed it', async () => {
        const { server } = await openBed({ valve: REPORTING, start: BY_DURATION });
        await turn(SAFE);
        expect(herbs()).not.toContain('The widgets do not water this bed');
        await press('Apply');
        expect(bedOf(server).start).toEqual({ ...BY_DURATION, ends: 'confirmed' });
    });

    const SEPARATE = {
        form: 'separate',
        oid: SWITCH,
        value: true,
        duration: { oid: TIME, unit: 'min', written: 'number' },
        ends: 'adapter',
    } as const;
    it.each<[string, BedDevice['start'], () => Promise<void>]>([
        ['another data point', SEPARATE, () => bind(START, HALT)],
        ['another value', SEPARATE, () => choose('Value that waters', 'false')],
        [
            'another form',
            SEPARATE,
            () => choose('How the device is told how long', 'Not at all, the valve is only opened'),
        ],
        ['another data point of the duration', SEPARATE, () => bind(DURATION, RUN)],
        ['no data point of the duration', SEPARATE, () => press(`Remove data point: ${DURATION}`)],
        [
            'another unit',
            { form: 'duration', oid: LEFT, duration: { unit: 's', written: 'number' }, ends: 'confirmed' },
            () => choose('Unit', 'Minutes'),
        ],
    ])('is no longer confirmed with %s', async (_what, start, change) => {
        const { server } = await openBed({ valve: REPORTING, start }, { objects: { [LEFT]: { type: 'number' } } });
        await change();
        await press('Apply');
        expect(bedOf(server).start?.ends).toBeUndefined();
    });

    it('stays confirmed with another watering time', async () => {
        const { server } = await openBed({ valve: REPORTING, start: { ...BY_DURATION, ends: 'confirmed' } });
        type('Watering time in minutes', '20');
        await settled();
        await press('Apply');
        expect(bedOf(server)).toMatchObject({ minutes: 20, start: { ends: 'confirmed' } });
    });

    it('can be told the duration at a data point of its own, in the steps and up to the longest it takes', async () => {
        const { server } = await openBed({ valve: REPORTING });
        await bind(START, SWITCH);
        await choose('How the device is told how long', 'At a data point of its own, before');
        expect(group(DURATION).textContent).toContain('Choose where the watering time is written');
        expect(herbs()).not.toContain('The valve closes by itself');
        await bind(DURATION, TIME);
        const minutes = dialog()!.querySelector<HTMLInputElement>(
            'input[type="number"][aria-label="Watering time in minutes"]',
        )!;
        expect([minutes.min, minutes.max, minutes.step]).toEqual(['5', '60', '5']);
        await press('Apply');
        expect(bedOf(server).start).toEqual({
            form: 'separate',
            oid: SWITCH,
            value: true,
            duration: { oid: TIME, unit: 'min', written: 'number', max: 60, step: 5 },
        });
    });

    it('is stored as none while a part of it is open', async () => {
        const { server } = await openBed({ valve: REPORTING, start: { form: 'open', oid: SWITCH, value: true } });
        await choose('How the device is told how long', 'At a data point of its own, before');
        await press('Apply');
        expect(bedOf(server)).not.toHaveProperty('start');
    });

    it('is only opened where there is no duration, and says what that takes', async () => {
        await openBed({ valve: REPORTING });
        await bind(START, SWITCH);
        expect(herbs()).toContain('only if the device or its adapter closes the valve after a set time');
        expect(herbs()).toContain(UNSAFE);
        expect(herbs()).not.toContain('Watering time in minutes');
    });

    it.each<[string, Partial<BedDevice>, string]>([
        [
            'without a valve that reports',
            { start: { ...BY_DURATION, ends: 'confirmed' } },
            'they need a valve that reports',
        ],
        [
            'where its command is the one that stops it',
            {
                valve: REPORTING,
                start: { form: 'open', oid: SWITCH, value: true, ends: 'confirmed' },
                stop: { oid: SWITCH, value: true },
            },
            'this command is the one that stops it',
        ],
        [
            'at the data point of the front door',
            { valve: REPORTING, start: { form: 'open', oid: 'demo.0.lock', value: 'LOCKED', ends: 'confirmed' } },
            'belongs to a door',
        ],
    ])('says why the widgets do not water %s', async (_what, part, reason) => {
        await openBed(part, { objects: { 'demo.0.lock': { type: 'string', write: true } } });
        expect(herbs()).toContain(reason);
    });
});

describe('what stops the water', () => {
    it('is bound with its value, and whom else it stops', async () => {
        const { server } = await openBed({ valve: REPORTING });
        await bind(STOP, HALT);
        await turn('Stops all beds of the device');
        await press('Apply');
        expect(bedOf(server).stop).toEqual({ oid: HALT, value: true, stopsAll: true });
    });

    it('turns the switch off that waters', async () => {
        const { server } = await openBed({ valve: REPORTING, start: { form: 'open', oid: SWITCH, value: true } });
        await bind(STOP, SWITCH);
        await press('Apply');
        expect(bedOf(server).stop).toEqual({ oid: SWITCH, value: false });
    });

    it('can set a duration back to 0 before, where that has a data point of its own', async () => {
        const start = {
            form: 'separate',
            oid: SWITCH,
            value: true,
            duration: { oid: TIME, unit: 'min', written: 'number' },
        } as const;
        const { server } = await openBed({ valve: REPORTING, start, stop: { oid: SWITCH, value: false } });
        await turn('Set the watering time to 0 before stopping');
        await press('Apply');
        expect(bedOf(server).stop).toEqual({ oid: SWITCH, value: false, resetsDuration: true });
    });

    it('is undone for each Beet on its own', async () => {
        const stop = { oid: LEVEL, value: 1 } as const;
        const salad: BedDevice = {
            id: 'salad',
            room: 'galley',
            name: 'Salad',
            kind: 'bed',
            valve: REPORTING,
            stop,
            minutes: 15,
            tooLongAfter: 60,
        };
        const { server } = await openBed(
            { valve: REPORTING, stop },
            { objects: { [LEVEL]: { type: 'number', write: true } }, beside: [salad] },
        );
        type('Value that stops the water', '2');
        await settled();
        await press('Salad');
        type('Value that stops the water', '3');
        await settled();
        await press('Undo');
        await press('Apply');
        expect(storedIn(server).devices.flatMap(one => (one.kind === 'bed' ? [one.stop?.value] : []))).toEqual([2, 1]);
    });

    describe('that needs the duration set back to 0', () => {
        const start = {
            form: 'separate',
            oid: SWITCH,
            value: true,
            duration: { oid: TIME, unit: 'min', written: 'number' },
        } as const;
        const stop = { oid: HALT, value: true, resetsDuration: true } as const;
        const WARNING = 'they can not set the watering time to 0 before';

        it('says that the widgets do not stop where they can not do that', async () => {
            await openBed({ valve: REPORTING, start, stop }, { objects: { [TIME]: { type: 'number', write: false } } });
            expect(group(STOP).textContent).toContain(WARNING);
        });

        it('says so too once there is no such duration any more, and can do without', async () => {
            const { server } = await openBed({ valve: REPORTING, start, stop });
            expect(group(STOP).textContent).not.toContain(WARNING);
            await press(`Remove data point: ${START}`);
            expect(group(STOP).textContent).toContain(WARNING);
            await turn('Set the watering time to 0 before stopping');
            expect(group(STOP).textContent).not.toContain(WARNING);
            await press('Apply');
            expect(bedOf(server).stop).toEqual({ oid: HALT, value: true });
        });
    });

    it('says when its value would open the valve', async () => {
        await openBed({
            valve: { oid: SWITCH, mapping: { open: [true], closed: [false] } },
            stop: { oid: SWITCH, value: true },
        });
        expect(group(STOP).textContent).toContain('might even open the valve');
    });
});

describe('how long the water still runs', () => {
    it('is read in the unit the object names, else asked for', async () => {
        const { server } = await openBed({ valve: REPORTING }, { objects: { [TIME]: { type: 'string' } } });
        await bind('Time left', TIME);
        expect(group('Time left').textContent).toContain('does not say its unit');
        await choose('Is reported as', 'Clock text, such as 12:30');
        expect(group('Time left').textContent).not.toContain('does not say its unit');
        await bind('Time left', LEFT);
        await press('Apply');
        expect(bedOf(server).remaining).toEqual({ oid: LEFT, form: 'min' });
    });
});

/**
 * A robot mower in „Haus einrichten“, from the open window to the stored device list: added by hand, what it does, its
 * errors and its battery bound, and what sends it off and to its station.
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

import { DEMO_HOUSE, settled, type HouseServer, type MountedHouseWidget } from '@/testing/houseScene';
import { choose, dialog, open, press, pressable, storedIn } from '@/testing/houseSetupScene';
import { speak } from '@/testing/hostLanguage';
import type { MowerDevice } from '../gardenDevices';

beforeEach(() => speak('en'));
afterEach(() => {
    vi.restoreAllMocks();
    browser.onOk = undefined;
});

const STATE = 'demo.0.state';
const ERROR = 'demo.0.error';
const BATTERY = 'demo.0.battery';
const ACTION = 'demo.0.action';
const START = 'demo.0.start';
const TIME = 'demo.0.time';

/** The invented mower of the window. */
const OBJECTS: Readonly<Record<string, Record<string, unknown>>> = {
    [STATE]: { name: 'State', type: 'number', states: { 1: 'In the dock', 7: 'Cutting', 9: 'Lifted' } },
    [ERROR]: { name: 'Error', type: 'number' },
    [BATTERY]: { name: 'Battery', type: 'number', unit: '%' },
    [ACTION]: { name: 'Action', type: 'number', write: true, states: { 0: 'Auto', 2: 'Home' } },
    [START]: { name: 'Start', type: 'boolean', write: true },
    [TIME]: { name: 'Time', type: 'number', unit: 'min', max: 300, write: true },
};

/** Opens the window over a mower whose details are open. */
async function openMower(
    part: Partial<MowerDevice> = {},
    {
        values = {},
        objects = {},
    }: {
        values?: Readonly<Record<string, ioBroker.StateValue>>;
        objects?: Readonly<Record<string, Record<string, unknown>>>;
    } = {},
): Promise<MountedHouseWidget> {
    const mounted = await open({
        list: {
            ...DEMO_HOUSE,
            devices: [...DEMO_HOUSE.devices, { id: 'dolly', room: 'galley', name: 'Dolly', kind: 'mower', ...part }],
        },
        before: server =>
            Object.entries({ ...OBJECTS, ...objects }).forEach(([id, common]) => server.holdObject(id, common)),
        values,
    });
    await press('Galley');
    await press('Dolly');
    return mounted;
}
/** Picks a data point for a field. */
async function bind(label: string, id: string): Promise<void> {
    await press(`Choose data point: ${label}`);
    act(() => browser.onOk?.(id));
    await settled();
}
const group = (label: string): HTMLElement => dialog()!.querySelector(`[role="group"][aria-label="${label}"]`)!;
const reports = (label: string): string | undefined =>
    group(label).querySelector('[data-house-reports]')?.textContent ?? undefined;
const mowerOf = (server: HouseServer): MowerDevice =>
    storedIn(server).devices.find(device => device.kind === 'mower') as MowerDevice;

describe('a robot mower in the window', () => {
    it('is added by hand with its state and its battery', async () => {
        const { server } = await open({
            before: it => Object.entries(OBJECTS).forEach(([id, common]) => it.holdObject(id, common)),
            values: { [STATE]: 7, [BATTERY]: 63 },
        });
        await press('Galley');
        await press('Robot mower');
        await bind('What the mower does', STATE);
        expect(reports('What the mower does')).toBe('Reports right now: 7. This value is not assigned.');
        expect(
            [...group('What the mower does').querySelectorAll('[data-neutral-key]')].map(one =>
                one.getAttribute('data-neutral-key'),
            ),
        ).toEqual(['mowing', 'returning', 'docked', 'ready', 'paused', 'stuck', 'off']);
        await bind('Battery', BATTERY);
        expect(reports('Battery')).toBe('Reports right now: 63%');
        await press('Apply');

        expect(mowerOf(server)).toMatchObject({
            name: 'Robot mower Galley',
            room: 'galley',
            state: { oid: STATE },
            battery: BATTERY,
        });
    });

    it('says what it reports as the widgets will say it, and which values are still open', async () => {
        await openMower({ state: { oid: STATE, mapping: { stuck: [9] } } }, { values: { [STATE]: 9 } });
        expect(reports('What the mower does')).toBe('Reports right now: stuck');
        expect(pressable('Dolly')!.textContent).not.toContain('Values not assigned');
    });

    it('asks for the meaning of its errors, and says which of them not to assign', async () => {
        const { server } = await openMower({ state: { oid: STATE, mapping: { mowing: [7] } } });
        await bind('Errors of the mower', ERROR);
        expect(pressable('Dolly')!.textContent).toContain('Values not assigned');
        expect(group('Errors of the mower').textContent).toContain('a break for the rain');
        await press('Apply');
        expect(mowerOf(server).error).toEqual({ oid: ERROR });
    });

    it('forgets what the values of the data point before meant', async () => {
        const { server } = await openMower({ state: { oid: ERROR, mapping: { mowing: [7] } } });
        await bind('What the mower does', STATE);
        await press('Apply');
        expect(mowerOf(server).state).toEqual({ oid: STATE });
    });

    it('loses a data point that is taken out', async () => {
        const { server } = await openMower({ battery: BATTERY, state: { oid: STATE } });
        await press('Remove data point: Battery');
        expect(group('Battery').textContent).toContain('without a battery');
        await press('Apply');
        expect(mowerOf(server)).not.toHaveProperty('battery');
    });
});

describe('the commands of a mower', () => {
    const GO = 'Data point that sends it off';
    const DOCK = 'Data point that sends it to its station';
    const DURATION = 'Data point of the mowing time';

    it('are one value each, at the same data point too', async () => {
        const { server } = await openMower();
        await bind(GO, ACTION);
        expect(group(GO).textContent).toContain('Choose the value that is written');
        await choose('Value that sends it off', 'Auto');
        expect(group(GO).textContent).not.toContain('Choose the value that is written');
        await bind(DOCK, ACTION);
        await choose('Value that sends it to its station', 'Auto');
        expect(group(DOCK).textContent).toContain('the same value');
        await choose('Value that sends it to its station', 'Home');
        expect(group(DOCK).textContent).not.toContain('the same value');
        await press('Apply');
        expect(mowerOf(server)).toMatchObject({ go: { oid: ACTION, value: 0 }, dock: { oid: ACTION, value: 2 } });
    });

    it('are the same one, too, where one value is a number and the other says it as text', async () => {
        await openMower({ go: { oid: ACTION, value: 2 }, dock: { oid: ACTION, value: '2' } });
        expect(group(DOCK).textContent).toContain('the same value');
    });

    it('write true to a button', async () => {
        const { server } = await openMower();
        await bind(DOCK, START);
        await press('Apply');
        expect(mowerOf(server).dock).toEqual({ oid: START, value: true });
    });

    it('can tell first how long it is to mow', async () => {
        const { server } = await openMower({ go: { oid: START, value: true } });
        await bind(DURATION, TIME);
        // The object says its unit and what it takes.
        expect(group(DURATION).textContent).not.toContain('does not say its unit');
        await press('Apply');
        expect(mowerOf(server).go).toEqual({
            oid: START,
            value: true,
            duration: { oid: TIME, unit: 'min', written: 'number', max: 300, minutes: 60 },
        });
    });

    it('ask for the unit of the mowing time, and never guess it', async () => {
        const { server } = await openMower(
            { go: { oid: START, value: true } },
            { objects: { [TIME]: { name: 'Time', type: 'string', write: true } } },
        );
        await bind(DURATION, TIME);
        expect(group(DURATION).textContent).toContain('does not say its unit');
        // That is all there is to say of it.
        expect(group(DURATION).textContent).not.toContain('does not take a duration');
        await choose('Unit', 'Seconds');
        expect(group(DURATION).textContent).not.toContain('does not say its unit');
        await press('Apply');
        expect(mowerOf(server).go?.duration).toEqual({ oid: TIME, unit: 's', written: 'text', minutes: 60 });
    });

    it('are none without a value: the mower can not be sent anywhere then', async () => {
        const { server } = await openMower({ state: { oid: STATE } });
        await bind(GO, ACTION);
        await press('Apply');
        expect(mowerOf(server)).not.toHaveProperty('go');
    });

    it('warn of a data point that can not be written', async () => {
        await openMower(
            { dock: { oid: BATTERY, value: 1 } },
            { objects: { [BATTERY]: { type: 'number', write: false } } },
        );
        expect(group(DOCK).textContent).toContain('cannot be written');
    });

    it.each<[string, string, Partial<MowerDevice>, string]>([
        [
            'nothing says when it mows',
            GO,
            { state: { oid: STATE, mapping: { docked: [1] } }, go: { oid: ACTION, value: 0 } },
            'nothing says when it mows',
        ],
        [
            'nothing says that it goes back',
            DOCK,
            { state: { oid: STATE, mapping: { mowing: [7] } }, dock: { oid: ACTION, value: 2 } },
            'nothing says when it returns',
        ],
        [
            'its value stands for something else',
            GO,
            { state: { oid: STATE, mapping: { mowing: [7], docked: [1] } }, go: { oid: STATE, value: 1 } },
            'does not send it off',
        ],
        [
            'it belongs to a door',
            DOCK,
            { state: { oid: STATE, mapping: { docked: [1] } }, dock: { oid: 'demo.0.lock', value: true } },
            'belongs to a door',
        ],
        [
            'the mower takes no such mowing time',
            DURATION,
            {
                state: { oid: STATE, mapping: { mowing: [7] } },
                go: {
                    oid: START,
                    value: true,
                    duration: { oid: TIME, unit: 'min', written: 'number', max: 10, step: 60, minutes: 60 },
                },
            },
            'does not take a duration',
        ],
    ])('say why the widgets do not give one: %s', async (_what, field, part, reason) => {
        await openMower(part, {
            objects: { [STATE]: { type: 'number', write: true }, 'demo.0.lock': { type: 'boolean', write: true } },
        });
        expect(group(field).textContent).toContain(reason);
    });

    it('say nothing where the widgets give them', async () => {
        await openMower({
            state: { oid: STATE, mapping: { mowing: [7], docked: [1] } },
            go: { oid: ACTION, value: 0 },
            dock: { oid: ACTION, value: 2 },
        });
        expect(group(GO).textContent).not.toContain('The widgets');
        expect(group(DOCK).textContent).not.toContain('The widgets');
    });
});

/**
 * The widget „Haus“ over the family's test scene: what it says from the device list and the reports of its devices
 * (ADR-0147), in the words of the palette's English.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    DEMO_HOUSE,
    mountHouseWidget,
    type HouseScene,
    type MountedHouseWidget,
    withStayingLamp,
    NEWER_VERSION,
} from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { HOUSE_STATE_ID } from '@/widgets/families/house/shared/deviceList';

import HouseOverviewCollectionWidget from './HouseOverviewCollectionWidget';

beforeEach(() => speak('en'));
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const mount = (scene?: HouseScene): Promise<MountedHouseWidget> =>
    mountHouseWidget(HouseOverviewCollectionWidget, scene);

/** Lets time pass. */
const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** The text of a part of the widget. */
const textOf = (container: HTMLElement, selector: string): string | undefined =>
    container.querySelector(selector)?.textContent ?? undefined;
const chips = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('[data-heating-chip]')].map(chip => chip.textContent ?? '');
const line = (container: HTMLElement): string | undefined => textOf(container, '[data-heating-head-second]');
/** The three counters as label and value. */
const counters = (container: HTMLElement): string[][] =>
    [...container.querySelectorAll('[data-house-counter]')].map(counter =>
        [...counter.querySelectorAll('[data-house-counter-label], [data-house-counter-value]')].map(
            part => part.textContent ?? '',
        ),
    );

describe('what the house says', () => {
    it('says that everything is closed and off, with the number of windows it checked', async () => {
        const { container } = await mount();

        expect(textOf(container, '[data-heating-head-name]')).toBe('House');
        expect(line(container)).toBe('Everything closed, everything off');
        expect(chips(container)).toEqual(['All closed']);
        expect(counters(container)).toEqual([
            ['Windows', 'all 2 closed'],
            ['Front door', 'locked'],
            ['Light', 'all off'],
        ]);
    });

    it('names the lamp that stays on, and is calm all the same', async () => {
        const { container } = await mount(withStayingLamp());

        expect(line(container)).toBe('Everything closed, 1 light stays on');
        expect(chips(container)).toEqual(['All closed']);
        expect(counters(container)[2]).toEqual(['Light', '1 stays on']);
        expect(textOf(container, '[data-house-action]')).toBe('The rest is off');
    });

    it('names what is open, in the line and in the counters', async () => {
        const { container } = await mount({
            values: {
                'demo.0.porthole': 1,
                'demo.0.skylight': true,
                'demo.0.lock': 'UNLOCKED',
                'demo.0.reading': 35,
            },
        });

        expect(line(container)).toBe('2 windows · Front door · 1 light');
        expect(chips(container)).toEqual(['4 left']);
        expect(counters(container)).toEqual([
            ['Windows', '2 open'],
            ['Front door', 'unlocked'],
            ['Light', '1 on'],
        ]);
    });

    it('says „no device“ for a Geräteart without one', async () => {
        const list = { ...DEMO_HOUSE, devices: DEMO_HOUSE.devices.filter(({ kind }) => kind === 'window') };
        const { container } = await mount({ list });

        expect(counters(container)).toEqual([
            ['Windows', 'all 2 closed'],
            ['Front door', 'no device'],
            ['Light', 'no device'],
        ]);
    });

    it('names its room and the emergency number of the list on smoke, before everything else', async () => {
        const { container } = await mount({
            list: { ...DEMO_HOUSE, emergencyNumber: '999' },
            values: { 'demo.0.detector': true, 'demo.0.porthole': 2 },
        });
        const alarm = container.querySelector('[role="alert"]');

        expect(chips(container)).toEqual(['Smoke']);
        expect(line(container)).toBe('Smoke: Galley');
        expect(alarm?.textContent).toContain('Smoke: Galley');
        expect(alarm?.textContent).toContain('Get out, call 999.');
    });

    it('shows the Bezeichnung of the widget', async () => {
        const { container } = await mount({ data: { bezeichnung: 'Summer house' } });

        expect(textOf(container, '[data-heating-head-name]')).toBe('Summer house');
    });
});

describe('no false reassurance', () => {
    const CASES: [string, HouseScene][] = [
        ['has no value', { values: { 'demo.0.skylight': undefined } }],
        ['reports an unknown value', { values: { 'demo.0.skylight': 7 } }],
        ['has lost its object', { before: server => server.holdObject('demo.0.skylight', null) }],
        ['may not be read by the user', { before: server => server.refuse('demo.0.skylight') }],
    ];

    it.each(CASES)('does not call the house closed while a window %s', async (_case, scene) => {
        const { container } = await mount(scene);

        expect(line(container)).toBe('1 device reports nothing readable');
        expect(chips(container)).toEqual(['1 not readable']);
        expect(counters(container)[0]).toEqual(['Windows', '1 not readable']);
    });

    it('does not say that all is off on a command no lamp has confirmed', async () => {
        const { container } = await mount({
            before: server => server.hold('demo.0.lantern', false, { ack: false }),
        });

        expect(line(container)).toBe('1 lamp has confirmed nothing');
        expect(chips(container)).toEqual(['1 not confirmed']);
        expect(counters(container)[2]).toEqual(['Light', '1 not confirmed']);
        expect(container.querySelector('[data-house-action]')!.textContent).toBe('All off');
    });

    it('names what is not readable beside what is open', async () => {
        const { container } = await mount({ values: { 'demo.0.skylight': undefined, 'demo.0.porthole': 2 } });

        expect(line(container)).toBe('1 window · 1 not readable');
        expect(chips(container)).toEqual(['1 left']);
        expect(counters(container)[0]).toEqual(['Windows · 1 not readable', '1 open']);
    });

    it('says nothing of the house while a device has not answered, and calls it not readable in the end', async () => {
        vi.useFakeTimers();
        const { container } = await mount({ before: server => server.silence('demo.0.lock') });
        await pass(200);

        expect(line(container)).toBe('Reading the devices …');
        expect(chips(container)).toEqual([]);
        expect(counters(container)).toEqual([
            ['Windows', 'all 2 closed'],
            ['Front door', '–'],
            ['Light', 'all off'],
        ]);

        await pass(12_000);

        expect(line(container)).toBe('1 device reports nothing readable');
    });

    it('takes back what it said when the connection is lost, and reads everything again when it is back', async () => {
        const { container, server } = await mount();
        await server.disconnect();

        expect(line(container)).toBe('No connection to ioBroker');
        expect(counters(container).map(([, value]) => value)).toEqual(['–', '–', '–']);

        // Changed while nobody was listening: the connection does not read it again by itself.
        server.hold('demo.0.porthole', 2);
        await server.reconnect();

        expect(line(container)).toBe('1 window');
        expect(counters(container)[0]).toEqual(['Windows', '1 open']);
    });

    it('does not take old answers for new ones while it reads again after a lost connection', async () => {
        vi.useFakeTimers();
        const { container, server } = await mount();
        await server.disconnect();
        server.silence('demo.0.lock');
        await server.reconnect();
        await pass(200);

        expect(line(container)).toBe('No connection to ioBroker');

        await pass(12_000);

        expect(line(container)).toBe('1 device reports nothing readable');
    });

    it('keeps the smoke alarm up when the connection is lost', async () => {
        const { container, server } = await mount({ values: { 'demo.0.detector': true } });
        await server.disconnect();

        expect(line(container)).toBe('Smoke: Galley');
        expect(textOf(container, '[role="alert"]')).toContain('Galley');
    });

    it('reads the device list again too when the connection is back', async () => {
        const { container, server } = await mount();
        await server.disconnect();
        server.hold(HOUSE_STATE_ID, JSON.stringify({ ...DEMO_HOUSE, devices: [] }));
        await server.reconnect();

        expect(chips(container)).toEqual(['Not set up yet']);
    });
});

describe('why there is no house to show', () => {
    it.each<[string, HouseScene]>([
        ['without a value', { list: null }],
        ['without a device', { list: { ...DEMO_HOUSE, devices: [] } }],
    ])('says that it is not set up and where to do it: a list %s', async (_case, scene) => {
        const { container } = await mount(scene);

        expect(chips(container)).toEqual(['Not set up yet']);
        expect(line(container)).toBe('No device yet');
        expect(container.textContent).toContain('Set up house');
        expect(counters(container).map(([, value]) => value)).toEqual(['no device', 'no device', 'no device']);
    });

    it('tells a list it may not read apart from one that is not set up', async () => {
        const { container } = await mount({ before: server => server.refuse(HOUSE_STATE_ID) });

        expect(chips(container)).toEqual(['Not readable']);
        expect(line(container)).toBe('Device list not readable');
        expect(container.textContent).toContain('Check the connection and the rights of this user.');
        expect(counters(container).map(([, value]) => value)).toEqual(['–', '–', '–']);
    });

    it('says so when the list does not come in time, and still takes it later', async () => {
        vi.useFakeTimers();
        const { container, server } = await mount({ before: ioBroker => ioBroker.silence(HOUSE_STATE_ID) });

        expect(chips(container)).toEqual([]);
        await pass(12_000);
        expect(line(container)).toBe('Device list not readable');

        await server.store(DEMO_HOUSE);
        await pass(200);
        expect(line(container)).toBe('Everything closed, everything off');
    });

    it('says what is wrong with a value that is no device list', async () => {
        const { container } = await mount({ list: '{"version":1,' });

        expect(line(container)).toBe('Device list not readable');
        expect(container.textContent).toContain(`The data point ${HOUSE_STATE_ID} holds no device list.`);
    });

    it('shows a list of a newer version and says that it is one', async () => {
        const { container } = await mount({
            list: { ...DEMO_HOUSE, version: NEWER_VERSION },
            values: { 'demo.0.porthole': 2 },
        });

        expect(line(container)).toBe('1 window');
        expect(container.textContent).toContain('comes from a newer version of the adapter');
    });

    it('is not calm on a list it understands only in part, and says how much is missing', async () => {
        const list = JSON.stringify({ ...DEMO_HOUSE, devices: [...DEMO_HOUSE.devices, { id: 'x', kind: 'shutter' }] });
        const { container } = await mount({ list });

        expect(chips(container)).toEqual(['Incomplete']);
        expect(line(container)).not.toBe('Everything closed, everything off');
        expect(container.textContent).toContain('1 entry of the device list is unusable and missing here.');
        // What is missing may be a window, a lock or a lamp.
        expect(counters(container)).toEqual([
            ['Windows', 'Incomplete'],
            ['Front door', 'Incomplete'],
            ['Light', 'Incomplete'],
        ]);
    });

    it('says so while its devices are still being read', async () => {
        const { container } = await mount({
            list: { ...DEMO_HOUSE, version: NEWER_VERSION },
            before: server => server.silence('demo.0.porthole'),
        });

        expect([line(container), chips(container)]).toEqual(['Reading the devices …', ['Incomplete']]);
    });

    it('counts what is open on such a list, and says beside it that it is not all', async () => {
        const { container } = await mount({
            list: { ...DEMO_HOUSE, version: NEWER_VERSION },
            values: { 'demo.0.porthole': 2 },
        });

        expect(counters(container)[0]).toEqual(['Windows · Incomplete', '1 open']);
    });
});

describe('it follows without a reload', () => {
    it.each<[string, ioBroker.StateValue, string]>([
        ['demo.0.porthole', 2, '1 window'],
        ['demo.0.lantern', true, '1 light'],
        ['demo.0.reading', 60, '1 light'],
        ['demo.0.lock', 'UNLOCKED', 'Front door'],
        ['demo.0.detector', true, 'Smoke: Galley'],
        ['demo.0.sensor', null, '1 device reports nothing readable'],
    ])('a report of %s', async (id, value, said) => {
        const { container, server } = await mount();
        await server.report(id, value);

        expect(line(container)).toBe(said);
    });

    it('a deleted and a restored object', async () => {
        const { container, server } = await mount();
        await server.changeObject('demo.0.lantern', null);
        expect(line(container)).toBe('1 device reports nothing readable');

        await server.changeObject('demo.0.lantern', { name: 'Lantern' });
        expect(line(container)).toBe('Everything closed, everything off');
    });

    it('a changed device list: a new device, and no more those it lost', async () => {
        const { container, server } = await mount({ list: { ...DEMO_HOUSE, devices: DEMO_HOUSE.devices.slice(0, 1) } });
        const before = server.open;
        server.hold('demo.0.lock', 'UNLOCKED');
        await server.store({ ...DEMO_HOUSE, devices: DEMO_HOUSE.devices.filter(({ kind }) => kind === 'lock') });

        expect(line(container)).toBe('Front door');
        expect(counters(container)[0]).toEqual(['Windows', 'no device']);
        expect(server.open).toBe(before);
    });

    it('a list that is set up for the first time', async () => {
        const { container, server } = await mount({ list: null });
        await server.store(DEMO_HOUSE);

        expect(line(container)).toBe('Everything closed, everything off');
    });

    it('ends every subscription when the widget is taken away, and wrote nothing', async () => {
        const { server, unmount } = await mount();
        expect(server.open).toBeGreaterThan(DEMO_HOUSE.devices.length);

        unmount();

        expect(server.open).toBe(0);
        expect(server.writes).toEqual([]);
    });
});

/**
 * The widget „Noch offen“ (ADR-0147): what stands in its list, what a tap does, and that it is never calmer than the
 * house. The words of a row are `openRows.test`, what may be operated at all is `shared/houseOperation.test`.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    DEMO_HOUSE,
    mountHouseWidget,
    settled,
    withUncheckedLock,
    type HouseScene,
    type HouseServer,
    type MountedHouseWidget,
    withStayingLamp,
    NEWER_VERSION,
} from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import type { DeviceList } from '@/widgets/families/house/shared/deviceList';
import type { BedDevice } from '@/widgets/families/house/shared/gardenDevices';

import HouseOpenItemsCollectionWidget from './HouseOpenItemsCollectionWidget';

beforeEach(() => {
    speak('en');
    vi.useFakeTimers({ now: new Date(2026, 10, 4, 12, 0) });
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const LAMPS_ON = { 'demo.0.lantern': true, 'demo.0.reading': 40 };
const ALL_OPEN = { ...LAMPS_ON, 'demo.0.porthole': 2, 'demo.0.lock': 'UNLOCKED' };
const SMOKE = { ...ALL_OPEN, 'demo.0.detector': true };

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

interface Shown extends Pick<MountedHouseWidget, 'container' | 'server'> {
    /** The titles of the rows. */
    titles: () => (string | null)[];
    /** The row with this title. */
    row: (title: string) => HTMLElement;
    /** The button of that row. */
    button: (title: string) => HTMLElement | null;
    /** The list in a box of its own. */
    text: (selector: string) => string | undefined;
    written: () => unknown[];
}

const writtenTo = (server: HouseServer): unknown[] => server.writes.map(({ id, value }) => [id, value]);

const show = async (scene: HouseScene = {}): Promise<Shown> => {
    const { container, server } = await mountHouseWidget(HouseOpenItemsCollectionWidget, scene);
    // The rows have stood there for a while.
    await pass(600);
    const rows = (): HTMLElement[] => [...container.querySelectorAll<HTMLElement>('[data-house-row]')];
    const titleOf = (row: Element): string | null => row.querySelector('[data-house-row-title]')!.textContent;
    const row = (title: string): HTMLElement => rows().find(one => titleOf(one) === title)!;
    return {
        container,
        server,
        titles: () => rows().map(titleOf),
        row,
        button: title => row(title).querySelector<HTMLElement>('button'),
        text: selector => container.querySelector(selector)?.textContent ?? undefined,
        written: () => writtenTo(server),
    };
};

/** A tap with a finger; a key on a button clicks without `detail`. */
const tap = async (element: Element, detail = 1): Promise<void> => {
    act(() => void element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail })));
    await settled();
};

describe('the list', () => {
    it('has a row for everything open, the windows without a button', async () => {
        const { titles, button, row } = await show({ values: ALL_OPEN });

        expect(titles()).toEqual(['Galley window', 'Front door', 'Galley light', 'Library light']);
        expect(button('Galley window')).toBeNull();
        expect(button('Front door')!.textContent).toBe('Lock');
        expect(button('Galley light')!.textContent).toBe('Off');
        expect(button('Galley light')!.getAttribute('aria-label')).toBe('Off: Galley light');
        expect(row('Galley window').querySelector('[data-house-row-detail]')!.textContent).toMatch(
            /^Open since 11\/0[34], /,
        );
    });

    it('turns a lamp off and locks the front door', async () => {
        const { button, written } = await show({ values: ALL_OPEN });
        await tap(button('Galley light')!);
        await pass(600);
        await tap(button('Front door')!);

        expect(written()).toEqual([
            ['demo.0.lantern', false],
            ['demo.0.lock', 'LOCKED'],
        ]);
    });

    it('never offers to turn on or to unlock', async () => {
        const { container, button, titles } = await show({
            list: { ...DEMO_HOUSE, unlockAllowed: true },
            values: ALL_OPEN,
        });
        await tap(button('Front door')!);
        await tap(button('Galley light')!);
        await pass(600);

        expect(titles()).toContain('Front door');
        expect([...container.querySelectorAll('button')].map(one => one.textContent)).toEqual(['Off']);
    });

    it('locks a door nobody knows the state of', async () => {
        const { button, written } = await show({ values: { 'demo.0.lock': 'JAMMED' } });
        await tap(button('Front door')!);

        expect(written()).toEqual([['demo.0.lock', 'LOCKED']]);
    });

    it('says in the row who did not react', async () => {
        const { button, row } = await show({ values: LAMPS_ON, before: server => server.mute('demo.0.lantern') });
        await tap(button('Galley light')!);
        await pass(6_000);

        expect(row('Galley light').querySelector('[data-house-row-detail]')!.textContent).toMatch(/^No response · On/);
        expect(button('Galley light')!.getAttribute('aria-disabled')).toBeNull();
    });
});

describe('working through the list', () => {
    it('leaves the row that came to rest in its place, then takes it away', async () => {
        const { titles, button, row } = await show({ values: LAMPS_ON });
        await tap(button('Galley light')!);
        await pass(600);

        expect(titles()).toEqual(['Galley light', 'Library light']);
        expect(row('Galley light').textContent).toBe('Galley lightOff');
        expect(button('Galley light')).toBeNull();

        await pass(4_000);
        expect(titles()).toEqual(['Library light']);
    });

    it('takes the rows away together, some seconds after the last one came to rest', async () => {
        const { titles, button } = await show({ values: ALL_OPEN });
        await tap(button('Galley light')!);
        await pass(3_000);
        await tap(button('Library light')!);
        await pass(3_000);
        expect(titles()).toHaveLength(4);

        await pass(1_500);
        expect(titles()).toEqual(['Galley window', 'Front door']);
    });

    it('takes no tap with the finger right after the rows have moved, but a key', async () => {
        const { server, button, written } = await show({ values: LAMPS_ON });
        await server.report('demo.0.porthole', 2);
        await tap(button('Galley light')!);
        expect(written()).toEqual([]);

        await tap(button('Galley light')!, 0);
        expect(written()).toEqual([['demo.0.lantern', false]]);
    });

    it('takes it again a moment later', async () => {
        const { server, button, written } = await show({ values: LAMPS_ON });
        await server.report('demo.0.porthole', 2);
        await pass(600);
        await tap(button('Galley light')!);

        expect(written()).toEqual([['demo.0.lantern', false]]);
    });

    it('gives the focus to the list, not to the next button', async () => {
        const { container, button } = await show({ values: LAMPS_ON });
        button('Galley light')!.focus();
        await tap(button('Galley light')!, 0);
        await pass(600);

        expect(document.activeElement).toBe(container.querySelector('[data-house-list]'));
    });
});

describe('water nobody may overlook', () => {
    const MINUTE = 60_000;
    /** A bed in no room of the picture, whose water could be started as well. */
    const bed = (id: string, part: Partial<BedDevice> = {}): BedDevice => ({
        id,
        room: 'porch',
        name: id[0].toUpperCase() + id.slice(1),
        kind: 'bed',
        valve: { oid: `demo.0.${id}.valve`, mapping: { open: [true], closed: [false] } },
        start: { form: 'open', oid: `demo.0.${id}.run`, value: true, ends: 'confirmed' },
        stop: { oid: `demo.0.${id}.halt`, value: true },
        minutes: 15,
        tooLongAfter: 30,
        ...part,
    });
    const since = (minutes: number): Partial<ioBroker.State> => {
        const at = Date.now() - minutes * MINUTE;
        return { ts: at, lc: at };
    };
    /** The house with beds whose valves have been as they are for some minutes. */
    const garden = (
        beds: readonly (readonly [BedDevice, ioBroker.StateValue, number])[],
        { before, ...scene }: HouseScene = {},
    ): Promise<Shown> =>
        show({
            list: { ...DEMO_HOUSE, devices: [...DEMO_HOUSE.devices, ...beds.map(([device]) => device)] },
            ...scene,
            before: server => {
                for (const [{ id, stop }, value, minutes] of beds) {
                    server.hold(`demo.0.${id}.valve`, value, since(minutes));
                    server.holdObject(`demo.0.${id}.valve`, { type: 'boolean', write: false });
                    server.holdObject(`demo.0.${id}.run`, { type: 'boolean' });
                    server.holdObject(stop!.oid, { type: 'boolean' });
                }
                before?.(server);
            },
        });
    const detail = (row: HTMLElement): string | null => row.querySelector('[data-house-row-detail]')!.textContent;

    it('stands right at the top once it runs too long, and is stopped there', async () => {
        const { titles, row, button, written, server, text } = await garden([[bed('herbs'), true, 31]], {
            values: LAMPS_ON,
        });
        expect(titles()).toEqual(['Herbs water', 'Galley light', 'Library light']);
        expect(detail(row('Herbs water'))).toMatch(/^Running since 11:29.* · too long · Porch$/);
        expect(text('[data-house-list]')).not.toContain('Nothing to do');
        const stop = button('Herbs water')!;
        expect(stop.textContent).toBe('Stop');
        expect(stop.getAttribute('aria-label')).toBe('Stop the water: Herbs');

        await tap(stop);
        expect(written()).toEqual([['demo.0.herbs.halt', true]]);
        // Told is not done: it is off only when the valve says so.
        expect(detail(row('Herbs water'))).toMatch(/^Closing … · Running since .* · too long · Porch$/);
        expect(button('Herbs water')!.getAttribute('aria-disabled')).toBe('true');

        await server.report('demo.0.herbs.valve', false);
        expect(detail(row('Herbs water'))).toBe('Off · Porch');
        expect(button('Herbs water')).toBeNull();
        await pass(4_000);
        expect(titles()).toEqual(['Galley light', 'Library light']);
    });

    it('is not there while it runs as it should, and then is as time passes', async () => {
        const { titles } = await garden([[bed('herbs'), true, 29]]);
        expect(titles()).toEqual([]);
        await pass(MINUTE);
        expect(titles()).toEqual(['Herbs water']);
    });

    it('stays there while the valve does not answer, and can be told again', async () => {
        const { titles, row, button, written } = await garden([[bed('herbs'), true, 31]]);
        await tap(button('Herbs water')!);
        await pass(2 * MINUTE);
        expect(titles()).toEqual(['Herbs water']);
        expect(detail(row('Herbs water'))).toBe('No response · may still be running · Porch');
        await tap(button('Herbs water')!);
        expect(written()).toEqual([
            ['demo.0.herbs.halt', true],
            ['demo.0.herbs.halt', true],
        ]);
    });

    it('names a valve that reports nothing readable, and stops it', async () => {
        const { titles, row, button, written } = await garden([[bed('herbs'), 'stuck', 1]]);
        expect(titles()).toEqual(['Herbs water']);
        expect(detail(row('Herbs water'))).toBe('Reports nothing readable · Porch');
        await tap(button('Herbs water')!);
        expect(written()).toEqual([['demo.0.herbs.halt', true]]);
    });

    it('never offers to water', async () => {
        const { container, server, button } = await garden([[bed('herbs'), true, 31]]);
        await tap(button('Herbs water')!);
        await server.report('demo.0.herbs.valve', false);
        expect(container.querySelectorAll('button')).toHaveLength(0);
    });

    it('says it before where all beds of a device are stopped', async () => {
        const stop = { oid: 'demo.0.device', value: true, stopsAll: true } as const;
        const { button } = await garden([[bed('herbs', { stop }), true, 31]]);
        expect(button('Herbs water')!.getAttribute('aria-label')).toBe(
            'Stop the water in all beds of the device: Herbs',
        );
    });

    it('leaves a mower that is stuck to the widget „Garten“', async () => {
        const mower = {
            id: 'mo',
            room: 'porch',
            name: 'Mo',
            kind: 'mower',
            state: { oid: 'demo.0.mo', mapping: { stuck: [1] } },
        };
        const { titles, text } = await show({
            list: { ...DEMO_HOUSE, devices: [...DEMO_HOUSE.devices, mower as never] },
            values: { 'demo.0.mo': 1 },
        });
        expect(titles()).toEqual([]);
        expect(text('[data-house-empty]')).toContain('All quiet');
    });

    it('stands after smoke, and can be stopped all the same', async () => {
        const { titles, button, written } = await garden([[bed('herbs'), true, 31]], { values: SMOKE });
        expect(titles()[1]).toBe('Herbs water');
        await tap(button('Herbs water')!);
        expect(written()).toEqual([['demo.0.herbs.halt', true]]);
    });

    it('is said of a list that has nothing but a garden', async () => {
        const herbs = bed('herbs');
        const { titles } = await garden([[herbs, true, 31]], { list: { ...DEMO_HOUSE, devices: [herbs] } });
        expect(titles()).toEqual(['Herbs water']);
    });
});

describe('smoke', () => {
    it('stands first, is said aloud, and nothing can be turned off or locked', async () => {
        const { container, titles, text } = await show({ values: SMOKE });

        expect(titles()[0]).toBe('Smoke: Galley');
        expect(text('[role="alert"]')).toBe('Smoke: Galley. Get out, call 112.');
        expect(container.querySelector('button')).toBeNull();
    });
});

describe('a list that is not certain', () => {
    it('is without buttons that work while the connection is lost, and keeps its rows', async () => {
        const { server, titles, button, written } = await show({ values: ALL_OPEN });
        await server.disconnect();

        expect(titles()).toHaveLength(4);
        expect(button('Galley light')!.getAttribute('aria-disabled')).toBe('true');
        await tap(button('Galley light')!);
        expect(written()).toEqual([]);
    });

    it('names a device that reports nothing readable in a row of its own', async () => {
        const { titles, text } = await show({ values: { 'demo.0.porthole': undefined, 'demo.0.sensor': undefined } });

        expect(titles()).toEqual(['Galley window', 'Library temperature']);
        expect(text('[data-house-empty]')).toBeUndefined();
    });

    it('names a lamp that has confirmed nothing in a row of its own', async () => {
        const { titles, row, button, text } = await show({
            before: server => server.hold('demo.0.lantern', false, { ack: false }),
        });

        expect(titles()).toEqual(['Galley light']);
        expect(row('Galley light').textContent).toBe('Galley lightOff · Not confirmed');
        expect(button('Galley light')).toBeNull();
        expect(text('[data-house-empty]')).toBeUndefined();
    });

    it('says below its rows what is wrong with the device list', async () => {
        const { text } = await show({ list: { ...DEMO_HOUSE, version: NEWER_VERSION }, values: LAMPS_ON });

        expect(text('[data-house-note]')).toMatch(/^The device list comes from a newer version/);
    });
});

describe('an empty list', () => {
    const NO_KIND: DeviceList = { ...DEMO_HOUSE, devices: DEMO_HOUSE.devices.filter(({ kind }) => kind === 'smoke') };

    it('is „Ruhe“ when everything is closed and off', async () => {
        const { text } = await show();

        expect(text('[data-house-empty="calm"]')).toBe('All quietEverything closed, everything off');
    });

    it('is „Ruhe“ with a lamp that stays on too, and says that it does', async () => {
        const { text } = await show(withStayingLamp());

        expect(text('[data-house-empty="calm"]')).toBe('All quietEverything closed, 1 light stays on');
    });

    it.each<[string, HouseScene, string]>([
        ['a device has not answered', { before: one => one.silence('demo.0.lock') }, 'Reading the devices …'],
        ['nothing is set up', { list: null }, 'Not set up yet'],
        ['the list is none', { list: 'no list' }, 'Device list not readable'],
        ['the list is of a newer version', { list: { ...DEMO_HOUSE, version: NEWER_VERSION } }, 'Incomplete'],
        ['there is nothing it could list', { list: NO_KIND }, 'No windows, doors or lamps set up'],
    ])('is not „Ruhe“ while %s', async (_why, scene, said) => {
        const { container, text } = await show(scene);

        expect(text('[data-house-empty=""]')).toContain(said);
        expect(container.textContent).not.toContain('All quiet');
    });

    it('is not „Ruhe“ without a connection', async () => {
        const { server, text } = await show();
        await server.disconnect();

        expect(text('[data-house-empty=""]')).toBe('No connection to ioBroker');
    });
});

describe('a lock nobody has checked', () => {
    it('stands in the list without a button, and the widget says why', async () => {
        const { titles, button, text } = await show({
            list: withUncheckedLock(DEMO_HOUSE),
            values: { 'demo.0.lock': 'LOCKED' },
        });

        expect(titles()).toEqual(['Front door']);
        expect(button('Front door')).toBeNull();
        expect(text('[data-house-note]')).toBe(
            'Not operated yet: Lock (Porch). Check it at the door and confirm it under “Set up house”.',
        );
    });
});

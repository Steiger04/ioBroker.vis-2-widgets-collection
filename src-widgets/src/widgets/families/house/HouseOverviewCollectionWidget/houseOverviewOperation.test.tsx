/**
 * Operating the widget „Haus“ (ADR-0147): a tap or a key on a room, the front door and the button „Alles aus“, and
 * what the widget says about it. What is allowed at all is the family's (`shared/houseOperation.test`).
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
    NEWER_VERSION,
} from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import type { DeviceList } from '@/widgets/families/house/shared/deviceList';

import HouseOverviewCollectionWidget from './HouseOverviewCollectionWidget';

beforeEach(() => {
    speak('en');
    vi.useFakeTimers();
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const HOUSE: DeviceList = {
    ...DEMO_HOUSE,
    unlockAllowed: true,
    rooms: [
        { id: 'galley', name: 'Galley', places: { house: 'lowerLeft' } },
        { id: 'library', name: 'Library', places: { house: 'attic' } },
        { id: 'porch', name: 'Porch', places: { house: 'cellar' } },
    ],
};

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

interface Shown {
    container: HTMLElement;
    server: HouseServer;
    place: (id: string) => Element;
    door: () => Element;
    button: () => HTMLElement;
    note: () => string | undefined;
    said: () => string | undefined;
    tap: (element: Element) => Promise<void>;
    press: (element: Element, key: string, more?: KeyboardEventInit) => Promise<boolean>;
    written: () => unknown[];
}

async function show(scene: HouseScene = {}): Promise<Shown> {
    const { container, server } = await mountHouseWidget(HouseOverviewCollectionWidget, { list: HOUSE, ...scene });
    const one = (selector: string): HTMLElement => container.querySelector(selector) as HTMLElement;
    return {
        container,
        server,
        place: id => one(`[data-house-place="${id}"]`),
        door: () => one('[data-house-door]'),
        button: () => one('[data-house-action]'),
        note: () => container.querySelector('[data-house-note]')?.textContent ?? undefined,
        said: () => container.querySelector('[aria-live="polite"]')?.textContent ?? undefined,
        tap: async element => {
            act(() => void element.dispatchEvent(new MouseEvent('click', { bubbles: true })));
            await settled();
        },
        press: async (element, key, more) => {
            const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more });
            act(() => void element.dispatchEvent(event));
            await settled();
            return event.defaultPrevented;
        },
        written: () => server.writes.map(({ id, value }) => [id, value]),
    };
}

const labelOf = (element: Element): string | null => element.getAttribute('aria-label');

describe('a room in the picture', () => {
    it('switches its light, and says before what it will do', async () => {
        const { place, tap, written } = await show();
        expect(place('lowerLeft').getAttribute('role')).toBe('button');
        expect(labelOf(place('lowerLeft'))).toBe('Galley: no smoke, light off, window closed. Turn on the light');

        await tap(place('lowerLeft'));
        expect(written()).toEqual([['demo.0.lantern', true]]);
        expect(labelOf(place('lowerLeft'))).toBe('Galley: no smoke, light on, window closed. Turn off the light');
    });

    it('takes the tap on its name too', async () => {
        const { container, tap, written } = await show();
        const name = [...container.querySelectorAll('[data-house-label]')].find(one => one.textContent === 'Galley')!;
        await tap(name);

        expect(written()).toEqual([['demo.0.lantern', true]]);
    });

    it.each(['Enter', ' '])('takes the key „%s“ once, however long it is held', async key => {
        const { place, press, written } = await show();
        const prevented = await press(place('lowerLeft'), key);
        await pass(600);
        await press(place('lowerLeft'), key, { repeat: true });

        expect(prevented).toBe(true);
        expect(written()).toEqual([['demo.0.lantern', true]]);
    });

    it.each<[string, string, HouseScene]>([
        [
            'write-protected',
            'light on',
            { before: server => server.holdObject('demo.0.lantern', { name: 'x', write: false }) },
        ],
        [
            'to stay on',
            'Lantern on',
            {
                list: {
                    ...HOUSE,
                    devices: HOUSE.devices.map(one => (one.id === 'lantern' ? { ...one, staysOn: true } : one)),
                },
            },
        ],
    ])('whose only lamp is %s shows it, but is no button', async (_case, light, scene) => {
        const { container, place, tap, written } = await show({ ...scene, values: { 'demo.0.lantern': true } });

        expect(place('lowerLeft').getAttribute('role')).toBe('img');
        expect(place('lowerLeft').getAttribute('tabindex')).toBe('-1');
        expect(labelOf(place('lowerLeft'))).toBe(`Galley: no smoke, ${light}, window closed`);
        await tap(place('lowerLeft'));
        await tap([...container.querySelectorAll('[data-house-label]')].find(one => one.textContent === 'Galley')!);
        expect(written()).toEqual([]);
    });

    it('can not go dark while there is smoke, but stays a button', async () => {
        const { place, press, tap, written } = await show({
            values: { 'demo.0.lantern': true, 'demo.0.detector': true },
        });

        expect(place('lowerLeft').getAttribute('role')).toBe('button');
        expect(place('lowerLeft').getAttribute('aria-disabled')).toBe('true');
        expect(labelOf(place('lowerLeft'))).toBe('Galley: smoke, light on, window closed');
        await tap(place('lowerLeft'));
        await press(place('lowerLeft'), 'Enter');
        expect(written()).toEqual([]);
    });
});

describe('the front door in the picture', () => {
    it('is locked by a tap, and asks before it is unlocked', async () => {
        const { door, tap, press, written } = await show({
            values: { 'demo.0.lock': 'UNLOCKED' },
            box: { width: 320, height: 300 },
        });
        expect(labelOf(door())).toBe('Front door: unlocked. Lock');
        await tap(door());
        expect(written()).toEqual([['demo.0.lock', 'LOCKED']]);
        expect(labelOf(door())).toBe('Front door: locked. Unlock');

        await pass(600);
        await press(door(), 'Enter');
        // A dialog of the page: as large as it needs, however small the widget is.
        const question = document.querySelector('body > [data-house-question]');
        expect(question?.textContent).toContain('Unlock the front door?');
        expect(written()).toHaveLength(1);
    });

    it('is no button without the permission', async () => {
        const { door, tap, written } = await show({ list: { ...HOUSE, unlockAllowed: false } });

        expect(door().getAttribute('role')).toBe('img');
        expect(labelOf(door())).toBe('Front door: locked');
        await tap(door());
        expect(written()).toEqual([]);
        expect(document.querySelector('[data-house-question]')).toBeNull();
    });

    it('goes on saying „unlocked“ until the lock reports that it is locked', async () => {
        const { door, server, tap } = await show({
            values: { 'demo.0.lock': 'UNLOCKED' },
            before: ioBroker => ioBroker.mute('demo.0.lock'),
        });
        await tap(door());
        await pass(10_000);
        expect(labelOf(door())).toBe('Front door: unlocked');

        await server.report('demo.0.lock', 'LOCKED');
        expect(labelOf(door())).toBe('Front door: locked. Unlock');
    });
});

describe('the button „All off“', () => {
    const ON = { 'demo.0.lantern': true, 'demo.0.reading': 35, 'demo.0.lock': 'UNLOCKED' };

    it('takes a row of quick taps for one: the light does not come on again', async () => {
        const { button, tap, written } = await show({ values: { 'demo.0.lantern': true } });
        for (let time = 0; time < 12; time++) {
            await tap(button());
            await pass(300);
        }

        expect(button().textContent).toBe('Undo');
        expect(written()).toEqual([['demo.0.lantern', false]]);
    });

    it('switches everything off and locks the door, then offers to undo it', async () => {
        const { button, tap, written, said, server } = await show({ values: ON });
        expect(button().textContent).toBe('All off');
        button().focus();
        await tap(button());
        await pass(1_000);

        expect(written()).toEqual([
            ['demo.0.lantern', false],
            ['demo.0.reading', 0],
            ['demo.0.lock', 'LOCKED'],
        ]);
        expect(said()).toBe('2 lights: off. Front door: locked');
        expect(button().textContent).toBe('Undo');
        expect(document.activeElement).toBe(button());

        server.writes.splice(0);
        await tap(button());
        await pass(1_000);
        expect(written()).toEqual([
            ['demo.0.lantern', true],
            ['demo.0.reading', 35],
        ]);
        expect(button().textContent).toBe('All off');
    });

    it.each<[string, HouseScene, string]>([
        ['all is off and locked', {}, 'All is off'],
        ['there is smoke', { values: { ...ON, 'demo.0.detector': true } }, 'Light stays on'],
        [
            'a lamp is not readable and write-protected',
            {
                values: { 'demo.0.lantern': undefined },
                before: server => server.holdObject('demo.0.lantern', { name: 'x', write: false }),
            },
            'All off',
        ],
        ['part of the list is not understood', { list: { ...HOUSE, version: NEWER_VERSION } }, 'All off'],
        ['there is no list', { list: null }, 'All off'],
    ])('does nothing while %s, and says so', async (_case, scene, label) => {
        const { button, tap, written } = await show(scene);

        expect(button().textContent).toBe(label);
        expect(button().getAttribute('aria-disabled')).toBe('true');
        expect((button() as HTMLButtonElement).disabled).toBe(false);
        await tap(button());
        expect(written()).toEqual([]);
    });

    it('does nothing without a connection', async () => {
        const { button, server } = await show({ values: ON });
        await server.disconnect();

        expect(button().textContent).toBe('All off');
        expect(button().getAttribute('aria-disabled')).toBe('true');
    });

    it('names a lamp that does not react, and can be tapped again', async () => {
        const { button, note, said, server, tap } = await show({
            values: ON,
            before: ioBroker => ioBroker.mute('demo.0.reading'),
        });
        await tap(button());
        await pass(6_000);

        expect(note()).toBe('No response: Reading lamp (Library)');
        expect(said()).toBe('1 light: off. Front door: locked. No response: Reading lamp (Library)');

        await server.report('demo.0.reading', 0);
        expect(note()).toBeUndefined();
    });

    it.each([
        ['beside the counters', { width: 920, height: 560 }, ''],
        ['in a row of its own', { width: 640, height: 560 }, '1/-1'],
    ])('stands %s', async (_case, box, column) => {
        const { button } = await show({ box });

        expect(getComputedStyle(button().parentElement!).gridColumn).toBe(column);
    });
});

describe('a lock nobody has checked', () => {
    it('is shown and not operated, and the widget says why', async () => {
        const { door, tap, button, note, written } = await show({
            list: withUncheckedLock(HOUSE),
            values: { 'demo.0.lantern': true },
        });

        expect(note()).toBe(
            'Not operated yet: Lock (Porch). Check it at the door and confirm it under “Set up house”.',
        );
        expect(door().getAttribute('role')).not.toBe('button');
        await tap(door());
        await tap(button());
        await pass(5_000);
        expect(written()).toEqual([['demo.0.lantern', false]]);
    });
});

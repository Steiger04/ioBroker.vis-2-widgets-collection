/**
 * The widget „Haustür“ (ADR-0147): whether one can go, what is still open, what it says of the door, and the picture.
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
    withStayingLamp,
    NEWER_VERSION,
} from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import type { DeviceKind, DeviceList } from '@/widgets/families/house/shared/deviceList';

import HouseFrontDoorCollectionWidget from './HouseFrontDoorCollectionWidget';

beforeEach(() => {
    speak('en');
    vi.useFakeTimers();
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const VOLL = { width: 432, height: 568 };
const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** The demo house with some of its devices only. */
const only = (...kinds: readonly DeviceKind[]): DeviceList => ({
    ...DEMO_HOUSE,
    unlockAllowed: true,
    devices: DEMO_HOUSE.devices.filter(({ kind }) => kinds.includes(kind)),
});

interface Shown {
    container: HTMLElement;
    server: HouseServer;
    /** What is said of going: what it is, the word and the text. */
    farewell: () => (string | null | undefined)[];
    second: () => string | undefined;
    chip: () => string | undefined;
    /** The button of the next step; nothing where there is none. */
    next: () => HTMLElement | null;
    tap: (element: HTMLElement) => Promise<void>;
    entry: () => Element;
}

async function show(scene: HouseScene = {}): Promise<Shown> {
    const { container, server } = await mountHouseWidget(HouseFrontDoorCollectionWidget, { box: VOLL, ...scene });
    await pass(600);
    const textOf = (selector: string): string | undefined =>
        container.querySelector(selector)?.textContent ?? undefined;
    return {
        container,
        server,
        farewell: () => {
            const words = container.querySelector('[data-house-farewell-says]')!;
            const says = words.getAttribute('data-house-farewell-says');
            return says === 'message'
                ? [says, words.textContent]
                : [says, textOf('[data-house-word]'), textOf('[data-house-farewell-text]')];
        },
        second: () => textOf('[data-heating-head-second]'),
        chip: () => textOf('[data-heating-chip]'),
        next: () => container.querySelector<HTMLElement>('[data-house-action]'),
        tap: async element => {
            act(() => void element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })));
            await settled();
        },
        entry: () => container.querySelector('[data-house-entry]')!,
    };
}

describe('„Geh ruhig“', () => {
    it('stands there when everything is closed and off, as every device has said', async () => {
        const { farewell, second, chip } = await show();

        expect(farewell()).toEqual(['calm', 'You can go', 'Everything closed, everything off']);
        expect([second(), chip()]).toEqual(['Locked', 'All closed']);
    });

    it('names the lamp that stays on, and lets one go all the same', async () => {
        const { farewell } = await show(withStayingLamp());

        expect(farewell()).toEqual(['calm', 'You can go', 'Everything closed, 1 light stays on']);
    });

    it.each<[string, HouseScene, string]>([
        [
            'windows and lamps',
            {
                values: {
                    'demo.0.porthole': 1,
                    'demo.0.skylight': true,
                    'demo.0.reading': 40,
                    'demo.0.lock': 'UNLOCKED',
                },
            },
            'Windows open: Galley and Library. Light on: Library',
        ],
        ['the front door alone', { values: { 'demo.0.lock': 'UNLOCKED' } }, 'Only the front door is left to lock'],
        ['a window that is not readable', { values: { 'demo.0.porthole': 7 } }, 'Not readable: Porthole (Galley)'],
        [
            'a lock that is not readable, and a lamp',
            { values: { 'demo.0.lock': undefined, 'demo.0.lantern': true } },
            'Not readable: Lock (Porch). Light on: Galley',
        ],
        [
            'a lamp that has confirmed nothing',
            { before: server => server.hold('demo.0.lantern', false, { ack: false }) },
            'Not confirmed: Lantern (Galley)',
        ],
        [
            'a smoke detector that says nothing',
            { values: { 'demo.0.detector': undefined } },
            'Not readable: Detector (Galley)',
        ],
        [
            'a list that is not complete',
            { list: { ...DEMO_HOUSE, version: NEWER_VERSION } },
            'The device list comes from a newer version of the adapter. Update the adapter to see all of it.',
        ],
    ])('is „Moment noch“ with %s', async (_what, scene, said) => {
        const { farewell } = await show(scene);

        expect(farewell()).toEqual(['wait', 'One moment', said]);
    });

    it.each<[string, HouseScene, string]>([
        ['a device has not answered', { before: one => one.silence('demo.0.skylight') }, 'Reading the devices …'],
        ['the list can not be read', { list: 'no list' }, 'Device list not readable'],
        ['nobody has set the house up', { list: { ...DEMO_HOUSE, devices: [] } }, 'Not set up yet'],
        ['there is nothing but a smoke detector', { list: only('smoke') }, 'No windows, doors or lamps set up'],
    ])('is not said while %s', async (_what, scene, said) => {
        const { farewell } = await show(scene);
        const [says, text] = farewell();

        expect(says).toBe('message');
        expect(text).toContain(said);
    });

    it('is taken back when the connection is lost: no word, and no button that does anything', async () => {
        const { server, farewell, next, second, entry } = await show({ list: only('window', 'lock', 'light') });
        await server.disconnect();

        expect(farewell()).toEqual(['message', 'No connection to ioBroker']);
        expect(second()).toBe('No connection');
        expect([next()!.textContent, next()!.getAttribute('aria-disabled')]).toEqual(['No connection', 'true']);
        expect(entry().getAttribute('data-house-entry')).toBe('unknown');
    });
});

describe('the front door', () => {
    it('is only named „Locked“ where the list does not allow to unlock it', async () => {
        const { next, tap, server } = await show();
        expect([next()!.textContent, next()!.getAttribute('aria-disabled')]).toEqual(['Locked', 'true']);
        await tap(next()!);

        expect(document.querySelector('[data-house-question]')).toBeNull();
        expect(server.writes).toEqual([]);
        expect(next()!.textContent).not.toContain('Unlock');
    });

    it('is locked also when a lamp did not react, which is named; the lamp comes after it', async () => {
        const { server, farewell, next, tap } = await show({
            values: { 'demo.0.lantern': true, 'demo.0.reading': 40, 'demo.0.lock': 'UNLOCKED' },
            before: one => one.mute('demo.0.lantern'),
        });
        await tap(next()!);
        await pass(6000);
        await pass(600);
        expect(farewell()[2]).toBe('No response: Lantern (Galley). Light on: Galley');
        expect(next()!.textContent).toBe('Lock');

        await tap(next()!);
        await pass(1000);
        expect(server.writes.map(({ id }) => id)).toEqual(['demo.0.lantern', 'demo.0.reading', 'demo.0.lock']);
        expect(next()!.textContent).toBe('Turn off 1 light');
    });

    it('can be locked where its lock reports nothing readable', async () => {
        const { next } = await show({ values: { 'demo.0.lock': 'JAMMED' } });

        expect(next()!.textContent).toBe('Lock');
    });
});

describe('a house without a lock', () => {
    const NO_LOCK = only('window', 'light', 'smoke');

    it('says what there is to say of windows and light, and nothing of a door', async () => {
        const { farewell, second, chip, next, entry } = await show({ list: NO_LOCK });

        expect(farewell()).toEqual(['calm', 'You can go', 'No window open. No light on']);
        expect([second(), chip()]).toEqual([undefined, undefined]);
        expect(next()!.textContent).toBe('All is off');
        expect(entry().getAttribute('aria-label')).toBeNull();
    });

    it('does not call a lamp that stays on off', async () => {
        const { farewell, next } = await show(withStayingLamp(NO_LOCK));

        expect(farewell()).toEqual(['calm', 'You can go', 'No window open. 1 light stays on']);
        expect(next()!.textContent).toBe('The rest is off');
    });

    it('turns the lamps off and ends there', async () => {
        const { server, next, tap } = await show({ list: NO_LOCK, values: { 'demo.0.lantern': true } });
        expect(next()!.textContent).toBe('Turn off 1 light');
        await tap(next()!);
        await pass(1000);

        expect(server.writes.map(({ id }) => id)).toEqual(['demo.0.lantern']);
        expect([next()!.textContent, next()!.getAttribute('aria-disabled')]).toEqual(['All is off', 'true']);
    });

    it('has no button where there is no lamp either', async () => {
        const { farewell, next } = await show({ list: only('window') });

        expect(farewell()).toEqual(['calm', 'You can go', 'No window open']);
        expect(next()).toBeNull();
    });

    it('does not say that all is off while a lamp has confirmed nothing', async () => {
        const { next } = await show({
            list: NO_LOCK,
            before: server => server.hold('demo.0.lantern', false, { ack: false }),
        });

        expect(next()!.textContent).toBe('1 lamp has confirmed nothing');
    });

    it('does not say that all is off on a list with gaps', async () => {
        const { next } = await show({ list: { ...NO_LOCK, version: NEWER_VERSION } });

        expect(next()!.textContent).toBe('Incomplete');
    });

    it('does not say that all is off while a lamp is not readable', async () => {
        const { next } = await show({ list: NO_LOCK, values: { 'demo.0.lantern': undefined } });

        expect(next()!.textContent).toBe('1 device reports nothing readable');
    });
});

describe('smoke', () => {
    const SMOKE = { 'demo.0.detector': true, 'demo.0.lantern': true, 'demo.0.lock': 'UNLOCKED' };

    it('sends everybody out, with the room and the number, and is read aloud at once', async () => {
        const { container, farewell, chip, next } = await show({ values: SMOKE });

        expect(farewell()).toEqual(['smoke', 'Get out', 'Smoke: Galley. Call 112 once you are outside.']);
        expect(container.querySelector('[role="alert"]')!.textContent).toContain('Get out');
        expect(chip()).toBe('Smoke');
        expect([next()!.textContent, next()!.getAttribute('aria-disabled')]).toEqual(['Light stays on', 'true']);
    });

    it('is still said without a connection', async () => {
        const { server, farewell } = await show({ values: SMOKE });
        await server.disconnect();

        expect(farewell()[0]).toBe('smoke');
    });

    it('lets a locked door be unlocked for who comes to help, where that is allowed', async () => {
        const { next } = await show({
            list: { ...DEMO_HOUSE, unlockAllowed: true },
            values: { ...SMOKE, 'demo.0.lock': 'LOCKED' },
        });

        expect(next()!.textContent).toBe('Unlock');
    });
});

describe('the picture', () => {
    const shown = (entry: Element): (string | null)[] =>
        ['data-house-entry', 'data-lit', 'data-lamp'].map(one => entry.getAttribute(one));

    it('shows the lock, the light in the house and the lamp for who may go', async () => {
        const { server, entry } = await show();
        expect(shown(entry())).toEqual(['locked', 'false', 'true']);
        expect(entry().getAttribute('aria-label')).toBe('Front door: locked');

        await server.report('demo.0.lantern', true);
        await server.report('demo.0.lock', 'UNLOCKED');
        expect(shown(entry())).toEqual(['unlocked', 'true', 'false']);
        expect(entry().getAttribute('aria-label')).toBe('Front door: unlocked');
    });

    it('does nothing when it is tapped', async () => {
        const { server, entry, tap } = await show({ values: { 'demo.0.lock': 'UNLOCKED' } });
        await tap(entry() as HTMLElement);

        expect(server.writes).toEqual([]);
    });
});

describe('a lock nobody has checked', () => {
    const list = withUncheckedLock({ ...DEMO_HOUSE, unlockAllowed: true });

    it.each([
        [
            'unlocked',
            'LOCKED',
            'wait',
            'Unlocked',
            'Not operated yet: Lock (Porch). Check it at the door and confirm it under “Set up house”.',
        ],
        [
            'locked',
            'UNLOCKED',
            'calm',
            'Locked',
            'Everything closed, everything off. Not operated yet: Lock (Porch). Check it at the door and confirm it under “Set up house”.',
        ],
    ])('has no button while it is %s, and the widget says why', async (_is, value, says, label, text) => {
        const { farewell, next, server } = await show({ list, values: { 'demo.0.lock': value } });

        expect(farewell()[0]).toBe(says);
        expect(farewell()[2]).toBe(text);
        expect(next()!.textContent).toBe(label);
        act(() => next()!.click());
        await pass(1_000);
        expect(server.writes).toEqual([]);
        expect(document.querySelector('[role="dialog"]')).toBeNull();
    });
});

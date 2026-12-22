/**
 * The widget „Gute Nacht“ at the widget seam (ADR-0147): what it says and shows of the house before sleep, what is read
 * aloud, and what a tap on the moon or the button does. Safety first: neither the word nor the moon may be calmer than
 * the house is. What an operation is allowed at all is the family's (`shared/houseOperation.test`).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ruleValue } from '@/testing/cssRules';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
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
import { pictureBox, picturesLoaded, studioStandIn } from '@/testing/studioStandIn';
import type { DeviceKind, DeviceList } from '@/widgets/families/house/shared/deviceList';

import HouseGoodNightCollectionWidget from './HouseGoodNightCollectionWidget';
import { HOUSE_GOOD_NIGHT_START } from './houseGoodNightPlan';

installDialogBoxObserver({ box: () => HOUSE_GOOD_NIGHT_START.dialogSize });

beforeEach(() => {
    speak('en');
    vi.useFakeTimers();
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

/** The demo house with its rooms in the picture. */
const HOUSE: DeviceList = {
    ...DEMO_HOUSE,
    unlockAllowed: true,
    rooms: DEMO_HOUSE.rooms.map((room, index) => ({
        ...room,
        places: { house: ['lowerLeft', 'attic', 'cellar'][index] },
    })),
};
const VOLL = { width: 408, height: 512 };
const EINFACH = { width: 340, height: 180 };
const BURNING = { 'demo.0.lantern': true, 'demo.0.reading': 35 };
const ALL_OPEN = { ...BURNING, 'demo.0.lock': 'UNLOCKED', 'demo.0.porthole': 1, 'demo.0.skylight': true };

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

const without = (...kinds: DeviceKind[]): DeviceList => ({
    ...HOUSE,
    devices: HOUSE.devices.filter(({ kind }) => !kinds.includes(kind)),
});

interface Shown {
    container: HTMLElement;
    server: HouseServer;
    text: (selector: string) => string | undefined;
    word: () => string | undefined;
    line: () => string | undefined;
    moon: () => Element;
    /** How much of the moon is lit: 1 is full. */
    lit: () => number;
    button: () => HTMLElement;
    tap: (element: Element) => Promise<void>;
    written: () => unknown[];
}

async function show(scene: HouseScene = {}): Promise<Shown> {
    const { container, server } = await mountHouseWidget(HouseGoodNightCollectionWidget, {
        list: HOUSE,
        box: VOLL,
        ...scene,
    });
    const one = (selector: string): HTMLElement => container.querySelector(selector) as HTMLElement;
    const text = (selector: string): string | undefined => one(selector)?.textContent ?? undefined;
    return {
        container,
        server,
        text,
        word: () => text('[data-house-word]'),
        line: () => text('[data-house-word-line]'),
        moon: () => one('[data-house-moon]'),
        lit: () => Number(one('[data-house-moon]').getAttribute('data-house-moon')),
        button: () => one('[data-house-action]'),
        tap: async element => {
            act(() => void element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })));
            await settled();
        },
        written: () => server.writes.map(({ id, value }) => [id, value]),
    };
}

const labelOf = (element: Element): string | null => element.getAttribute('aria-label');

describe('„Sleep well“ and the full moon', () => {
    it('stand there when every device has reported that it is closed or off', async () => {
        const { word, line, lit, button } = await show();

        expect(word()).toBe('Sleep well');
        expect(line()).toBe('Everything closed, everything off');
        expect(lit()).toBe(1);
        expect(button().textContent).toBe('All is off');
    });

    it.each([
        ['Voll', VOLL],
        ['Einfach', EINFACH],
    ])('are not cut off at the bottom in %s', async (_stage, box) => {
        const { container } = await show({ box });
        const word = container.querySelector('[data-house-word]') as Element;
        const em = (property: string): number => parseFloat(ruleValue(word, property) ?? '0');

        // A „g“ reaches 0.3 em below its baseline in the fonts of the themes, which lies 0.95 em below the top of a line.
        expect(ruleValue(word, 'overflow')).toBe('hidden');
        expect(em('line-height') + em('padding-bottom')).toBeGreaterThanOrEqual(1.25);
        // It takes no more room for that than the plan counts.
        expect([em('margin-top'), em('margin-bottom')]).toEqual([-em('padding-top'), -em('padding-bottom')]);
    });

    it('stand there with a lamp that stays on too, which is named', async () => {
        const { word, line, lit, button } = await show(withStayingLamp(HOUSE));

        expect([word(), line(), lit()]).toEqual(['Sleep well', 'Everything closed, 1 light stays on', 1]);
        expect(button().textContent).toBe('The rest is off');
    });

    it.each<[string, HouseScene, string, string | undefined]>([
        [
            'a device without a value',
            { values: { 'demo.0.porthole': undefined } },
            'Not certain',
            '1 device reports nothing readable',
        ],
        [
            'a silent smoke detector',
            { values: { 'demo.0.detector': undefined } },
            'Not certain',
            '1 device reports nothing readable',
        ],
        [
            'a lock that reports what nobody knows',
            { values: { 'demo.0.lock': 'JAMMED' } },
            'Not certain',
            '1 device reports nothing readable · Tap the moon: lock the front door',
        ],
        [
            'a device that has not answered yet',
            { before: server => server.silence('demo.0.porthole') },
            '–',
            'Reading the devices …',
        ],
        [
            'a lamp that has confirmed nothing',
            { before: server => server.hold('demo.0.lantern', false, { ack: false }) },
            'Not certain',
            '1 lamp has confirmed nothing',
        ],
        ['a list of a newer version', { list: { ...HOUSE, version: NEWER_VERSION } }, 'Not certain', 'Incomplete'],
        [
            'a list with an entry that is no device',
            { list: { ...HOUSE, devices: [...HOUSE.devices, { id: 'x' }] } as unknown as DeviceList },
            'Not certain',
            'Incomplete',
        ],
        ['an open window', { values: { 'demo.0.porthole': 2 } }, 'Almost done', '1 window open: Galley'],
        [
            'an open window beside what nobody can read: that goes first',
            { values: { 'demo.0.porthole': 2, 'demo.0.detector': undefined } },
            'Not certain',
            '1 not readable · 1 window open: Galley',
        ],
        [
            'a lamp to turn off beside what nobody can read',
            { values: { 'demo.0.lantern': true, 'demo.0.porthole': 2, 'demo.0.detector': undefined } },
            'Not certain',
            '1 not readable · 1 window open: Galley · Tap the moon: lights off',
        ],
        [
            'an open window on a list with gaps',
            { list: { ...HOUSE, version: NEWER_VERSION }, values: { 'demo.0.porthole': 2 } },
            'Not certain',
            'Incomplete · 1 window open: Galley',
        ],
    ])('do not with %s', async (_case, scene, said, why) => {
        const { word, line, lit } = await show(scene);

        expect(word()).toBe(said);
        expect(line()).toBe(why);
        expect(lit()).toBeLessThan(0.9);
    });

    it.each<[string, HouseScene, string]>([
        ['no device', { list: { ...HOUSE, devices: [] } }, 'Not set up yet'],
        ['a list that is none', { list: 'no list' }, 'Device list not readable'],
        [
            'only detectors and sensors',
            { list: without('window', 'lock', 'light') },
            'No windows, doors or lamps set up',
        ],
    ])('do not with %s: the message says so', async (_case, scene, title) => {
        const { container, word, text } = await show(scene);

        expect(text('[data-house-picture]')).toContain(title);
        expect(word()).toBeUndefined();
        expect(container.querySelector('[data-house-moon="1"]')).toBeNull();
    });

    it('go when the connection is lost: nothing of the moon is lit', async () => {
        const { server, word, line, lit, moon } = await show();
        await server.disconnect();

        expect(word()).toBe('Not certain');
        expect(line()).toBe('No connection to ioBroker');
        expect(lit()).toBe(0);
        expect(labelOf(moon())).toMatch(/^No connection to ioBroker\. /);
    });
});

describe('the moon', () => {
    it('is the fuller the less is open', async () => {
        const { server, lit } = await show({ values: ALL_OPEN });
        const seen = [lit()];
        for (const [id, value] of [
            ['demo.0.lantern', false],
            ['demo.0.reading', 0],
            ['demo.0.lock', 'LOCKED'],
            ['demo.0.porthole', 0],
            ['demo.0.skylight', false],
        ] as const) {
            await server.report(id, value);
            seen.push(lit());
        }

        expect(seen.every((share, index) => !index || share > seen[index - 1])).toBe(true);
        expect(seen.at(-2)).toBeLessThan(0.9);
        expect(seen.at(-1)).toBe(1);
    });

    it('says what a tap does, what is open, and that it is no moon phase', async () => {
        const { moon } = await show({ values: { ...ALL_OPEN, 'demo.0.skylight': false } });

        expect(moon().getAttribute('role')).toBe('button');
        expect(moon().getAttribute('tabindex')).toBe('0');
        expect(labelOf(moon())).toBe(
            '4 left: 1 window · Front door · 2 lights. ' +
                'The moon shows how much is still open, not the phase of the moon. ' +
                'Turn off the lights and lock the front door',
        );
    });

    it.each<[string, HouseScene, string, string]>([
        ['only lamps are on', { values: BURNING }, 'Turn off the lights', 'Tap the moon: lights off'],
        [
            'only the front door is left',
            { values: { 'demo.0.lock': 'UNLOCKED' } },
            'Lock the front door',
            'Tap the moon: lock the front door',
        ],
    ])('names no more than it does while %s', async (_case, scene, aloud, said) => {
        const { moon, line } = await show(scene);

        expect(labelOf(moon())).toMatch(new RegExp(`\\. ${aloud}$`));
        expect(line()).toBe(said);
    });

    it('promises nothing about a front door that has not answered yet', async () => {
        const { moon, line } = await show({
            values: BURNING,
            before: server => server.silence('demo.0.lock'),
        });
        await pass(200);

        expect(labelOf(moon())).toMatch(/\. Turn off the lights$/);
        expect(line()).toBe('Tap the moon: lights off');
    });

    it('turns off the lamps one after the other and then locks the front door', async () => {
        const { moon, tap, written, word, line, lit, text } = await show({
            values: ALL_OPEN,
            before: server => server.mute('demo.0.lantern'),
        });
        expect(word()).toBe('Soon dark');
        expect(line()).toBe('Tap the moon: lights off, lock the front door');
        const before = lit();
        await tap(moon());
        expect(written()).toEqual([['demo.0.lantern', false]]);
        expect(moon().getAttribute('aria-disabled')).toBe('true');

        await pass(1_000);
        expect(written()).toEqual([
            ['demo.0.lantern', false],
            ['demo.0.reading', 0],
            ['demo.0.lock', 'LOCKED'],
        ]);
        expect(lit()).toBeGreaterThan(before);

        await pass(6_000);
        expect(text('[data-house-note]')).toBe('No response: Lantern (Galley)');
        expect(word()).toBe('Soon dark');
    });

    it('then says which windows are left', async () => {
        const { container, moon, tap, word, line, text } = await show({ values: ALL_OPEN });
        await tap(moon());
        await pass(2_000);

        expect(word()).toBe('Almost done');
        expect(line()).toBe('2 windows open: Galley, Library');
        expect(text('[aria-live]')).toBe('2 lights: off. Front door: locked');
        // The focus stays where it was.
        expect(moon().getAttribute('role')).toBe('img');
        expect(container.contains(moon())).toBe(true);
    });

    it('takes a second tap, during it or after, for nothing else: no undo, no unlocking', async () => {
        const { moon, tap, written } = await show({ values: { ...BURNING, 'demo.0.lock': 'UNLOCKED' } });
        for (let time = 0; time < 12; time++) {
            await tap(moon());
            await pass(150);
        }

        expect(written()).toEqual([
            ['demo.0.lantern', false],
            ['demo.0.reading', 0],
            ['demo.0.lock', 'LOCKED'],
        ]);
        expect(document.querySelector('[data-house-question]')).toBeNull();
    });

    it('never unlocks, also where that is allowed', async () => {
        const { moon, tap, written } = await show();
        await tap(moon());

        expect(moon().getAttribute('role')).toBe('img');
        expect(written()).toEqual([]);
        expect(document.querySelector('[data-house-question]')).toBeNull();
    });
});

describe('the button', () => {
    it('does the same as the moon, then takes it back: the lamps, not the door', async () => {
        const { button, server, tap, written } = await show({
            values: { ...BURNING, 'demo.0.lock': 'UNLOCKED' },
        });
        expect(button().textContent).toBe('Good night');
        expect(labelOf(button())).toBe('Good night: Turn off the lights and lock the front door');
        await tap(button());
        await pass(1_500);
        expect(written()).toHaveLength(3);
        expect(button().textContent).toBe('Undo');

        server.writes.splice(0);
        await tap(button());
        await pass(1_500);
        expect(written()).toEqual([
            ['demo.0.lantern', true],
            ['demo.0.reading', 35],
        ]);
    });

    it('takes a row of quick taps for one: the light does not come on again', async () => {
        const { button, tap, written } = await show({ values: { 'demo.0.lantern': true } });
        for (let time = 0; time < 12; time++) {
            await tap(button());
            await pass(300);
        }
        expect(button().textContent).toBe('Undo');
        expect(written()).toEqual([['demo.0.lantern', false]]);

        await pass(600);
        await tap(button());
        expect(written()).toHaveLength(2);
    });

    it('has nothing to undo for the second tap of a double one', async () => {
        const { button, tap, written } = await show({ values: { 'demo.0.lantern': true } });
        await tap(button());
        await tap(button());

        expect(written()).toEqual([['demo.0.lantern', false]]);
    });
});

describe('smoke', () => {
    const SMOKE = { ...ALL_OPEN, 'demo.0.detector': true };

    it('comes before everything: the light stays on and the moon dark', async () => {
        const { button, lit, moon, tap, text, word, written } = await show({ values: SMOKE });

        expect(text('[role="alert"]')).toBe('Smoke: GalleyGet out, call 112.');
        expect(word()).toBeUndefined();
        expect(lit()).toBe(0);
        expect(button().textContent).toBe('Light stays on');
        await tap(moon());
        await tap(button());
        expect(written()).toEqual([]);
    });

    it('leaves the moon dark when nothing is open', async () => {
        expect((await show({ values: { 'demo.0.detector': true } })).lit()).toBe(0);
    });

    it('is all that Einfach shows', async () => {
        const { container, text } = await show({ values: SMOKE, box: EINFACH });

        expect(text('[role="alert"]')).toBe('Smoke: GalleyGet out, call 112.');
        expect(container.querySelector('[data-house-moon]')).toBeNull();
    });
});

describe('the picture', () => {
    const NOON = { latitude: 50, longitude: 10 };

    it('is the house at night at noon too, says so, and each of its rooms', async () => {
        vi.setSystemTime(Date.UTC(2026, 5, 21, 11));
        const { container } = await show({ values: BURNING, location: NOON });

        expect(container.querySelector('[data-house-sky]')?.getAttribute('data-house-sky')).toBe('night');
        expect(container.querySelector('[data-house-sun]')).toBeNull();
        expect(labelOf(container.querySelector('[data-house-picture] [role="group"]')!)).toBe(
            'Picture of the house at night, whatever the hour',
        );
        expect(labelOf(container.querySelector('[data-house-place="attic"]')!)).toBe(
            'Library: light on, window closed',
        );
        expect(container.querySelector('.house-label')).toBeNull();
    });

    it('operates nothing but the moon: the rooms are too small to be hit', async () => {
        const { container } = await show({ values: BURNING });

        expect(
            [...container.querySelectorAll('[data-house-picture] [role="button"]')].map(one =>
                one.hasAttribute('data-house-moon'),
            ),
        ).toEqual([true]);
    });

    const roomsLit = (container: HTMLElement): string[] =>
        [...container.querySelectorAll('[data-house-place]')]
            .filter(one => labelOf(one)?.includes('light on'))
            .map(one => one.getAttribute('data-house-place')!);

    it('goes dark lamp by lamp', async () => {
        const { container, moon, tap } = await show({
            values: BURNING,
            before: server => server.mute('demo.0.lantern'),
        });
        await tap(moon());
        await act(async () => Promise.resolve());
        expect(roomsLit(container).sort()).toEqual(['attic', 'lowerLeft']);
        await pass(500);
        expect(roomsLit(container)).toEqual(['lowerLeft']);
    });

    it('changes in one step with reduced motion, but shows smoke at once', async () => {
        vi.stubGlobal('matchMedia', (query: string) => ({
            matches: query.includes('reduced-motion'),
            media: query,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            addListener: () => undefined,
            removeListener: () => undefined,
        }));
        const list: DeviceList = {
            ...HOUSE,
            devices: [...HOUSE.devices].sort((a, b) => Number(b.id === 'reading') - Number(a.id === 'reading')),
        };
        const { container, moon, server, tap, lit, word } = await show({
            list,
            values: { ...BURNING, 'demo.0.lock': 'UNLOCKED' },
            before: ioBroker => ioBroker.mute('demo.0.lantern'),
        });
        const before = lit();
        await tap(moon());
        await pass(100);
        expect(server.writes).toHaveLength(2);
        expect(roomsLit(container).sort()).toEqual(['attic', 'lowerLeft']);
        expect(lit()).toBe(before);

        await server.report('demo.0.detector', true);
        expect(word()).toBeUndefined();
        expect(container.querySelector('[role="alert"]')).not.toBeNull();
    });
});

describe('Einfach', () => {
    it('is the word beside the moon, which does the same there', async () => {
        const { container, line, moon, tap, word, written } = await show({
            box: EINFACH,
            values: { 'demo.0.lantern': true, 'demo.0.porthole': 1, 'demo.0.skylight': undefined },
        });
        expect(container.querySelector('[data-house-action]')).toBeNull();
        expect(word()).toBe('Not certain');
        expect(line()).toBe('1 not readable · 2 left · Tap the moon');

        await tap(moon());
        expect(written()).toEqual([['demo.0.lantern', false]]);
        expect(word()).toBe('Not certain');
        expect(line()).toBe('1 not readable · 1 window open: Galley');
    });

    it('names who did not react', async () => {
        const { line, moon, tap } = await show({
            box: EINFACH,
            values: { 'demo.0.lantern': true },
            before: server => server.mute('demo.0.lantern'),
        });
        await tap(moon());
        await pass(6_000);

        expect(line()).toBe('No response: Lantern (Galley)');
    });
});

describe('the tile', () => {
    it.each<[string, HouseScene, string[]]>([
        ['everything is closed and off', {}, ['Sleep well', 'All closed']],
        ['something is open', { values: ALL_OPEN }, ['5 left', '2 windows open']],
        ['a device is not readable', { values: { 'demo.0.porthole': undefined } }, ['–', '1 not readable']],
        [
            'a lamp has confirmed nothing',
            { before: server => server.hold('demo.0.lantern', false, { ack: false }) },
            ['–', '1 not confirmed'],
        ],
        ['there is smoke', { values: { 'demo.0.detector': true } }, ['Smoke', 'Galley']],
    ])('while %s', async (_case, scene, said) => {
        const { text } = await show({ box: { width: 156, height: 106 }, ...scene });

        expect([text('[data-heating-tile-count]'), text('[data-heating-hint]')]).toEqual(said);
    });

    it('operates nothing, and opens the whole widget, whose moon takes no tap at first', async () => {
        const { container, tap, written } = await show({
            box: { width: 156, height: 106 },
            values: { ...BURNING, 'demo.0.lock': 'UNLOCKED' },
        });
        await tap(container.querySelector('button[aria-haspopup="dialog"]')!);
        const moon = document.querySelector('[role="dialog"] [data-house-moon]')!;
        expect(document.querySelector('[role="dialog"] [data-house-word]')!.textContent).toBe('Soon dark');
        await tap(moon);
        expect(written()).toEqual([]);

        await pass(600);
        await tap(moon);
        await pass(1_500);
        expect(written()).toHaveLength(3);
        expect(document.querySelector('[role="dialog"] [data-house-word]')!.textContent).toBe('Sleep well');
        expect(document.querySelector('[role="dialog"] [aria-live="polite"]')!.textContent).toBe(
            '2 lights: off. Front door: locked',
        );
    });
});

describe('a lock nobody has checked', () => {
    it('is not locked by the moon, which does not promise it, and the widget says why', async () => {
        const { text, moon, tap, written } = await show({
            list: withUncheckedLock(HOUSE),
            values: { ...BURNING, 'demo.0.lock': 'LOCKED' },
        });

        expect(text('[data-house-note]')).toBe(
            'Not operated yet: Lock (Porch). Check it at the door and confirm it under “Set up house”.',
        );
        expect(labelOf(moon())).not.toContain('lock');
        await tap(moon());
        await pass(5_000);
        expect(written()).toEqual([
            ['demo.0.lantern', false],
            ['demo.0.reading', 0],
        ]);
    });
});

describe('the gerechnetes Bild of the small house', () => {
    it.each(['house', 'bungalow', 'flat'] as const)(
        'has the moon of the widget over it, and none of its own: %s',
        async building => {
            pictureBox({ width: 360, height: 400 });
            const { studio, made } = studioStandIn();
            const { container } = await show({ studio, list: { ...HOUSE, building }, values: BURNING });
            const shining = (): Element[] => [...container.querySelectorAll('svg [fill="#29507f"]')];
            expect(shining()).toHaveLength(1);

            picturesLoaded(container);
            expect(made.map(({ scene }) => [scene.building, scene.small])).toEqual([[building, true]]);
            const picture = container.querySelector('.house-rendered')!;
            const isOver = (one: Element): boolean =>
                !!(picture.compareDocumentPosition(one) & Node.DOCUMENT_POSITION_FOLLOWING);
            expect(shining().map(isOver)).toEqual([false, true]);
        },
    );
});

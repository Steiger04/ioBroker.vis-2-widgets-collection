/**
 * Going through the last 24 hours with „Lichtspur“: by hand, with the keyboard and by playing them, what is said of the
 * moment, and its size stages (ADR-0122).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { measureElements } from '@/testing/collectionScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import {
    DEMO_HOUSE,
    mountHouseWidget,
    settled,
    type HouseScene,
    type HouseServer,
    type MountedHouseWidget,
    NEWER_VERSION,
} from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { mockReducedMotion } from '@/testing/reducedMotion';
import { DAY, HOUR, MINUTE } from '@/widgets/families/shared/durations';

import HouseLightTraceCollectionWidget from './HouseLightTraceCollectionWidget';
import { LIGHT_TRACE_START } from './lightTracePlan';

installDialogBoxObserver({ box: () => LIGHT_TRACE_START.dialogSize });

/** Tuesday, 3 November 2026, 22:40 in Berlin. */
const NOW = Date.parse('2026-11-03T22:40:00+01:00');

beforeEach(() => {
    speak('en');
    setDeviceClock(NOW);
});
afterEach(() => void vi.restoreAllMocks());

/** Records a device by hours before now. */
const record = (
    server: HouseServer,
    now: number,
    id: string,
    ...values: readonly [number, ioBroker.StateValue][]
): void => {
    server.holdRecording(
        id,
        values.map(([hours, val]) => ({ ts: now - hours * HOUR, val })),
    );
    const [hours, val] = values[values.length - 1];
    server.hold(id, val, { ts: now - hours * HOUR, lc: now - hours * HOUR });
};
/** The lantern burnt from 20 to 16 hours ago; the reading lamp burns for two hours now, and the door is unlocked. */
const aDay =
    (now = NOW) =>
    (server: HouseServer): void => {
        record(server, now, 'demo.0.lantern', [100, false], [20, true], [16, false]);
        record(server, now, 'demo.0.reading', [100, 0], [2, 80]);
        record(server, now, 'demo.0.porthole', [100, 0]);
        record(server, now, 'demo.0.skylight', [100, false], [18, true], [17, false]);
        record(server, now, 'demo.0.lock', [100, 'LOCKED'], [1, 'UNLOCKED']);
    };

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const mount = async (scene: HouseScene = {}): Promise<MountedHouseWidget> => {
    const mounted = await mountHouseWidget(HouseLightTraceCollectionWidget, {
        before: aDay(),
        location: { latitude: 52.52, longitude: 13.405 },
        ...scene,
    });
    await pass(200);
    return mounted;
};

const slider = (within: ParentNode): HTMLInputElement => within.querySelector<HTMLInputElement>('input[type="range"]')!;
const said = (within: ParentNode): string | null => slider(within).getAttribute('aria-valuetext');
const time = (within: ParentNode): string | undefined =>
    within.querySelector('[data-house-time]')?.textContent?.replace(/\s/g, ' ');
const line = (within: ParentNode): string | undefined =>
    within.querySelector('[data-heating-head-second]')?.textContent ?? undefined;
const button = (within: ParentNode, label: string): HTMLButtonElement | null =>
    within.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
const press = (target: Element, key: string, more: KeyboardEventInit = {}): void =>
    act(() => void target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...more })));
const click = (target: Element | null): void =>
    act(() => void target!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
/** Puts a finger or the mouse down on the lanes, this part of the way along them. */
const down = (container: HTMLElement, share: number): void => {
    const root = container.querySelector<HTMLElement>('.MuiSlider-root')!;
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1000, 200));
    const at = { clientX: share * 1000, clientY: 50, button: 0, buttons: 1, bubbles: true, cancelable: true };
    act(() => {
        root.dispatchEvent(new PointerEvent('pointerdown', { ...at, pointerId: 1, pointerType: 'mouse' }));
        root.dispatchEvent(new MouseEvent('mousedown', at));
    });
};
/** What the widget says aloud. */
const aloud = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('[aria-live]')].map(region => region.textContent ?? '');

describe('going through the day', () => {
    it('shows now, with the time, the rooms with light, the windows and the door', async () => {
        const { container } = await mount();

        expect(time(container)).toBe('10:40 PM');
        expect(line(container)).toBe('Light: Library');
        expect(slider(container).getAttribute('aria-label')).toBe('Point in time in the last 24 hours');
        expect(said(container)).toBe('Now, 10:40 PM. Light: Library. No window open. Front door: unlocked');
    });

    it('goes with the keyboard by five minutes, by an hour and to both ends', async () => {
        const { container } = await mount();

        press(slider(container), 'ArrowLeft');
        expect(time(container)).toBe('10:35 PM');
        press(slider(container), 'PageDown');
        expect(time(container)).toBe('9:35 PM');
        expect(said(container)).toBe('9:35 PM. Light: Library. No window open. Front door: locked');
        press(slider(container), 'Home');
        expect(said(container)).toBe('yesterday 10:40 PM. No light on. No window open. Front door: locked');
        press(slider(container), 'End');
        expect(said(container)).toContain('Now, ');
    });

    it('goes where the finger or the mouse is', async () => {
        const { container } = await mount();

        down(container, 6.5 / 24);

        expect(time(container)).toBe('5:10 AM');
        expect(line(container)).toBe('Light: Galley');
        expect(said(container)).toContain('Windows open: Library');
    });

    it('stays at the moment chosen while the day goes on, and goes on with the clock at now', async () => {
        const { container } = await mount();

        await pass(10 * MINUTE);
        expect(time(container)).toBe('10:50 PM');
        press(slider(container), 'PageDown');
        await pass(10 * MINUTE);
        expect(time(container)).toBe('9:50 PM');
    });

    it('never says that no light was on where nobody knows of a lamp', async () => {
        const { container } = await mount({
            before: server => {
                aDay()(server);
                server.holdObject('demo.0.reading', { name: 'Reading lamp' });
            },
        });

        press(slider(container), 'Home');
        expect(line(container)).toBe('Light not known: Library');
        down(container, 6.5 / 24);
        expect(line(container)).toBe('Light: Galley · not known: Library');
    });
});

describe('a day across midnight and a changed clock', () => {
    it.each([
        ['goes back', '2026-10-25T12:00:00+01:00', ['yesterday 1:00 PM', '2:30 AM', '2:30 AM']],
        ['goes forward', '2026-03-29T12:00:00+02:00', ['yesterday 11:00 AM', '1:30 AM', '3:30 AM']],
    ])('is 24 hours long and tells the time the clock shows when it %s', async (_what, moment, times) => {
        const now = Date.parse(moment);
        setDeviceClock(now);
        const { container } = await mount({ before: aDay(now) });

        press(slider(container), 'Home');
        expect(said(container)?.replace(/ /g, ' ')).toContain(times[0]);
        // Half an hour before the clock is changed, and half an hour after.
        const changed = Date.parse(moment.startsWith('2026-10') ? '2026-10-25T01:00:00Z' : '2026-03-29T01:00:00Z');
        for (const [index, at] of [changed - 30 * MINUTE, changed + 30 * MINUTE].entries()) {
            down(container, (at - (now - DAY)) / DAY);
            expect(time(container)).toBe(times[index + 1]);
        }
    });
});

describe('playing the day', () => {
    it('goes through it from its start and stops at now', async () => {
        const { container } = await mount();

        click(button(container, 'Play the last 24 hours'));
        expect(time(container)).toBe('10:40 PM');
        expect(line(container)).toBe('No light on');
        await pass(6 * 90);
        expect(time(container)).toBe('11:40 PM');
        await pass(24 * 6 * 90);
        expect(said(container)).toContain('Now, ');
        expect(button(container, 'Play the last 24 hours')).not.toBeNull();
    });

    it('goes on while devices report', async () => {
        const { container, server } = await mount();

        click(button(container, 'Play the last 24 hours'));
        // Ten steps of the day, with a report in between each time.
        for (let index = 0; index < 18; index++) {
            await pass(50);
            await server.report('demo.0.skylight', index % 2 === 0);
        }

        expect(time(container)).toBe('12:20 AM');
        expect(button(container, 'Stop')).not.toBeNull();
    });

    it('stops at a tap and goes on from there, and stops when the user goes elsewhere', async () => {
        const { container } = await mount();

        click(button(container, 'Play the last 24 hours'));
        await pass(12 * 90);
        click(button(container, 'Stop'));
        expect(aloud(container).some(text => text.startsWith('12:40 AM'))).toBe(true);
        await pass(1000);
        expect(time(container)).toBe('12:40 AM');

        click(button(container, 'Play the last 24 hours'));
        await pass(6 * 90);
        expect(time(container)).toBe('1:40 AM');
        down(container, 0.5);
        await pass(1000);
        expect(time(container)).toBe('10:40 AM');
        expect(button(container, 'Stop')).toBeNull();
    });

    it('goes on by an hour at a tap instead when the user wants less motion', async () => {
        mockReducedMotion(true);
        const { container } = await mount();

        expect(button(container, 'Play the last 24 hours')).toBeNull();
        click(button(container, 'One hour forward'));
        click(button(container, 'One hour forward'));
        await pass(1000);

        expect(time(container)).toBe('11:40 PM');
        expect(aloud(container)).toContain('yesterday 11:40 PM. No light on. No window open. Front door: locked');
    });
});

describe('its size stages', () => {
    const TILE = { width: 160, height: 110 };
    const EINFACH = { width: 300, height: 220 };
    const tileOf = (container: HTMLElement): (string | undefined)[] =>
        ['[data-heating-tile-count]', '[data-heating-hint]'].map(
            selector => container.querySelector(selector)?.textContent ?? undefined,
        );

    it('shows the lanes with the time alone in a small box', async () => {
        const { container } = await mount({ box: EINFACH });

        expect(time(container)).toBe('10:40 PM');
        expect(line(container)).toBeUndefined();
        expect(button(container, 'Play the last 24 hours')).toBeNull();
        expect(container.querySelectorAll('[data-house-lane]')).toHaveLength(3);
        press(slider(container), 'Home');
        expect(said(container)).toContain('yesterday');
    });

    describe('with more lanes than a small box holds', () => {
        afterEach(() => void vi.unstubAllGlobals());

        /** Eight rooms with a window nothing is recorded of, which each lane says in words, and the front door. */
        const ROOMS = ['Attic', 'Bath', 'Cabin', 'Den', 'Entry', 'Foyer', 'Gallery', 'Hall'];
        const MANY = {
            ...DEMO_HOUSE,
            rooms: ROOMS.map(name => ({ id: name, name, places: {} })),
            devices: [
                ...ROOMS.map(room => ({
                    id: `window-${room}`,
                    room,
                    name: 'Window',
                    kind: 'window' as const,
                    oid: `demo.0.${room}`,
                    mapping: { closed: [false], open: [true] },
                })),
                ...DEMO_HOUSE.devices.filter(({ kind }) => kind === 'lock'),
            ],
        };
        const shownIn = async (height: number, box = EINFACH): Promise<[unknown[], string | undefined]> => {
            measureElements({ 'house-trace-room': { width: 268, height } });
            const { container } = await mount({
                box,
                list: MANY,
                before: server => {
                    record(server, NOW, 'demo.0.lock', [100, 'LOCKED'], [1, 'UNLOCKED']);
                    ROOMS.forEach(room => server.hold(`demo.0.${room}`, false, { lc: NOW - HOUR }));
                },
            });
            return [
                [...container.querySelectorAll<HTMLElement>('[data-house-lane]')].map(
                    ({ dataset }) => dataset.houseLane,
                ),
                container.querySelector('[data-house-left-out]')?.textContent ?? undefined,
            ];
        };

        it('draws whole ones only, the front door among them, and names the others', async () => {
            // The hours take 20 px of it, the line with the others 17, a lane that speaks 15 and the door 10.
            expect(await shownIn(124)).toEqual([
                ['Attic', 'Bath', 'Cabin', 'Den', 'Entry', 'door'],
                'Not shown: Foyer, Gallery, Hall',
            ]);
        });

        it('keeps the front door where there is room for one', async () => {
            expect(await shownIn(50)).toEqual([['door'], `Not shown: ${ROOMS.join(', ')}`]);
        });

        it('draws them all where they fit, and where they scroll', async () => {
            expect(await shownIn(150)).toEqual([[...ROOMS, 'door'], undefined]);
            expect(await shownIn(120, { width: 660, height: 360 })).toEqual([[...ROOMS, 'door'], undefined]);
        });
    });

    it.each<[string, HouseScene, (string | undefined)[]]>([
        ['where light is on', {}, ['1 on', 'Library']],
        [
            'that no light is on, once every lamp has said so',
            { values: { 'demo.0.reading': 0 }, before: undefined },
            ['0 on', 'No light on'],
        ],
        [
            'nothing while a lamp is not readable',
            { values: { 'demo.0.reading': undefined }, before: undefined },
            ['–', 'Light not known: Library'],
        ],
        [
            'what is on and what is not known',
            { values: { 'demo.0.reading': undefined, 'demo.0.lantern': true }, before: undefined },
            ['1 on', 'not known: Library · Galley'],
        ],
        [
            'that the list is not complete',
            { list: { ...DEMO_HOUSE, version: NEWER_VERSION }, before: undefined },
            ['–', 'Incomplete'],
        ],
        ['that the house is not set up', { list: null }, ['–', 'Not set up yet']],
        ['where the smoke is', { values: { 'demo.0.detector': true }, before: undefined }, ['Smoke', 'Galley']],
    ])('tells in the tile %s', async (_what, scene, expected) => {
        const { container } = await mount({ box: TILE, ...scene });

        expect(tileOf(container)).toEqual(expected);
    });

    it('knows nothing in the tile without a connection', async () => {
        const { container, server } = await mount({ box: TILE });
        await server.disconnect();

        expect(tileOf(container)).toEqual(['–', 'No connection']);
    });

    it('opens the whole widget from the tile', async () => {
        const { container } = await mount({ box: TILE });

        click(container.querySelector('button[aria-haspopup="dialog"]'));
        await settled();
        await pass(1000);

        const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
        expect(line(dialog)).toBe('Light: Library');
        press(slider(dialog), 'Home');
        expect(line(dialog)).toBe('No light on');
        expect(button(dialog, 'Play the last 24 hours')).not.toBeNull();
        // The tile stays with now.
        expect(tileOf(container)).toEqual(['1 on', 'Library']);
    });
});

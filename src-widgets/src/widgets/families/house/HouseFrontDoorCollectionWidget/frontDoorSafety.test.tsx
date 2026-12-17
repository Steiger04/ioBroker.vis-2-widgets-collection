/**
 * Guard rail „the front door never opens unintentionally“ in the widget „Haustür“ (ADR-0147): its one button stands for
 * the lamps, then for locking, then for unlocking, and a tap that was meant for one never does the next.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import { DEMO_HOUSE, mountHouseWidget, settled, type HouseScene, type HouseServer } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import type { DeviceList } from '@/widgets/families/house/shared/deviceList';

import HouseFrontDoorCollectionWidget from './HouseFrontDoorCollectionWidget';
import { HOUSE_FRONT_DOOR_START } from './frontDoorPlan';

installDialogBoxObserver({ box: () => HOUSE_FRONT_DOOR_START.dialogSize });

beforeEach(() => {
    speak('en');
    vi.useFakeTimers();
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const UNLOCKABLE: DeviceList = { ...DEMO_HOUSE, unlockAllowed: true };
/** Two lamps on, the door not locked. */
const LEAVING = { 'demo.0.lantern': true, 'demo.0.reading': 40, 'demo.0.lock': 'UNLOCKED' };
const LOCKED = ['demo.0.lock', 'LOCKED'];
const VOLL = { width: 432, height: 568 };

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const question = (): HTMLElement | null => document.querySelector('[data-house-question] [role="dialog"]');

interface Shown {
    server: HouseServer;
    /** The button of the next step. */
    next: () => HTMLElement;
    undo: () => HTMLElement | null;
    /** A finger: down and up at once, on what stands there now. */
    tap: (element: HTMLElement) => Promise<void>;
    /** What went to the lock. */
    toldLock: () => unknown[];
    written: () => unknown[];
}

const fingerOn = (element: HTMLElement): void => {
    element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
};

/** The widget, or the Mini-Dialog its tile has opened. */
async function show(where: 'widget' | 'dialog', scene: HouseScene = {}): Promise<Shown> {
    const { container, server } = await mountHouseWidget(HouseFrontDoorCollectionWidget, {
        list: UNLOCKABLE,
        values: LEAVING,
        box: where === 'widget' ? VOLL : { width: 156, height: 106 },
        ...scene,
    });
    const tap = async (element: HTMLElement): Promise<void> => {
        act(() => fingerOn(element));
        await settled();
    };
    if (where === 'dialog') {
        await tap(container.querySelector<HTMLElement>('button[aria-haspopup="dialog"]')!);
    }
    // The devices have just answered: until then the button stood for nothing.
    await pass(600);
    const root = (): ParentNode => (where === 'widget' ? container : document.querySelector('[role="dialog"]')!);
    const written = (): unknown[] => server.writes.map(({ id, value }) => [id, value]);
    return {
        server,
        next: () => root().querySelector<HTMLElement>('[data-house-action]')!,
        undo: () => root().querySelector<HTMLElement>('[data-house-undo]'),
        tap,
        toldLock: () => written().filter(one => (one as unknown[])[0] === 'demo.0.lock'),
        written,
    };
}

describe.each(['widget', 'dialog'] as const)('in the %s', where => {
    it('leads through the farewell: the lamps, the lock, and then no further', async () => {
        const { next, tap, written } = await show(where, { list: DEMO_HOUSE });
        expect(next().textContent).toBe('Turn off 2 lights');
        await tap(next());
        await pass(1000);
        expect(written()).toEqual([
            ['demo.0.lantern', false],
            ['demo.0.reading', 0],
        ]);
        expect(next().textContent).toBe('Lock');

        await tap(next());
        await pass(1000);
        expect(written().slice(2)).toEqual([LOCKED]);
        expect(next().textContent).toBe('Locked');
        expect(next().getAttribute('aria-disabled')).toBe('true');

        await tap(next());
        expect(written()).toHaveLength(3);
        expect(question()).toBeNull();
    });

    it('does not lock with a double tap on the lamps, though they are out at once', async () => {
        const { next, tap, toldLock } = await show(where, { values: { ...LEAVING, 'demo.0.reading': 0 } });
        await tap(next());
        expect(next().textContent).toBe('Lock');

        await tap(next());
        await pass(499);
        await tap(next());
        expect(toldLock()).toEqual([]);
    });

    it('does not ask to unlock with a double tap on „Lock“, though the lock reports at once', async () => {
        const { next, tap, toldLock } = await show(where, { values: { 'demo.0.lock': 'UNLOCKED' } });
        await tap(next());
        expect(next().textContent).toBe('Unlock');

        await tap(next());
        expect(question()).toBeNull();
        expect(toldLock()).toEqual([LOCKED]);
    });

    it('does not ask to unlock when the lock reports right between two taps, however late that is', async () => {
        const { server, next, tap, toldLock } = await show(where, {
            values: { 'demo.0.lock': 'UNLOCKED' },
            before: one => one.mute('demo.0.lock'),
        });
        await tap(next());
        for (let count = 0; count < 12; count++) {
            await pass(250);
            await tap(next());
        }
        await server.report('demo.0.lock', 'LOCKED');
        expect(next().textContent).toBe('Unlock');
        for (let count = 0; count < 12; count++) {
            await tap(next());
            await pass(250);
        }

        expect(question()).toBeNull();
        expect(toldLock()).toEqual([LOCKED]);
    });

    it('does not ask to unlock when the door is locked by hand while the finger is on „Lock“', async () => {
        const { server, next, toldLock } = await show(where, { values: { 'demo.0.lock': 'UNLOCKED' } });
        act(() => void next().dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })));
        await server.report('demo.0.lock', 'LOCKED');
        await pass(1500);
        act(() => void next().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })));
        await settled();

        expect(question()).toBeNull();
        expect(toldLock()).toEqual([]);
    });

    it('does not ask to unlock with a key that is held down on „Lock“', async () => {
        const { next, toldLock } = await show(where, { values: { 'demo.0.lock': 'UNLOCKED' } });
        for (let count = 0; count < 60; count++) {
            act(() => void next().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
            await pass(40);
        }

        expect(question()).toBeNull();
        expect(toldLock()).toEqual([LOCKED]);
    });

    it('does not turn the light off with the tap that has just turned it on again', async () => {
        const { next, undo, tap, written } = await show(where, {
            values: { ...LEAVING, 'demo.0.reading': 0 },
        });
        await tap(next());
        await pass(600);
        await tap(undo()!);
        const after = written();
        expect(after.slice(1)).toEqual([['demo.0.lantern', true]]);

        // „Rückgängig“ is gone: where it stood there is the other button now.
        expect(undo()).toBeNull();
        await tap(next());
        await pass(450);
        await tap(next());
        expect(written()).toEqual(after);
    });

    it('does not lock with the second tap on „Rückgängig“, where „Lock“ has just come to stand', async () => {
        const { server, next, undo, tap, toldLock } = await show(where, {
            values: { ...LEAVING, 'demo.0.reading': 0 },
        });
        await tap(next());
        await pass(600);
        server.mute('demo.0.lantern');
        await tap(undo()!);
        await pass(450);
        expect(next().textContent).toBe('Lock');
        await tap(next());

        expect(toldLock()).toEqual([]);
    });

    it('unlocks only after the question, and asks only where the list allows it', async () => {
        const { next, tap, toldLock } = await show(where, { values: {} });
        expect(next().textContent).toBe('Unlock');
        await tap(next());
        expect(toldLock()).toEqual([]);

        const [no, yes] = question()!.querySelectorAll('button');
        expect(document.activeElement).toBe(no);
        act(() => fingerOn(yes));
        await settled();
        expect(toldLock()).toEqual([]);

        await pass(600);
        act(() => fingerOn(yes));
        await settled();
        expect(toldLock()).toEqual([['demo.0.lock', 'UNLOCKED']]);
    });

    it('does not unlock with a row of quick taps that goes on where the question has just opened', async () => {
        const { next, tap, toldLock } = await show(where, { values: {} });
        await tap(next());
        const [, yes] = question()!.querySelectorAll('button');
        for (let count = 0; count < 12; count++) {
            await pass(200);
            act(() => fingerOn(yes));
            await settled();
        }
        expect(toldLock()).toEqual([]);

        await pass(500);
        act(() => fingerOn(yes));
        await settled();
        expect(toldLock()).toEqual([['demo.0.lock', 'UNLOCKED']]);
    });
});

describe('the tile', () => {
    it('opens the dialog with a tap whose echo reaches no button in it', async () => {
        const { container, server } = await mountHouseWidget(HouseFrontDoorCollectionWidget, {
            list: UNLOCKABLE,
            box: { width: 156, height: 106 },
        });
        act(() => fingerOn(container.querySelector<HTMLElement>('button[aria-haspopup="dialog"]')!));
        await settled();
        const next = document.querySelector<HTMLElement>('[role="dialog"] [data-house-action]')!;
        expect(next.textContent).toBe('Unlock');
        for (let count = 0; count < 6; count++) {
            act(() => fingerOn(next));
            await pass(200);
        }

        expect(question()).toBeNull();
        expect(server.writes).toEqual([]);
    });
});

describe('„Rückgängig“', () => {
    it('stands beside „Lock“, turns the lamps on again as they were and never touches the door', async () => {
        const { next, undo, tap, written } = await show('widget');
        await tap(next());
        await pass(1000);
        expect(next().textContent).toBe('Lock');
        expect(undo()!.textContent).toBe('Undo');

        await tap(undo()!);
        await pass(1000);
        expect(written().slice(2)).toEqual([
            ['demo.0.lantern', true],
            ['demo.0.reading', 40],
        ]);
        expect(next().textContent).toBe('Turn off 2 lights');
    });

    it('is gone once the door is locked', async () => {
        const { next, undo, tap } = await show('widget');
        await tap(next());
        await pass(1000);
        await tap(next());
        await pass(1000);

        expect(next().textContent).toBe('Unlock');
        expect(undo()).toBeNull();
    });

    it('is not met by the second tap on the lamps, where it has just appeared', async () => {
        const { next, undo, tap, written } = await show('widget', { values: { ...LEAVING, 'demo.0.reading': 0 } });
        await tap(next());
        await pass(450);
        const before = written();
        for (let count = 0; count < 5; count++) {
            await tap(undo()!);
            await pass(200);
        }

        expect(written()).toEqual(before);
    });

    it('leaves the focus to both buttons together when it goes, not to the one that locks', async () => {
        const { next, undo, tap } = await show('widget');
        await tap(next());
        await pass(1000);
        undo()!.focus();
        await tap(undo()!);

        expect(undo()).toBeNull();
        expect((document.activeElement as HTMLElement).dataset.houseFarewell).toBe('');
    });
});

describe('what the lock has not confirmed', () => {
    it.each<[string, HouseScene, string]>([
        ['nothing', { values: { 'demo.0.lock': undefined } }, 'Not readable'],
        ['something nobody knows', { values: { 'demo.0.lock': 'JAMMED' } }, 'Not readable'],
        ['no answer yet', { values: {}, before: one => one.silence('demo.0.lock') }, 'Reading the devices …'],
    ])('is never „Locked“: %s', async (_what, scene, said) => {
        const { container } = await mountHouseWidget(HouseFrontDoorCollectionWidget, {
            list: UNLOCKABLE,
            box: VOLL,
            ...scene,
        });

        expect(container.querySelector('[data-heating-head-second]')!.textContent).toBe(said);
        expect(container.textContent).not.toContain('You can go');
        expect(container.querySelector('[data-house-action]')!.textContent).not.toMatch(/^Locked|^Unlock/);
    });

    it('stays „Lock“ after the command, and says when there is no reaction', async () => {
        const { next, tap, toldLock } = await show('widget', {
            values: { 'demo.0.lock': 'UNLOCKED' },
            before: one => one.mute('demo.0.lock'),
        });
        await tap(next());
        await pass(5000);
        expect(next().textContent).toBe('Lock');
        expect(next().getAttribute('aria-disabled')).toBe('true');
        expect(document.body.textContent).not.toContain('You can go');

        await pass(16000);
        expect(next().getAttribute('aria-disabled')).toBeNull();
        expect(document.querySelector('[data-house-farewell-text]')!.textContent).toBe('No response: Lock (Porch)');
        expect(toldLock()).toEqual([LOCKED]);
    });
});

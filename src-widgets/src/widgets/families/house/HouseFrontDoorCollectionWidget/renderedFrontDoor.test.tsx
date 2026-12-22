/**
 * The gerechnetes Bild in the widget „Haustür“ (ADR-0148): what it is made of, that it never says „locked“ where nobody
 * reports it, and that what is read and done stays as it is.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, settled, type HouseScene, type HouseServer } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { pictureBox, picturesLoaded, studioStandIn, type StudioStandIn } from '@/testing/studioStandIn';
import type { FrontDoorScene } from '@/widgets/families/house/shared/rendering/frontDoorScene';

import HouseFrontDoorCollectionWidget from './HouseFrontDoorCollectionWidget';

beforeEach(() => {
    speak('en');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(Date.UTC(2026, 11, 21, 21));
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const VOLL = { width: 432, height: 568 };
const BERLIN = { latitude: 52.5, longitude: 13.4 };

const pass = async (time: number): Promise<void> => {
    act(() => void vi.advanceTimersByTime(time));
    await settled();
};

interface Shown {
    container: HTMLElement;
    server: HouseServer;
    studio: StudioStandIn<FrontDoorScene>;
    /** What the last picture was made of. */
    scene: () => FrontDoorScene;
    /** Whether a picture is seen, and what is known already is drawn over it. */
    isRendered: () => boolean;
    ahead: () => (string | null)[];
    isUnsure: () => boolean;
}

/** The widget with a picture of its own, at night. */
async function show(scene: HouseScene = {}, studio = studioStandIn<FrontDoorScene>()): Promise<Shown> {
    pictureBox({ width: 380, height: 320 });
    const { container, server } = await mountHouseWidget(HouseFrontDoorCollectionWidget, {
        box: VOLL,
        location: BERLIN,
        studio: studio.studio,
        ...scene,
    });
    await pass(400);
    picturesLoaded(container);
    await pass(700);
    return {
        container,
        server,
        studio,
        scene: () => studio.made[studio.made.length - 1].scene,
        isRendered: () => !!container.querySelector('[data-house-shown]'),
        ahead: () =>
            [...container.querySelectorAll('[data-house-ahead]')].map(one => one.getAttribute('data-house-ahead')),
        isUnsure: () => !!container.querySelector('[data-house-unsure]'),
    };
}

/** Lets the next picture come. */
async function next({ container }: Shown): Promise<void> {
    await pass(400);
    picturesLoaded(container);
    await pass(700);
}

describe('the gerechnetes Bild of the front door', () => {
    it('shows the lamp on the wall for who may go, and nothing of a lock that is locked', async () => {
        const { scene, isRendered, isUnsure } = await show();

        expect(isRendered()).toBe(true);
        expect(scene()).toMatchObject({ kind: 'frontDoor', lamp: true });
        expect(scene()).not.toHaveProperty('doorUnlocked');
        expect(scene()).not.toHaveProperty('light');
        expect(isUnsure()).toBe(false);
    });

    it('shows an unlocked lock and a light in the house', async () => {
        const { scene, isUnsure } = await show({ values: { 'demo.0.lock': 'UNLOCKED', 'demo.0.lantern': true } });

        expect(scene()).toMatchObject({ doorUnlocked: true, light: true });
        expect(scene()).not.toHaveProperty('lamp');
        expect(isUnsure()).toBe(false);
    });

    it('puts a question mark on a lock that is not readable: it would look like a locked one', async () => {
        const { scene, isUnsure } = await show({ values: { 'demo.0.lock': 'JAMMED' } });

        expect(scene()).not.toHaveProperty('doorUnlocked');
        expect(isUnsure()).toBe(true);
    });

    it('has the question mark also without a connection, in a grey picture', async () => {
        const shown = await show();
        await shown.server.disconnect();
        await next(shown);

        expect(shown.isUnsure()).toBe(true);
        const picture = shown.container.querySelector<HTMLElement>('.house-rendered')!;
        expect(getComputedStyle(picture.parentElement!).filter).toBe('grayscale(0.9)');
    });

    it('has no question mark without a lock', async () => {
        const list = { ...DEMO_HOUSE, devices: DEMO_HOUSE.devices.filter(({ kind }) => kind !== 'lock') };
        const { isRendered, isUnsure } = await show({ list });

        expect(isRendered()).toBe(true);
        expect(isUnsure()).toBe(false);
    });
});

describe('a lock that changes', () => {
    it('gleams at once, before the next picture is there', async () => {
        const shown = await show();
        const release = shown.studio.hold();
        await shown.server.report('demo.0.lock', 'UNLOCKED');
        await pass(200);
        expect(shown.ahead()).toContain('unlocked');
        expect(shown.isRendered()).toBe(true);

        release();
        await next(shown);
        expect(shown.ahead()).toEqual([]);
        expect(shown.scene().doorUnlocked).toBe(true);
    });

    it('does not gleam for longer than a second once it is locked, however long the next picture takes', async () => {
        const shown = await show({ values: { 'demo.0.lock': 'UNLOCKED' } });
        shown.studio.hold();
        await shown.server.report('demo.0.lock', 'LOCKED');
        await pass(1000);

        expect(shown.isRendered()).toBe(false);
        expect(shown.container.querySelector('[data-house-entry]')!.getAttribute('data-house-entry')).toBe('locked');
    });

    it('is not shown as locked once it is not readable any more', async () => {
        const shown = await show();
        await shown.server.report('demo.0.lock', 'JAMMED');

        expect(shown.isUnsure()).toBe(true);
    });
});

describe('what stays as it is', () => {
    it('is the drawn picture without a question mark where nothing can be rendered', async () => {
        const { container, isRendered, isUnsure } = await show(
            { values: { 'demo.0.lock': 'JAMMED' } },
            studioStandIn<FrontDoorScene>('noGpu'),
        );

        expect(isRendered()).toBe(false);
        expect(isUnsure()).toBe(false);
        expect(container.querySelector('[data-house-entry]')).not.toBeNull();
    });

    it('is what is read aloud, and that a tap on the picture does nothing', async () => {
        const { container, server } = await show({ values: { 'demo.0.lock': 'UNLOCKED' } });
        const picture = container.querySelector('[data-house-picture]')!;
        expect([...picture.querySelectorAll('[aria-label]')].map(one => one.getAttribute('aria-label'))).toEqual([
            'Front door: unlocked',
        ]);

        const image = picture.querySelector('img')!;
        act(() => void image.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })));
        await pass(1000);
        expect(server.writes).toEqual([]);
    });
});

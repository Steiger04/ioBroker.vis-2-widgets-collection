/**
 * The gerechnetes Bild in the widget „Gute Nacht“ (ADR-0148): the small house under the moon, which stays the button it
 * is and needs no picture of its own.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, settled, type HouseScene, type HouseServer } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { pictureBox, picturesLoaded, studioStandIn, type StudioStandIn } from '@/testing/studioStandIn';
import { HOUSE_STATE_ID, type DeviceList } from '@/widgets/families/house/shared/deviceList';

import HouseGoodNightCollectionWidget from './HouseGoodNightCollectionWidget';

beforeEach(() => {
    speak('en');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(Date.UTC(2026, 5, 21, 10));
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const VOLL = { width: 408, height: 512 };
const EINFACH = { width: 340, height: 180 };

/** Ten rooms with a lamp each, nine of them in the picture. */
const PLACES = [
    'attic',
    'upperLeft',
    'upperMiddle',
    'upperRight',
    'lowerLeft',
    'besideDoor',
    'lowerRight',
    'cellar',
    'garage',
] as const;
const ROOMS = [...PLACES, 'shed'];
const HOUSE: DeviceList = {
    ...DEMO_HOUSE,
    rooms: ROOMS.map((id, index) => ({ id, name: id, places: index < PLACES.length ? { house: id } : {} })),
    devices: ROOMS.map(id => ({
        id: `lamp-${id}`,
        room: id,
        name: id,
        kind: 'light',
        oid: `demo.0.${id}`,
        mapping: { on: [true], off: [false] },
    })),
};
const lamps = (on: boolean): Record<string, boolean> => Object.fromEntries(ROOMS.map(id => [`demo.0.${id}`, on]));

const pass = async (time: number): Promise<void> => {
    act(() => void vi.advanceTimersByTime(time));
    await settled();
};

interface Shown {
    container: HTMLElement;
    server: HouseServer;
    studio: StudioStandIn;
    /** The rooms that are lit in the last picture. */
    lit: () => string[];
    moon: () => Element;
    isRendered: () => boolean;
}

async function show(scene: HouseScene = {}): Promise<Shown> {
    pictureBox({ width: 360, height: 300 });
    const studio = studioStandIn();
    const { container, server } = await mountHouseWidget(HouseGoodNightCollectionWidget, {
        list: HOUSE,
        values: lamps(false),
        box: VOLL,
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
        lit: () =>
            studio.made[studio.made.length - 1].scene.places.filter(({ light }) => light === 'on').map(({ id }) => id),
        moon: () => container.querySelector('[data-house-moon]')!,
        isRendered: () => !!container.querySelector('[data-house-shown]'),
    };
}

describe('the small house under the moon', () => {
    it('is rendered at night, whatever the hour, and leaves the moon to the page', async () => {
        const { studio, isRendered, lit } = await show({ values: { ...lamps(false), 'demo.0.attic': true } });

        expect(isRendered()).toBe(true);
        expect(studio.made).toHaveLength(1);
        expect(studio.made[0].scene).toMatchObject({ building: 'house', small: true, outside: { phase: 'night' } });
        expect(lit()).toEqual(['attic']);
        // As much sky above it as in the drawing, for the moon.
        const { y, height } = studio.made[0].cutout;
        expect(-y).toBeGreaterThan(1000);
        expect(height).toBeGreaterThan(1070);
    });

    it.each(['house', 'bungalow', 'flat'] as const)('has the moon of the widget over it, once: %s', async building => {
        const { container, studio, moon } = await show({ list: { ...HOUSE, building } });

        expect(studio.made.map(({ scene }) => [scene.building, scene.small])).toEqual([[building, true]]);
        expect(container.querySelectorAll('.house-rendered [data-house-moon-seen]')).toHaveLength(1);
        // It is heard and tapped where it was, once.
        expect(container.querySelectorAll('[data-house-moon]')).toHaveLength(1);
        expect(moon().closest('.house-rendered')).toBeNull();
    });
});

describe('the moon', () => {
    it('fills without a new picture', async () => {
        const { studio, server, moon } = await show({ values: { ...lamps(false), 'demo.0.shed': true } });
        const before = moon().getAttribute('data-house-moon');
        await server.report('demo.0.shed', false);
        await pass(1000);

        expect(moon().getAttribute('data-house-moon')).not.toBe(before);
        expect(studio.made).toHaveLength(1);
    });

    it('looks the same where it stands alone, and needs no picture for it', async () => {
        const { studio, container } = await show({ box: EINFACH });

        expect(container.querySelector('[data-house-moon-seen]')?.getAttribute('data-house-moon-seen')).toBe(
            'rendered',
        );
        expect(studio.loads()).toBe(0);
    });

    it('is the drawn one until the house was read: it says whether pictures are rendered', async () => {
        const { container } = await show({ box: EINFACH, before: server => server.silence(HOUSE_STATE_ID) });

        expect(container.querySelector('[data-house-moon-seen]')?.getAttribute('data-house-moon-seen')).toBe('drawn');
    });

    it('is the drawn one where it stands alone and the pictures of the house stay drawn', async () => {
        const { container } = await show({ box: EINFACH, list: { ...HOUSE, renderedPictures: false } });

        expect(container.querySelector('[data-house-moon-seen]')?.getAttribute('data-house-moon-seen')).toBe('drawn');
    });
});

describe('the lamps that go out one after the other', () => {
    it('are seen at once and make few pictures', async () => {
        const { container, studio, server, lit, isRendered } = await show({ values: lamps(true) });
        expect(lit()).toHaveLength(9);
        for (const [index, id] of ROOMS.entries()) {
            await server.report(`demo.0.${id}`, false);
            await pass(100);
            // Every one of them is dark over the picture that still has it lit.
            expect(container.querySelectorAll('[data-house-ahead="off"]')).toHaveLength(
                Math.min(index + 1, PLACES.length),
            );
            expect(isRendered()).toBe(true);
        }
        await pass(400);
        picturesLoaded(container);
        await pass(700);

        expect(studio.made).toHaveLength(2);
        expect(lit()).toEqual([]);
        expect(container.querySelectorAll('[data-house-ahead]')).toHaveLength(0);
    });

    it('never let the drawn picture through, however slowly they go out', async () => {
        const { container, server, isRendered } = await show({ values: lamps(true) });
        for (const id of ROOMS) {
            await server.report(`demo.0.${id}`, false);
            await pass(700);
            expect(isRendered()).toBe(true);
            picturesLoaded(container);
        }
    });
});

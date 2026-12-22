/**
 * The gerechnetes Bild of the widget „Raum“ (ADR-0148): what it shows, that it is always of the room that is named, and
 * what lies over it.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, settled, type HouseScene } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { pictureBox, picturesLoaded, studioStandIn, type StudioStandIn } from '@/testing/studioStandIn';
import type { DeviceList } from '@/widgets/families/house/shared/deviceList';
import type { RoomScene } from '@/widgets/families/house/shared/rendering/roomScene';

import HouseRoomCollectionWidget from './HouseRoomCollectionWidget';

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

const VOLL = { width: 336, height: 360 };
const PICTURE = { width: 330, height: 200 };

/** The invented house with its galley in the kitchen and its library in the study. */
const PLACED: DeviceList = {
    ...DEMO_HOUSE,
    rooms: [
        { id: 'galley', name: 'Galley', places: { house: 'lowerLeft' } },
        { id: 'library', name: 'Library', places: { house: 'attic' } },
        { id: 'porch', name: 'Porch', places: {} },
    ],
};

const pass = async (time: number): Promise<void> => {
    act(() => void vi.advanceTimersByTime(time));
    await settled();
    await settled();
};

interface Shown extends Awaited<ReturnType<typeof mountHouseWidget>> {
    readonly studio: StudioStandIn<RoomScene>;
    /** How many elements there are. */
    readonly count: (selector: string) => number;
    /** Waits for the next picture and lets it blend in. */
    readonly developed: () => Promise<void>;
}

/** Mounts it with a picture that is there. */
async function show(raum: string, scene: HouseScene = {}): Promise<Shown> {
    pictureBox(PICTURE);
    const studio = studioStandIn<RoomScene>();
    const mounted = await mountHouseWidget(HouseRoomCollectionWidget, {
        list: PLACED,
        box: VOLL,
        ...scene,
        studio: studio.studio,
        data: { raum },
    });
    const developed = async (): Promise<void> => {
        await pass(400);
        picturesLoaded(mounted.container);
        await pass(700);
    };
    await developed();
    return {
        ...mounted,
        studio,
        developed,
        count: selector => mounted.container.querySelectorAll(selector).length,
    };
}

const RENDERED = '[data-house-shown]';
const lastOf = ({ studio: { made } }: Shown): RoomScene => made[made.length - 1].scene;

describe('the gerechnetes Bild of a room', () => {
    it('shows what is behind its window, its light and how open it is', async () => {
        const shown = await show('galley', { values: { 'demo.0.lantern': true, 'demo.0.porthole': 1 } });

        expect(shown.count(RENDERED)).toBe(1);
        expect(lastOf(shown)).toMatchObject({
            kind: 'roomWindow',
            interior: 'kitchen',
            light: 'on',
            window: 'tilted',
        });
    });

    it('shows a room of the garage as the drawing does, and one without a place the window of a living room', async () => {
        const inGarage = await show('galley', {
            list: { ...PLACED, rooms: [{ id: 'galley', name: 'Galley', places: { house: 'garage' } }] },
        });
        expect(inGarage.count('[data-house-window="laundry"]')).toBe(1);
        expect(lastOf(inGarage)).toMatchObject({ kind: 'roomWindow', interior: 'laundry' });
        expect(lastOf(await show('porch'))).toMatchObject({ kind: 'roomWindow', interior: 'living' });
    });

    it('is not made before every device has answered', async () => {
        const shown = await show('galley', { before: server => server.silence('demo.0.porthole') });
        expect(shown.studio.made).toEqual([]);
        expect(shown.count(RENDERED)).toBe(0);
    });

    it('stays drawn where the house says so', async () => {
        const shown = await show('galley', { list: { ...PLACED, renderedPictures: false } });
        expect(shown.studio.loads()).toBe(0);
        expect(shown.count('.house-rendered img')).toBe(0);
    });
});

/** The house with its galley outside the walls. */
const outside = (place: string, building: DeviceList['building'] = 'house'): DeviceList => ({
    ...PLACED,
    building,
    rooms: [{ id: 'galley', name: 'Galley', places: { [building]: place } }],
});

describe('the gerechnetes Bild of a room outside the walls', () => {
    it.each([
        ['terrace', 'house', 'pergola'],
        ['garden', 'bungalow', 'bed'],
        ['balcony', 'flat', 'balcony'],
    ] as const)('shows its place, its lamp and its door: the %s', async (place, building, make) => {
        const shown = await show('galley', {
            list: outside(place, building),
            values: { 'demo.0.lantern': true, 'demo.0.porthole': 2 },
        });
        expect(shown.count(RENDERED)).toBe(1);
        expect(lastOf(shown)).toMatchObject({ kind: 'roomOutdoors', place: make, light: 'on', window: 'open' });
    });

    it('has smoke above it and its lamp ahead of the next picture', async () => {
        const { server, studio, count } = await show('galley', { list: outside('terrace') });
        await server.report('demo.0.detector', true);
        await server.report('demo.0.lantern', true);
        await settled();
        expect(count('[data-house-over] [data-house-smoke]')).toBe(1);
        expect(count('[data-house-ahead="on"]')).toBe(1);
        expect(studio.made).toHaveLength(1);
    });

    it('lets the mower drive over the picture of the garden', async () => {
        const list = outside('garden');
        const shown = await show('galley', {
            list: {
                ...list,
                devices: [
                    ...list.devices,
                    {
                        id: 'mower',
                        room: 'galley',
                        name: 'Mower',
                        kind: 'mower',
                        state: { oid: 'demo.0.mower', mapping: { mowing: [1], docked: [2] } },
                    },
                ],
            },
            values: { 'demo.0.mower': 1 },
        });
        expect(shown.count('[data-house-moving="mower"] img')).toBe(1);

        await shown.server.report('demo.0.mower', 2);
        await shown.developed();
        expect(shown.count('[data-house-moving]')).toBe(0);
        expect(lastOf(shown)).toMatchObject({ mower: 'docked' });
    });
});

describe('what lies over the picture of a room', () => {
    it('is the smoke, and no picture is made for it', async () => {
        const { server, studio, count } = await show('galley');
        expect(count('[data-house-smoke]')).toBe(0);

        await server.report('demo.0.detector', true);
        await pass(400);
        expect(count('[data-house-over] [data-house-smoke]')).toBe(1);
        expect(studio.made).toHaveLength(1);
    });

    it('is a lamp that has just been turned, until the next picture is there', async () => {
        const { server, count, developed } = await show('galley');

        await server.report('demo.0.lantern', true);
        await settled();
        expect(count('[data-house-ahead="on"]')).toBe(1);

        await developed();
        expect(count('[data-house-ahead]')).toBe(0);
    });

    it('is a question mark where nobody knows', async () => {
        const known = await show('galley');
        expect(known.count('[data-house-unsure]')).toBe(0);

        const { studio, count } = await show('galley', { values: { 'demo.0.porthole': 9 } });
        expect(count('[data-house-unsure]')).toBe(1);
        expect(studio.made[0].scene).not.toHaveProperty('window');
    });

    const isGrey = (one: Element | null): boolean =>
        !!one && (getComputedStyle(one).filter.startsWith('gray') || isGrey(one.parentElement));

    it('is grey without a connection', async () => {
        const { server, container, count } = await show('galley');
        expect(isGrey(container.querySelector(RENDERED))).toBe(false);
        await server.disconnect();
        await settled();
        expect(count(RENDERED)).toBe(1);
        expect(isGrey(container.querySelector(RENDERED))).toBe(true);
    });

    it.each([
        ['behind a window', PLACED],
        ['in the open', outside('terrace')],
    ])('is smoke that stays red without a connection: what is known of it holds, %s', async (_, list) => {
        const { server, container } = await show('galley', { list, values: { 'demo.0.detector': true } });
        await server.disconnect();
        await settled();
        expect(isGrey(container.querySelector(RENDERED))).toBe(true);
        expect(container.querySelector('[data-house-over] [data-house-smoke]')).not.toBeNull();
        expect(isGrey(container.querySelector('[data-house-smoke]'))).toBe(false);
    });
});

describe('another room', () => {
    it('is never seen in the picture of the one before', async () => {
        const { container, setData, studio, count, developed } = await show('galley');
        const release = studio.hold();

        await setData({ raum: 'library' });
        expect(container.querySelector('[data-heating-head-name]')?.textContent).toBe('Library');
        expect(count('.house-rendered img')).toBe(0);
        expect(count(RENDERED)).toBe(0);
        expect(count('[data-house-window="study"]')).toBe(1);

        release();
        await developed();
        expect(count(RENDERED)).toBe(1);
        expect(studio.made.map(({ scene }) => scene)).toMatchObject([{ interior: 'kitchen' }, { interior: 'study' }]);
    });

    it('nor is the place it has left, once it has moved', async () => {
        const { server, studio, count, developed } = await show('galley');
        const release = studio.hold();

        await server.store({ ...PLACED, rooms: [{ id: 'galley', name: 'Galley', places: { house: 'terrace' } }] });
        await settled();
        expect(count('.house-rendered img')).toBe(0);

        release();
        await developed();
        expect(studio.made.map(({ scene }) => scene.kind)).toEqual(['roomWindow', 'roomOutdoors']);
    });
});

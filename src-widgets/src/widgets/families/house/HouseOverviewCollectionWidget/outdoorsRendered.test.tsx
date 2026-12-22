/**
 * Terrace and garden in the gerechnetes Bild of the widget „Haus“ (ADR-0148): what moves there without a new picture,
 * what is seen at once, and that a small box shows the house alone.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, settled, type MountedHouseWidget } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { mockReducedMotion } from '@/testing/reducedMotion';
import { pictureBox, picturesLoaded, studioStandIn, type StudioStandIn } from '@/testing/studioStandIn';
import type { DeviceList } from '@/widgets/families/house/shared/deviceList';

import HouseOverviewCollectionWidget from './HouseOverviewCollectionWidget';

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

const WIDE = { width: 900, height: 420 };
const SMALL = { width: 320, height: 240 };

/** The invented house with a deck at the terrace and an orchard at the garden, and what is there. */
const OUTDOORS: DeviceList = {
    ...DEMO_HOUSE,
    building: 'house',
    rooms: [
        { id: 'galley', name: 'Galley', places: { house: 'lowerLeft' } },
        { id: 'deck', name: 'Deck', places: { house: 'terrace' } },
        { id: 'orchard', name: 'Orchard', places: { house: 'garden' } },
    ],
    devices: [
        { id: 'l', room: 'deck', name: 'L', kind: 'light', oid: 'demo.0.deck', mapping: { on: [true], off: [false] } },
        {
            id: 's',
            room: 'deck',
            name: 'S',
            kind: 'smoke',
            oid: 'demo.0.fire',
            mapping: { clear: [false], smoke: [true] },
        },
        {
            id: 'm',
            room: 'orchard',
            name: 'M',
            kind: 'mower',
            state: { oid: 'demo.0.mower', mapping: { mowing: [1], docked: [2] } },
        },
        {
            id: 'b',
            room: 'orchard',
            name: 'B',
            kind: 'bed',
            valve: { oid: 'demo.0.bed', mapping: { open: [true], closed: [false] } },
            stop: { oid: 'demo.0.bed.halt', value: true },
            minutes: 15,
            tooLongAfter: 60,
        },
    ],
};

const pass = async (time: number): Promise<void> => {
    act(() => void vi.advanceTimersByTime(time));
    await settled();
    await settled();
};

/** Mounts it with a picture that is there. */
async function show(
    values: Record<string, unknown> = {},
    box = WIDE,
    list = OUTDOORS,
): Promise<
    MountedHouseWidget & {
        readonly studio: StudioStandIn;
        readonly all: (selector: string) => Element[];
    }
> {
    pictureBox(box);
    const studio = studioStandIn();
    const mounted = await mountHouseWidget(HouseOverviewCollectionWidget, {
        list,
        studio: studio.studio,
        before: server => {
            server.holdObject('demo.0.bed', { type: 'boolean', write: false });
            server.holdObject('demo.0.bed.halt', { type: 'boolean' });
        },
        values: {
            'demo.0.deck': false,
            'demo.0.fire': false,
            'demo.0.mower': 2,
            'demo.0.bed': false,
            ...values,
        },
    });
    await pass(400);
    picturesLoaded(mounted.container);
    await pass(700);
    return { ...mounted, studio, all: selector => [...mounted.container.querySelectorAll(selector)] };
}

const lastOf = <T,>(all: readonly T[]): T => all[all.length - 1];

describe('a box that is too small for what lies beside the house', () => {
    it('has a picture of the house alone', async () => {
        const { studio } = await show({ 'demo.0.mower': 1 }, SMALL);
        const { scene } = lastOf(studio.made);
        expect(scene.places.map(({ id }) => id)).toContain('lowerLeft');
        expect(scene.places.map(({ id }) => id)).not.toContain('terrace');
        expect(scene.places.map(({ id }) => id)).not.toContain('garden');
    });

    it('shows the house larger than beside its garden', async () => {
        const { studio } = await show({}, SMALL);
        // As high as the drawing shows it there, not as wide as with both places.
        expect(lastOf(studio.made).cutout.width).toBeLessThan(800);
        const wide = await show({}, WIDE);
        expect(lastOf(wide.studio.made).scene.places.map(({ id }) => id)).toEqual(
            expect.arrayContaining(['terrace', 'garden']),
        );
        expect(lastOf(wide.studio.made).cutout.width).toBeGreaterThan(980);
    });

    it('shows nothing of a lamp outside that has just been turned', async () => {
        const { all, server } = await show({}, SMALL);
        await act(() => server.report('demo.0.deck', true));
        expect(all('[data-house-ahead]')).toEqual([]);
        expect(all('[data-house-shown]')).toHaveLength(1);
    });
});

describe('what moves in the garden', () => {
    it('is a mower that mows, over one picture for all of its way', async () => {
        const { all, studio } = await show({ 'demo.0.mower': 1 });
        expect(all('.house-rendered [data-house-moving="mower"] img')).toHaveLength(1);
        const { length } = studio.made;
        await pass(200_000);
        expect(studio.made).toHaveLength(length);
    });

    it('is no mower that stands', async () => {
        const { all } = await show({ 'demo.0.mower': 2 });
        expect(all('.house-rendered [data-house-moving="mower"]')).toEqual([]);
    });

    it('is water while it runs, and none is there while it does not', async () => {
        const { all } = await show({ 'demo.0.bed': true });
        expect(all('.house-rendered [data-house-moving="water"] .house-water')).not.toEqual([]);
        const off = await show({ 'demo.0.bed': false });
        expect(off.all('.house-rendered [data-house-moving="water"]')).toEqual([]);
    });

    it('stands still under reduced motion, and is there', async () => {
        mockReducedMotion(true);
        const { all, container } = await show({ 'demo.0.mower': 1, 'demo.0.bed': true });
        expect(container.querySelector('[data-house-drawing]')?.getAttribute('data-house-drawing')).toBe('still');
        expect(all('.house-rendered [data-house-moving]')).toHaveLength(2);
    });

    it('goes on where it was when the picture changes for another reason', async () => {
        const { all, server, container } = await show({ 'demo.0.mower': 1 });
        await pass(9_000);
        await act(() => server.report('demo.0.deck', true));
        await pass(400);
        picturesLoaded(container);
        const delays = all('.house-rendered .house-mower-drive').map(one =>
            parseFloat((one as HTMLElement).style.animationDelay),
        );
        expect(lastOf(delays)).toBeLessThanOrEqual(-9);
    });
});

describe('the terrace in the rendered picture', () => {
    it('lights up at once, as a glow and not as a window', async () => {
        const { all, server } = await show();
        await act(() => server.report('demo.0.deck', true));
        expect(all('ellipse[data-house-ahead="on"]')).toHaveLength(1);
        expect(all('rect[data-house-ahead]')).toEqual([]);
    });

    it('has smoke in the open: a red without the frame of a window, which goes with the terrace', async () => {
        const { all } = await show({ 'demo.0.fire': true });
        const [smoke, ...more] = all('[data-house-over] [data-house-smoke="terrace"]');
        expect(more).toEqual([]);
        expect(smoke.querySelector('rect')).toBeNull();
        expect(smoke.querySelector('.house-pulse')).not.toBeNull();
        expect(smoke.getAttribute('data-house-beside')).toBe('gone');
    });
});

describe('the balcony of a flat in the rendered picture', () => {
    const FLAT: DeviceList = {
        ...OUTDOORS,
        building: 'flat',
        rooms: [
            { id: 'galley', name: 'Galley', places: { flat: 'farLeft' } },
            { id: 'deck', name: 'Deck', places: { flat: 'balcony' } },
        ],
    };

    it('has its smoke in the open and its lamps as a glow, in a small box too', async () => {
        for (const box of [WIDE, SMALL]) {
            const { all, server } = await show({ 'demo.0.fire': true }, box, FLAT);
            const [smoke] = all('[data-house-over] [data-house-smoke="balcony"]');
            expect(smoke.querySelector('rect')).toBeNull();
            // It is a part of the house: it never goes.
            expect(smoke.getAttribute('data-house-beside')).toBeNull();
            await act(() => server.report('demo.0.deck', true));
            expect(all('ellipse[data-house-ahead="on"]')).toHaveLength(1);
        }
    });
});

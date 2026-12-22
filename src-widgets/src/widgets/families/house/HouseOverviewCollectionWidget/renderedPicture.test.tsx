/**
 * The gerechnetes Bild in the widget „Haus“ (ADR-0148): when it is asked for, what is seen until it is there and where
 * there is none, and that what is read and tapped stays as it is.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, settled, type HouseScene, type MountedHouseWidget } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { mockReducedMotion } from '@/testing/reducedMotion';
import {
    browserMemory,
    pictureBox,
    pictureSeen,
    picturesLoaded,
    studioStandIn,
    type StudioCase,
} from '@/testing/studioStandIn';
import type { DeviceList } from '@/widgets/families/house/shared/deviceList';

import HouseOverviewCollectionWidget from './HouseOverviewCollectionWidget';

/** A widget as people have it in a view. */
const WIDE = { width: 776, height: 394 };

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

/** The invented house with its galley, its library and its porch in the picture. */
const PLACED: DeviceList = {
    ...DEMO_HOUSE,
    rooms: [
        { id: 'galley', name: 'Galley', places: { house: 'lowerLeft' } },
        { id: 'library', name: 'Library', places: { house: 'attic' } },
        { id: 'porch', name: 'Porch', places: { house: 'garage' } },
    ],
};

const show = (scene: HouseScene): Promise<MountedHouseWidget> =>
    mountHouseWidget(HouseOverviewCollectionWidget, { list: PLACED, ...scene });

/** Lets time pass, and what it brings arrive. */
const pass = async (time: number): Promise<void> => {
    act(() => void vi.advanceTimersByTime(time));
    await settled();
};
const drawn = (container: HTMLElement): Element | null => container.querySelector('[data-house-drawn-picture]');
const isRendered = (container: HTMLElement): boolean => !!container.querySelector('[data-house-shown]');
const pictures = (container: HTMLElement): HTMLImageElement[] => [...container.querySelectorAll('img')];
/** How much of a picture is seen: its own part and that of all of them. */
const opacityOf = (image: HTMLElement): number =>
    Number(image.parentElement!.style.opacity) * Number(image.closest<HTMLElement>('.house-rendered')!.style.opacity);
const place = (container: HTMLElement, id: string): SVGElement =>
    container.querySelector(`[data-house-place="${id}"]`)!;
/** What is read aloud, in its order. */
const readAloud = (container: HTMLElement): (string | null)[] =>
    [...container.querySelectorAll('[data-house-picture] [aria-label]')].map(one => one.getAttribute('aria-label'));

describe('the gerechnetes Bild', () => {
    it('blends in over the drawn one once it is there', async () => {
        pictureBox(WIDE);
        const { studio } = studioStandIn();
        const { container } = await show({ studio });

        expect(drawn(container)).not.toBeNull();
        expect(pictures(container).map(opacityOf)).toEqual([0]);
        expect(isRendered(container)).toBe(false);

        picturesLoaded(container);
        expect(pictures(container).map(opacityOf)).toEqual([1]);
        expect(pictures(container)[0].parentElement!.style.transition).toBe('opacity 0.6s ease');
        expect(isRendered(container)).toBe(true);
    });

    it('does not blend under reduced motion', async () => {
        mockReducedMotion(true);
        pictureBox(WIDE);
        const { container } = await show({ studio: studioStandIn().studio });
        picturesLoaded(container);
        expect(pictures(container)[0].parentElement!.style.transition).toBe('none');
    });

    it('changes nothing of what is read aloud and of the names', async () => {
        const names = (container: HTMLElement): (string | null)[] =>
            [...container.querySelectorAll('[data-house-label]')].map(one => one.textContent);
        const { container: before } = await show({});
        pictureBox(WIDE);
        const { container } = await show({ studio: studioStandIn().studio });
        picturesLoaded(container);
        expect(isRendered(container)).toBe(true);
        expect(readAloud(container)).toEqual(readAloud(before));
        expect(names(container)).toEqual(names(before));
        expect(names(container)).toContain('Galley');
    });

    it.each<StudioCase>(['noWebGl', 'noGpu', 'tooSlow', 'contextLost', 'notLoaded', 'failed'])(
        'where there is none (%s) the drawn one stays, without a word',
        async refusal => {
            const errors = vi.spyOn(console, 'error');
            pictureBox(WIDE);
            const { studio, made } = studioStandIn(refusal);
            const { container } = await show({ studio });
            await pass(2000);
            expect(drawn(container)).not.toBeNull();
            expect(pictures(container)).toEqual([]);
            expect(made).toEqual([]);
            expect(container.querySelectorAll('[role="alert"]')).toHaveLength(0);
            expect(errors).not.toHaveBeenCalled();
        },
    );

    it('a picture the browser can not show leaves the drawn one', async () => {
        pictureBox(WIDE);
        const { container } = await show({ studio: studioStandIn().studio });
        act(() => void pictures(container)[0].dispatchEvent(new Event('error')));
        await pass(600);
        expect(pictures(container)).toEqual([]);
        expect(isRendered(container)).toBe(false);
    });

    it('is not asked for where the drawing shows more than it can: another Bauform, an open window', async () => {
        pictureBox(WIDE);
        const { studio, loads } = studioStandIn();
        await show({ studio, list: { ...PLACED, building: 'bungalow' } });
        await show({ studio, values: { 'demo.0.porthole': 2 } });
        expect(loads()).toBe(0);
    });
});

describe('a new picture', () => {
    it('is made only where something else is to be seen', async () => {
        pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        expect(made).toHaveLength(1);

        await server.report('demo.0.sensor', 23);
        await server.report('demo.0.detector', false);
        await server.report('demo.0.porthole', 0);
        await pass(10 * 60_000);
        expect(made).toHaveLength(1);

        await server.report('demo.0.lantern', true);
        await settled();
        expect(made).toHaveLength(2);
        expect(made[1].scene.places).toContainEqual({ id: 'lowerLeft', light: 'on' });
    });

    it('covers the old one, which stays until then and shows the lamp at once', async () => {
        pictureBox(WIDE);
        const { studio, hold } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        const [old] = pictures(container);

        const release = hold();
        act(() => void place(container, 'lowerLeft').dispatchEvent(new MouseEvent('click', { bubbles: true })));
        await settled();
        expect(server.writes).toEqual([{ id: 'demo.0.lantern', value: true }]);
        expect(pictures(container)).toEqual([old]);
        expect(isRendered(container)).toBe(true);
        const lit = [...container.querySelectorAll('[data-house-ahead]')];
        expect(lit.map(one => one.getAttribute('data-house-ahead'))).toEqual(['on']);

        release();
        await settled();
        expect(pictures(container)).toHaveLength(2);
        picturesLoaded(container);
        expect(pictures(container).map(opacityOf)).toEqual([1, 1]);
        await pass(600);
        const [now, ...others] = pictures(container);
        expect(others).toEqual([]);
        expect(now).not.toBe(old);
        expect(container.querySelectorAll('[data-house-ahead]')).toHaveLength(0);
    });

    it('that fails brings the drawn one back: an old picture would not tell the truth', async () => {
        pictureBox(WIDE);
        const { studio, turn } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        turn('failed');
        await server.report('demo.0.lantern', true);
        await settled();
        expect(isRendered(container)).toBe(false);
        expect(pictures(container).map(opacityOf)).toEqual([0]);
        await pass(600);
        expect(pictures(container)).toEqual([]);
    });

    it('that takes longer than a second: the drawn one comes back until it is there', async () => {
        pictureBox(WIDE);
        const { studio, hold } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        const all = container.querySelector<HTMLElement>('.house-rendered')!;

        const release = hold();
        await server.report('demo.0.lantern', true);
        await pass(700);
        expect(isRendered(container)).toBe(true);
        // Further changes do not make the old picture any younger.
        await server.report('demo.0.reading', 40);
        await pass(100);
        expect(isRendered(container)).toBe(false);
        expect(all.style.opacity).toBe('0');
        expect(all.style.transition).toBe('opacity 0.2s ease');

        release();
        await pass(1000);
        picturesLoaded(container);
        expect(isRendered(container)).toBe(true);
        expect(pictures(container).map(opacityOf)).toEqual([1]);
    });

    it('does not have to be there in a second where only the size is another one', async () => {
        const resize = pictureBox(WIDE);
        const { studio, hold } = studioStandIn();
        const { container } = await show({ studio });
        picturesLoaded(container);
        hold();
        resize({ width: 700, height: 394 });
        await pass(200);
        await pass(3000);
        expect(isRendered(container)).toBe(true);
    });

    it('gives way to the drawn one while there is smoke', async () => {
        pictureBox(WIDE);
        const { container, server } = await show({ studio: studioStandIn().studio });
        picturesLoaded(container);
        await server.report('demo.0.detector', true);
        expect(isRendered(container)).toBe(false);
        await server.report('demo.0.detector', false);
        await settled();
        expect(isRendered(container)).toBe(true);
    });
});

describe('the size of the picture', () => {
    it('is that of its box in pixels of the device, up to two for each', async () => {
        pictureBox(WIDE);
        vi.stubGlobal('devicePixelRatio', 1.5);
        const once = studioStandIn();
        await show({ studio: once.studio });
        expect(once.made[0].pixels).toEqual({ width: 1164, height: 591 });

        vi.stubGlobal('devicePixelRatio', 3);
        const phone = studioStandIn();
        await show({ studio: phone.studio });
        expect(phone.made[0].pixels).toEqual({ width: 1552, height: 788 });
    });

    it('fills its box to the pixel, or it would be blurred', async () => {
        pictureBox({ width: 763, height: 330 });
        const { container } = await show({ studio: studioStandIn().studio });
        const { left, top, width, height } = pictures(container)[0].style;
        expect({ left, top, width, height }).toEqual({ left: '0%', top: '0%', width: '100%', height: '100%' });
    });

    it('is asked for anew once it has settled; until then the old one keeps the house where it is', async () => {
        const resize = pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container } = await show({ studio });
        picturesLoaded(container);
        // Half as wide, as high: the house stays as large, and half of what is beside it is cut off.
        resize({ width: 500, height: 394 });
        expect(parseFloat(pictures(container)[0].style.width)).toBeCloseTo((776 / 500) * 100, 3);
        expect(parseFloat(pictures(container)[0].style.height)).toBeCloseTo(100, 3);
        for (const width of [700, 640, 600]) {
            resize({ width, height: 420 });
            await pass(100);
        }
        expect(made).toHaveLength(1);
        await pass(200);
        expect(made).toHaveLength(2);
        const { cutout, pixels } = made[1];
        expect(pixels.width / pixels.height).toBeCloseTo(600 / 420, 5);
        expect(cutout.width / cutout.height).toBeCloseTo(600 / 420, 5);
    });

    it('is not worth a picture where it is a tile, or nothing', async () => {
        pictureBox({ width: 200, height: 160 });
        const { studio, loads } = studioStandIn();
        await show({ studio });
        pictureBox({ width: 0, height: 0 });
        await show({ studio });
        expect(loads()).toBe(0);
    });

    it('does not matter behind the tile, which stays drawn', async () => {
        pictureBox(WIDE);
        const { studio, loads } = studioStandIn();
        const { container } = await show({ studio, box: { width: 180, height: 130 } });
        expect(drawn(container)).not.toBeNull();
        expect(loads()).toBe(0);
    });

    it('goes back to the drawn one where the box becomes a tile', async () => {
        const resize = pictureBox(WIDE);
        const { container } = await show({ studio: studioStandIn().studio });
        picturesLoaded(container);
        resize({ width: 200, height: 160 });
        await pass(200);
        await pass(600);
        expect(pictures(container)).toEqual([]);
        expect(drawn(container)).not.toBeNull();
    });
});

describe('a widget that can not be seen', () => {
    it('asks for nothing until it can', async () => {
        pictureBox(WIDE, false);
        const { studio, loads, made } = studioStandIn();
        const { container } = await show({ studio });
        await pass(2000);
        expect(loads()).toBe(0);
        pictureSeen(true);
        await settled();
        expect(made).toHaveLength(1);
        picturesLoaded(container);
        expect(isRendered(container)).toBe(true);
    });

    it('asks for nothing while the page is in the background', async () => {
        const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
        pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        await show({ studio });
        expect(made).toHaveLength(0);
        hidden.mockReturnValue(false);
        act(() => void document.dispatchEvent(new Event('visibilitychange')));
        await settled();
        expect(made).toHaveLength(1);
    });

    it('keeps its picture for when its view is opened again, where nothing has changed', async () => {
        const resize = pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container } = await show({ studio });
        picturesLoaded(container);
        const [picture] = pictures(container);
        resize({ width: 0, height: 0 });
        pictureSeen(false);
        await pass(5000);
        resize(WIDE);
        pictureSeen(true);
        await pass(200);
        expect(pictures(container)).toEqual([picture]);
        expect(isRendered(container)).toBe(true);
        expect(made).toHaveLength(1);
    });

    it('does not show an old picture when its view is opened again', async () => {
        pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        pictureSeen(false);
        await server.report('demo.0.lantern', true);
        await pass(1000);
        expect(made).toHaveLength(1);
        expect(isRendered(container)).toBe(false);
        pictureSeen(true);
        await settled();
        expect(made).toHaveLength(2);
    });
});

describe('several widgets on a page', () => {
    it('share one workshop, and the picture where it is the same', async () => {
        const { studio, loads, made } = studioStandIn();
        for (const width of [776, 776, 700, 650, 600, 550]) {
            pictureBox({ width, height: 394 });
            const { container } = await show({ studio });
            picturesLoaded(container);
            expect(isRendered(container)).toBe(true);
        }
        expect(loads()).toBe(1);
        expect(made).toHaveLength(5);
    });
});

describe('a device that is too slow', () => {
    it('is not tried anew when the page is loaded again, but when somebody wants it to', async () => {
        const memory = browserMemory();
        pictureBox(WIDE);
        await show({ studio: studioStandIn('tooSlow', memory).studio });

        const { studio, loads, made } = studioStandIn('finished', memory);
        const { container, server } = await show({ studio });
        await server.report('demo.0.lantern', true);
        expect(loads()).toBe(0);
        expect(isRendered(container)).toBe(false);

        act(() => studio.tryAgain());
        await settled();
        expect(made).toHaveLength(1);
        picturesLoaded(container);
        expect(isRendered(container)).toBe(true);
    });
});

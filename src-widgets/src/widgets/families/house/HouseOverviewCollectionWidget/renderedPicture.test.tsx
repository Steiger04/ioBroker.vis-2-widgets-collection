/**
 * The gerechnetes Bild in the widget „Haus“ (ADR-0148): when it is asked for, what is seen until it is there and where
 * there is none, and that what is read and tapped stays as it is.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, settled, type HouseScene, type MountedHouseWidget } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { DEMO_WEATHER } from '@/testing/houseWeather';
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
import type { PlaceDescription } from '@/widgets/families/house/shared/drawing/pictureDescription';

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

/** The rooms of that house after a bungalow was chosen for it. */
const IN_BUNGALOW: DeviceList['rooms'] = [{ ...PLACED.rooms[0], places: { bungalow: 'farLeft' } }];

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
/** Where smoke lies over the gerechnetes Bild. */
const smokeOver = (container: HTMLElement): (string | null)[] =>
    [...container.querySelectorAll<SVGElement>('[data-house-smoke]')]
        .filter(one => one.closest<HTMLElement>('[data-house-over]')!.style.opacity === '1')
        .map(one => one.getAttribute('data-house-smoke'));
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

    it.each(['house', 'bungalow', 'flat'] as const)('is there for every Bauform: %s', async building => {
        pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container } = await show({ studio, list: { ...PLACED, building } });
        picturesLoaded(container);
        expect(isRendered(container)).toBe(true);
        expect(made.map(({ scene }) => scene.building)).toEqual([building]);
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
        await pass(200);
        expect(made).toHaveLength(2);
        expect(made[1].scene.places).toContainEqual({ id: 'lowerLeft', light: 'on' });
    });

    it('is made as the sky closes, and none for what falls out of it: that falls over the picture', async () => {
        pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container, server } = await show({
            studio,
            list: { ...PLACED, weather: DEMO_WEATHER },
            values: { 'demo.0.weather': 'clear' },
        });
        picturesLoaded(container);
        const weather = async (now: string): Promise<string | null | undefined> => {
            await server.report('demo.0.weather', now);
            await pass(300);
            picturesLoaded(container);
            await pass(700);
            return container.querySelector('[data-house-falls]')?.getAttribute('data-house-falls');
        };
        expect(await weather('rain')).toBe('rain');
        expect(made.map(({ scene }) => scene.outside.clouds)).toEqual(['none', 'closed']);
        expect(await weather('hail')).toBe('hail');
        await pass(60_000);
        expect(isRendered(container)).toBe(true);
        expect(made).toHaveLength(2);
    });

    it('is made for the sun alone every ten minutes at the most', async () => {
        pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container } = await show({ studio, location: { latitude: 10, longitude: 0 } });
        picturesLoaded(container);
        // The hours in which it climbs fastest.
        for (let minute = 0; minute < 120; minute++) {
            await pass(60_000);
        }
        expect(made.length).toBeGreaterThan(1);
        expect(made.length).toBeLessThanOrEqual(13);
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
        await pass(200);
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

    it('lets go of those it covers also where others keep coming: a picture takes much memory', async () => {
        pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        const most: number[] = [];
        for (let change = 0; change < 12; change++) {
            await server.report('demo.0.reading', change % 2 ? 0 : 40);
            await server.report('demo.0.porthole', change % 3);
            await pass(250);
            picturesLoaded(container);
            most.push(pictures(container).length);
        }
        expect(made.length).toBeGreaterThan(5);
        // As many as can come while one blends in.
        expect(Math.max(...most)).toBeLessThanOrEqual(4);
        expect(isRendered(container)).toBe(true);
        await pass(600);
        expect(pictures(container)).toHaveLength(1);
    });

    it('that fails brings the drawn one back: an old picture would not tell the truth', async () => {
        pictureBox(WIDE);
        const { studio, turn } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        turn('failed');
        await server.report('demo.0.lantern', true);
        await pass(200);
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
        await server.report('demo.0.porthole', 2);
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

    it('that arrives just as the old one goes is not thrown away with it', async () => {
        pictureBox(WIDE);
        const { studio, hold } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        const release = hold();
        await server.report('demo.0.porthole', 2);
        await pass(1000);
        expect(isRendered(container)).toBe(false);

        // It is there, and the browser takes its time to read it.
        release();
        await settled();
        const [next] = pictures(container).slice(-1);
        await pass(2000);
        expect(pictures(container)).toEqual([next]);
        picturesLoaded(container);
        expect(isRendered(container)).toBe(true);
    });

    it('that comes while the old one goes is never seen over it, but over the drawn one', async () => {
        pictureBox(WIDE);
        const { studio, hold } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        const [old] = pictures(container);
        const release = hold();
        await server.report('demo.0.porthole', 2);
        await pass(800);
        expect(opacityOf(old)).toBe(0);

        release();
        await settled();
        picturesLoaded(container);
        expect(opacityOf(old)).toBe(0);
        expect(isRendered(container)).toBe(false);

        await pass(200);
        expect(pictures(container)).not.toContain(old);
        expect(pictures(container).map(opacityOf)).toEqual([1]);
        expect(isRendered(container)).toBe(true);
    });

    it('is not needed where all is as before by then: the old one is true again', async () => {
        pictureBox(WIDE);
        const { studio, hold } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        const [old] = pictures(container);
        hold();
        await server.report('demo.0.porthole', 2);
        await pass(850);
        expect(isRendered(container)).toBe(false);
        await server.report('demo.0.porthole', 0);
        expect(isRendered(container)).toBe(true);
        await pass(1000);
        expect(pictures(container)).toEqual([old]);
        expect(isRendered(container)).toBe(true);
    });

    it('that is out of date itself when it comes gets no second of its own', async () => {
        pictureBox(WIDE);
        const { studio, hold } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        await server.report('demo.0.porthole', 2);
        await pass(150);
        const release = hold();
        await server.report('demo.0.porthole', 1);
        await pass(500);
        picturesLoaded(container);
        expect(isRendered(container)).toBe(true);
        await pass(300);
        expect(isRendered(container)).toBe(false);
        release();
    });

    it('that comes too late and out of date is not seen at all', async () => {
        pictureBox(WIDE);
        const { studio, hold } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        const release = hold();
        await server.report('demo.0.porthole', 2);
        await pass(800);
        await server.report('demo.0.porthole', 1);
        release();
        await settled();
        hold();
        picturesLoaded(container);
        for (let time = 0; time < 1000; time += 50) {
            expect(isRendered(container)).toBe(false);
            await pass(50);
        }
    });

    it('has a second from the last lamp: those before are seen already', async () => {
        pictureBox(WIDE);
        const { studio, hold } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        hold();
        await server.report('demo.0.lantern', true);
        await pass(700);
        await server.report('demo.0.reading', 40);
        await pass(700);
        expect(isRendered(container)).toBe(true);
        await pass(100);
        expect(isRendered(container)).toBe(false);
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

    it('is there anew after another Bauform is chosen: the old one goes at once, and all else is where the new one has it', async () => {
        pictureBox(WIDE);
        const { studio, made, hold } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        const release = hold();
        await server.store({ ...PLACED, building: 'bungalow', rooms: IN_BUNGALOW });

        // Not a moment of the house below the taps of the bungalow.
        expect(pictures(container)).toEqual([]);
        expect(isRendered(container)).toBe(false);
        expect(container.querySelector('[data-house-drawn="farLeft"]')).not.toBeNull();
        expect(place(container, 'farLeft')).not.toBeNull();
        expect(place(container, 'attic')).toBeNull();

        await pass(200);
        release();
        await settled();
        picturesLoaded(container);
        expect(isRendered(container)).toBe(true);
        expect(pictures(container)).toHaveLength(1);
        expect(made[made.length - 1].scene.building).toBe('bungalow');
    });

    it('is not that of a Bauform that was left while it was being made', async () => {
        pictureBox(WIDE);
        const { studio, hold } = studioStandIn();
        const release = hold();
        const { container, server } = await show({ studio });
        await server.store({ ...PLACED, building: 'bungalow', rooms: IN_BUNGALOW });
        release();
        await settled();
        // Before the pause is over: what has come till now was asked for the house.
        expect(pictures(container)).toHaveLength(1);
        await pass(500);
        expect(pictures(container)).toHaveLength(1);
    });
});

describe('smoke', () => {
    const SMOKE = { 'demo.0.detector': true };

    it('lies over the picture at once, and no other picture is made for it', async () => {
        pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        expect(smokeOver(container)).toEqual([]);

        await server.report('demo.0.detector', true);
        expect(smokeOver(container)).toEqual(['lowerLeft']);
        expect(isRendered(container)).toBe(true);
        await pass(2000);
        expect(made).toHaveLength(1);

        await server.report('demo.0.detector', false);
        expect(smokeOver(container)).toEqual([]);
    });

    it('is seen while the first picture is being made, in the drawn one, and after that over it', async () => {
        pictureBox(WIDE);
        const { studio, hold } = studioStandIn();
        const release = hold();
        const { container } = await show({ studio, values: SMOKE });
        expect(container.querySelector('[data-house-drawn="lowerLeft"] .house-pulse')).not.toBeNull();
        expect(smokeOver(container)).toEqual([]);

        release();
        await settled();
        picturesLoaded(container);
        expect(isRendered(container)).toBe(true);
        expect(smokeOver(container)).toEqual(['lowerLeft']);
    });

    it('does not wait for the picture that is being made', async () => {
        pictureBox(WIDE);
        const { studio, hold } = studioStandIn();
        const { container, server } = await show({ studio });
        picturesLoaded(container);
        hold();
        await server.report('demo.0.porthole', 2);
        await pass(500);
        await server.report('demo.0.detector', true);
        expect(smokeOver(container)).toEqual(['lowerLeft']);
    });

    it('goes over into the drawn one with the picture: it is never gone in between', async () => {
        pictureBox(WIDE);
        const { container, server } = await show({ studio: studioStandIn().studio, values: SMOKE });
        picturesLoaded(container);
        await server.store({
            ...PLACED,
            building: 'bungalow',
            rooms: [{ ...PLACED.rooms[0], places: { bungalow: 'left' } }],
        });
        expect(isRendered(container)).toBe(false);
        expect(smokeOver(container)).toEqual([]);
        expect(container.querySelector('[data-house-drawn="left"] .house-pulse')).not.toBeNull();
    });

    it('stays, and stays red, where there is no connection any more and all else is grey', async () => {
        pictureBox(WIDE);
        const { container, server } = await show({ studio: studioStandIn().studio, values: SMOKE });
        picturesLoaded(container);
        await server.disconnect();
        await pass(500);
        picturesLoaded(container);
        expect(smokeOver(container)).toEqual(['lowerLeft']);
        const isGrey = (one: Element | null): boolean =>
            !!one && (getComputedStyle(one).filter.startsWith('gray') || isGrey(one.parentElement));
        expect(isGrey(container.querySelector('.house-rendered'))).toBe(true);
        expect(isGrey(container.querySelector('[data-house-smoke]'))).toBe(false);
    });

    it('is one of the gate where it is in the garage, not of the wall around it', async () => {
        pictureBox(WIDE);
        const { container } = await show({
            studio: studioStandIn().studio,
            list: { ...PLACED, rooms: [{ id: 'galley', name: 'Galley', places: { house: 'garage' } }] },
            values: SMOKE,
        });
        picturesLoaded(container);
        const red = container.querySelector('[data-house-smoke="garage"] rect[fill]')!;
        // The gate is 98 of 130 units wide, and seen a little smaller as it stands back.
        expect(Number(red.getAttribute('width'))).toBeGreaterThan(90);
        expect(Number(red.getAttribute('width'))).toBeLessThan(98);
    });
});

describe('many reports', () => {
    /** A house with a lamp and a window in every room. */
    const ROOMS = [
        'attic',
        'upperLeft',
        'upperMiddle',
        'upperRight',
        'lowerLeft',
        'besideDoor',
        'lowerRight',
        'cellar',
    ];
    const MANY: DeviceList = {
        ...DEMO_HOUSE,
        rooms: ROOMS.map(id => ({ id, name: id, places: { house: id } })),
        devices: ROOMS.map(id => ({
            id: `lamp-${id}`,
            room: id,
            name: 'Lamp',
            kind: 'light',
            oid: `demo.0.${id}`,
            mapping: { on: [true], off: [false] },
        })),
    };
    const ALL_ON = Object.fromEntries(ROOMS.map(id => [`demo.0.${id}`, true]));

    it('of lamps that go off one after the other make one picture, and that shows them all off', async () => {
        pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container, server } = await show({ studio, list: MANY, values: ALL_ON });
        picturesLoaded(container);
        expect(made).toHaveLength(1);

        for (const [index, id] of ROOMS.entries()) {
            await server.report(`demo.0.${id}`, false);
            await pass(80);
            // What is known already is seen meanwhile.
            expect(container.querySelectorAll('[data-house-ahead="off"]')).toHaveLength(index + 1);
        }
        await pass(200);
        expect(made).toHaveLength(2);
        expect(made[1].scene.places.filter(({ light }) => light)).toEqual([]);
        picturesLoaded(container);
        await pass(600);
        expect(container.querySelectorAll('[data-house-ahead]')).toHaveLength(0);
        expect(readAloud(container).filter(text => text?.includes('light on'))).toEqual([]);
    });

    it('do not hold up a single change: its picture is there well within a second', async () => {
        pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container, server } = await show({ studio, list: MANY, values: ALL_ON });
        picturesLoaded(container);
        await server.report('demo.0.attic', false);
        await pass(200);
        expect(made).toHaveLength(2);
    });

    it('that nothing is known of any more, without a connection, make one dark picture', async () => {
        pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container, server } = await show({ studio, list: MANY, values: ALL_ON });
        picturesLoaded(container);
        await server.disconnect();
        await pass(1000);
        expect(made).toHaveLength(2);
        expect(made[1].scene.places).toEqual(expect.arrayContaining(ROOMS.map(id => ({ id }))));
        picturesLoaded(container);
        const picture = container.querySelector('.house-rendered')!;
        expect(getComputedStyle(picture.parentElement!).filter).toBe('grayscale(0.9)');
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

    it.each([
        ['a widget of 440 × 300', { width: 408, height: 150 }],
        ['a widget of 360 × 460', { width: 328, height: 238 }],
        ['less still', { width: 200, height: 160 }],
    ])('does not have to be large enough for the names: %s', async (_, size) => {
        pictureBox(size);
        const { container } = await show({ studio: studioStandIn().studio });
        picturesLoaded(container);
        expect(isRendered(container)).toBe(true);
    });

    it('has to be one', async () => {
        const { studio, loads } = studioStandIn();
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
});

describe('the picture and the texts beside it', () => {
    /** What a room says of its lamp and its window, in words, by what the picture shows. */
    const inWords = ({ light, window }: PlaceDescription): string[] => [
        ...(light === 'on' ? ['light on'] : []),
        ...(window ? [`window ${window}`] : []),
    ];
    const SAID = /light on|window (?:open|tilted)/g;

    it.each<[string, HouseScene['values'], Record<string, Omit<PlaceDescription, 'id'>>, boolean?]>([
        ['everything closed and off', {}, {}],
        ['a lamp', { 'demo.0.lantern': true }, { lowerLeft: { light: 'on' } }],
        ['an open window', { 'demo.0.porthole': 2 }, { lowerLeft: { window: 'open' } }],
        [
            'a tilted window with light behind it',
            { 'demo.0.porthole': 1, 'demo.0.lantern': true },
            { lowerLeft: { light: 'on', window: 'tilted' } },
        ],
        [
            'two rooms',
            { 'demo.0.skylight': true, 'demo.0.reading': 40, 'demo.0.porthole': 2 },
            { attic: { light: 'on', window: 'open' }, lowerLeft: { window: 'open' } },
        ],
        ['a window nobody can read', { 'demo.0.porthole': 9, 'demo.0.lantern': true }, { lowerLeft: { light: 'on' } }],
        [
            'a lamp nobody can read',
            { 'demo.0.lantern': undefined, 'demo.0.porthole': 1 },
            { lowerLeft: { window: 'tilted' } },
        ],
        ['an open lock', { 'demo.0.lock': 'UNLOCKED' }, {}, true],
        ['a lock nobody can read', { 'demo.0.lock': undefined }, {}],
        ['smoke', { 'demo.0.detector': true, 'demo.0.lantern': true }, { lowerLeft: { light: 'on' } }],
    ])('say the same: %s', async (_, values, shows, unlocked = false) => {
        pictureBox(WIDE);
        const { studio, made } = studioStandIn();
        const { container } = await show({ studio, values });
        expect(made).toHaveLength(1);
        const { scene } = made[0];
        const shown = Object.fromEntries(
            scene.places.filter(one => one.light ?? one.window).map(({ id, ...what }) => [id, what]),
        );
        expect(shown).toEqual(shows);
        expect(!!scene.doorUnlocked).toBe(unlocked);

        picturesLoaded(container);
        for (const { id, ...what } of scene.places) {
            const says = place(container, id).getAttribute('aria-label') ?? '';
            expect(says.match(SAID) ?? []).toEqual(inWords({ id, ...what }));
        }
        const counted = (kind: string): string | null | undefined =>
            container.querySelector(`[data-house-counter="${kind}"]`)?.textContent;
        expect(container.querySelector('[data-house-door]')?.getAttribute('aria-label')?.includes('unlocked')).toBe(
            unlocked,
        );
        const windows = Object.values(shows).filter(({ window }) => window).length;
        const lights = Object.values(shows).filter(({ light }) => light).length;
        expect(counted('window')).toMatch(windows ? new RegExp(`${windows} open`) : /^(?!.*\d open)/);
        expect(counted('light')).toMatch(lights ? new RegExp(`${lights} on`) : /^(?!.*\d on)/);
    });

    it('mark what is not readable in the rendered picture too: dark, closed and „?“', async () => {
        pictureBox(WIDE);
        const { container } = await show({
            studio: studioStandIn().studio,
            values: { 'demo.0.porthole': 9, 'demo.0.lantern': undefined, 'demo.0.lock': undefined },
        });
        picturesLoaded(container);
        expect(isRendered(container)).toBe(true);
        const names = [...container.querySelectorAll('[data-house-label="quiet"]')].map(one => one.textContent);
        expect(names).toEqual(['Library', 'Galley?', 'Porch?', 'Front door?']);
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
    it('does not go to and fro between the pictures: after a few it stays with the drawn ones and says why', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] });
        pictureBox(WIDE);
        const { studio, takes } = studioStandIn();
        takes(2500);
        const { container, server } = await show({ studio });
        const seen: string[] = [];
        for (let change = 0; change < 8; change++) {
            await server.report('demo.0.porthole', change % 3);
            await server.report('demo.0.lantern', change % 2 === 0);
            for (let time = 0; time < 5000; time += 100) {
                await pass(100);
                picturesLoaded(container);
                const now = isRendered(container) ? '3D' : 'drawn';
                if (seen[seen.length - 1] !== now) {
                    seen.push(now);
                }
            }
        }
        expect(seen).toEqual(['drawn', '3D', 'drawn', '3D', 'drawn']);
        expect(studio.refusal()).toBe('tooSlow');
    });

    it('is not tried anew when the page is loaded again, but when somebody wants it to', async () => {
        const memory = browserMemory();
        pictureBox(WIDE);
        await show({ studio: studioStandIn('tooSlow', memory).studio });
        await pass(2000);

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

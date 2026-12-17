/**
 * What the picture of the house shows of the season, the weather and the snow (ADR-0147).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, recordingOf, type HouseScene, type HouseServer } from '@/testing/houseScene';
import { DEMO_WEATHER } from '@/testing/houseWeather';
import { speak } from '@/testing/hostLanguage';
import { mockReducedMotion } from '@/testing/reducedMotion';
import { BUILDINGS, type DeviceList } from '@/widgets/families/house/shared/deviceList';

import HouseOverviewCollectionWidget from './HouseOverviewCollectionWidget';

beforeEach(() => speak('en'));
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const HOUR = 3_600_000;
const NORTH = { latitude: 51, longitude: 10 };
const SOUTH = { latitude: -34, longitude: 18 };

/** Noon in January. */
const NOW = Date.UTC(2026, 0, 20, 11);

/** The invented house in its invented weather. */
const OUTDOORS: DeviceList = { ...DEMO_HOUSE, weather: DEMO_WEATHER };

interface Shown {
    container: HTMLElement;
    server: HouseServer;
    /** What the picture says of the outside. */
    says: () => string | undefined;
    find: (selector: string) => Element | null;
}

async function show({ now = NOW, ...scene }: HouseScene & { now?: number } = {}): Promise<Shown> {
    vi.useFakeTimers({ now });
    const { container, server } = await mountHouseWidget(HouseOverviewCollectionWidget, {
        list: OUTDOORS,
        location: NORTH,
        ...scene,
    });
    return {
        container,
        server,
        says: () => container.querySelector('svg[role="group"]')?.getAttribute('aria-label')?.split('. ')[1],
        find: selector => container.querySelector(selector),
    };
}

const later = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

describe('the season', () => {
    it.each([
        ['January in the north', Date.UTC(2026, 0, 20, 11), NORTH, 'winter'],
        ['January in the south', Date.UTC(2026, 0, 20, 11), SOUTH, 'summer'],
        ['October in the north', Date.UTC(2026, 9, 20, 11), NORTH, 'autumn'],
        ['October in the south', Date.UTC(2026, 9, 20, 11), SOUTH, 'spring'],
        ['January somewhere', Date.UTC(2026, 0, 20, 11), undefined, null],
    ])('%s', async (_case, now, location, season) => {
        const { find } = await show({ now, location });

        expect(find('[data-house-drawing]')?.getAttribute('data-house-season')).toBe(season);
    });

    it.each([
        ['Christmas', Date.UTC(2026, 11, 24, 11), true],
        ['the end of January', NOW, false],
    ])('has the tree in the living room at %s', async (_case, now, stands) => {
        const { find } = await show({ now });

        expect(!!find('[data-house-christmas]')).toBe(stands);
    });
});

describe('the weather', () => {
    it.each([
        ['clear', 'Outside: clear', null, null, true],
        ['clouds', 'Outside: cloudy', 'some', null, true],
        ['rain', 'Outside: rain', 'closed', 'rain', false],
        ['snow', 'Outside: snowfall, snow on the ground', 'closed', 'snow', false],
        ['hail', 'Outside: hail', 'closed', 'hail', false],
    ])('%s', async (value, said, clouds, falls, sun) => {
        const { find, says } = await show({ values: { 'demo.0.weather': value } });

        expect(says()).toBe(said);
        expect(find('[data-house-clouds]')?.getAttribute('data-house-clouds') ?? null).toBe(clouds);
        expect(find('[data-house-falls]')?.getAttribute('data-house-falls') ?? null).toBe(falls);
        expect(!!find('[data-house-sun]')).toBe(sun);
    });

    it('follows the data point, and the stars come out again', async () => {
        const { find, server } = await show({ now: Date.UTC(2026, 0, 20, 23), values: { 'demo.0.weather': 'rain' } });
        const stars = (): number => find('[data-house-sky]')?.querySelectorAll('circle').length ?? 0;
        expect(stars()).toBe(0);

        await server.report('demo.0.weather', 'clear');
        expect(find('[data-house-falls]')).toBeNull();
        expect(stars()).toBeGreaterThan(50);
    });

    it.each<[string, HouseScene]>([
        ['a value nobody has assigned', { values: { 'demo.0.weather': 'fog' } }],
        ['no value', { values: { 'demo.0.weather': undefined } }],
        ['no data point', { list: DEMO_HOUSE }],
    ])('is drawn clear, but not called so, with %s', async (_case, scene) => {
        const { find, says } = await show(scene);

        expect(says()).toBeUndefined();
        expect(find('[data-house-clouds]')).toBeNull();
        expect(find('[data-house-falls]')).toBeNull();
        expect(find('[data-house-sun]')).not.toBeNull();
    });

    it.each([
        [true, 'still'],
        [false, 'moving'],
    ])('under reduced motion %s the rain and the clouds are %s', async (reduce, _state) => {
        mockReducedMotion(reduce);
        const { find } = await show({ values: { 'demo.0.weather': 'rain' } });

        for (const selector of ['.house-falling', '.house-drift']) {
            const { animation } = getComputedStyle(find(selector) as Element);
            expect(!!animation && animation !== 'none').toBe(!reduce);
        }
    });

    it('falls behind the names of the rooms, and takes no tap', async () => {
        const { container, find } = await show({
            list: { ...OUTDOORS, rooms: [{ id: 'galley', name: 'Galley', places: { house: 'lowerLeft' } }] },
            values: { 'demo.0.weather': 'rain' },
        });
        const falls = find('[data-house-falls]') as Element;
        const name = container.querySelector('[data-house-label]') as Element;

        expect(falls.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(getComputedStyle(falls).pointerEvents).toBe('none');
    });

    it('never makes the house less calm', async () => {
        const { container } = await show({ values: { 'demo.0.weather': undefined } });

        expect(container.textContent).toContain('Everything closed, everything off');
    });
});

describe('lying snow', () => {
    /** It snowed for an hour until so many hours ago. */
    const snowed =
        (hoursAgo: number, then = 'clouds') =>
        (server: HouseServer): void =>
            server.holdRecording('demo.0.weather', [
                { ts: NOW - (hoursAgo + 1) * HOUR, val: 'snow' },
                { ts: NOW - hoursAgo * HOUR, val: then },
            ]);
    const clouds = { 'demo.0.weather': 'clouds', 'demo.0.outside': -3 };

    it.each(BUILDINGS)('lies on the %s, on the ground and on the firs', async building => {
        const list = { ...OUTDOORS, building };
        const bare = await show({ list, values: { 'demo.0.weather': 'clear' } });
        expect(bare.find('[data-house-snow]')).toBeNull();

        const { container, find } = await show({ list, values: { 'demo.0.weather': 'snow' } });
        expect(container.querySelectorAll('[data-house-snow]').length).toBeGreaterThan(4);
        expect(find('[data-house-snowman]')).not.toBeNull();
    });

    it('goes by the snow depth of its data point', async () => {
        const { says, server } = await show({
            values: { 'demo.0.weather': 'clear', 'demo.0.snow': 0.37, 'demo.0.outside': 4 },
            before: one => one.holdObject('demo.0.snow', { name: 'Snow', unit: 'm' }),
        });
        expect(says()).toBe('Outside: clear, snow on the ground');

        await server.report('demo.0.snow', 0);
        expect(says()).toBe('Outside: clear');
    });

    it.each<[string, HouseScene, boolean]>([
        ['snow fell 10 hours ago and it freezes', { values: clouds, before: snowed(10) }, true],
        ['snow fell 14 hours ago', { values: clouds, before: snowed(14) }, false],
        ['it thaws', { values: { ...clouds, 'demo.0.outside': 3 }, before: snowed(2) }, false],
        ['nothing is recorded', { values: clouds }, false],
    ])('goes by the recorded weather without one: %s', async (_case, scene, lies) => {
        const { says } = await show(scene);

        expect(says()).toBe(lies ? 'Outside: cloudy, snow on the ground' : 'Outside: cloudy');
    });

    it('stays when it stops snowing, and is gone after its hours', async () => {
        const { says, server } = await show({
            values: { 'demo.0.weather': 'snow', 'demo.0.outside': -3 },
            before: one => one.holdRecording('demo.0.weather', [{ ts: NOW - HOUR, val: 'snow' }]),
        });
        const told = new Set<string | undefined>();
        const observer = new MutationObserver(() => told.add(says()));
        observer.observe(document.body, { subtree: true, attributes: true });
        await server.report('demo.0.weather', 'clouds');
        await later(1000);
        observer.disconnect();
        // Not even while its recording is read does it melt.
        expect([...told]).toEqual(['Outside: cloudy, snow on the ground']);

        vi.setSystemTime(NOW + 11 * HOUR);
        await later(1000);
        expect(says()).toBe('Outside: cloudy, snow on the ground');
        vi.setSystemTime(NOW + 12 * HOUR + 2000);
        await later(1000);
        expect(says()).toBe('Outside: cloudy');
    });

    it('reads the recording only where nothing else answers', async () => {
        const depth = await show({
            values: { ...clouds, 'demo.0.snow': 3 },
            before: one => {
                snowed(2)(one);
                one.holdObject('demo.0.snow', { name: 'Snow', unit: 'cm' });
            },
        });
        const snowing = await show({ values: { ...clouds, 'demo.0.weather': 'snow' }, before: snowed(2) });
        const needed = await show({ values: clouds, before: snowed(2) });

        expect(depth.server.recordingsRead).toEqual([]);
        expect(snowing.server.recordingsRead).toEqual([]);
        expect(new Set(needed.server.recordingsRead)).toEqual(new Set(['demo.0.weather']));
    });

    it('tries a recording again that did not answer', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const { says, server } = await show({
            values: clouds,
            before: one => {
                snowed(2)(one);
                one.refuse(recordingOf('demo.0.weather'));
            },
        });
        expect(says()).toBe('Outside: cloudy');

        server.allow(recordingOf('demo.0.weather'));
        await later(10 * 60_000);
        expect(says()).toBe('Outside: cloudy, snow on the ground');
    });
});

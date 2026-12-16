/**
 * „Jahreszeit und Wetter“ in „Haus einrichten“: what is chosen there is stored, and the window says what the picture
 * makes of it (ADR-0147).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The data point browser while it is open. */
const { browser } = vi.hoisted(() => ({
    browser: { onOk: undefined as ((selected: string) => void) | undefined },
}));
vi.mock('@iobroker/gui-components', async importOriginal => ({
    ...(await importOriginal<object>()),
    SelectID: ({ onOk }: { onOk: (selected: string) => void }) => {
        browser.onOk = onOk;
        return null;
    },
}));

import { DEMO_HOUSE, recordingOf, settled, type HouseScene, type HouseServer } from '@/testing/houseScene';
import { button, dialog, open, press, pressable, storedIn } from '@/testing/houseSetupScene';
import { DEMO_WEATHER } from '@/testing/houseWeather';
import { speak } from '@/testing/hostLanguage';
import type { DeviceList, HouseWeather } from '../deviceList';

beforeEach(() => speak('en'));
afterEach(() => {
    vi.restoreAllMocks();
    browser.onOk = undefined;
});

const HOUR = 3_600_000;

const houseIn = (weather: HouseWeather): DeviceList => ({ ...DEMO_HOUSE, weather });

/** Picks a data point in the browser the last button opened. */
async function pick(id: string): Promise<void> {
    act(() => browser.onOk?.(id));
    await settled();
}

/** Opens the card over a scene. */
async function openCard(scene: Pick<HouseScene, 'list' | 'values' | 'before' | 'location'> = {}): Promise<HouseServer> {
    const { server } = await open({ location: { latitude: 51, longitude: 10 }, ...scene });
    await press('Season and weather');
    return server;
}

const notes = (): string[] => [...dialog()!.querySelectorAll('[data-info-box]')].map(one => one.textContent ?? '');
const says = (part: string): boolean => notes().some(note => note.includes(part));

/** Takes a value from a list under a caption. */
async function choose(label: string, value: string): Promise<void> {
    const field = dialog()!.querySelector(`[role="combobox"][aria-label="${label}"]`) as HTMLElement;
    act(() => void field.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })));
    const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
        one => one.textContent === value,
    )!;
    act(() => option.click());
    await settled();
}

/** Sets the hours snow stays. */
function setHours(hours: number): void {
    const input = dialog()!.querySelector<HTMLInputElement>('input[type="number"][aria-label^="Snow stays"]')!;
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, String(hours));
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
}

describe('the card „Season and weather“', () => {
    it('stores the chosen data points and how long snow stays', async () => {
        const server = await openCard({
            values: { 'demo.0.raining': true, 'demo.0.snow': 4, 'demo.0.outside': -2 },
            before: one => {
                one.holdObject('demo.0.raining', { name: 'Rain', type: 'boolean', role: 'sensor.rain' });
                one.holdObject('demo.0.snow', { name: 'Snow', type: 'number', unit: 'cm' });
            },
        });

        await press('Choose data point: Weather');
        await pick('demo.0.raining');
        await press('Choose data point: Snow depth');
        await pick('demo.0.snow');
        await press('Choose data point: Outdoor temperature');
        await pick('demo.0.outside');
        setHours(36);
        await press('Apply');

        expect(storedIn(server).weather).toEqual({
            condition: { oid: 'demo.0.raining', mapping: { rain: [true], clear: [false] } },
            snowDepth: 'demo.0.snow',
            outdoorTemperature: 'demo.0.outside',
            snowHours: 36,
        });
    });

    it('says of every field what happens without it, and lets each be taken out again', async () => {
        const server = await openCard({ list: houseIn(DEMO_WEATHER) });
        const without = ['always shows clear weather', 'With a snow depth', 'Without an outdoor temperature'];
        expect(without.filter(says)).toEqual([]);

        await press('Remove data point: Weather');
        await press('Remove data point: Snow depth');
        await press('Remove data point: Outdoor temperature');
        expect(without.filter(says)).toEqual(without);
        expect(pressable('Remove data point')).toBeUndefined();

        await press('Apply');
        expect(storedIn(server).weather).toEqual({ snowHours: 12 });
    });

    it('guesses no meaning of a value', async () => {
        const server = await openCard({
            values: { 'demo.0.code': 61 },
            before: one => one.holdObject('demo.0.code', { name: 'Code', type: 'number', role: 'value' }),
        });
        await press('Choose data point: Weather');
        await pick('demo.0.code');

        expect(says('Assign at least one')).toBe(true);
        expect(says('reports “61”')).toBe(true);
        await press('Apply');
        expect(storedIn(server).weather.condition).toEqual({ oid: 'demo.0.code' });
    });

    it('says when a value is not assigned, as long as it is reported', async () => {
        const server = await openCard({ list: houseIn(DEMO_WEATHER), values: { 'demo.0.weather': 'fog' } });
        expect(says('reports “fog”, which is not assigned')).toBe(true);

        await server.report('demo.0.weather', 'rain');
        expect(says('not assigned')).toBe(false);
    });
});

describe('the unit of the snow depth', () => {
    const list = houseIn({ snowDepth: 'demo.0.snow', snowHours: 12 });
    const asks = (): boolean => !!dialog()!.querySelector('[aria-label="Unit of the snow depth"]');

    it.each(['m', 'cm', 'mm'])('is taken from the data point: %s', async unit => {
        await openCard({
            list,
            values: { 'demo.0.snow': 1 },
            before: one => one.holdObject('demo.0.snow', { name: 'Snow', unit }),
        });

        expect(asks()).toBe(false);
    });

    it('is asked for where the data point names none, and counts only then', async () => {
        const server = await openCard({ list, values: { 'demo.0.snow': 40 } });
        expect(asks()).toBe(true);
        expect(says('does not say its unit')).toBe(true);
        const picture = (): string | null | undefined =>
            dialog()!.querySelector('svg[role="group"]')?.getAttribute('aria-label');
        expect(picture()).toBe('Picture of the house');

        await choose('Unit of the snow depth', 'mm');
        expect(says('does not say its unit')).toBe(false);
        expect(picture()).toBe('Picture of the house. Outside: snow on the ground');

        await press('Apply');
        expect(storedIn(server).weather).toEqual({ ...list.weather, snowDepthUnit: 'mm' });
    });

    it('belongs to its data point: another one is asked anew', async () => {
        const server = await openCard({
            list: houseIn({ ...list.weather, snowDepthUnit: 'mm' }),
            values: { 'demo.0.snow': 40, 'demo.0.depth': 40 },
        });
        await press('Choose data point: Snow depth');
        await pick('demo.0.depth');
        expect(says('does not say its unit')).toBe(true);

        await press('Apply');
        expect(storedIn(server).weather).toEqual({ snowDepth: 'demo.0.depth', snowHours: 12 });
    });
});

describe('what the rules cannot do', () => {
    const weather: HouseWeather = { ...DEMO_WEATHER, snowDepth: undefined };
    const values = { 'demo.0.weather': 'clouds', 'demo.0.outside': -3 };

    it('says when the weather is not recorded, and is silent once it is', async () => {
        const server = await openCard({ list: houseIn(weather), values });
        expect(says('is not recorded')).toBe(true);

        server.holdRecording('demo.0.weather', [{ ts: Date.now() - 2 * HOUR, val: 'snow' }]);
        await server.changeObject('demo.0.weather', { name: 'Weather', custom: { 'history.0': {} } });
        await settled();
        expect(says('is not recorded')).toBe(false);
    });

    it('says when the recording could not be read', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        await openCard({
            list: houseIn(weather),
            values,
            before: one => {
                one.holdRecording('demo.0.weather', []);
                one.refuse(recordingOf('demo.0.weather'));
            },
        });

        expect(says('could not be read')).toBe(true);
    });

    it('does not ask for a recording nobody needs', async () => {
        await openCard({ list: houseIn({ ...weather, snowHours: 0 }), values });

        expect(says('is not recorded')).toBe(false);
    });

    it('says that there is no season without a location', async () => {
        await openCard({ location: undefined });
        expect(says('without a sun and without a season')).toBe(true);
    });

    it('sums up what the picture shows', async () => {
        vi.useFakeTimers({ now: Date.UTC(2026, 0, 20, 11), toFake: ['Date'] });
        await open({
            location: { latitude: 51, longitude: 10 },
            list: houseIn(weather),
            values: { ...values, 'demo.0.weather': 'snow' },
        });

        expect(button('Season and weather').textContent).toContain('winter, snowfall, snow on the ground');
        vi.useRealTimers();
    });
});

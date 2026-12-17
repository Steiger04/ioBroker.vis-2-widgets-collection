/**
 * The places outside the walls in the widget „Haus“ (ADR-0147): a terrace or a balcony is in the picture only with a
 * room, says and does what its room does, and gives way to the house where the picture is too small for both.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ruleValue } from '@/testing/cssRules';
import { speak } from '@/testing/hostLanguage';
import { DEMO_HOUSE, mountHouseWidget, settled, type HouseScene, type HouseServer } from '@/testing/houseScene';
import HouseGoodNightCollectionWidget from '@/widgets/families/house/HouseGoodNightCollectionWidget/HouseGoodNightCollectionWidget';
import {
    BUILDINGS,
    NO_PLACE,
    type Building,
    type DeviceList,
    type HouseDevice,
    type HouseRoom,
} from '@/widgets/families/house/shared/deviceList';

import HouseOverviewCollectionWidget from './HouseOverviewCollectionWidget';

beforeEach(() => speak('en'));
afterEach(() => void vi.useRealTimers());

const PLACE: Readonly<Record<Building, string>> = { house: 'terrace', bungalow: 'terrace', flat: 'balcony' };

const lamp: HouseDevice = {
    id: 'garland',
    room: 'patio',
    name: 'Garland',
    kind: 'light',
    oid: 'demo.0.garland',
    mapping: { on: [true], off: [false] },
};
const door: HouseDevice = {
    id: 'gate',
    room: 'patio',
    name: 'Terrace door',
    kind: 'window',
    oid: 'demo.0.gate',
    mapping: { closed: [0], tilted: [1], open: [2] },
};
const detector: HouseDevice = {
    id: 'sniffer',
    room: 'patio',
    name: 'Sniffer',
    kind: 'smoke',
    oid: 'demo.0.sniffer',
    mapping: { clear: [false], smoke: [true] },
};

/** The invented house with one more room, the patio: at the place outside, unless it is given another. */
const withPatio = (
    building: Building,
    devices: readonly HouseDevice[] = [],
    place: string = PLACE[building],
): DeviceList => {
    const patio: HouseRoom = { id: 'patio', name: 'Patio', places: { [building]: place } };
    const galley: HouseRoom = { id: 'galley', name: 'Galley', places: { [building]: 'left', house: 'lowerLeft' } };
    return {
        ...DEMO_HOUSE,
        building,
        rooms: [galley, ...DEMO_HOUSE.rooms.slice(1), patio],
        devices: [...DEMO_HOUSE.devices, ...devices],
    };
};

interface Shown {
    readonly container: HTMLElement;
    readonly server: HouseServer;
    /** The place outside; `null` where there is none. */
    readonly outside: Element | null;
    readonly says: string | null | undefined;
    readonly label: HTMLElement | undefined;
    readonly view: string | null | undefined;
}

const show = async (list: DeviceList, scene: HouseScene = {}): Promise<Shown> => {
    const { container, server } = await mountHouseWidget(HouseOverviewCollectionWidget, { list, ...scene });
    const outside = container.querySelector('[data-house-place="terrace"], [data-house-place="balcony"]');
    return {
        container,
        server,
        outside,
        says: outside?.getAttribute('aria-label'),
        label: [...container.querySelectorAll<HTMLElement>('[data-house-label]')].find(({ textContent }) =>
            textContent?.startsWith('Patio'),
        ),
        view: container.querySelector('[data-house-picture] svg[role="group"]')?.getAttribute('viewBox'),
    };
};

describe('a terrace or a balcony', () => {
    it.each<[Building, string]>([
        ['house', '-420 -496 782 556'],
        ['bungalow', '-480 -440 834 500'],
        ['flat', '-314 -484 628 544'],
    ])('%s: is in the picture as soon as a room has the place, also one without a device', async (building, seen) => {
        const { outside, says, label, view } = await show(withPatio(building));

        expect(outside?.getAttribute('data-house-place')).toBe(PLACE[building]);
        expect(says).toBe('Patio: no device');
        expect(label?.getAttribute('data-house-label')).toBe('quiet');
        expect(view).toBe(seen);
    });

    it.each<[Building, string]>([
        ['house', '-306 -496 668 556'],
        ['bungalow', '-354 -440 708 500'],
        ['flat', '-314 -484 628 544'],
    ])('%s: is not there while its room is not in the picture, and the room counts on', async (building, seen) => {
        const { container, outside, label, view } = await show(withPatio(building, [lamp], NO_PLACE), {
            values: { 'demo.0.garland': true },
        });

        expect(outside).toBeNull();
        expect(label).toBeUndefined();
        expect(view).toBe(seen);
        expect(container.querySelector('[data-house-counter="light"]')?.textContent).toContain('1 on');
    });

    it.each(BUILDINGS)('%s: without it the picture is drawn to the last line as if there were none', async building => {
        const pictureOf = ({ container }: Shown): string =>
            container.querySelector('[data-house-picture]')!.innerHTML.replace(/house-\w+-(?=[a-z]+["')])/g, '');
        const list = withPatio(building, [], NO_PLACE);
        const taken = await show(list);
        const never = await show({ ...list, rooms: list.rooms.slice(0, -1) });

        expect(pictureOf(taken)).toBe(pictureOf(never));
    });
});

describe('what it shows', () => {
    const lights = ({ outside }: Shown): Element | null | undefined => outside?.querySelector('[data-house-garland]');

    it.each(BUILDINGS)('%s: a string of lights, only with a lamp in the room', async building => {
        expect(lights(await show(withPatio(building, [door])))).toBeNull();
        const off = await show(withPatio(building, [lamp]), { values: { 'demo.0.garland': false } });
        expect(lights(off)?.getAttribute('data-house-garland')).toBe('off');
        expect(off.says).toMatch(/^Patio: light off\./);
        const on = await show(withPatio(building, [lamp]), { values: { 'demo.0.garland': true } });
        expect(lights(on)?.getAttribute('data-house-garland')).toBe('on');
        expect(on.says).toMatch(/^Patio: light on\./);
        // Set up, but nobody knows: it hangs there and does not burn.
        const unread = await show(withPatio(building, [lamp]));
        expect(lights(unread)?.getAttribute('data-house-garland')).toBe('off');
        expect(unread.label?.textContent).toBe('Patio?');
    });

    it.each(
        BUILDINGS.flatMap(building => [
            { building, value: 0, leaf: undefined, said: 'Patio: window closed' },
            { building, value: 1, leaf: 'tilted', said: 'Patio: window tilted' },
            { building, value: 2, leaf: 'open', said: 'Patio: window open' },
        ]),
    )('$building: its door, $said', async ({ building, value, leaf, said }) => {
        const { outside, says } = await show(withPatio(building, [door]), { values: { 'demo.0.gate': value } });

        expect(outside?.querySelector('[data-house-leaf]')?.getAttribute('data-house-leaf')).toBe(leaf);
        expect(says).toBe(said);
    });

    it.each(BUILDINGS)('%s: smoke, which outshines the light', async building => {
        const shown = await show(withPatio(building, [lamp, detector]), {
            values: { 'demo.0.garland': true, 'demo.0.sniffer': true },
        });

        expect(shown.outside?.querySelector('.house-pulse')).not.toBeNull();
        expect(lights(shown)?.getAttribute('data-house-garland')).toBe('off');
        expect(shown.says).toMatch(/^Patio: smoke, light on/);
        expect(shown.label?.getAttribute('data-house-label')).toBe('alarm');
    });
});

describe('the garden around it', () => {
    it.each(['house', 'bungalow'] as const)('%s: the snowman makes room for the terrace', async building => {
        const snowman = async (list: DeviceList): Promise<number> => {
            vi.useFakeTimers({ now: Date.UTC(2026, 0, 14, 12), toFake: ['Date'] });
            const { container } = await show(
                { ...list, weather: { snowDepth: 'demo.0.snow', snowDepthUnit: 'cm', snowHours: 12 } },
                { values: { 'demo.0.snow': 5 }, location: { latitude: 10, longitude: 0 } },
            );
            const place = container.querySelector('[data-house-snowman]')!.getAttribute('transform')!;
            return Number(/translate\((-?\d+)/.exec(place)![1]);
        };
        // The house begins at -230, the bungalow at -306; a name and the pot beside the door end before 110.
        expect(await snowman(withPatio(building, [], NO_PLACE))).toBeLessThan(-230);
        expect(await snowman(withPatio(building))).toBeGreaterThan(110);
    });
});

describe('a tap on it', () => {
    it.each(BUILDINGS)('%s: switches its light', async building => {
        const { outside, server, says } = await show(withPatio(building, [lamp]), {
            values: { 'demo.0.garland': false },
        });
        expect(says).toBe('Patio: light off. Turn on the light');

        act(() => void outside!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
        await settled();
        expect(server.writes).toEqual([{ id: 'demo.0.garland', value: true }]);
    });
});

describe('a picture too small for the house and what lies beside it', () => {
    /** Where the terrace is hidden, by the size of the picture. */
    const gone = (element: Element | null | undefined): string | undefined =>
        ruleValue(element as Element, 'display', 'max-width: 328');

    it('shows the house alone, so the names of its rooms stay readable', async () => {
        const { container, outside, label } = await show(withPatio('house', [lamp]));

        expect(gone(outside)).toBe('none');
        expect(gone(label)).toBe('none');
        expect(gone(container.querySelector('[data-house-place="lowerLeft"]'))).toBeUndefined();
    });

    it('keeps the name that stands out: else a tapped counter would mark nothing', async () => {
        const { container } = await show(withPatio('house', [lamp]), { values: { 'demo.0.garland': true } });
        act(() => container.querySelector<HTMLElement>('[data-house-counter="light"] button')!.click());
        const marked = container.querySelector('[data-house-label="marked"]');

        expect(marked?.textContent).toBe('Patio');
        expect(gone(marked)).toBeUndefined();
        expect(ruleValue(marked as Element, 'left', 'max-width: 328')).toContain('--house-alone-left');
    });

    it('a balcony stays: it lies before the wall', async () => {
        const { outside } = await show(withPatio('flat', [lamp]));

        expect(ruleValue(outside as Element, 'display', 'max-width')).toBeUndefined();
    });

    it.each(BUILDINGS)('%s: the small house of „Gute Nacht“ has none', async building => {
        const { container } = await mountHouseWidget(HouseGoodNightCollectionWidget, {
            list: withPatio(building, [lamp]),
            values: { 'demo.0.garland': true },
        });

        expect(container.querySelector('[data-house-place]')).not.toBeNull();
        expect(container.querySelector(`[data-house-place="${PLACE[building]}"]`)).toBeNull();
        expect(container.querySelector('[data-house-garland]')).toBeNull();
    });
});

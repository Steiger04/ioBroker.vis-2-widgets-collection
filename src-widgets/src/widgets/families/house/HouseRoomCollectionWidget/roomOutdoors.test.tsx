/**
 * The widget „Raum“ for a room outside the walls (ADR-0147): a terrace, a balcony or a garden is a picture from
 * outside in place of a window, with what its devices say and nothing of what it has none for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { speak } from '@/testing/hostLanguage';
import { DEMO_HOUSE, mountHouseWidget, type HouseScene, type MountedHouseWidget } from '@/testing/houseScene';
import { NO_PLACE, type Building, type DeviceList, type HouseDevice } from '@/widgets/families/house/shared/deviceList';

import HouseRoomCollectionWidget from './HouseRoomCollectionWidget';

beforeEach(() => speak('en'));
afterEach(() => void vi.useRealTimers());

/** Every place outside, with what it is called. */
const OUTSIDE = [
    { building: 'house', place: 'terrace', called: 'Terrace beside the house' },
    { building: 'bungalow', place: 'terrace', called: 'Terrace beside the house' },
    { building: 'flat', place: 'balcony', called: 'Balcony' },
    { building: 'house', place: 'garden', called: 'Garden beside the house' },
    { building: 'bungalow', place: 'garden', called: 'Garden beside the house' },
] as const;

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
    name: 'Gate',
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
const thermometer: HouseDevice = {
    id: 'mercury',
    room: 'patio',
    name: 'Mercury',
    kind: 'temperature',
    oid: 'demo.0.sensor',
};

const houseWith = (building: Building, place: string, devices: readonly HouseDevice[]): DeviceList => ({
    ...DEMO_HOUSE,
    building,
    rooms: [...DEMO_HOUSE.rooms, { id: 'patio', name: 'Patio', places: { [building]: place } }],
    devices: [...DEMO_HOUSE.devices, ...devices],
});

const VOLL = { width: 336, height: 360 };
const EINFACH = { width: 296, height: 146 };

interface Shown extends MountedHouseWidget {
    readonly picture: Element;
    readonly says: string | null;
}

const show = async (
    { building, place }: { building: Building; place: string },
    devices: readonly HouseDevice[],
    scene: HouseScene = {},
): Promise<Shown> => {
    const mounted = await mountHouseWidget(HouseRoomCollectionWidget, {
        box: VOLL,
        list: houseWith(building, place, devices),
        ...scene,
        data: { raum: 'patio' },
    });
    const picture = mounted.container.querySelector('[data-house-picture] [role="img"]')!;
    return { ...mounted, picture, says: picture.getAttribute('aria-label') };
};

/** The string of lights or the lights along the path: `on`, `off`, or `undefined` where there are none. */
const lights = ({ picture }: Shown): string | null | undefined =>
    picture.querySelector('[data-house-garland]')?.getAttribute('data-house-garland') ??
    picture.querySelector('[data-house-path-lights]')?.getAttribute('data-house-path-lights');
const leaf = ({ picture }: Shown): string | null | undefined =>
    picture.querySelector('[data-house-leaf]')?.getAttribute('data-house-leaf');
const line = ({ container }: Shown): string | undefined =>
    container.querySelector('[data-heating-head-second]')?.textContent ?? undefined;

describe.each(OUTSIDE)('a room at the place $place of the $building', at => {
    it.each([
        ['Voll', VOLL],
        ['Einfach', EINFACH],
    ])('is drawn from outside in %s, and read aloud as that', async (_stage, box) => {
        const shown = await show(at, [lamp], { box, values: { 'demo.0.garland': true } });

        expect(shown.picture.getAttribute('data-house-outdoors')).toBe(at.place);
        expect(shown.picture.hasAttribute('data-house-window')).toBe(false);
        expect(lights(shown)).toBe('on');
        expect(shown.says).toBe(`Patio: light on. ${at.called}`);
    });

    it('shows no light and no temperature where there is no device for it', async () => {
        const shown = await show(at, [door], { values: { 'demo.0.gate': 0 } });

        expect(lights(shown)).toBeUndefined();
        expect(shown.container.querySelector('[role="switch"]')).toBeNull();
        expect(shown.container.querySelector('[data-house-temperature]')).toBeNull();
        expect(shown.container.textContent).not.toMatch(/light|°/i);
        expect(shown.says).not.toMatch(/light/);
    });

    it('shows its temperature', async () => {
        const { container } = await show(at, [thermometer]);

        expect(container.querySelector('[data-house-temperature]')?.textContent).toBe('20.5°C');
    });

    it.each([
        [1, 'tilted'],
        [2, 'open'],
    ])('shows its door, %s: %s', async (value, state) => {
        const shown = await show(at, [door], { values: { 'demo.0.gate': value } });

        expect(leaf(shown)).toBe(state);
        expect(shown.says).toBe(`Patio: door ${state}. ${at.called}`);
        expect(line(shown)).toBe(`Door ${state}`);
    });

    it('shows smoke, which outshines the light', async () => {
        const shown = await show(at, [lamp, detector], {
            values: { 'demo.0.garland': true, 'demo.0.sniffer': true },
        });

        expect(shown.picture.querySelector('.house-pulse')).not.toBeNull();
        expect(lights(shown)).toBe('off');
        expect(shown.says).toMatch(/^Patio: smoke, light on/);
    });

    it('has the neutral window again once its room is taken from there', async () => {
        const { container, server } = await show(at, [door], { values: { 'demo.0.gate': 2 } });
        await server.store(houseWith(at.building, NO_PLACE, [door]));
        const picture = container.querySelector('[data-house-picture] [role="img"]')!;

        expect(picture.getAttribute('data-house-window')).toBe('living');
        expect(picture.hasAttribute('data-house-outdoors')).toBe(false);
        expect(picture.getAttribute('aria-label')).toBe('Patio: window open');
    });

    it.each([
        ['spring', Date.UTC(2026, 3, 14, 12)],
        ['summer', Date.UTC(2026, 6, 14, 12)],
        ['autumn', Date.UTC(2026, 9, 14, 12)],
        ['winter', Date.UTC(2026, 0, 14, 12)],
    ])('follows the %s, and lies under snow', async (season, now) => {
        vi.useFakeTimers({ now, toFake: ['Date'] });
        const list: DeviceList = {
            ...houseWith(at.building, at.place, [lamp]),
            weather: { snowDepth: 'demo.0.snow', snowDepthUnit: 'cm', snowHours: 12 },
        };
        const { container, picture, says } = await show(at, [], {
            list,
            values: { 'demo.0.snow': 5 },
            location: { latitude: 10, longitude: 0 },
        });

        expect(container.querySelector('[data-house-season]')?.getAttribute('data-house-season')).toBe(season);
        expect(picture.querySelector('[data-house-snow]')).not.toBeNull();
        expect(says).toMatch(/Outside: .*snow/i);
    });
});

/**
 * The places outside the walls in the widget „Haus“ (ADR-0147): a terrace, a balcony or a garden is in the picture only
 * with a room, says and does what its room does, and gives way to the house where the picture is too small for both.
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
    /** What is drawn there. */
    readonly drawn: Element | null;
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
        drawn: container.querySelector('[data-house-drawn="terrace"], [data-house-drawn="balcony"]'),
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

/** The rooms outside, by the sides of the house that have one. */
const SIDES = { none: [], terrace: ['patio'], garden: ['orchard'], both: ['patio', 'orchard'] } as const;
type Sides = keyof typeof SIDES;

/** A device of the patio, as one of the garden. */
const inOrchard = (device: HouseDevice): HouseDevice => ({
    ...device,
    id: `${device.id}-o`,
    room: 'orchard',
    oid: `${device.oid}-o`,
});

/** The invented house with the rooms of some sides. A flat has no place for a garden. */
const withSides = (
    building: Building,
    sides: Sides,
    devices: readonly HouseDevice[] = [],
    inPicture = true,
): DeviceList => {
    const all: readonly HouseRoom[] = [
        { id: 'patio', name: 'Patio', places: { house: 'terrace', bungalow: 'terrace', flat: 'balcony' } },
        { id: 'orchard', name: 'Orchard', places: { house: 'garden', bungalow: 'garden' } },
    ];
    const rooms = all
        .filter(({ id }) => SIDES[sides].some(side => side === id))
        .map(room => (inPicture ? room : { ...room, places: { [building]: NO_PLACE } }));
    return {
        ...DEMO_HOUSE,
        building,
        rooms: [...DEMO_HOUSE.rooms, ...rooms],
        devices: [...DEMO_HOUSE.devices, ...devices.filter(({ room }) => rooms.some(({ id }) => id === room))],
    };
};

describe('terrace and garden, each for itself', () => {
    const VIEWS: Readonly<Record<Building, Readonly<Record<Sides, string>>>> = {
        house: {
            none: '-306 -496 668 556',
            terrace: '-420 -496 782 556',
            garden: '-306 -496 872 556',
            both: '-420 -496 986 556',
        },
        bungalow: {
            none: '-354 -440 708 500',
            terrace: '-480 -440 834 500',
            garden: '-354 -440 940 500',
            both: '-480 -440 1066 500',
        },
        flat: {
            none: '-314 -484 628 544',
            terrace: '-314 -484 628 544',
            garden: '-314 -484 628 544',
            both: '-314 -484 628 544',
        },
    };
    const PLACES: Readonly<Record<Building, Readonly<Record<string, string>>>> = {
        house: { patio: 'terrace', orchard: 'garden' },
        bungalow: { patio: 'terrace', orchard: 'garden' },
        flat: { patio: 'balcony' },
    };

    it.each(
        BUILDINGS.flatMap(building =>
            (Object.keys(SIDES) as Sides[]).flatMap(sides =>
                (['with devices', 'without a device', 'not in the picture'] as const).map(how => ({
                    building,
                    sides,
                    how,
                })),
            ),
        ),
    )('$building, $sides, $how', async ({ building, sides, how }) => {
        const lamps = how === 'without a device' ? [] : [lamp, inOrchard(lamp)];
        const { container, view } = await show(withSides(building, sides, lamps, how !== 'not in the picture'), {
            values: { 'demo.0.garland': true, 'demo.0.garland-o': true },
        });
        const shown = [...container.querySelectorAll('[data-house-place]')]
            .map(one => [one.getAttribute('data-house-place'), one.getAttribute('aria-label')] as const)
            .filter(([place]) => ['terrace', 'balcony', 'garden'].includes(place!));
        const rooms = how === 'not in the picture' ? [] : SIDES[sides].filter(room => room in PLACES[building]);
        const says = how === 'with devices' ? 'light on. Turn off the light' : 'no device';

        expect(shown).toEqual(
            rooms.map(room => [PLACES[building][room], `${room === 'patio' ? 'Patio' : 'Orchard'}: ${says}`]),
        );
        expect(view).toBe(VIEWS[building][rooms.length ? sides : 'none']);
        const burning = how === 'without a device' ? 0 : SIDES[sides].length;
        expect(container.querySelector('[data-house-counter="light"]')?.textContent).toContain(
            burning ? `${burning} on` : 'all off',
        );
    });
});

describe('a garden', () => {
    interface ShownGarden {
        readonly drawn: Element;
        readonly says: string | null;
    }
    const inGarden = async (devices: readonly HouseDevice[], scene: HouseScene = {}): Promise<ShownGarden> => {
        const { container } = await show(withSides('house', 'garden', devices), scene);
        return {
            drawn: container.querySelector('[data-house-drawn="garden"]')!,
            says: container.querySelector('[data-house-place="garden"]')!.getAttribute('aria-label'),
        };
    };
    const ORCHARD = [inOrchard(lamp), inOrchard(door), inOrchard(detector)];

    it('has lights along its path, only with a lamp in the room', async () => {
        const lights = ({ drawn }: ShownGarden): string | null | undefined =>
            drawn.querySelector('[data-house-path-lights]')?.getAttribute('data-house-path-lights');

        expect(lights(await inGarden([inOrchard(door)]))).toBeUndefined();
        expect(lights(await inGarden([inOrchard(lamp)], { values: { 'demo.0.garland-o': false } }))).toBe('off');
        expect(lights(await inGarden([inOrchard(lamp)], { values: { 'demo.0.garland-o': true } }))).toBe('on');
    });

    it.each([
        [0, 'closed'],
        [1, 'tilted'],
        [2, 'open'],
    ])('has a gate where there is a contact, %s: %s', async (value, leaf) => {
        const gate = ({ drawn }: ShownGarden): string | null | undefined =>
            drawn.querySelector('[data-house-leaf]')?.getAttribute('data-house-leaf');

        const garden = await inGarden([inOrchard(door)], { values: { 'demo.0.gate-o': value } });
        expect(gate(garden)).toBe(leaf);
        expect(garden.says).toBe(`Orchard: door ${leaf}`);
        expect(gate(await inGarden([inOrchard(lamp)]))).toBeUndefined();
    });

    it('shows smoke, which outshines the light', async () => {
        const { drawn, says } = await inGarden(ORCHARD, {
            values: { 'demo.0.garland-o': true, 'demo.0.sniffer-o': true },
        });

        expect(drawn.querySelector('.house-pulse')).not.toBeNull();
        expect(drawn.querySelector('[data-house-path-lights="off"]')).not.toBeNull();
        expect(says).toMatch(/^Orchard: smoke, light on/);
    });

    it('switches its light with a tap', async () => {
        const { container, server } = await show(withSides('house', 'both', [lamp, ...ORCHARD]), {
            values: { 'demo.0.garland': false, 'demo.0.garland-o': false },
        });
        act(
            () =>
                void container
                    .querySelector('[data-house-place="garden"]')!
                    .dispatchEvent(new MouseEvent('click', { bubbles: true })),
        );
        await settled();

        expect(server.writes).toEqual([{ id: 'demo.0.garland-o', value: true }]);
    });

    it.each([
        ['spring', Date.UTC(2026, 3, 14, 12), 'seedlings', undefined],
        ['summer', Date.UTC(2026, 6, 14, 12), 'plants', undefined],
        ['autumn', Date.UTC(2026, 9, 14, 12), 'plants', undefined],
        ['winter', Date.UTC(2026, 0, 14, 12), 'bare', undefined],
        ['winter, under snow', Date.UTC(2026, 0, 14, 12), 'bare', 5],
    ])('has a bed as it is in %s', async (_season, now, grown, snow) => {
        vi.useFakeTimers({ now, toFake: ['Date'] });
        const list = {
            ...withSides('house', 'garden', [inOrchard(lamp)]),
            weather: { snowDepth: 'demo.0.snow', snowDepthUnit: 'cm', snowHours: 12 } as const,
        };
        const { container } = await show(list, {
            values: { 'demo.0.snow': snow ?? 0 },
            location: { latitude: 10, longitude: 0 },
        });
        const drawn = container.querySelector('[data-house-drawn="garden"]')!;

        expect(drawn.querySelector('[data-house-bed]')?.getAttribute('data-house-bed')).toBe(grown);
        // On the bed and on both lights.
        expect(drawn.querySelectorAll('[data-house-snow]')).toHaveLength(snow ? 3 : 0);
    });

    it('reports for itself: nothing else is drawn anew', async () => {
        const { container, server } = await show(withSides('house', 'both', [lamp, ...ORCHARD]), {
            values: { 'demo.0.garland': false, 'demo.0.garland-o': false },
        });
        const changed = new Set<string | null | undefined>();
        const observer = new MutationObserver(records =>
            records.forEach(({ target }) => {
                const at = target as Element;
                const bed = at.closest('[data-house-bed]') && 'bed';
                const place = at.closest<HTMLElement>('[data-house-place], [data-house-drawn]')?.dataset;
                changed.add(bed ?? place?.housePlace ?? place?.houseDrawn);
            }),
        );
        // What is drawn, and what is heard and tapped over it.
        container
            .querySelectorAll('[data-house-picture] svg')
            .forEach(layer =>
                observer.observe(layer, { subtree: true, childList: true, attributes: true, characterData: true }),
            );
        await server.report('demo.0.garland-o', true);
        await act(() => Promise.resolve());
        observer.disconnect();

        expect([...changed]).toEqual(['garden']);
    });
});

describe('what it shows', () => {
    const lights = ({ drawn }: Shown): Element | null | undefined => drawn?.querySelector('[data-house-garland]');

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
            { building, value: 0, leaf: undefined, said: 'Patio: door closed' },
            { building, value: 1, leaf: 'tilted', said: 'Patio: door tilted' },
            { building, value: 2, leaf: 'open', said: 'Patio: door open' },
        ]),
    )('$building: its door, $said', async ({ building, value, leaf, said }) => {
        const { drawn, says } = await show(withPatio(building, [door]), { values: { 'demo.0.gate': value } });

        expect(drawn?.querySelector('[data-house-leaf]')?.getAttribute('data-house-leaf')).toBe(leaf);
        expect(says).toBe(said);
    });

    it.each(BUILDINGS)('%s: smoke, which outshines the light', async building => {
        const shown = await show(withPatio(building, [lamp, detector]), {
            values: { 'demo.0.garland': true, 'demo.0.sniffer': true },
        });

        expect(shown.drawn?.querySelector('.house-pulse')).not.toBeNull();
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

describe('the trees', () => {
    /** Where the two trees stand, and half the width of the larger crown. */
    const CROWN = 110;
    const trees = (container: HTMLElement): number[] =>
        [...container.querySelectorAll('path[d^="M-11 4Q"]')].map(trunk =>
            Number(/translate\((-?\d+)/.exec(trunk.parentElement!.getAttribute('transform')!)![1]),
        );

    it.each([
        ['house', -390, 540],
        ['bungalow', -454, 560],
    ] as const)('of the %s stand beside terrace and garden, and behind them', async (building, left, right) => {
        const { container } = await show(withSides(building, 'both'));
        const [first, last] = trees(container);

        expect(first + CROWN).toBeLessThan(left + 20);
        expect(last - CROWN).toBeGreaterThan(right - 20);
        const outside = container.querySelectorAll('[data-house-drawn="terrace"], [data-house-drawn="garden"]');
        container
            .querySelectorAll('path[d^="M-11 4Q"]')
            .forEach(trunk =>
                outside.forEach(place =>
                    expect(trunk.compareDocumentPosition(place) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(),
                ),
            );
    });

    it('stay where they are without a room on their side', async () => {
        const of = async (sides: Sides): Promise<number[]> => trees((await show(withSides('house', sides))).container);
        const [left, right] = await of('none');

        expect((await of('terrace'))[1]).toBe(right);
        expect((await of('garden'))[0]).toBe(left);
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

    it('is so with a garden too: both go, at the size where the wider picture loses its names', async () => {
        const { container } = await show(withSides('house', 'both', [lamp]));
        const goneAt = (place: string, size: string): string | undefined =>
            ruleValue(container.querySelector(`[data-house-place="${place}"]`)!, 'display', size);

        expect(goneAt('garden', 'max-width: 414')).toBe('none');
        expect(goneAt('terrace', 'max-width: 414')).toBe('none');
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

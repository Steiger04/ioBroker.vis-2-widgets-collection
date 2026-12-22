/**
 * The gerechnetes Bild of the widget „Garten“ (ADR-0148): what it shows, that plates and taps stay on what they belong to
 * while it comes, goes and turns to the next beds, and what moves over it without a new one.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, settled, type HouseScene, type HouseServer } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { pictureBox, picturesLoaded, studioStandIn, type StudioStandIn } from '@/testing/studioStandIn';
import type { Building, DeviceList } from '@/widgets/families/house/shared/deviceList';
import type { BarrelDevice, BedDevice, MowerDevice } from '@/widgets/families/house/shared/gardenDevices';
import type { BedsScene } from '@/widgets/families/house/shared/rendering/gardenScene';

import HouseGardenCollectionWidget from './HouseGardenCollectionWidget';

beforeEach(() => {
    speak('en');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'] });
    vi.setSystemTime(Date.UTC(2026, 5, 21, 10));
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const VOLL = { width: 632, height: 552 };
const TILE = { width: 168, height: 168 };
const WIDE = { width: 620, height: 282 };
const NARROW = { width: 330, height: 240 };

const bed = (id: string, part: Partial<BedDevice> = {}): BedDevice => ({
    id,
    room: 'yard',
    name: id[0].toUpperCase() + id.slice(1),
    kind: 'bed',
    moisture: { oid: `demo.0.${id}`, dryBelow: 20 },
    minutes: 15,
    tooLongAfter: 600,
    ...part,
});
const watered = (id: string): BedDevice =>
    bed(id, {
        valve: { oid: `demo.0.${id}.valve`, mapping: { open: [true], closed: [false] } },
        stop: { oid: `demo.0.${id}.halt`, value: true },
    });
const LOOKS = { mowing: [1], docked: [2], stuck: [3] };
const mower = (id: string): MowerDevice => ({
    id,
    room: 'yard',
    name: id,
    kind: 'mower',
    state: { oid: `demo.0.${id}`, mapping: LOOKS },
});
const barrel = (id: string): BarrelDevice => ({
    id,
    room: 'yard',
    name: id,
    kind: 'barrel',
    level: { oid: `demo.0.${id}` },
});

const PLACES: Readonly<Record<Building, readonly string[]>> = {
    house: ['terrace', 'garden'],
    bungalow: ['terrace', 'garden'],
    flat: ['balcony'],
};

/** A household with its places outside, each with a lamp, a door and a smoke detector. */
function listWith(devices: DeviceList['devices'], building: Building = 'house'): DeviceList {
    const places = PLACES[building];
    return {
        ...DEMO_HOUSE,
        building,
        rooms: [
            ...places.map(id => ({ id, name: `The ${id}`, places: { [building]: id } })),
            { id: 'yard', name: 'Yard', places: {} },
        ],
        devices: [
            ...places.flatMap((room): DeviceList['devices'] => [
                {
                    id: `${room}-l`,
                    room,
                    name: 'Lamp',
                    kind: 'light',
                    oid: `demo.0.${room}.l`,
                    mapping: { on: [true], off: [false] },
                },
                {
                    id: `${room}-w`,
                    room,
                    name: 'Door',
                    kind: 'window',
                    oid: `demo.0.${room}.w`,
                    mapping: { closed: [0], tilted: [1], open: [2] },
                },
                {
                    id: `${room}-s`,
                    room,
                    name: 'Smoke',
                    kind: 'smoke',
                    oid: `demo.0.${room}.s`,
                    mapping: { clear: [false], smoke: [true] },
                },
            ]),
            ...devices,
        ],
    };
}

const REST = Object.fromEntries(
    ['terrace', 'garden', 'balcony'].flatMap(id => [
        [`demo.0.${id}.l`, false],
        [`demo.0.${id}.w`, 0],
        [`demo.0.${id}.s`, false],
    ]),
);

interface Shown extends Awaited<ReturnType<typeof mountHouseWidget>> {
    readonly studio: StudioStandIn<BedsScene>;
    readonly all: (selector: string) => HTMLElement[];
    readonly ids: () => (string | null)[];
    /** The plates as the page has them: what they say and where they stand. */
    readonly plates: () => string[];
    readonly pass: (time: number) => Promise<void>;
    /** Waits for the next picture and lets it blend in. */
    readonly developed: () => Promise<void>;
    readonly report: (id: string, value: ioBroker.StateValue) => Promise<void>;
    readonly turnPage: () => void;
}

/** Mounts it with a picture that is there. */
async function show(
    devices: DeviceList['devices'],
    values: HouseScene['values'] = {},
    {
        box = VOLL,
        picture = WIDE,
        building,
        list,
        before,
    }: {
        box?: typeof VOLL;
        picture?: typeof WIDE;
        building?: Building;
        list?: Partial<DeviceList>;
        before?: (server: HouseServer) => void;
    } = {},
): Promise<Shown> {
    pictureBox(picture);
    const studio = studioStandIn<BedsScene>();
    const mounted = await mountHouseWidget(HouseGardenCollectionWidget, {
        box,
        list: { ...listWith(devices, building), ...list },
        values: { ...REST, ...values },
        studio: studio.studio,
        before: server => {
            for (const { id, kind } of devices) {
                if (kind === 'bed' || kind === 'barrel') {
                    server.holdObject(`demo.0.${id}`, { type: 'number', unit: '%' });
                }
            }
            before?.(server);
        },
    });
    const { container, server } = mounted;
    const pass = async (time: number): Promise<void> => {
        act(() => void vi.advanceTimersByTime(time));
        await settled();
        await settled();
    };
    const developed = async (): Promise<void> => {
        await pass(400);
        picturesLoaded(container);
        await pass(700);
    };
    await developed();
    const all = (selector: string): HTMLElement[] => [...container.querySelectorAll<HTMLElement>(selector)];
    return {
        ...mounted,
        studio,
        all,
        pass,
        developed,
        ids: () => all('[data-garden-bed]').map(one => one.getAttribute('data-garden-bed')),
        plates: () => all('[data-garden-plate]').map(one => `${one.textContent} ${one.getAttribute('style')}`),
        report: async (id, value) => {
            await act(() => server.report(id, value));
            await settled();
        },
        turnPage: () => act(() => all('[data-garden-pager] button').pop()!.click()),
    };
}

const RENDERED = '[data-house-shown]';
const lastOf = ({ studio: { made } }: Shown): BedsScene => made[made.length - 1].scene;

describe('the gerechnetes Bild of the garden', () => {
    it('shows which beds are dry, the mowers and how full the Regentonnen are, and names nobody', async () => {
        const shown = await show([bed('herbs'), watered('tomatoes'), mower('dolly'), barrel('butt')], {
            'demo.0.herbs': 9,
            'demo.0.tomatoes': 40,
            'demo.0.tomatoes.valve': false,
            'demo.0.dolly': 2,
            'demo.0.butt': 60,
        });
        expect(shown.all(RENDERED)).toHaveLength(1);
        const scene = lastOf(shown);
        expect(scene).toMatchObject({
            kind: 'garden',
            building: 'house',
            mowers: [{ look: 'docked' }],
            barrels: [{ level: 60 }],
            places: [
                { id: 'terrace', light: 'off' },
                { id: 'garden', light: 'off' },
            ],
        });
        const [herbs, tomatoes] = ['herbs', 'tomatoes'].map(id => scene.beds.find(one => one.id === id));
        expect(herbs).toMatchObject({ dry: true });
        expect(herbs).not.toHaveProperty('sprinkler');
        expect(tomatoes).toMatchObject({ sprinkler: true });
        expect(tomatoes).not.toHaveProperty('dry');
        expect(JSON.stringify(scene)).not.toMatch(/Herbs|Tomatoes|The terrace/);
    });

    it('does not call a bed dry, nor a barrel empty, that nobody can read', async () => {
        const shown = await show([bed('herbs'), barrel('butt')], { 'demo.0.herbs': 'broken', 'demo.0.butt': 'broken' });
        const { beds, barrels } = lastOf(shown);
        expect(beds[0]).not.toHaveProperty('dry');
        expect(barrels[0]).not.toHaveProperty('level');
        expect(shown.all('[data-garden-plate="unsure"]').map(one => one.textContent)).toEqual(['Not readable']);
    });

    it('has every plate and every tap where the drawing has them', async () => {
        const devices = [bed('herbs'), bed('salad'), mower('dolly'), barrel('butt')];
        const values = { 'demo.0.herbs': 9, 'demo.0.salad': 40, 'demo.0.dolly': 3, 'demo.0.butt': 60 };
        const drawn = await show(devices, values, { list: { renderedPictures: false } });
        const rendered = await show(devices, values);
        const areas = ({ all }: Shown): string[] =>
            all('.house-tap').map(one => one.outerHTML.replaceAll(/id="[^"]*"/g, ''));

        expect(drawn.all(RENDERED)).toEqual([]);
        expect(drawn.studio.loads()).toBe(0);
        expect(rendered.all(RENDERED)).toHaveLength(1);
        expect(rendered.plates()).toEqual(drawn.plates());
        expect(rendered.plates().length).toBeGreaterThan(2);
        expect(areas(rendered)).toEqual(areas(drawn));
    });

    it('is not made before every device has answered, nor for the tile', async () => {
        const early = await show([bed('herbs')], {}, { before: server => server.silence('demo.0.herbs') });
        expect(early.studio.made).toEqual([]);
        const tile = await show([bed('herbs')], { 'demo.0.herbs': 9 }, { box: TILE });
        expect(tile.studio.loads()).toBe(0);
        expect(tile.all('.house-rendered')).toEqual([]);
    });

    it('keeps the beds alone where it is narrow, as the drawing does', async () => {
        const wide = await show([bed('herbs')], { 'demo.0.herbs': 9 });
        const narrow = await show([bed('herbs')], { 'demo.0.herbs': 9 }, { picture: NARROW });
        const [whole, part] = [wide, narrow].map(({ studio }) => studio.made[0].cutout);
        expect(whole.width).toBeCloseTo(880);
        expect(part.width).toBeCloseTo(650);
        expect(part.y + part.height).toBeCloseTo(whole.y + whole.height);
    });

    it('is that of the balcony in a flat, and gone with the Bauform', async () => {
        const shown = await show([bed('herbs')], { 'demo.0.herbs': 9, 'demo.0.balcony.w': 2 }, { building: 'flat' });
        expect(lastOf(shown)).toMatchObject({ building: 'flat', places: [{ id: 'balcony', window: 'open' }] });
    });
});

describe('going through the beds under the gerechnetes Bild', () => {
    const FIVE = ['a1', 'a2', 'a3', 'a4', 'a5'];
    const five = (): Promise<Shown> =>
        show(
            FIVE.map(id => bed(id)),
            Object.fromEntries(FIVE.map(id => [`demo.0.${id}`, 40])),
        );

    it('turns plates and taps together with the picture', async () => {
        const shown = await five();
        expect(shown.ids()).toEqual(['a1', 'a2', 'a3']);
        const release = shown.studio.hold();
        shown.turnPage();
        await shown.pass(300);
        // The picture still shows the first ones, so what stands on it does as well.
        expect(shown.ids()).toEqual(['a1', 'a2', 'a3']);

        release();
        await shown.developed();
        expect(lastOf(shown).beds.map(({ id }) => id)).toEqual(['a4', 'a5']);
        expect(shown.ids()).toEqual(['a4', 'a5']);
        expect(shown.all(RENDERED)).toHaveLength(1);
    });

    it('turns to the drawn beds where the next picture takes too long', async () => {
        const shown = await five();
        shown.studio.hold();
        shown.turnPage();
        await shown.pass(1000);
        expect(shown.all(RENDERED)).toEqual([]);
        expect(shown.ids()).toEqual(['a4', 'a5']);
    });
});

describe('what lies over the gerechnetes Bild of the garden', () => {
    const WATER = '[data-house-moving="water"]';
    const watering = (values: HouseScene['values'] = {}): Promise<Shown> =>
        show([watered('herbs'), watered('salad')], {
            'demo.0.herbs': 9,
            'demo.0.salad': 40,
            'demo.0.herbs.valve': true,
            'demo.0.salad.valve': false,
            ...values,
        });

    it('is the water of the beds that are watered, as their valves say, without a new picture', async () => {
        const shown = await watering();
        const count = shown.studio.made.length;
        expect(shown.all(WATER)).toHaveLength(1);
        await shown.report('demo.0.salad.valve', true);
        expect(shown.all(WATER)).toHaveLength(2);
        await shown.report('demo.0.herbs.valve', false);
        expect(shown.all(WATER)).toHaveLength(1);
        await shown.developed();
        expect(shown.studio.made).toHaveLength(count);
    });

    it('is no water that may have ended since the connection was lost', async () => {
        const shown = await watering();
        await act(() => shown.server.disconnect());
        await settled();
        expect(shown.all(WATER)).toEqual([]);
    });

    it('is every mower that mows, on its own way', async () => {
        const shown = await show([mower('one'), mower('two'), mower('three')], {
            'demo.0.one': 1,
            'demo.0.two': 2,
            'demo.0.three': 1,
        });
        const driving = shown.all('[data-house-moving="mower"]');
        expect(driving).toHaveLength(2);
        expect(new Set(driving.map(one => one.style.left)).size).toBe(2);
        await shown.report('demo.0.one', 3);
        await shown.developed();
        expect(shown.all('[data-house-moving="mower"]')).toHaveLength(1);
    });

    it('leaves what is said of a mower where the picture still has it', async () => {
        const shown = await show([mower('dolly')], { 'demo.0.dolly': 2 });
        const looks = (): (string | null)[] =>
            shown.all('[data-garden-mower]').map(one => one.getAttribute('data-garden-mower'));
        const release = shown.studio.hold();
        await shown.report('demo.0.dolly', 1);
        await shown.pass(300);
        expect(looks()).toEqual(['docked']);
        release();
        await shown.developed();
        expect(looks()).toEqual(['mowing']);
    });

    it('is a lamp that has just been turned, until the picture shows it', async () => {
        const shown = await show([bed('herbs')], { 'demo.0.herbs': 9 });
        const release = shown.studio.hold();
        await shown.report('demo.0.terrace.l', true);
        await shown.report('demo.0.garden.l', true);
        await shown.pass(300);
        expect(new Set(shown.all('[data-house-ahead="on"]').map(one => one.getAttribute('data-house-at')))).toEqual(
            new Set(['terrace', 'garden']),
        );
        release();
        await shown.developed();
        expect(shown.all('[data-house-ahead]')).toEqual([]);
        expect(lastOf(shown).places).toMatchObject([{ light: 'on' }, { light: 'on' }]);
    });

    it('is smoke, which waits for no picture', async () => {
        const shown = await show([bed('herbs')], { 'demo.0.herbs': 9 });
        const count = shown.studio.made.length;
        await shown.report('demo.0.garden.s', true);
        expect(shown.all('[data-house-over] .house-pulse').length).toBeGreaterThan(0);
        await shown.developed();
        expect(shown.studio.made).toHaveLength(count);
    });
});

/**
 * The widget „Garten“ as a visitor sees and hears it: the beds with their soil, the light outside, and what it says when
 * something is not known.
 */
import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import {
    DEMO_HOUSE,
    mountHouseWidget,
    NEWER_VERSION,
    settled,
    type HouseScene,
    type MountedHouseWidget,
} from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import type { Building, DeviceList, HouseDevice, HouseRoom } from '@/widgets/families/house/shared/deviceList';
import type { BedDevice } from '@/widgets/families/house/shared/gardenDevices';

import HouseGardenCollectionWidget from './HouseGardenCollectionWidget';

beforeEach(() => speak('en'));

/** The box of a widget at its start size, and one whose tile opens a dialog. */
const VOLL = { width: 632, height: 552 };
const TILE = { width: 168, height: 168 };

const PATIO: HouseRoom = {
    id: 'patio',
    name: 'Patio',
    places: { house: 'terrace', bungalow: 'terrace', flat: 'balcony' },
};
const YARD: HouseRoom = { id: 'yard', name: 'Yard', places: { house: 'garden', bungalow: 'garden' } };
const lampIn = (room: string): HouseDevice => ({
    id: `lamp-${room}`,
    room,
    name: `Lamp ${room}`,
    kind: 'light',
    oid: `demo.0.lamp-${room}`,
    mapping: { on: [true], off: [false] },
});
const bed = (id: string, part: Partial<BedDevice> = {}): BedDevice => ({
    id,
    room: 'yard',
    name: id[0].toUpperCase() + id.slice(1),
    kind: 'bed',
    minutes: 15,
    tooLongAfter: 60,
    moisture: { oid: `demo.0.${id}` },
    ...part,
});

/** A scene whose device list is known as one. */
type GardenScene = Omit<HouseScene, 'list'> & { readonly list: DeviceList };

/** A garden: its beds with what their moisture reports, the rooms outside and their lamps. */
function garden(
    beds: readonly (readonly [BedDevice, ioBroker.StateValue?, string?])[],
    { rooms = [], building = 'house', lit = [] }: { rooms?: HouseRoom[]; building?: Building; lit?: string[] } = {},
): GardenScene {
    return {
        box: VOLL,
        list: {
            ...DEMO_HOUSE,
            building,
            rooms: [...DEMO_HOUSE.rooms, ...rooms],
            devices: [...rooms.map(({ id }) => lampIn(id)), ...beds.map(([device]) => device)],
        },
        values: {
            ...Object.fromEntries(rooms.map(({ id }) => [`demo.0.lamp-${id}`, lit.includes(id)])),
            ...Object.fromEntries(beds.map(([{ id }, value]) => [`demo.0.${id}`, value ?? null])),
        },
        before: server => {
            for (const [{ id }, , unit = '%'] of beds) {
                server.holdObject(`demo.0.${id}`, { name: id, type: 'number', ...(unit ? { unit } : {}) });
            }
            for (const { id } of rooms) {
                server.holdObject(`demo.0.lamp-${id}`, {
                    name: id,
                    role: 'switch.light',
                    type: 'boolean',
                    write: true,
                });
            }
        },
    };
}

const show = (scene: HouseScene): Promise<MountedHouseWidget> => mountHouseWidget(HouseGardenCollectionWidget, scene);
const textOf = (within: ParentNode, mark: string): string | undefined =>
    within.querySelector(mark)?.textContent ?? undefined;
const beds = (within: ParentNode): HTMLElement[] => [...within.querySelectorAll<HTMLElement>('[data-garden-bed]')];
const heard = (within: ParentNode): (string | null)[] => beds(within).map(one => one.getAttribute('aria-label'));
const plates = (within: ParentNode): (string | null)[] =>
    [...within.querySelectorAll('[data-garden-plate]')].map(one => one.textContent);
const button = (within: ParentNode, name: string): HTMLElement =>
    [...within.querySelectorAll<HTMLElement>('button, [role="button"]')].find(one =>
        (one.getAttribute('aria-label') ?? one.textContent ?? '').startsWith(name),
    )!;
const press = async (one: HTMLElement): Promise<void> => {
    act(() => void one.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await settled();
};

describe('the soil of the beds', () => {
    it('stands in the picture, is said aloud for each bed and is good with readable values', async () => {
        const { container } = await show(
            garden([
                [bed('tomatoes'), 42],
                [bed('salad'), 38.7],
            ]),
        );
        expect(heard(container)).toEqual([
            'Tomatoes: soil moisture 42%, moist enough',
            'Salad: soil moisture 38%, moist enough',
        ]);
        expect(plates(container)).toEqual(['42%', '38%']);
        expect(container.textContent).toContain('All is well');
        expect(textOf(container, '[data-house-counter-value]')).toBe('moist enough');
    });

    it('is plainly dry, in the picture, in words and in the line', async () => {
        const { container } = await show(
            garden([
                [bed('tomatoes'), 42],
                [bed('herbs'), 14],
            ]),
        );
        // The dry one first.
        expect(heard(container)[0]).toBe('Herbs: soil moisture 14%, dry');
        expect(plates(container)).toEqual(['14% dry', '42%']);
        expect(container.textContent).toContain('Too dry: Herbs');
        expect(container.textContent).not.toContain('All is well');
        expect(textOf(container, '[data-house-counter-value]')).toBe('1 dry');
        expect(container.querySelectorAll('[data-house-soil="dry"]')).toHaveLength(1);
    });

    it('is dry or not where its data point says no more, without a percentage anywhere', async () => {
        const rated = { moisture: { oid: 'demo.0.herbs', mapping: { dry: [1], moist: [2] } } };
        const { container, server } = await show(garden([[bed('herbs', rated), 1]]));
        expect(heard(container)).toEqual(['Herbs: soil dry']);
        expect(plates(container)).toEqual(['dry']);
        await server.report('demo.0.herbs', 2);
        expect(heard(container)).toEqual(['Herbs: soil moist enough']);
        expect(container.textContent).toContain('All is well');
        expect(container.innerHTML).not.toMatch(/\d\s*%[^;"]*<\//);
        expect(container.textContent).not.toContain('%');
    });

    it('is a number without a percentage where the data point does not report one', async () => {
        const { container } = await show(
            garden([
                [bed('herbs', { moisture: { oid: 'demo.0.herbs', dryBelow: 500 } }), 431, 'mV'],
                [bed('mint'), 512, ''],
            ]),
        );
        expect(plates(container)).toEqual(['431 mV dry', '512']);
        expect(heard(container)).toEqual(['Herbs: soil moisture 431 mV, dry', 'Mint: soil moisture 512']);
        expect(container.textContent).not.toContain('%');
    });
});

describe('what is not known of a bed', () => {
    const NO_MOISTURE = { moisture: undefined, valve: { oid: 'demo.0.valve' } };

    it('is told apart: no moisture, none readable, no data point at all', async () => {
        const { container } = await show(
            garden([[bed('valve', NO_MOISTURE)], [bed('broken'), null], [bed('new', { moisture: undefined })]]),
        );
        expect([...heard(container)].sort()).toEqual([
            'Broken: soil moisture not readable',
            'New: no data point',
            'Valve: no soil moisture, valve not readable',
        ]);
        // Nothing is said of the one that is not measured.
        expect([...plates(container)].sort()).toEqual(['No data point', 'Not readable']);
        expect(container.textContent).toContain('Soil moisture not readable: Broken');
        expect(container.textContent).toContain('No data point: New');
    });

    it.each<[string, HouseScene]>([
        [
            'one is not readable',
            garden([
                [bed('tomatoes'), 42],
                [bed('broken'), null],
            ]),
        ],
        ['one has no data point', garden([[bed('tomatoes'), 42], [bed('new', { moisture: undefined })]])],
        ['none is measured', garden([[bed('valve', NO_MOISTURE)]])],
        [
            'a number has no threshold',
            garden([
                [bed('tomatoes'), 42],
                [bed('mint'), 512, 'mV'],
            ]),
        ],
        ['there is no bed', garden([], { rooms: [YARD] })],
    ])('never ends in „All is well“ while %s', async (_what, scene) => {
        for (const box of [VOLL, TILE]) {
            const { container } = await show({ ...scene, box });
            expect(container.textContent).not.toContain('All is well');
            expect(container.textContent).not.toContain('Good');
        }
    });

    it('is not called good on a list that is known in part, nor without a connection', async () => {
        const scene = garden([[bed('tomatoes'), 42]]);
        const newer = await show({ ...scene, list: { ...scene.list, version: NEWER_VERSION } });
        expect(newer.container.textContent).toContain('Incomplete');
        expect(newer.container.textContent).not.toContain('All is well');

        const { container, server } = await show(scene);
        await server.disconnect();
        expect(container.textContent).toContain('No connection');
        expect(container.textContent).not.toContain('All is well');
        expect(plates(container)).toEqual([]);
    });
});

describe('more beds than the picture has room for', () => {
    const many = garden([
        [bed('a'), 50],
        [bed('b'), 51],
        [bed('c'), 52],
        [bed('d'), 12],
        [bed('e'), 53],
        [bed('f'), 13],
    ]);

    it('all count, all are reached, and the dry ones stand first', async () => {
        const { container } = await show(many);
        expect(textOf(container, '[data-house-counter-value]')).toBe('2 dry');
        expect(container.textContent).toContain('Too dry: D, F');
        const seen = [heard(container)];
        expect(textOf(container, '[data-garden-pager]')).toContain('1–3 of 6');
        await press(button(container, 'Next beds'));
        seen.push(heard(container));
        expect(textOf(container, '[data-garden-pager]')).toContain('4–6 of 6');
        expect(seen.flat().map(one => one?.[0])).toEqual(['D', 'F', 'A', 'B', 'C', 'E']);
        await press(button(container, 'Previous beds'));
        expect(heard(container)[0]).toMatch(/^D/);
    });

    it('need no pager up to three', async () => {
        const { container } = await show(
            garden([
                [bed('a'), 50],
                [bed('b'), 51],
                [bed('c'), 52],
            ]),
        );
        expect(container.querySelector('[data-garden-pager]')).toBeNull();
        expect(beds(container)).toHaveLength(3);
    });
});

describe('the counter „Soil“', () => {
    it('changes what the plates say: the moisture, or the names of the beds', async () => {
        const { container } = await show(
            garden([
                [bed('tomatoes'), 42],
                [bed('herbs'), 14],
            ]),
        );
        const soil = button(container, 'Soil');
        expect(soil.getAttribute('aria-pressed')).toBe('true');
        await press(soil);
        expect(soil.getAttribute('aria-pressed')).toBe('false');
        expect(plates(container)).toEqual(['Herbs', 'Tomatoes']);
    });

    it('is there only with a moisture to speak of', async () => {
        const { container } = await show(garden([], { rooms: [YARD] }));
        expect(container.querySelector('[data-house-counter]')).toBeNull();
    });
});

describe('the garden without beds, and without anything', () => {
    it('says that none is set up and where to do it, once neither a room nor a device is there', async () => {
        for (const list of [DEMO_HOUSE, { ...DEMO_HOUSE, rooms: [], devices: [] }, null]) {
            const { container } = await show({ box: VOLL, list });
            expect(container.textContent).toContain('No garden set up');
            expect(container.textContent).toContain('Set up house');
        }
    });

    it('shows the garden with its light where there is only the room', async () => {
        const { container, server } = await show(garden([], { rooms: [YARD] }));
        expect(container.textContent).not.toContain('No garden set up');
        expect(container.textContent).toContain('Yard: light off');
        expect(container.querySelector('[data-house-path-lights="off"]')).not.toBeNull();

        await press(button(container, 'Yard: light off'));
        expect(server.writes).toEqual([expect.objectContaining({ id: 'demo.0.lamp-yard', value: true })]);
        await server.report('demo.0.lamp-yard', true);
        expect(container.querySelector('[data-house-path-lights="on"]')).not.toBeNull();
    });

    it('draws the terrace only with its room', async () => {
        const without = await show(garden([[bed('tomatoes'), 42]], { rooms: [YARD] }));
        expect(without.container.querySelector('[data-house-place="terrace"]')).toBeNull();
        expect(without.container.querySelector('[data-house-garland]')).toBeNull();
        const { container } = await show(garden([[bed('tomatoes'), 42]], { rooms: [PATIO], lit: ['patio'] }));
        expect(container.querySelector('[data-house-place="terrace"]')?.getAttribute('aria-label')).toContain(
            'Patio: light on',
        );
        expect(container.querySelector('[data-house-garland="on"]')).not.toBeNull();
        expect(container.querySelector('[data-house-path-lights]')).toBeNull();
    });

    it('is a balcony in a flat, with its beds and its light', async () => {
        const { container } = await show(
            garden([[bed('tomatoes'), 14]], { building: 'flat', rooms: [PATIO], lit: ['patio'] }),
        );
        expect(container.querySelector('[data-garden-ground="balcony"]')).not.toBeNull();
        expect(container.querySelector('[data-house-place="balcony"]')?.getAttribute('aria-label')).toContain(
            'Patio: light on',
        );
        expect(heard(container)).toEqual(['Tomatoes: soil moisture 14%, dry']);
        // The bed alone makes a balcony, too.
        const alone = await show(garden([[bed('tomatoes'), 14]], { building: 'flat' }));
        expect(alone.container.querySelector('[data-garden-ground="balcony"]')).not.toBeNull();
    });
});

describe('smoke', () => {
    it('comes before everything the garden says', async () => {
        const scene = garden([[bed('tomatoes'), 14]]);
        const { container } = await show({
            ...scene,
            list: { ...scene.list, devices: [...DEMO_HOUSE.devices, ...scene.list.devices] },
            values: { ...scene.values, 'demo.0.detector': true },
        });
        expect(container.querySelector('[role="alert"]')?.textContent).toContain('Smoke');
    });
});

describe('the tile', () => {
    it.each<[string, HouseScene, string, string]>([
        [
            'the dry bed',
            garden([
                [bed('tomatoes'), 42],
                [bed('herbs'), 14],
            ]),
            '14%',
            'Too dry: Herbs',
        ],
        ['that all is well', garden([[bed('tomatoes'), 42]]), 'Good', 'Soil moist enough'],
        [
            'that something is not readable',
            garden([[bed('tomatoes'), null]]),
            '–',
            'Soil moisture not readable: Tomatoes',
        ],
        ['that there is no garden', { list: DEMO_HOUSE }, '–', 'No garden set up'],
    ])('names %s', async (_what, scene, value, line) => {
        const { container } = await show({ ...scene, box: TILE });
        expect(container.textContent).toContain(value);
        expect(container.querySelector('button[aria-haspopup="dialog"]')?.getAttribute('aria-label')).toContain(line);
    });
});

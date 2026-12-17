/**
 * The Regentonnen of the widget „Garten“ as a visitor sees and hears them. Guard rail: a level nobody can read is never
 * shown as an empty barrel.
 */
import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, settled, type MountedHouseWidget } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import type { BarrelDevice, BedDevice, GardenDevice } from '@/widgets/families/house/shared/gardenDevices';

import HouseGardenCollectionWidget from './HouseGardenCollectionWidget';

beforeEach(() => speak('en'));

const VOLL = { width: 632, height: 552 };
const TILE = { width: 168, height: 168 };

const barrel = (id: string, part: Partial<BarrelDevice> = {}): BarrelDevice => ({
    id,
    room: 'yard',
    name: id[0].toUpperCase() + id.slice(1),
    kind: 'barrel',
    level: { oid: `demo.0.${id}` },
    ...part,
});
const bed = (part: Partial<BedDevice> = {}): BedDevice => ({
    id: 'herbs',
    room: 'yard',
    name: 'Herbs',
    kind: 'bed',
    moisture: { oid: 'demo.0.herbs' },
    minutes: 15,
    tooLongAfter: 60,
    ...part,
});
const VALVE = { valve: { oid: 'demo.0.valve', mapping: { open: [true], closed: [false] } } };

const show = (
    devices: readonly (readonly [GardenDevice, ioBroker.StateValue?])[],
    {
        box = VOLL,
        units = {},
        winterBreak,
    }: { box?: typeof VOLL; units?: Record<string, string>; winterBreak?: true } = {},
): Promise<MountedHouseWidget> =>
    mountHouseWidget(HouseGardenCollectionWidget, {
        box,
        list: { ...DEMO_HOUSE, devices: devices.map(([device]) => device), winterBreak },
        values: {
            'demo.0.valve': false,
            ...Object.fromEntries(devices.map(([{ id }, value]) => [`demo.0.${id}`, value ?? null])),
        },
        before: server =>
            devices.forEach(([{ id }]) =>
                server.holdObject(`demo.0.${id}`, { type: 'number', unit: units[id] ?? '%' }),
            ),
    });
const heard = (within: ParentNode): (string | null)[] =>
    [...within.querySelectorAll('[data-garden-barrel]')].map(one => one.getAttribute('aria-label'));
const plates = (within: ParentNode): string[] =>
    [...within.querySelectorAll('[data-garden-plate]')].map(one => one.textContent ?? '');
const counters = (within: ParentNode): string[] =>
    [...within.querySelectorAll('[data-house-counter]')].map(one => one.textContent ?? '');
/** How much of the drawn barrels is full, in percent. */
const drawn = (within: ParentNode): (string | null)[] =>
    [...within.querySelectorAll('[data-garden-barrel]')].map(one => one.getAttribute('data-garden-level'));
const press = async (one: Element): Promise<void> => {
    act(() => void one.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await settled();
};

describe('a Regentonne', () => {
    it('is not there without one: no drawing, no plate, no word', async () => {
        const { container } = await show([[bed(VALVE), 42]]);
        expect(heard(container)).toEqual([]);
        await press(container.querySelector('[data-house-counter="water"] button')!);
        expect(plates(container)).toEqual(['off']);
        expect(container.textContent).not.toContain('arrel');
    });

    it('shows its level beside the water of the beds, and says it aloud', async () => {
        const { container } = await show([
            [bed(VALVE), 42],
            [barrel('butt'), 72.9],
        ]);
        expect(heard(container)).toEqual(['Butt: 72% full']);
        expect(drawn(container)).toEqual(['72']);
        expect(counters(container)).toEqual(['Soilmoist enough', 'Water · Barrel 72%off']);
        expect(plates(container)).toEqual(['42%']);
        await press(container.querySelector('[data-house-counter="water"] button')!);
        expect(plates(container)).toEqual(['off', 'Barrel 72%']);
        expect(container.textContent).toContain('All is well');
    });

    it('is a garden of its own', async () => {
        const { container } = await show([[barrel('butt'), 24]]);
        expect(container.textContent).toContain('Butt: 24% full');
        expect(container.textContent).not.toContain('No soil moisture');
        expect(container.textContent).not.toContain('All is well');
        expect(counters(container)).toEqual(['Rain barrel24%']);
        expect(plates(container)).toEqual(['Barrel 24%']);
        expect(container.querySelector('[data-house-action]')).toBeNull();

        const tile = await show([[barrel('butt'), 24]], { box: TILE });
        expect(tile.container.textContent).toContain('24%');
        expect(tile.container.textContent).toContain('Butt');
    });

    it('is empty only when it says so', async () => {
        const empty = await show([[barrel('butt'), 0]]);
        expect(heard(empty.container)).toEqual(['Butt: 0% full']);
        expect(drawn(empty.container)).toEqual(['0']);

        for (const [value, unit] of [
            [null, '%'],
            [43, 'cm'],
            ['error', '%'],
        ] as const) {
            const { container } = await show([[barrel('butt'), value]], { units: { butt: unit } });
            expect(heard(container)).toEqual(['Butt: level not readable']);
            expect(drawn(container)).toEqual(['unknown']);
            expect(plates(container)).toEqual(['Not readable']);
            expect(container.textContent).not.toContain('0%');
            expect(container.textContent).toContain('Level not readable: Butt');
            expect(container.querySelector('[data-house-counter-value]')?.textContent).toBe('–');
        }
    });

    it('says the share of a distance', async () => {
        const { container } = await show(
            [[barrel('butt', { level: { oid: 'demo.0.butt', empty: 120, full: 20 } }), 45]],
            { units: { butt: 'cm' } },
        );
        expect(heard(container)).toEqual(['Butt: 75% full']);
    });

    it('takes back that all is well while its level is not known', async () => {
        const { container } = await show([
            [bed(), 42],
            [barrel('butt'), null],
        ]);
        expect(container.textContent).not.toContain('All is well');
        expect(container.textContent).toContain('Level not readable: Butt');
    });

    it('says that it has no data point', async () => {
        const { container } = await show([[barrel('butt', { level: undefined })]]);
        expect(heard(container)).toEqual(['Butt: no data point']);
        expect(container.textContent).toContain('No data point: Butt');
    });

    it('shows no level without a connection', async () => {
        const { container, server } = await show([[barrel('butt'), 72]]);
        await server.disconnect();
        expect(drawn(container)).toEqual(['unknown']);
        expect(container.textContent).not.toContain('72');
    });

    it('counts several, each with its own plate, up to three in the picture', async () => {
        const { container } = await show([
            [barrel('butt'), 72],
            [barrel('tank'), 24],
            [barrel('tub'), 40],
            [barrel('pot'), 9],
        ]);
        expect(counters(container)).toEqual(['4 rain barrels9%–72%']);
        expect(plates(container)).toEqual(['Barrel 72%', 'Barrel 24%', 'Barrel 40%']);
        expect(container.textContent).toContain('Pot: 9% full');
    });

    it('rests with the garden in the winter', async () => {
        const { container } = await show([[barrel('butt'), null]], { winterBreak: true });
        expect(container.textContent).toContain('Winter break · Water turned off');
        expect(heard(container)).toEqual(['Butt: level not readable']);
    });
});

/**
 * The mowers of the widget „Garten“ as a visitor sees and hears them: each state apart from the others, what the line
 * makes of them, and nothing of a mower where the list has none.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, settled, type HouseScene, type MountedHouseWidget } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { mockReducedMotion } from '@/testing/reducedMotion';
import type { Building } from '@/widgets/families/house/shared/deviceList';
import type { BedDevice, MowerDevice } from '@/widgets/families/house/shared/gardenDevices';

import HouseGardenCollectionWidget from './HouseGardenCollectionWidget';

beforeEach(() => speak('en'));
afterEach(() => vi.unstubAllGlobals());

const VOLL = { width: 632, height: 552 };
const TILE = { width: 168, height: 168 };

/** The values of the invented mowers. */
const VALUES = { mowing: 7, returning: 30, docked: 1, ready: 0, paused: 34, stuck: 9, off: 13 };
const MAPPING = Object.fromEntries(Object.entries(VALUES).map(([state, value]) => [state, [value]]));
const NOT_ASSIGNED = 105;

const mower = (id: string, part: Partial<MowerDevice> = {}): MowerDevice => ({
    id,
    room: 'yard',
    name: id[0].toUpperCase() + id.slice(1),
    kind: 'mower',
    state: { oid: `demo.0.${id}`, mapping: MAPPING },
    battery: `demo.0.${id}.battery`,
    ...part,
});
const WITHOUT_BATTERY = { battery: undefined };
const bed = (id: string): BedDevice => ({
    id,
    room: 'yard',
    name: id[0].toUpperCase() + id.slice(1),
    kind: 'bed',
    moisture: { oid: `demo.0.${id}`, dryBelow: 20 },
    minutes: 15,
    tooLongAfter: 60,
});

/** A garden with its mowers, and beds with their moisture. */
function garden(
    mowers: readonly (readonly [MowerDevice, ioBroker.StateValue, ioBroker.StateValue?])[],
    { beds = {}, building = 'house' }: { beds?: Record<string, number>; building?: Building } = {},
): HouseScene {
    return {
        box: VOLL,
        list: {
            ...DEMO_HOUSE,
            building,
            devices: [...mowers.map(([device]) => device), ...Object.keys(beds).map(bed)],
        },
        values: {
            ...Object.fromEntries(
                mowers.flatMap(([{ id }, state, battery = null]) => [
                    [`demo.0.${id}`, state],
                    [`demo.0.${id}.battery`, battery],
                ]),
            ),
            ...Object.fromEntries(Object.entries(beds).map(([id, value]) => [`demo.0.${id}`, value])),
        },
        before: server => {
            for (const id of Object.keys(beds)) {
                server.holdObject(`demo.0.${id}`, { name: id, type: 'number', unit: '%' });
            }
        },
    };
}

const show = (scene: HouseScene): Promise<MountedHouseWidget> => mountHouseWidget(HouseGardenCollectionWidget, scene);
const drawn = (within: ParentNode): HTMLElement[] => [...within.querySelectorAll<HTMLElement>('[data-garden-mower]')];
const heard = (within: ParentNode): (string | null)[] => drawn(within).map(one => one.getAttribute('aria-label'));
const looks = (within: ParentNode): (string | null)[] =>
    drawn(within).map(one => one.getAttribute('data-garden-mower'));
const plates = (within: ParentNode): (string | null)[] =>
    [...within.querySelectorAll('[data-garden-plate]')].map(one => one.textContent);
const counter = (within: ParentNode): HTMLElement | null =>
    within.querySelector<HTMLElement>('[data-house-counter="mower"]');
const pressCounter = async (within: ParentNode): Promise<void> => {
    act(() => counter(within)!.querySelector('button')!.click());
    await settled();
};

describe('a mower in the garden', () => {
    it.each<[keyof typeof VALUES, string]>([
        ['mowing', 'mowing'],
        ['returning', 'returning'],
        ['docked', 'in its station'],
        ['ready', 'ready'],
        ['paused', 'paused'],
        ['stuck', 'stuck and needs help'],
        ['off', 'off'],
    ])('is drawn, named and read aloud while it is %s', async (state, words) => {
        const { container } = await show(garden([[mower('dolly'), VALUES[state], 63]], { beds: { herbs: 40 } }));
        expect(looks(container)).toEqual([state]);
        expect(heard(container)).toEqual([`Dolly: ${words}, battery 63%`]);
        expect(container.querySelectorAll('[data-garden-station]')).toHaveLength(1);
        expect(counter(container)!.textContent).toContain(words.split(' and ')[0]);
        expect(counter(container)!.textContent).toContain('battery 63%');
    });

    it('looks like no other state in any of them', async () => {
        const pictures = new Set<string>();
        for (const value of [...Object.values(VALUES), NOT_ASSIGNED]) {
            const { container } = await show(garden([[mower('dolly', WITHOUT_BATTERY), value]]));
            const picture = drawn(container)[0].closest('svg')!.cloneNode(true) as Element;
            // What it is called is no part of the picture.
            picture.querySelectorAll('[data-garden-mower]').forEach(one => {
                one.removeAttribute('aria-label');
                one.removeAttribute('data-garden-mower');
            });
            pictures.add(picture.innerHTML);
        }
        expect(pictures.size).toBe(Object.keys(VALUES).length + 1);
    });

    it.each<[string, MowerDevice, ioBroker.StateValue, string]>([
        ['a value nobody has assigned', mower('dolly', WITHOUT_BATTERY), NOT_ASSIGNED, 'state not readable'],
        ['no value', mower('dolly', WITHOUT_BATTERY), null, 'state not readable'],
        ['no data point', mower('dolly', { ...WITHOUT_BATTERY, state: undefined }), null, 'no data point'],
    ])('is in no state with %s, in no place and not called well', async (_what, device, value, words) => {
        const { container } = await show(garden([[device, value]], { beds: { herbs: 40 } }));
        expect(looks(container)).toEqual(['unknown']);
        expect(heard(container)).toEqual([`Dolly: ${words}`]);
        expect(container.textContent).not.toContain('station');
        expect(container.textContent).not.toContain('All is well');
        expect(container.textContent).toContain('Dolly');
    });

    it('is nowhere without one in the list', async () => {
        const { container } = await show(garden([], { beds: { herbs: 40 } }));
        expect(drawn(container)).toEqual([]);
        expect(container.querySelector('[data-garden-station]')).toBeNull();
        expect(counter(container)).toBeNull();
        expect(container.textContent).not.toMatch(/mower/i);
    });

    it('says nothing of a battery it has no data point for', async () => {
        const { container } = await show(garden([[mower('dolly', WITHOUT_BATTERY), VALUES.docked]]));
        expect(heard(container)).toEqual(['Dolly: in its station']);
        expect(container.textContent).not.toMatch(/battery|%/i);
    });

    it('says that its battery is not readable instead of a number', async () => {
        const { container } = await show(garden([[mower('dolly'), VALUES.docked, null]]));
        expect(heard(container)).toEqual(['Dolly: in its station, battery not readable']);
        expect(container.textContent).toContain('Battery not readable: Dolly');
        expect(container.textContent).not.toContain('All is well');
    });

    it('keeps no state without a connection', async () => {
        const { container, server } = await show(garden([[mower('dolly'), VALUES.mowing, 63]]));
        await server.disconnect();
        expect(looks(container)).toEqual(['unknown']);
        expect(heard(container)).toEqual(['Dolly: state unknown']);
        expect(counter(container)!.textContent).toBe('Mower–');
    });

    it('is there in a flat, too', async () => {
        const { container } = await show(garden([[mower('dolly'), VALUES.docked, 91]], { building: 'flat' }));
        expect(heard(container)).toEqual(['Dolly: in its station, battery 91%']);
    });
});

describe('a mower that is stuck', () => {
    const scene = garden([[mower('dolly'), VALUES.stuck, 46]], { beds: { herbs: 14, mint: 40 } });

    it('comes before dry beds, and says that it needs help', async () => {
        const { container } = await show(scene);
        expect(container.textContent).toContain('Mower stuck');
        expect(container.textContent).toContain('Stuck, needs help: Dolly · Too dry: Herbs');
        expect(container.textContent).not.toContain('All is well');
        // Whatever the plates speak of.
        expect(plates(container)).toEqual(['14% dry', '40%', 'stuck']);
        // There is nothing to do from here.
        expect(drawn(container)[0].getAttribute('role')).toBe('img');
    });

    it('is so by the word of its second data point, not by every error', async () => {
        const error = { error: { oid: 'demo.0.error', mapping: { stuck: [1] } } };
        const one = garden([[mower('dolly', error), VALUES.mowing, 80]]);
        const { container, server } = await show({ ...one, values: { ...one.values, 'demo.0.error': 5 } });
        expect(looks(container)).toEqual(['mowing']);
        await server.report('demo.0.error', 1);
        expect(looks(container)).toEqual(['stuck']);
        await server.report('demo.0.error', null);
        expect(looks(container)).toEqual(['mowing']);
        expect(container.textContent).toContain('Errors not readable: Dolly');
    });

    it('stands in the tile', async () => {
        const { container } = await show({ ...scene, box: TILE });
        expect(container.textContent).toContain('Help');
        expect(container.querySelector('button[aria-haspopup="dialog"]')?.getAttribute('aria-label')).toContain(
            'Stuck, needs help: Dolly',
        );
    });
});

describe('the line of a garden with a mower', () => {
    it.each<[string, HouseScene, string]>([
        [
            'what it is at beside the soil',
            garden([[mower('dolly'), VALUES.mowing, 63]], { beds: { herbs: 40 } }),
            'Soil moist enough · Dolly: mowing',
        ],
        [
            'what it is at beside dry beds',
            garden([[mower('dolly'), VALUES.returning, 20]], { beds: { herbs: 14 } }),
            'Too dry: Herbs · Dolly: returning',
        ],
        [
            'all of it where there is nothing else',
            garden([[mower('dolly'), VALUES.off, 91]]),
            'Dolly: off, battery 91%',
        ],
    ])('says %s', async (_what, scene, line) => {
        const { container } = await show(scene);
        expect(container.textContent).toContain(line);
    });

    it('leaves out one that rests in its station', async () => {
        const { container } = await show(garden([[mower('dolly'), VALUES.docked, 91]], { beds: { herbs: 40 } }));
        expect(container.querySelector('[data-garden-picture]')!.previousElementSibling!.textContent).not.toContain(
            'Dolly',
        );
        expect(container.textContent).toContain('All is well');
    });
});

describe('the counter „Mower“', () => {
    it('puts what it says on the plate of the mower, and takes the beds’ away', async () => {
        const { container } = await show(garden([[mower('dolly'), VALUES.mowing, 63]], { beds: { herbs: 40 } }));
        expect(plates(container)).toEqual(['40%']);
        await pressCounter(container);
        expect(plates(container)).toEqual(['mowing · 63%']);
        await pressCounter(container);
        expect(plates(container)).toEqual(['Herbs', 'Dolly']);
    });

    it('is the first to be shown where no soil is measured', async () => {
        const { container } = await show(garden([[mower('dolly'), VALUES.docked, 91]]));
        expect(counter(container)!.querySelector('button')!.getAttribute('aria-pressed')).toBe('true');
        expect(plates(container)).toEqual(['in its station · 91%']);
    });
});

describe('several mowers', () => {
    it('are all drawn, read aloud and counted', async () => {
        const { container } = await show(
            garden([
                [mower('dolly'), VALUES.docked, 91],
                [mower('rex'), VALUES.mowing, 40],
                [mower('max'), VALUES.docked, 77],
            ]),
        );
        expect(heard(container)).toEqual([
            'Dolly: in its station, battery 91%',
            'Rex: mowing, battery 40%',
            'Max: in its station, battery 77%',
        ]);
        expect(container.querySelectorAll('[data-garden-station]')).toHaveLength(3);
        expect(counter(container)!.textContent).toBe('Mower1× mowing · 2× in its station');
        expect(plates(container)).toEqual(['in its station · 91%', 'mowing · 40%', 'in its station · 77%']);
    });

    it('name the one that is stuck and the one that is not readable', async () => {
        const { container } = await show(
            garden([
                [mower('dolly', WITHOUT_BATTERY), VALUES.stuck],
                [mower('rex', WITHOUT_BATTERY), NOT_ASSIGNED],
            ]),
        );
        expect(container.textContent).toContain('Stuck, needs help: Dolly · Mower not readable: Rex');
        expect(counter(container)!.textContent).toBe('Mower · 1 not readable1× stuck');
    });

    it('that are more than the picture has room for leave out none that is stuck', async () => {
        const { container } = await show(
            garden(
                ['a', 'b', 'c', 'd', 'e'].map(id => [
                    mower(id, WITHOUT_BATTERY),
                    id === 'e' ? VALUES.stuck : VALUES.docked,
                ]),
            ),
        );
        expect(heard(container)).toEqual(['A: in its station', 'B: in its station', 'E: stuck and needs help']);
        expect(counter(container)!.textContent).toContain('1× stuck · 4× in its station');
    });
});

describe('a mower that mows', () => {
    it('goes to and fro, and stands still under reduced motion', async () => {
        const scene = garden([[mower('dolly'), VALUES.mowing, 63]]);
        const { container } = await show(scene);
        const drive = container.querySelector('.house-mower-drive')!;
        expect(getComputedStyle(drive).animation).toContain('house-mower-drive');

        mockReducedMotion(true);
        const still = await show(scene);
        expect(still.container.querySelector('[data-house-drawing="still"]')).not.toBeNull();
        expect(getComputedStyle(still.container.querySelector('.house-mower-drive')!).animation).toBeFalsy();
        // It is still told from the others.
        expect(looks(still.container)).toEqual(['mowing']);
    });
});

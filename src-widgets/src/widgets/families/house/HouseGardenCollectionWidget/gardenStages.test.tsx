/**
 * The widget „Garten“ by its size (ADR-0122): what the Kartenkopf and the tile say first, that a size without room for a
 * text says less and never something calmer, and that the dialog of the tile operates what the widget does.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import {
    DEMO_HOUSE,
    DEMO_SINCE,
    mountHouseWidget,
    settled,
    type HouseScene,
    type HouseServer,
    type MountedHouseWidget,
} from '@/testing/houseScene';
import { LANGUAGES, speak } from '@/testing/hostLanguage';
import type { DeviceList } from '@/widgets/families/house/shared/deviceList';
import type { BarrelDevice, BedDevice, MowerDevice } from '@/widgets/families/house/shared/gardenDevices';
import { textEms } from '@/widgets/families/house/shared/textLines';

import HouseGardenCollectionWidget from './HouseGardenCollectionWidget';
import { HOUSE_GARDEN_START } from './houseGardenPlan';

installDialogBoxObserver({ box: () => HOUSE_GARDEN_START.dialogSize });

const MINUTE = 60_000;
/** The clock of the scene: an hour after everything changed last. */
const NOW = DEMO_SINCE + 60 * MINUTE;

beforeEach(() => {
    speak('en');
    vi.useFakeTimers({ now: NOW, toFake: ['Date', 'performance', 'setTimeout', 'clearTimeout'] });
});
afterEach(() => vi.useRealTimers());

const VOLL = { width: 632, height: 552 };
const NARROW = { width: 296, height: 480 };
const EINFACH = { width: 416, height: 276 };
const WIDE_TILE = { width: 800, height: 170 };
const TILE = { width: 156, height: 106 };
/** A widget of 180 × 180 px: tall for its width, so its line is drawn large. */
const SQUARE_TILE = { width: 156, height: 156 };

const bed = (id: string, part: Partial<BedDevice> = {}): BedDevice => ({
    id,
    room: 'yard',
    name: id[0].toUpperCase() + id.slice(1),
    kind: 'bed',
    moisture: { oid: `demo.0.${id}.soil`, dryBelow: 20 },
    valve: { oid: `demo.0.${id}.valve`, mapping: { open: [true], closed: [false] } },
    start: {
        form: 'duration',
        oid: `demo.0.${id}.run`,
        duration: { unit: 'min', written: 'number' },
        ends: 'confirmed',
    },
    stop: { oid: `demo.0.${id}.halt`, value: true },
    minutes: 15,
    tooLongAfter: 90,
    ...part,
});
const MOWER: MowerDevice = {
    id: 'dolly',
    room: 'yard',
    name: 'Dolly',
    kind: 'mower',
    state: { oid: 'demo.0.dolly', mapping: { mowing: [1], docked: [2], stuck: [9] } },
    go: { oid: 'demo.0.dolly.action', value: 1 },
    dock: { oid: 'demo.0.dolly.action', value: 3 },
};
const BARREL: BarrelDevice = { id: 'butt', room: 'yard', name: 'Butt', kind: 'barrel', level: { oid: 'demo.0.butt' } };

const GOOD = {
    'demo.0.herbs.soil': 40,
    'demo.0.herbs.valve': false,
    'demo.0.roses.soil': 40,
    'demo.0.roses.valve': false,
    'demo.0.dolly': 2,
    'demo.0.butt': 72,
} as const;

const prepared =
    (more?: (server: HouseServer) => void) =>
    (server: HouseServer): void => {
        for (const id of ['herbs', 'roses']) {
            server.holdObject(`demo.0.${id}.soil`, { type: 'number', unit: '%' });
            server.holdObject(`demo.0.${id}.run`, { type: 'number' });
            server.holdObject(`demo.0.${id}.halt`, { type: 'boolean' });
        }
        server.holdObject('demo.0.dolly.action', { type: 'number' });
        server.holdObject('demo.0.butt', { type: 'number', unit: '%' });
        more?.(server);
    };

interface Scene {
    readonly values?: HouseScene['values'];
    readonly list?: Partial<DeviceList>;
    readonly before?: (server: HouseServer) => void;
}

const mount = ({ values, list, before }: Scene = {}, box = VOLL): Promise<MountedHouseWidget> =>
    mountHouseWidget(HouseGardenCollectionWidget, {
        box,
        list: { ...DEMO_HOUSE, devices: [bed('herbs'), bed('roses'), MOWER, BARREL], ...list },
        values: { ...GOOD, ...values },
        before: prepared(before),
    });

const textOf = (within: ParentNode, selector: string): string | null =>
    within.querySelector(selector)?.textContent ?? null;
const stageOf = (container: HTMLElement): string | null | undefined =>
    container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage');
const tileOf = (container: HTMLElement): (string | null)[] => [
    textOf(container, '[data-heating-tile-count]'),
    textOf(container, '[data-heating-hint]'),
];
const opener = (container: HTMLElement): HTMLElement =>
    container.querySelector<HTMLElement>('button[aria-haspopup="dialog"]')!;
const tap = async (one: Element | null): Promise<void> => {
    act(() => void one!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
    await settled();
};
const pass = async (ms: number): Promise<void> => {
    await act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
};

/** The valve of the roses was told to close three minutes ago and has not answered. */
const unanswered = (server: HouseServer): void =>
    server.hold('demo.0.roses.halt', true, { ack: false, ts: NOW - 3 * MINUTE });
/** What may be wrong in a garden, the most urgent first; each scene has everything that comes after it as well. */
const UNREADABLE = { 'demo.0.butt': 'x' };
const DRY = { ...UNREADABLE, 'demo.0.herbs.soil': 9 };
const RUNNING = { ...DRY, 'demo.0.herbs.valve': true };
const STUCK = { ...RUNNING, 'demo.0.dolly': 9 };
const LATE = { devices: [bed('herbs', { tooLongAfter: 30 }), bed('roses'), MOWER, BARREL] };
const SMOKE = { 'demo.0.detector': true };

const ORDER: readonly [what: string, scene: Scene, chip: string, value: string, line: string, inShort: string][] = [
    [
        'smoke',
        { values: { ...STUCK, ...SMOKE, 'demo.0.roses.valve': true }, before: unanswered, list: {} },
        'Smoke',
        'Smoke',
        'Smoke: Galley',
        'Smoke: Galley',
    ],
    [
        'a valve that does not answer',
        { values: { ...STUCK, 'demo.0.roses.valve': true }, before: unanswered, list: LATE },
        'Check valve',
        'Check',
        'Valve unclear: Roses',
        'Valve unclear',
    ],
    [
        'water that runs too long',
        { values: STUCK, list: LATE },
        'Runs too long',
        'Running',
        'Water running too long: Herbs',
        'Runs too long',
    ],
    ['a mower that is stuck', { values: STUCK }, 'Mower stuck', 'Help', 'Stuck, needs help: Dolly', 'Mower stuck'],
    ['water that runs', { values: RUNNING }, 'Running since', 'Running', 'Watering: Herbs', 'Watering: Herbs'],
    ['dry soil', { values: DRY }, 'Dry', '9%', 'Too dry: Herbs', 'Too dry: Herbs'],
    ['what is not readable', { values: UNREADABLE }, 'Not readable', '–', 'Level not readable: Butt', 'Not readable'],
    ['that all is well', {}, 'All is well', 'Good', 'Soil moist enough · Water off', 'Soil moist enough'],
];

describe('what is said first', () => {
    it.each(ORDER)(
        'is %s, in the Kartenkopf and in the tile',
        async (_what, { values, list, before }, chip, value, line, inShort) => {
            const scene = {
                values,
                before,
                list: {
                    ...list,
                    devices: [
                        ...(list?.devices ?? [bed('herbs'), bed('roses'), MOWER, BARREL]),
                        ...DEMO_HOUSE.devices.filter(({ kind }) => kind === 'smoke'),
                    ],
                },
            };
            const { container } = await mount(scene);
            expect(textOf(container, '[data-heating-chip]')).toContain(chip);

            const wide = (await mount(scene, WIDE_TILE)).container;
            expect(stageOf(wide)).toBe('mini');
            expect(tileOf(wide)).toEqual([value, line]);

            const small = (await mount(scene, TILE)).container;
            expect(tileOf(small)).toEqual([value, inShort]);
            expect(opener(small).getAttribute('aria-label')).toContain(line);
        },
    );
});

/** How wide the line of a tile is, with its sign and the space around them (px). */
function lineWidth(container: HTMLElement): number {
    const hint = container.querySelector<HTMLElement>('[data-heating-hint]')!;
    const sign = hint.querySelector('[data-heating-hint-sign]');
    const px = (one: Element, name: 'fontSize' | 'gap' | 'paddingLeft' | 'paddingRight'): number =>
        parseFloat(getComputedStyle(one)[name]) || 0;
    return (
        textEms(hint.textContent) * px(hint, 'fontSize') +
        (sign ? px(sign, 'fontSize') + px(hint, 'gap') + px(hint, 'paddingLeft') + px(hint, 'paddingRight') : 0)
    );
}

describe('the line of a square tile', () => {
    const expectWhole = (container: HTMLElement): void => {
        expect(lineWidth(container)).toBeLessThanOrEqual(SQUARE_TILE.width);
        expect(parseFloat(getComputedStyle(container.querySelector('[data-heating-hint]')!).fontSize)).toBeGreaterThan(
            11,
        );
    };

    it.each(ORDER.slice(1))('is whole for %s', async (_what, { values, before, list }) => {
        const { container } = await mount({ values, before, list }, SQUARE_TILE);
        expectWhole(container);
    });

    it('still says that the valve is what nobody knows of', async () => {
        const [, [, { values, before, list }]] = ORDER;
        const { container } = await mount({ values, before, list }, SQUARE_TILE);
        expect(tileOf(container)).toEqual(['Check', 'Valve ?']);
        expect(container.querySelector('[data-heating-hint]')!.getAttribute('data-tone')).toBe('störung');
        expect(opener(container).getAttribute('aria-label')).toContain('Valve unclear: Roses');
    });

    it.each(LANGUAGES)('is whole in %s, whatever it has to say', async lang => {
        speak(lang);
        for (const [, { values, before, list }] of ORDER.slice(1)) {
            const { container } = await mount({ values, before, list }, SQUARE_TILE);
            expectWhole(container);
        }
        const { container, server } = await mount({}, SQUARE_TILE);
        await server.disconnect();
        await settled();
        expectWhole(container);
        const without = await mount({ list: { rooms: [], devices: [] } }, SQUARE_TILE);
        expectWhole(without.container);
    });

    it('says in one word that there is no connection', async () => {
        const { container, server } = await mount({}, SQUARE_TILE);
        await server.disconnect();
        await settled();
        expect(tileOf(container)).toEqual(['–', 'Offline']);
        expectWhole(container);
        expect(opener(container).getAttribute('aria-label')).toContain('No connection');
    });

    it('says in two that there is no garden', async () => {
        const { container } = await mount({ list: { rooms: [], devices: [] } }, SQUARE_TILE);
        expect(tileOf(container)).toEqual(['–', 'No garden']);
        expectWhole(container);
        expect(opener(container).getAttribute('aria-label')).toContain('No garden set up');
    });
});

describe('a size with little room', () => {
    it('never leaves out that something is not certain', async () => {
        const { container } = await mount({ values: { 'demo.0.roses.valve': 'x', 'demo.0.roses.soil': 'x' } });
        const counter = container.querySelector('[data-house-counter="water"]')!;
        // The full label, and behind it what is drawn where that has no room.
        expect(textOf(counter, '[data-house-counter-label]')).toBe('Water · 1 not readable · Barrel 72%');
        const shorter = [...counter.querySelectorAll('[data-house-counter-label] [data-text]')].map(one =>
            one.getAttribute('data-text'),
        );
        expect(shorter).toEqual(['Water · 1 not readable', 'Water ?']);
        await tap(container.querySelector('[data-house-counter="soil"] button'));
        await tap(container.querySelector('[data-house-counter="soil"] button'));
        const plates = [...container.querySelectorAll('[data-garden-plate]')].map(one => [
            one.textContent,
            one.querySelector('[data-text]')?.getAttribute('data-text'),
        ]);
        expect(plates).toContainEqual(['Not readable', '?']);
    });

    it('has the line below the picture where the Kartenkopf has no room for it', async () => {
        const LONG = 'Tomatoes and peppers beside the old greenhouse behind the shed of the grandparents';
        const list = { devices: [bed('herbs', { name: LONG }), bed('roses'), MOWER] };
        const values = { 'demo.0.herbs.soil': 9 };
        const line = `Too dry: ${LONG}`;
        for (const box of [VOLL, NARROW, EINFACH]) {
            const { container } = await mount({ list, values }, box);
            expect(textOf(container, '[data-heating-head-second]')).toBeNull();
            expect(textOf(container, '[data-house-note]')).toContain(line);
        }
        const { container } = await mount({ values });
        expect(textOf(container, '[data-heating-head-second]')).toBe('Too dry: Herbs');
        expect(container.querySelector('[data-house-note]')).toBeNull();
    });

    it.each<[string, typeof VOLL, string]>([
        ['Voll', VOLL, 'voll'],
        ['the narrow Voll', NARROW, 'voll'],
        ['Einfach', EINFACH, 'einfach'],
        ['the tile', TILE, 'mini'],
    ])('says in %s of a garden that is a room alone no more than that', async (_name, box, stage) => {
        const { container } = await mount({ list: { devices: [] } }, box);
        expect(stageOf(container)).toBe(stage);
        expect(container.querySelector('[data-house-counter], [data-house-action]')).toBeNull();
        expect(container.textContent).not.toMatch(/good|well|moist/i);
    });
});

describe('the dialog of the tile', () => {
    /** The parts that can be operated, as they are read aloud. */
    const operated = (within: ParentNode): (string | null)[] =>
        [
            ...within.querySelectorAll(
                '[data-garden-bed], [data-garden-mower], [data-house-counter] button, [data-house-action]',
            ),
        ].map(one => one.getAttribute('aria-label') ?? one.textContent);
    const openDialog = async (container: HTMLElement): Promise<HTMLElement> => {
        await tap(opener(container));
        return document.querySelector<HTMLElement>('[role="dialog"]')!;
    };
    const values = { 'demo.0.herbs.soil': 9 };

    it('has what the whole widget has, also for a widget held in Einfach', async () => {
        const whole = operated((await mount({ values })).container);
        expect(whole).toHaveLength(7);
        for (const data of [undefined, { ansicht: 'einfach' }]) {
            const { container } = await mountHouseWidget(HouseGardenCollectionWidget, {
                box: TILE,
                data,
                list: { ...DEMO_HOUSE, devices: [bed('herbs'), bed('roses'), MOWER, BARREL] },
                values: { ...GOOD, ...values },
                before: prepared(),
            });
            expect(operated(await openDialog(container))).toEqual(whole);
        }
    });

    it('takes no tap with the one that opened it, then operates the beds, the mower and the garden', async () => {
        const { container, server } = await mount({ values }, TILE);
        const shown = await openDialog(container);
        const written = (): unknown[] => server.writes.map(({ id, value }) => [id.slice(7), value]);

        await tap(shown.querySelector('[data-garden-bed="herbs"]'));
        await tap(shown.querySelector('[data-garden-mower]'));
        await tap(shown.querySelector('[data-house-action]'));
        expect(written()).toEqual([]);

        await pass(600);
        await tap(shown.querySelector('[data-garden-mower]'));
        expect(written()).toEqual([['dolly.action', 1]]);
        await server.report('demo.0.dolly', 1);
        await pass(1_000);
        expect([...shown.querySelectorAll('[aria-live]')].map(one => one.textContent)).toContain('Mowing: Dolly');
        await tap(shown.querySelector('[data-garden-bed="roses"]'));
        expect(written().slice(1)).toEqual([['roses.run', 15]]);
        await pass(1_000);
        await tap(shown.querySelector('[data-house-action]'));
        expect(written()).toHaveLength(3);
    });

    it('changes what the plates speak of and turns to the other beds', async () => {
        const ids = ['herbs', 'roses', 'phlox', 'kale'];
        const { container } = await mount(
            {
                list: { devices: ids.map(id => bed(id)) },
                values: Object.fromEntries(
                    ids.flatMap(id => [
                        [`demo.0.${id}.soil`, 40],
                        [`demo.0.${id}.valve`, false],
                    ]),
                ),
            },
            TILE,
        );
        const shown = await openDialog(container);
        await pass(600);
        const beds = (): (string | null)[] =>
            [...shown.querySelectorAll('[data-garden-bed]')].map(one => one.getAttribute('data-garden-bed'));
        const plates = (): (string | null)[] =>
            [...shown.querySelectorAll('[data-garden-plate]')].map(one => one.textContent);
        expect(beds()).toEqual(['herbs', 'roses', 'phlox']);
        await tap(shown.querySelector('[data-house-counter="water"] button'));
        expect(plates()).toEqual(['off', 'off', 'off']);

        const turn = shown.querySelectorAll('[data-garden-pager] button');
        await tap(turn[turn.length - 1]);
        expect(beds()).toContain('kale');
    });
});

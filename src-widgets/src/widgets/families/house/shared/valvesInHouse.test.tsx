/**
 * The valves of the garden in the widgets that say whether all is well (guard rail „water is never glossed over“): no
 * reassuring sentence while a valve does not answer, runs too long or can not be read, and no change of it for any other
 * reason the garden has.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, DEMO_SINCE, mountHouseWidget, type HouseScene, type HouseServer } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import HouseFrontDoorCollectionWidget from '@/widgets/families/house/HouseFrontDoorCollectionWidget/HouseFrontDoorCollectionWidget';
import HouseGoodNightCollectionWidget from '@/widgets/families/house/HouseGoodNightCollectionWidget/HouseGoodNightCollectionWidget';
import HouseOpenItemsCollectionWidget from '@/widgets/families/house/HouseOpenItemsCollectionWidget/HouseOpenItemsCollectionWidget';
import HouseOverviewCollectionWidget from '@/widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewCollectionWidget';
import type { ListedDevice } from './deviceList';
import type { BedDevice } from './gardenDevices';

const MINUTE = 60_000;
/** The valve of the scenes opened at `DEMO_SINCE`. */
const NOW = DEMO_SINCE + 20 * MINUTE;

beforeEach(() => {
    speak('en');
    vi.useFakeTimers({ now: NOW });
});
afterEach(() => vi.useRealTimers());

/** Each widget that says that all is well, and everything it says it with. */
const CALMING = [
    ['house', HouseOverviewCollectionWidget, ['Everything closed, everything off', 'All closed', 'All is off']],
    ['front door', HouseFrontDoorCollectionWidget, ['You can go', 'Everything closed, everything off']],
    ['good night', HouseGoodNightCollectionWidget, ['Sleep well', 'Everything closed, everything off']],
    ['still open', HouseOpenItemsCollectionWidget, ['All quiet', 'Nothing to do', 'Everything closed']],
] as const;
/** The same in their tiles. */
const IN_TILES = {
    house: 'All quiet',
    'front door': 'You can go',
    'good night': 'Sleep well',
    'still open': 'All quiet',
};
const TILE = { width: 168, height: 168 };
const VOLL = { width: 872, height: 572 };

const HERBS: BedDevice = {
    id: 'herbs',
    room: 'nowhere',
    name: 'Herbs',
    kind: 'bed',
    moisture: { oid: 'demo.0.soil' },
    valve: { oid: 'demo.0.valve', mapping: { open: [true], closed: [false] } },
    stop: { oid: 'demo.0.halt', value: true },
    minutes: 15,
    tooLongAfter: 30,
};
const REST: readonly ListedDevice[] = [
    { id: 'mower', room: 'nowhere', name: 'Mo', kind: 'mower', state: { oid: 'demo.0.mower' } },
    { id: 'barrel', room: 'nowhere', name: 'Barrel', kind: 'barrel', level: { oid: 'demo.0.level' } },
];

const list = { ...DEMO_HOUSE, devices: [...DEMO_HOUSE.devices, HERBS, ...REST] };
const GOOD = { 'demo.0.soil': 42, 'demo.0.valve': false, 'demo.0.mower': 'PARKED', 'demo.0.level': 80 };
const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

async function show(
    type: (typeof CALMING)[number][1],
    scene: HouseScene,
): Promise<{ container: HTMLElement; server: HouseServer }> {
    const mounted = await mountHouseWidget(type, { list, box: VOLL, ...scene, values: { ...GOOD, ...scene.values } });
    await pass(200);
    return mounted;
}

describe.each(CALMING)('the widget %s', (name, type, said) => {
    const calmTextsIn = (container: HTMLElement): string[] =>
        [...said, IN_TILES[name]].filter(text => container.textContent?.includes(text));

    it.each<[string, HouseScene]>([
        ['the water is off', {}],
        ['the water runs as it should', { values: { 'demo.0.valve': true } }],
        [
            'the beds are dry, the barrel is empty and the mower is stuck',
            { values: { 'demo.0.soil': 2, 'demo.0.level': 0, 'demo.0.mower': 'STUCK' } },
        ],
        [
            'the soil, the barrel and the mower say nothing',
            { before: server => ['demo.0.soil', 'demo.0.level', 'demo.0.mower'].forEach(id => server.silence(id)) },
        ],
    ])('says that all is well while %s', async (_what, scene) => {
        const full = await show(type, scene);
        expect(calmTextsIn(full.container)).toContain(said[0]);
        const tile = await show(type, { ...scene, box: TILE });
        expect(calmTextsIn(tile.container)).toContain(IN_TILES[name]);
    });

    it('waits after a lost connection for the valve, not for what else the garden has', async () => {
        const { container, server } = await show(type, {});
        ['demo.0.soil', 'demo.0.level', 'demo.0.mower'].forEach(id => server.silence(id));
        await server.disconnect();
        expect(calmTextsIn(container)).toEqual([]);
        await server.reconnect();
        await pass(200);
        expect(calmTextsIn(container)).toContain(said[0]);

        server.silence('demo.0.valve');
        await server.disconnect();
        await server.reconnect();
        await pass(200);
        expect(calmTextsIn(container)).toEqual([]);
    });

    it.each<[string, HouseScene, string]>([
        ['reports nothing readable', { values: { 'demo.0.valve': 'x' } }, '1 not readable'],
        ['reports nothing', { values: { 'demo.0.valve': undefined } }, '1 not readable'],
        ['runs too long', { values: { 'demo.0.valve': true } }, 'Water running too long: Herbs'],
        [
            'was told to close and does not answer',
            {
                values: { 'demo.0.valve': true },
                before: server => server.hold('demo.0.halt', true, { ack: false, ts: NOW - MINUTE, lc: NOW - MINUTE }),
            },
            'Valve unclear: Herbs',
        ],
    ])('does not say so while a valve %s', async (what, scene, why) => {
        for (const box of [VOLL, TILE]) {
            vi.setSystemTime(NOW);
            const { container } = await show(type, { ...scene, box });
            await pass(what === 'runs too long' ? 10 * MINUTE : 2 * MINUTE);
            expect(calmTextsIn(container)).toEqual([]);
            if (box === TILE) {
                expect(container.textContent).toContain(why);
            }
        }
    });
});

describe.each(CALMING)('the widget %s, where nobody ever confirms a stop', (_name, type) => {
    it('hears that the valve was told to close once more', async () => {
        const { container, server } = await show(type, {
            box: TILE,
            values: { 'demo.0.valve': true },
            before: before => before.hold('demo.0.halt', true, { ack: false, ts: 1, lc: 1 }),
        });
        expect(container.textContent).not.toContain('Valve unclear');

        // Another tablet stops it: the value is the one of the last time, so `lc` stays.
        await server.report('demo.0.halt', true, { ack: false, lc: 1 });
        await pass(3 * MINUTE);
        expect(container.textContent).toContain('Valve unclear: Herbs');
    });
});

describe('what stands in place of „Alles aus“', () => {
    const withoutLock = { ...list, devices: list.devices.filter(({ kind }) => kind !== 'lock') };

    it.each([
        ['house', HouseOverviewCollectionWidget, list],
        ['front door', HouseFrontDoorCollectionWidget, withoutLock],
    ])('is not that all is off while a valve has not answered yet: %s', async (_name, type, of) => {
        const { container } = await show(type, { list: of, before: server => server.silence('demo.0.valve') });
        expect(container.textContent).not.toContain('All is off');
        const answered = await show(type, { list: of });
        expect(answered.container.textContent).toContain('All is off');
    });
});

describe('„Gute Nacht“ in Einfach', () => {
    const BURNING = { 'demo.0.lantern': true, 'demo.0.porthole': 1, 'demo.0.valve': true };
    const lineOf = (container: HTMLElement): string =>
        container.querySelector('[data-house-word-line]')?.textContent ?? '';

    it.each<[string, HouseScene, number, string]>([
        ['runs too long', { values: BURNING }, 10 * MINUTE, 'Water running too long: Herbs · Tap the moon'],
        [
            'does not answer',
            {
                values: BURNING,
                before: server => server.hold('demo.0.halt', true, { ack: false, ts: NOW - MINUTE, lc: NOW - MINUTE }),
            },
            2 * MINUTE,
            'Valve unclear: Herbs · Tap the moon',
        ],
        [
            'does not answer, and a lamp neither',
            {
                values: { ...BURNING, 'demo.0.skylight': undefined },
                before: server => server.hold('demo.0.halt', true, { ack: false, ts: NOW - MINUTE, lc: NOW - MINUTE }),
            },
            2 * MINUTE,
            'Valve unclear: Herbs · 1 not readable · Tap the moon',
        ],
    ])('names the bed whose valve %s, first and instead of how many are left', async (_what, scene, ms, line) => {
        for (const box of [
            { width: 336, height: 176 },
            { width: 396, height: 336 },
        ]) {
            vi.setSystemTime(NOW);
            const { container } = await show(HouseGoodNightCollectionWidget, { ...scene, box });
            await pass(ms);
            expect(lineOf(container)).toBe(line);
        }
    });
});

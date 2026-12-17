/**
 * The garden devices of the list beside the widgets that speak of the house: what a Beet, a mower or a Regentonne says,
 * or does not say, changes none of their sentences (guard rail „the calm of the house“).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, settled, type HouseScene } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import HouseFrontDoorCollectionWidget from '@/widgets/families/house/HouseFrontDoorCollectionWidget/HouseFrontDoorCollectionWidget';
import HouseGoodNightCollectionWidget from '@/widgets/families/house/HouseGoodNightCollectionWidget/HouseGoodNightCollectionWidget';
import HouseLightTraceCollectionWidget from '@/widgets/families/house/HouseLightTraceCollectionWidget/HouseLightTraceCollectionWidget';
import HouseOpenItemsCollectionWidget from '@/widgets/families/house/HouseOpenItemsCollectionWidget/HouseOpenItemsCollectionWidget';
import HouseOverviewCollectionWidget from '@/widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewCollectionWidget';
import HouseRoomCollectionWidget from '@/widgets/families/house/HouseRoomCollectionWidget/HouseRoomCollectionWidget';
import type { DeviceList, ListedDevice } from './deviceList';

beforeEach(() => {
    speak('en');
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-09-04T13:10:00Z') });
});
afterEach(() => void vi.useRealTimers());

const WIDGETS = [
    ['house', HouseOverviewCollectionWidget, {}],
    ['room', HouseRoomCollectionWidget, { raum: 'galley' }],
    ['front door', HouseFrontDoorCollectionWidget, {}],
    ['good night', HouseGoodNightCollectionWidget, {}],
    ['light trace', HouseLightTraceCollectionWidget, {}],
    ['still open', HouseOpenItemsCollectionWidget, {}],
] as const;
const TILE = { width: 168, height: 168 };

const base = { room: 'galley', minutes: 15, tooLongAfter: 60 } as const;
const GARDEN: readonly ListedDevice[] = [
    { ...base, id: 'dry', name: 'Dry bed', kind: 'bed', moisture: { oid: 'demo.0.dry' } },
    { ...base, id: 'gone', name: 'Gone bed', kind: 'bed', moisture: { oid: 'demo.0.gone' } },
    { ...base, id: 'silent', name: 'Silent bed', kind: 'bed', moisture: { oid: 'demo.0.silent' } },
    { ...base, id: 'new', name: 'New bed', kind: 'bed' },
    { id: 'mower', room: 'nowhere', name: 'Mower', kind: 'mower', state: { oid: 'demo.0.mower' } },
    { id: 'barrel', room: 'galley', name: 'Barrel', kind: 'barrel', level: { oid: 'demo.0.level' } },
];
const values = { 'demo.0.dry': 3, 'demo.0.mower': 'ERROR', 'demo.0.level': 0 };
const before: HouseScene['before'] = server => {
    server.holdObject('demo.0.dry', { name: 'Dry', role: 'value.humidity', type: 'number', unit: '%' });
    server.silence('demo.0.silent');
};
const withGarden = (list: DeviceList): DeviceList => ({ ...list, devices: [...list.devices, ...GARDEN] });

/** A bed whose water runs, with everything that could start and stop it. */
const WATERED: ListedDevice = {
    ...base,
    id: 'watered',
    name: 'Watered bed',
    kind: 'bed',
    valve: { oid: 'demo.0.valve', mapping: { open: [true], closed: [false] } },
    start: { form: 'open', oid: 'demo.0.valve', value: true, ends: 'confirmed' },
    stop: { oid: 'demo.0.valve', value: false },
};

/** A mower that mows, with everything that could send it somewhere. */
const MOWING: ListedDevice = {
    id: 'mowing',
    room: 'galley',
    name: 'Mowing mower',
    kind: 'mower',
    state: { oid: 'demo.0.mowing', mapping: { mowing: [7], docked: [1] } },
    go: {
        oid: 'demo.0.action',
        value: 1,
        duration: { oid: 'demo.0.minutes', unit: 'min', written: 'number', minutes: 60 },
    },
    dock: { oid: 'demo.0.action', value: 3 },
};

/** What a widget says once the answers that are there were gathered: one data point never answers. */
async function textOf(type: (typeof WIDGETS)[number][1], scene: HouseScene): Promise<string | null> {
    const { container } = await mountHouseWidget(type, scene);
    await act(() => new Promise(resolve => void setTimeout(resolve, 150)));
    return container.textContent;
}

describe.each(WIDGETS)('the widget %s', (_name, type, data) => {
    it.each<[string, DeviceList]>([
        ['a house that is set up', DEMO_HOUSE],
        ['a house without a device', { ...DEMO_HOUSE, devices: [] }],
    ])('says the same of %s with and without garden devices', async (_what, list) => {
        for (const box of [undefined, TILE]) {
            const scene = { data, values, before, ...(box ? { box } : {}) };
            const alone = await textOf(type, { ...scene, list });
            expect(alone).not.toBe('');
            expect(await textOf(type, { ...scene, list: withGarden(list) })).toBe(alone);
        }
    });
});

it.each([
    ['good night', HouseGoodNightCollectionWidget],
    ['house', HouseOverviewCollectionWidget],
] as const)('the button of the widget %s touches no valve and no mower', async (_name, type) => {
    const { container, server } = await mountHouseWidget(type, {
        list: { ...DEMO_HOUSE, devices: [...DEMO_HOUSE.devices, WATERED, MOWING] },
        values: { 'demo.0.lantern': true, 'demo.0.valve': true, 'demo.0.mowing': 7 },
        before: one => {
            one.holdObject('demo.0.valve', { type: 'boolean' });
            one.holdObject('demo.0.action', { type: 'number' });
            one.holdObject('demo.0.minutes', { type: 'number' });
        },
    });
    await act(() => new Promise(resolve => void setTimeout(resolve, 150)));
    const button = container.querySelector('[data-house-action]');
    act(() => void button?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await settled();
    const written = server.writes.map(({ id }) => id);
    expect(written).toContain('demo.0.lantern');
    expect(written).not.toContain('demo.0.valve');
    expect(written).not.toContain('demo.0.action');
    expect(written).not.toContain('demo.0.minutes');
});

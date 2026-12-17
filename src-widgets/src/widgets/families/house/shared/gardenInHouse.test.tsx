/**
 * The garden devices of the list beside the widgets that speak of the house: what a Beet, a mower or a Regentonne says,
 * or does not say, changes none of their sentences (guard rail „the calm of the house“).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, type HouseScene } from '@/testing/houseScene';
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

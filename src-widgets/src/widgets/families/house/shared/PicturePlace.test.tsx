/**
 * The place of the picture in the widgets that have one: a message and the notes can be read to their end, in every
 * size the widget is drawn in.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ruleValue } from '@/testing/cssRules';
import { DEMO_HOUSE, mountHouseWidget, type HouseScene } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import HouseGardenCollectionWidget from '@/widgets/families/house/HouseGardenCollectionWidget/HouseGardenCollectionWidget';
import HouseGoodNightCollectionWidget from '@/widgets/families/house/HouseGoodNightCollectionWidget/HouseGoodNightCollectionWidget';
import HouseOverviewCollectionWidget from '@/widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewCollectionWidget';
import HouseRoomCollectionWidget from '@/widgets/families/house/HouseRoomCollectionWidget/HouseRoomCollectionWidget';

beforeEach(() => speak('en'));
afterEach(() => void vi.useRealTimers());

const WIDGETS = [
    ['house', HouseOverviewCollectionWidget, {}],
    ['garden', HouseGardenCollectionWidget, {}],
    ['room', HouseRoomCollectionWidget, { raum: 'galley' }],
    ['good night', HouseGoodNightCollectionWidget, {}],
] as const;
const SIZES = ['voll', 'einfach'] as const;
const SCENE: HouseScene = {
    box: { width: 520, height: 620 },
    list: {
        ...DEMO_HOUSE,
        rooms: [...DEMO_HOUSE.rooms, { id: 'yard', name: 'Yard', places: { house: 'garden' } }],
        devices: [
            ...DEMO_HOUSE.devices,
            { id: 'herbs', room: 'yard', name: 'Herbs', kind: 'bed', minutes: 15, tooLongAfter: 60 },
        ],
    },
};

describe.each(WIDGETS)('the place of the picture in „%s“', (_name, type, data) => {
    describe.each(SIZES)('in %s', ansicht => {
        const place = async (scene: HouseScene = {}): Promise<Element> => {
            const { container } = await mountHouseWidget(type, { ...SCENE, ...scene, data: { ...data, ansicht } });
            return container.querySelector('[data-house-picture]')!;
        };

        it('lets a message of many rooms be read to its end', async () => {
            const shown = await place({ values: { 'demo.0.detector': true } });

            expect(shown.querySelector('[role="alert"]')?.textContent).toContain('Smoke: Galley');
            expect(ruleValue(shown, 'overflow')).toBe('auto');
        });
    });
});

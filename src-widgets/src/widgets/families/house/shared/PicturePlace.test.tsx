/**
 * The place of the picture in the widgets that have one: a message can be read to its end in every size the
 * widget is drawn in.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ruleValue } from '@/testing/cssRules';
import { DEMO_HOUSE, mountHouseWidget } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import HouseGardenCollectionWidget from '@/widgets/families/house/HouseGardenCollectionWidget/HouseGardenCollectionWidget';
import HouseGoodNightCollectionWidget from '@/widgets/families/house/HouseGoodNightCollectionWidget/HouseGoodNightCollectionWidget';
import HouseOverviewCollectionWidget from '@/widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewCollectionWidget';
import HouseRoomCollectionWidget from '@/widgets/families/house/HouseRoomCollectionWidget/HouseRoomCollectionWidget';
import type { DeviceList } from './deviceList';

beforeEach(() => speak('en'));
afterEach(() => void vi.useRealTimers());

const WIDGETS = [
    ['house', HouseOverviewCollectionWidget, {}],
    ['garden', HouseGardenCollectionWidget, {}],
    ['room', HouseRoomCollectionWidget, { raum: 'galley' }],
    ['good night', HouseGoodNightCollectionWidget, {}],
] as const;
const SIZES = ['voll', 'einfach'] as const;

const ROOMS = [...DEMO_HOUSE.rooms, { id: 'yard', name: 'Yard', places: { house: 'garden' } }];

/** A house with a garden and a smoke detector in each room. */
const LIST: DeviceList = {
    ...DEMO_HOUSE,
    rooms: ROOMS,
    devices: [
        { id: 'herbs', room: 'yard', name: 'Herbs', kind: 'bed', minutes: 15, tooLongAfter: 60 },
        ...ROOMS.map(({ id }) => ({
            id: `smoke-${id}`,
            room: id,
            name: 'Smoke detector',
            kind: 'smoke' as const,
            oid: `demo.0.${id}`,
            mapping: { smoke: [true], clear: [false] },
        })),
    ],
};

describe.each(WIDGETS)('the place of the picture in „%s“', (_name, type, data) => {
    it.each(SIZES)('lets a message of many rooms be read to its end in %s, what to do in sight', async ansicht => {
        const { container } = await mountHouseWidget(type, {
            box: { width: 520, height: 620 },
            list: LIST,
            values: Object.fromEntries(ROOMS.map(({ id }) => [`demo.0.${id}`, true])),
            data: { ...data, ansicht },
        });
        const place = container.querySelector('[data-house-picture]')!;
        const [title, text] = place.querySelector('[role="alert"]')!.children;

        expect(title.textContent).toBe(`Smoke: ${ROOMS.map(({ name }) => name).join(', ')}`);
        expect(ruleValue(title, 'white-space')).not.toBe('nowrap');
        expect(ruleValue(place, 'overflow')).toBe('auto');
        expect(text.textContent).toContain('112');
        expect(ruleValue(text, 'position')).toBe('sticky');
    });
});

describe('a message that is no alarm', () => {
    it('lies on the surface of the place, which is translucent and would show twice', async () => {
        const { container } = await mountHouseWidget(HouseRoomCollectionWidget, {
            box: { width: 520, height: 620 },
            data: { raum: 'gone' },
        });
        const place = container.querySelector('[data-house-picture]')!;

        expect(ruleValue(place, 'background-color')).toBeDefined();
        expect(place.firstElementChild!.textContent).toContain('Room no longer');
        expect(ruleValue(place.firstElementChild!, 'background-color')).toBeUndefined();
    });
});

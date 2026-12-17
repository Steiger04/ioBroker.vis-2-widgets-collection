import { describe, expect, it } from 'vitest';

import { BUILDINGS } from '../deviceList';
import {
    BUILDING_PLANS,
    doorAreaOf,
    drawnPlan,
    LEAST_UNIT_WITH_NAMES,
    tapAreaOf,
    type LabelSlot,
    type Rect,
} from './places';

describe('the places of the Bauformen', () => {
    it('are named by where they lie; the names are stored in the device list', () => {
        const idsOf = (building: (typeof BUILDINGS)[number]): string[] =>
            BUILDING_PLANS[building].places.map(({ id }) => id);

        expect(idsOf('house')).toEqual([
            'attic',
            'upperLeft',
            'upperMiddle',
            'upperRight',
            'lowerLeft',
            'besideDoor',
            'lowerRight',
            'cellar',
            'garage',
            'terrace',
            'garden',
        ]);
        expect(idsOf('bungalow')).toEqual([
            'farLeft',
            'left',
            'middle',
            'besideDoor',
            'right',
            'garage',
            'terrace',
            'garden',
        ]);
        expect(idsOf('flat')).toEqual(['farLeft', 'left', 'middle', 'right', 'farRight', 'balcony']);
    });

    it.each(BUILDINGS)('no two names of the %s meet, however long they are', building => {
        // A line of 11 px, the least size of a name, at the least unit that shows the names of all rooms.
        const { places, doorLabel } = BUILDING_PLANS[building];
        const height = (11 * 1.5) / LEAST_UNIT_WITH_NAMES;
        const meet = (a: LabelSlot, b: LabelSlot): boolean =>
            Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.y - b.y) < height;
        const slots = [...places.map(({ id, label }) => ({ id, label })), { id: 'door', label: doorLabel }];

        const meeting = slots.flatMap((one, index) =>
            slots.slice(index + 1).flatMap(other => (meet(one.label, other.label) ? [`${one.id} ${other.id}`] : [])),
        );

        expect(meeting).toEqual([]);
    });

    it.each(BUILDINGS)('a tap in the %s belongs to one room, or to the door', building => {
        const plan = BUILDING_PLANS[building];
        const meet = (a: Rect, b: Rect): boolean =>
            a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
        const areas = [
            ...plan.places.map(place => ({ id: place.id, area: tapAreaOf(plan, place) as Rect })),
            { id: 'door', area: doorAreaOf(plan) },
        ];

        const meeting = areas.flatMap((one, index) =>
            areas.slice(index + 1).flatMap(other => (meet(one.area, other.area) ? [`${one.id} ${other.id}`] : [])),
        );

        expect(meeting).toEqual([]);
    });

    it.each(BUILDINGS)('a finger hits every room of the %s in the smallest picture', building => {
        // The house alone: what lies beside it is not in so small a picture.
        const { house, ...plan } = drawnPlan(building, id => id === 'balcony');
        expect(house).toBeUndefined();
        // The least picture of a widget: 240 × 200 px.
        const unit = Math.min(240 / plan.view.width, 200 / plan.view.height);
        const narrow = plan.places
            .map(place => ({ id: place.id, area: tapAreaOf(plan, place) as Rect }))
            .filter(({ area }) => Math.min(area.width, area.height) * unit < 24)
            .map(({ id }) => id);

        // The window beside the door is a slit between two others: it takes no tap there, see `needsItsName`.
        expect(narrow).toEqual(building === 'flat' ? [] : ['besideDoor']);
    });
});

describe('a place outside the walls', () => {
    const idsIn = (building: (typeof BUILDINGS)[number], taken: readonly string[]): string[] =>
        drawnPlan(building, id => taken.includes(id)).places.map(({ id }) => id);
    const OUTSIDE = ['terrace', 'balcony', 'garden'];

    it.each(BUILDINGS)('of the %s is drawn only where it is asked for, the places in the house always', building => {
        const all = BUILDING_PLANS[building].places.map(({ id }) => id);
        const inside = all.filter(id => !OUTSIDE.includes(id));

        expect(idsIn(building, [])).toEqual(inside);
        expect(idsIn(building, inside)).toEqual(inside);
        expect(idsIn(building, OUTSIDE)).toEqual(all);
    });

    it.each<[(typeof BUILDINGS)[number], string[], Rect]>([
        ['house', ['terrace'], { x: -420, y: -496, width: 782, height: 556 }],
        ['house', ['garden'], { x: -306, y: -496, width: 872, height: 556 }],
        ['house', ['terrace', 'garden'], { x: -420, y: -496, width: 986, height: 556 }],
        ['bungalow', ['terrace'], { x: -480, y: -440, width: 834, height: 500 }],
        ['bungalow', ['garden'], { x: -354, y: -440, width: 940, height: 500 }],
        ['bungalow', ['terrace', 'garden'], { x: -480, y: -440, width: 1066, height: 500 }],
        // The balcony lies before the wall.
        ['flat', ['balcony'], { x: -314, y: -484, width: 628, height: 544 }],
    ])('the picture of the %s reaches as far as %j, and no further', (building, places, view) => {
        expect(drawnPlan(building, () => false).view).toEqual(BUILDING_PLANS[building].view);
        expect(drawnPlan(building, id => places.includes(id)).view).toEqual(view);
    });

    it.each(BUILDINGS)('of the %s has a name of its own above the house, where the house stands alone', building => {
        const { view, places } = BUILDING_PLANS[building];
        const slots = places.flatMap(({ beside }) => (beside ? [beside.label] : []));
        for (const { x, width } of slots) {
            expect(x - width / 2).toBeGreaterThanOrEqual(view.x);
            expect(x + width / 2).toBeLessThanOrEqual(view.x + view.width);
        }
        const [left, right] = slots;
        if (right) {
            expect(left.x + left.width / 2).toBeLessThan(right.x - right.width / 2);
        }
    });

    it.each(BUILDINGS)('of the %s leaves the picture of the house alone where the names would go', building => {
        const { view } = BUILDING_PLANS[building];
        expect(drawnPlan(building, () => false).house).toBeUndefined();
        expect(drawnPlan(building, () => true).house).toEqual(building === 'flat' ? undefined : view);
    });
});

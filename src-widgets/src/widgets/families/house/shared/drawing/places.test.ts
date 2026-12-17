import { describe, expect, it } from 'vitest';

import { BUILDINGS } from '../deviceList';
import { BUILDING_PLANS, doorAreaOf, LEAST_UNIT_WITH_NAMES, tapAreaOf, type LabelSlot, type Rect } from './places';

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
        ]);
        expect(idsOf('bungalow')).toEqual(['farLeft', 'left', 'middle', 'besideDoor', 'right', 'garage']);
        expect(idsOf('flat')).toEqual(['farLeft', 'left', 'middle', 'right', 'farRight']);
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
        const plan = BUILDING_PLANS[building];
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

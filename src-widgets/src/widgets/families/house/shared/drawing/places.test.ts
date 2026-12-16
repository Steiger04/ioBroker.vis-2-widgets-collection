import { describe, expect, it } from 'vitest';

import { BUILDINGS } from '../deviceList';
import { BUILDING_PLANS, type LabelSlot } from './places';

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
        // A line of 11 px, the least size of a name, at the least height of the picture (300 px).
        const { view, places, doorLabel } = BUILDING_PLANS[building];
        const height = (11 * 1.5 * view.height) / 300;
        const meet = (a: LabelSlot, b: LabelSlot): boolean =>
            Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.y - b.y) < height;
        const slots = [...places.map(({ id, label }) => ({ id, label })), { id: 'door', label: doorLabel }];

        const meeting = slots.flatMap((one, index) =>
            slots.slice(index + 1).flatMap(other => (meet(one.label, other.label) ? [`${one.id} ${other.id}`] : [])),
        );

        expect(meeting).toEqual([]);
    });
});

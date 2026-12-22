import { describe, expect, it } from 'vitest';

import type { OutsideDescription, PlaceDescription } from '../../../drawing/pictureDescription';
import { groundAt, snowAt } from '../parts/land';
import { houseScene } from './house';

const PLACES = [
    'attic',
    'upperLeft',
    'upperMiddle',
    'upperRight',
    'lowerLeft',
    'besideDoor',
    'lowerRight',
    'cellar',
] as const;

/** The house at night, in the winter. */
const houseWith = (
    places: readonly PlaceDescription[],
    outside: Partial<OutsideDescription> = {},
): ReturnType<typeof houseScene> =>
    houseScene({
        kind: 'house',
        building: 'house',
        outside: { phase: 'night', season: 'winter', christmas: true, clouds: 'none', snow: false, ...outside },
        places,
    });

/** What a scene is put together from. */
const kindsIn = (scene: ReturnType<typeof houseScene>): string[] => scene.parts.map(({ key }) => key.split(' ')[0]);

describe('the light of the lamps outside', () => {
    it('falls out of a room whose lamp is reported on, and out of no other', () => {
        expect(houseWith([]).lamps).toEqual([]);
        expect(houseWith(PLACES.map(id => ({ id, light: 'off' }))).lamps).toEqual([]);
        expect(houseWith(PLACES.map(id => ({ id, window: 'open' }))).lamps).toEqual([]);
        expect(houseWith([{ id: 'attic', light: 'on' }, { id: 'cellar' }]).lamps).toHaveLength(1);
        expect(houseWith([...PLACES, 'garage'].map(id => ({ id: id, light: 'on' }))).lamps).toHaveLength(9);
    });

    it('falls out under the gate as far as that is pushed up', () => {
        const highOf = (window?: PlaceDescription['window']): number => {
            const [{ opening }] = houseWith([{ id: 'garage', light: 'on', window }]).lamps;
            return opening.top - opening.bottom;
        };
        expect(highOf('open')).toBeGreaterThan(highOf('tilted'));
        expect(highOf('tilted')).toBeGreaterThan(0);
        expect(highOf('closed')).toBeGreaterThan(0);
    });
});

describe('snow', () => {
    it('lies over the lawn, the path and what grows there', () => {
        const under = ['lawn', 'path'];
        expect(kindsIn(houseWith([]))).toEqual(expect.arrayContaining(under));
        const snowy = kindsIn(houseWith([], { snow: true }));
        expect(snowy.filter(kind => under.includes(kind))).toEqual([]);
    });

    it('covers the ground wherever it is seen', () => {
        for (let x = -1200; x <= 1200; x += 7) {
            for (let z = -1000; z <= 600; z += 11) {
                expect(snowAt(x, z)).toBeGreaterThan(groundAt(x, z));
            }
        }
    });
});

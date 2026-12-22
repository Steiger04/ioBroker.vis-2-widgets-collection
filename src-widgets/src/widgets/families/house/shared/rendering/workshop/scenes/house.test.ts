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
            const [lamp] = houseWith([{ id: 'garage', light: 'on', window }]).lamps;
            return 'opening' in lamp ? lamp.opening.top - lamp.opening.bottom : 0;
        };
        expect(highOf('open')).toBeGreaterThan(highOf('tilted'));
        expect(highOf('tilted')).toBeGreaterThan(0);
        expect(highOf('closed')).toBeGreaterThan(0);
    });
});

/** The place beside the house on a night of a season. */
const beside = (place: PlaceDescription, outside?: Partial<OutsideDescription>): ReturnType<typeof houseScene> =>
    houseWith([place], outside);

describe('what lies beside the house', () => {
    it.each(['terrace', 'garden'])('is there only with a room: the %s', id => {
        expect(kindsIn(houseWith([])).filter(kind => kind.startsWith(id))).toEqual([]);
        expect(kindsIn(beside({ id })).filter(kind => kind.startsWith(id))).not.toEqual([]);
    });

    it.each(['terrace', 'garden'])(
        'has lamps only where the room has one, and they shine only while it is on: %s',
        id => {
            const [none, off, on] = [beside({ id }), beside({ id, light: 'off' }), beside({ id, light: 'on' })];
            expect(none.lamps).toEqual([]);
            expect(off.lamps).toEqual([]);
            expect(on.lamps.length).toBeGreaterThan(0);
            expect(off.parts.length).toBe(none.parts.length + 1);
            expect(on.parts.length).toBe(off.parts.length);
        },
    );

    it('has garden devices only where the room has them', () => {
        const count = (place: Omit<PlaceDescription, 'id'> = {}): number =>
            beside({ id: 'garden', ...place }).parts.length;
        for (const device of [{ water: 'running' }, { mower: 'docked' }, { window: 'closed' }] as const) {
            expect(count(device)).toBeGreaterThan(count());
        }
    });

    it('takes the place of what the season puts there', () => {
        const summer = { season: 'summer', christmas: false } as const;
        const withParasol = JSON.stringify(kindsIn(houseWith([], summer)));
        expect(withParasol).toContain('parasol');
        expect(kindsIn(beside({ id: 'terrace' }, summer))).not.toContain('parasol');
        expect(kindsIn(beside({ id: 'garden' }, summer))).not.toContain('parasol');
    });
});

describe('a mower', () => {
    const lawnOf = (mower: PlaceDescription['mower']): ReturnType<typeof houseScene> => beside({ id: 'garden', mower });

    it('that mows is a picture for itself, so it can drive over the other', () => {
        expect(lawnOf('mowing').apart?.parts.length).toBeGreaterThan(0);
    });

    it.each(['docked', 'returning', 'ready', 'paused', 'stuck', 'off', 'unknown'] as const)(
        'that is %s stands in the picture',
        mower => {
            expect(lawnOf(mower).apart).toBeUndefined();
        },
    );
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

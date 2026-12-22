import { describe, expect, it } from 'vitest';

import type { HouseDescription, OutsideDescription, PlaceDescription } from '../drawing/pictureDescription';
import { houseSceneOf } from './renderable';

/** A house on a clear summer day, everything closed and dark, but for what is said. */
const houseWith = (
    change: Omit<Partial<HouseDescription>, 'outside' | 'places'> & {
        outside?: Partial<OutsideDescription>;
        place?: PlaceDescription;
    } = {},
): HouseDescription => {
    const { outside, place, ...house } = change;
    return {
        building: 'house',
        small: false,
        doorUnlocked: false,
        ...house,
        outside: { phase: 'day', sun: 30, season: 'summer', christmas: false, clouds: 'none', snow: false, ...outside },
        places: [{ id: 'attic' }, place ?? { id: 'lowerLeft' }],
    };
};

describe('what can be rendered', () => {
    it('is the house by day, its lamps on or off', () => {
        expect(houseSceneOf(houseWith())).toBeDefined();
        expect(houseSceneOf(houseWith({ outside: { season: undefined, sun: undefined } }))).toBeDefined();
        const lit = houseSceneOf(houseWith({ place: { id: 'lowerLeft', light: 'on' } }));
        expect(lit?.places).toContainEqual({ id: 'lowerLeft', light: 'on' });
    });

    it.each<PlaceDescription>([
        { id: 'lowerLeft', window: 'open' },
        { id: 'lowerLeft', window: 'tilted' },
        { id: 'lowerLeft', light: 'on', window: 'open' },
        { id: 'garage', light: 'on', window: 'tilted' },
        { id: 'besideDoor', window: 'open' },
        { id: 'cellar', window: 'tilted' },
    ])('is a window and the gate, however open they are: %o', place => {
        expect(houseSceneOf(houseWith({ place }))?.places).toContainEqual(place);
    });

    it.each<PlaceDescription>([
        { id: 'terrace' },
        { id: 'terrace', light: 'on', window: 'open' },
        { id: 'garden', light: 'off', window: 'closed' },
        { id: 'garden', water: 'running', mower: 'mowing' },
        { id: 'garden', water: 'unclear', mower: 'unknown' },
    ])('is what lies beside the house, whatever it reports: %o', place => {
        expect(houseSceneOf(houseWith({ place }))?.places).toContainEqual(place);
    });

    it('is the lock of the front door', () => {
        expect(houseSceneOf(houseWith({ doorUnlocked: true }))?.doorUnlocked).toBe(true);
        expect(houseSceneOf(houseWith())).not.toHaveProperty('doorUnlocked');
    });

    it.each<Partial<OutsideDescription>>([
        { phase: 'evening', sun: 0 },
        { phase: 'night', sun: undefined },
        { season: 'autumn' },
        { season: 'winter', christmas: true, snow: true },
        { season: undefined, sun: undefined, phase: 'night' },
        { clouds: 'some' },
        { clouds: 'closed', sun: undefined },
    ])('is it at any time of the day and the year and in any weather: %o', outside => {
        const house = houseWith({ outside });
        expect(houseSceneOf(house)?.outside).toEqual(house.outside);
    });

    it('is the small house at night, which leaves the place of the moon free', () => {
        expect(houseSceneOf(houseWith({ small: true }))?.small).toBe(true);
        expect(houseSceneOf(houseWith())).not.toHaveProperty('small');
    });

    // Whatever a scene can not say would be missing from the picture, so the drawn one stays.
    it.each<[string, Parameters<typeof houseWith>[0]]>([
        ['another Bauform', { building: 'bungalow' }],
        ['another Bauform, small at night', { building: 'bungalow', small: true }],
    ])('is not yet %s', (_, change) => {
        expect(houseSceneOf(houseWith(change))).toBeUndefined();
    });

    it('is a new picture every ten minutes at the most as the sun moves', () => {
        // The sun climbs 15° in an hour where it climbs fastest; the description follows it by half a degree.
        const scenes = Array.from({ length: 31 }, (_, half) =>
            JSON.stringify(houseSceneOf(houseWith({ outside: { sun: 20 + half / 2 } }))),
        );
        expect(new Set(scenes).size).toBeLessThanOrEqual(7);
    });
});

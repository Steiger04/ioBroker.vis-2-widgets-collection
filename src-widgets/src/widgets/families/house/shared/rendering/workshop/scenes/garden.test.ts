import { describe, expect, it } from 'vitest';

import { gardenSceneOf, type BedsScene } from '../../gardenScene';
import { gardenScene } from './garden';
import type { Scene } from './scene';

const gardenWith = ({ outside, ...said }: Partial<Omit<BedsScene, 'kind'>> = {}): Scene =>
    gardenScene(
        gardenSceneOf({
            building: 'house',
            places: [],
            beds: [],
            mowers: [],
            barrels: [],
            outside: { phase: 'night', season: 'summer', christmas: false, clouds: 'none', snow: false, ...outside },
            ...said,
        }),
    );

const keysOf = ({ parts }: Scene): string[] => parts.map(({ key }) => key);
const kindsOf = (scene: Scene): string[] => keysOf(scene).map(key => key.split(' ')[0]);
const newKeys = (before: Scene, after: Scene): string[] => keysOf(after).filter(key => !keysOf(before).includes(key));

const STATION = [300, -44] as const;
const mower = (look: BedsScene['mowers'][number]['look'], id = 'one'): BedsScene['mowers'][number] => ({
    id,
    look,
    at: [3, -26],
    station: STATION,
});

describe('the garden behind the house', () => {
    it.each(['terrace', 'garden'])('has lamps only where the room has one, lit only while it is on: %s', id => {
        const [none, off, on] = [{ id }, { id, light: 'off' }, { id, light: 'on' }].map(place =>
            gardenWith({ places: [place as BedsScene['places'][number]] }),
        );
        expect(none.lamps).toEqual([]);
        expect(off.lamps).toEqual([]);
        expect(on.lamps.length).toBeGreaterThan(0);
        expect(off.parts.length).toBe(none.parts.length + 1);
        expect(on.parts.length).toBe(off.parts.length);
    });

    it('has a terrace only with its room', () => {
        expect(kindsOf(gardenWith())).not.toContain('terrace');
        expect(kindsOf(gardenWith({ places: [{ id: 'terrace' }] }))).toContain('terrace');
    });

    it('is not built anew where a bed dries, or a barrel empties: only that is', () => {
        const [a, b] = [
            { id: 'a', x: -102, plant: 0 },
            { id: 'b', x: 86, plant: 1, sprinkler: true },
        ] as const;
        const barrels = [{ at: [233, -62], level: 60 }] as const;
        const before = gardenWith({ beds: [a, b], barrels });
        const dried = newKeys(before, gardenWith({ beds: [a, { ...b, dry: true }], barrels }));
        expect(dried.map(key => key.split(' ')[0])).toEqual(['gardenBed']);
        const emptier = newKeys(before, gardenWith({ beds: [a, b], barrels: [{ at: [233, -62], level: 20 }] }));
        expect(emptier.map(key => key.split(' ')[0])).toEqual(['gardenBarrel']);
    });

    it('has a mower that mows for itself, so the page can drive it; its station stays', () => {
        const [standing, driving] = [
            gardenWith({ mowers: [mower('paused')] }),
            gardenWith({ mowers: [mower('mowing')] }),
        ];
        expect(standing.apart).toBeUndefined();
        expect(kindsOf(standing)).toContain('gardenMower');
        expect(driving.apart?.parts).toHaveLength(1);
        expect(kindsOf(driving)).toContain('gardenStation');
        expect(kindsOf(driving)).not.toContain('gardenMower');
        expect(gardenWith({ mowers: [mower('mowing'), mower('mowing', 'two')] }).apart?.parts).toHaveLength(1);
    });

    it('has neither blades nor stones to be seen under snow', () => {
        const outside = { phase: 'day', season: 'winter', christmas: false, clouds: 'none', snow: true } as const;
        expect(kindsOf(gardenWith({ outside }))).not.toEqual(expect.arrayContaining(['lawn']));
        expect(kindsOf(gardenWith({ outside }))).not.toEqual(expect.arrayContaining(['steppingStones']));
        expect(kindsOf(gardenWith())).toEqual(expect.arrayContaining(['lawn', 'steppingStones']));
    });
});

describe('the balcony', () => {
    it('has a railing before the land, and no garden', () => {
        const kinds = kindsOf(gardenWith({ building: 'flat' }));
        expect(kinds).toContain('balconyRailing');
        expect(kinds).not.toEqual(expect.arrayContaining(['shed']));
        expect(kinds).not.toEqual(expect.arrayContaining(['roofBehind']));
    });

    it('has its string of lights with the lamp of its room, lit while that is on', () => {
        const at = (light?: 'on' | 'off'): Scene =>
            gardenWith({ building: 'flat', places: [{ id: 'balcony', ...(light ? { light } : {}) }] });
        expect(kindsOf(at())).not.toContain('garland');
        expect(kindsOf(at('off'))).toContain('garland');
        expect(at('off').lamps).toEqual([]);
        expect(at('on').lamps.length).toBeGreaterThan(0);
        // No more than the surfaces reckon with.
        expect(at('on').lamps.filter(lamp => 'at' in lamp).length).toBeLessThanOrEqual(40);
    });
});

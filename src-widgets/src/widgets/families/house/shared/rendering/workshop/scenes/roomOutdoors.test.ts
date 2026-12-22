import { describe, expect, it } from 'vitest';

import type { RoomOutdoorsScene } from '../../roomScene';
import { houseScene } from './house';
import { roomOutdoorsScene } from './roomOutdoors';

const OUTSIDE = { phase: 'night', season: 'summer', christmas: false, clouds: 'none', snow: false } as const;

const near = (
    place: RoomOutdoorsScene['place'],
    state: Partial<RoomOutdoorsScene> = {},
): ReturnType<typeof roomOutdoorsScene> =>
    roomOutdoorsScene({ kind: 'roomOutdoors', place, outside: OUTSIDE, ...state });

const kindsIn = (scene: ReturnType<typeof roomOutdoorsScene>): string[] =>
    scene.parts.map(({ key }) => key.split(' ')[0]);

describe('a place outside from near', () => {
    it.each(['pergola', 'bed', 'balcony'] as const)('is lit only while its lamp is reported on: %s', place => {
        expect(near(place).lamps).toEqual([]);
        expect(near(place, { light: 'off' }).lamps).toEqual([]);
        expect(near(place, { light: 'on' }).lamps).not.toEqual([]);
    });

    it('has the lamps of the terrace over its deck, to the right of the wall', () => {
        const { lamps, parts } = near('pergola', { light: 'on' });
        const wall = Number(parts.find(({ key }) => key.startsWith('terraceWall'))?.key.match(/\[(\d+)/)?.[1]);
        expect(wall).toBeGreaterThan(0);
        for (const lamp of lamps) {
            expect('at' in lamp && lamp.at[0]).toBeGreaterThan(wall);
        }
    });

    it('names every part of the terrace by its kind first: what is scattered on it lies as it does at the house', () => {
        const state = { light: 'on', window: 'open' } as const;
        const atHouse = houseScene({
            kind: 'house',
            building: 'house',
            outside: OUTSIDE,
            places: [{ id: 'terrace', ...state }],
        });
        const ofTerrace = ['terrace', 'garland', 'terraceDoor'];
        expect(kindsIn(atHouse)).toEqual(expect.arrayContaining(ofTerrace));
        expect(kindsIn(near('pergola', state))).toEqual(expect.arrayContaining(ofTerrace));
    });

    it('shows no window of another room but the dark one behind the balcony', () => {
        expect(kindsIn(near('pergola')).filter(kind => kind === 'window')).toEqual([]);
        expect(kindsIn(near('bed')).filter(kind => kind === 'window')).toEqual([]);
        const [window, ...more] = near('balcony', { light: 'on' }).parts.filter(({ key }) => key.startsWith('window '));
        expect(more).toEqual([]);
        expect(window.key).toContain('"isLit":false,"open":"closed"');
    });

    it('has what moves in the garden apart', () => {
        expect(near('bed', { mower: 'mowing' }).apart).toBeDefined();
        expect(near('bed', { mower: 'docked' }).apart).toBeUndefined();
    });
});

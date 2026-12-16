import { describe, expect, it } from 'vitest';

import { isChristmas, seasonAt } from './season';

const NORTH = { latitude: 51, longitude: 10 };
const SOUTH = { latitude: -34, longitude: 151 };
const on = (month: number, day = 15): number => new Date(2026, month - 1, day, 12).getTime();

describe('the season', () => {
    it.each([
        [on(3, 1), 'spring', 'autumn'],
        [on(5, 31), 'spring', 'autumn'],
        [on(6, 1), 'summer', 'winter'],
        [on(8, 31), 'summer', 'winter'],
        [on(9, 1), 'autumn', 'spring'],
        [on(11, 30), 'autumn', 'spring'],
        [on(12, 1), 'winter', 'summer'],
        [on(1), 'winter', 'summer'],
        [on(2, 28), 'winter', 'summer'],
    ])('%i is %s in the north and %s in the south', (at, north, south) => {
        expect(seasonAt(at, NORTH)).toBe(north);
        expect(seasonAt(at, SOUTH)).toBe(south);
    });

    it('knows none without a location', () => {
        expect(seasonAt(on(1), null)).toBeUndefined();
    });
});

describe('the Christmas tree', () => {
    it.each([
        [on(11, 30), false],
        [on(12, 1), true],
        [on(1, 6), true],
        [on(1, 7), false],
        [on(7), false],
    ])('at %i stands: %s', (at, stands) => {
        expect(isChristmas(at)).toBe(stands);
    });
});

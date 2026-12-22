import { describe, expect, it } from 'vitest';

import { Pace } from './pace';

/** Lets a chip that takes so long for each pass make a picture; says what was handed to it at once. */
function batches(pace: Pace, passes: number, each: number): number[] {
    const all: number[] = [];
    for (let left = passes; left > 0;) {
        const batch = Math.min(left, pace.batch);
        all.push(batch);
        pace.took(batch, batch * each);
        left -= batch;
    }
    return all;
}

describe('the pace of a picture', () => {
    it('hands a fast chip more and more, and a slow one a single pass at a time', () => {
        expect(batches(new Pace(), 48, 0.5)).toEqual([1, 1, 2, 4, 8, 16, 16]);
        expect(batches(new Pace(), 6, 60)).toEqual([1, 1, 1, 1, 1, 1]);
    });

    it('hands over less again where it takes too long', () => {
        const pace = new Pace();
        batches(pace, 8, 1);
        const before = pace.batch;
        pace.took(before, 100);
        expect(pace.batch).toBe(before / 2);
    });

    it('says how long passes take once it knows enough; the first ones do not count', () => {
        const pace = new Pace();
        pace.took(1, 900);
        pace.took(1, 20);
        pace.took(1, 20);
        expect(pace.timeFor(48)).toBeUndefined();
        pace.took(1, 20);
        expect(pace.timeFor(48)).toBe(960);
    });

    it('is not misled by a moment in which the device was busy with something else', () => {
        const pace = new Pace();
        [1, 10, 10, 2000, 10, 1500, 10].forEach(time => pace.took(1, time));
        expect(pace.timeFor(48)).toBe(480);
    });
});

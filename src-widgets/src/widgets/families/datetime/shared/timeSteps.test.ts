/**
 * The steps of a Tageszeit (ADR-0136 no. 4): the minute by the Minutenschritt with carry, a value off the grid to the
 * next grid value in that direction, the hour by one round all 24 hours, nothing below a lower bound; and the ends
 * Home and End go to.
 *
 * @module widgets/families/datetime/shared/timeSteps.test
 */
import { describe, expect, it } from 'vitest';

import { stepEnds, stepTime } from './timeSteps';

/** A Tageszeit in minutes after midnight. */
const at = (hour: number, minute: number): number => hour * 60 + minute;

describe('stepping a Tageszeit', () => {
    it('steps the minute by the Minutenschritt and carries into the hour, also past midnight', () => {
        expect(stepTime(at(6, 55), 'minute', 'up', 5)).toBe(at(7, 0));
        expect(stepTime(at(23, 55), 'minute', 'up', 5)).toBe(at(0, 0));
        expect(stepTime(at(7, 0), 'minute', 'down', 5)).toBe(at(6, 55));
        expect(stepTime(at(0, 0), 'minute', 'down', 15)).toBe(at(23, 45));
        expect(stepTime(at(6, 30), 'minute', 'up', 1)).toBe(at(6, 31));
    });

    it('steps a value off the grid to the next grid value in that direction', () => {
        expect(stepTime(at(6, 32), 'minute', 'up', 5)).toBe(at(6, 35));
        expect(stepTime(at(6, 32), 'minute', 'down', 5)).toBe(at(6, 30));
        expect(stepTime(at(23, 58), 'minute', 'up', 10)).toBe(at(0, 0));
        expect(stepTime(at(0, 7), 'minute', 'down', 10)).toBe(at(0, 0));
    });

    it('steps the hour by one round all 24 hours and keeps the minute, on the grid or not', () => {
        expect(stepTime(at(6, 32), 'hour', 'up', 5)).toBe(at(7, 32));
        expect(stepTime(at(23, 30), 'hour', 'up', 5)).toBe(at(0, 30));
        expect(stepTime(at(0, 30), 'hour', 'down', 5)).toBe(at(23, 30));
        expect(stepTime(at(11, 0), 'hour', 'up', 5)).toBe(at(12, 0));
    });

    it('takes no step below a lower bound, and every step at or above it', () => {
        const min = at(14, 7);
        expect(stepTime(at(14, 15), 'minute', 'down', 5, min)).toBe(at(14, 10));
        expect(stepTime(at(14, 10), 'minute', 'down', 5, min)).toBeUndefined();
        expect(stepTime(at(14, 5), 'minute', 'up', 5, min)).toBe(at(14, 10));
        expect(stepTime(at(15, 0), 'hour', 'down', 5, min)).toBeUndefined();
        expect(stepTime(at(23, 30), 'hour', 'up', 5, min)).toBeUndefined();
        expect(stepTime(at(14, 7), 'hour', 'up', 5, min)).toBe(at(15, 7));
    });
});

describe('the ends of a spinbutton', () => {
    it('runs the hour from 0 to 23 and the minute from 0 to its last grid value, keeping the other', () => {
        expect(stepEnds(at(6, 32), 'hour', 5)).toEqual({ first: at(0, 32), last: at(23, 32) });
        expect(stepEnds(at(6, 32), 'minute', 5)).toEqual({ first: at(6, 0), last: at(6, 55) });
        expect(stepEnds(at(6, 32), 'minute', 15)).toEqual({ first: at(6, 0), last: at(6, 45) });
    });

    it('starts at the first value at or above a lower bound, and has none where none is', () => {
        expect(stepEnds(at(16, 30), 'hour', 5, at(14, 7))).toEqual({ first: at(14, 30), last: at(23, 30) });
        expect(stepEnds(at(14, 30), 'minute', 5, at(14, 7))).toEqual({ first: at(14, 10), last: at(14, 55) });
        expect(stepEnds(at(13, 30), 'minute', 5, at(14, 7))).toEqual({});
    });
});

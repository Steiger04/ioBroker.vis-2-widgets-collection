import { describe, expect, it } from 'vitest';

import { cutoutOf } from './pictureSpace';

const VIEW = { x: -10, y: -100, width: 100, height: 100 } as const;
const WIDE = { width: 400, height: 200 } as const;
const HIGH = { width: 200, height: 400 } as const;

describe('what a box shows of a picture', () => {
    it('is around the view to both sides, and above it, where nothing else is said', () => {
        expect(cutoutOf(VIEW, WIDE)).toEqual({ x: -60, y: -100, width: 200, height: 100 });
        expect(cutoutOf(VIEW, HIGH)).toEqual({ x: -10, y: -200, width: 100, height: 200 });
    });

    it('keeps a wall at its side, and a window in the middle', () => {
        expect(cutoutOf({ ...VIEW, keeps: 'xMinYMax' }, WIDE)).toEqual({ x: -10, y: -100, width: 200, height: 100 });
        expect(cutoutOf({ ...VIEW, keeps: 'xMidYMid' }, HIGH)).toEqual({ x: -10, y: -150, width: 100, height: 200 });
    });
});

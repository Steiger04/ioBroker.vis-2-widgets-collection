import { describe, expect, it } from 'vitest';

import { GARDEN_BED, MOWER_SIZE, type Spot } from '../drawing/gardenPlan';
import { BED_BOX, bedStand, GARDEN_EYE, mowerStand, mowerWay, standAt, type Stand } from './gardenInSpace';
import { seenAt } from './pictureSpace';

/** Where an upright thing is seen that is so wide and so high in measures of its own, standing there. */
const seen = ({ at: [x, y, z], size }: Stand, width: number, height: number): ReturnType<typeof seenAt> =>
    seenAt(
        GARDEN_EYE,
        { x: x - (width * size) / 2, y: -y - height * size, width: width * size, height: height * size },
        z,
    );

describe('where a thing of the garden stands', () => {
    it.each<Spot>([
        [300, -44],
        [-62, -26],
        [233, -62],
        [160, 74],
    ])('is where it is seen with its foot at %i/%i, as large as it is drawn', (x, y) => {
        const { x: left, y: top, width, height } = seen(standAt([x, y]), 40, 56);
        expect(left + width / 2).toBeCloseTo(x);
        expect(top + height).toBeCloseTo(y);
        expect([width, height]).toEqual([expect.closeTo(40), expect.closeTo(56)]);
    });

    it('is a floor above the ground as well', () => {
        const stand = standAt([100, 20], 30);
        const { y, height } = seen(stand, 10, 10);
        expect(stand.at[1]).toBe(30);
        expect(y + height).toBeCloseTo(20);
    });

    it.each([-196, -8, 180])('is behind the box the drawing has for a bed at %i, whose plate lies on its front', x => {
        const { at, size } = bedStand(x);
        const front: Stand = { at: [at[0], 0, at[2] + (BED_BOX.deep / 2) * size], size };
        const box = seen(front, BED_BOX.width, BED_BOX.high);
        const { y, width, height } = GARDEN_BED;
        expect(box.x).toBeCloseTo(x);
        expect(box.width).toBeCloseTo(width);
        expect(Math.abs(box.y - y)).toBeLessThan(4);
        expect(Math.abs(box.y + box.height - y - height)).toBeLessThan(4);
    });

    it('lets a mower drive as far as the drawing does, seen from where it stands', () => {
        const middle: Spot = [92, -26];
        const { at, reach } = mowerWay(middle, 25);
        expect(reach).toBe(25);
        expect(at.x + at.width / 2).toBeCloseTo(92);
        expect(at.y).toBeLessThan(-26 - 20 * MOWER_SIZE);
        expect(at.y + at.height).toBeGreaterThan(-26);
        expect(mowerStand(middle).size).toBeCloseTo(standAt(middle).size * MOWER_SIZE);
    });
});

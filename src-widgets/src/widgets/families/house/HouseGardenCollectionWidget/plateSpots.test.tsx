/**
 * The plates in the picture of the garden: none lies on another and none leaves the picture, however many mowers and
 * Regentonnen there are and whatever the mowers are at. What a plate says is cut to its width, so this holds for every
 * text in every language.
 */
import { describe, expect, it } from 'vitest';

import type { BarrelView } from './barrelView';
import { drawnBarrels } from './GardenBarrels';
import { drawnMowers } from './GardenMowers';
import { bedPlate } from './GardenPicture';
import { NARROW_GARDEN_VIEW } from '@/widgets/families/house/shared/drawing/gardenPlan';
import type { MowerView } from './mowerView';
import { keptApart, type PlateSpot } from './plateSpots';

const STATES = ['mowing', 'docked', 'stuck', 'paused', undefined] as const;
const mower = (state: (typeof STATES)[number], index: number): MowerView => ({
    id: `mower${index}`,
    name: 'Mower',
    room: undefined,
    state,
    says: '',
    plate: undefined,
    urgent: false,
});
const barrel = (index: number): BarrelView => ({
    id: `barrel${index}`,
    name: 'Butt',
    room: undefined,
    level: 50,
    says: '',
    plate: undefined,
});

/** Every row of up to three mowers, by what they are at. */
const ROWS = STATES.reduce<(typeof STATES)[number][][]>(
    (rows, _state, round) =>
        round < 3
            ? [
                  ...rows,
                  ...rows.filter(row => row.length === round).flatMap(row => STATES.map(state => [...row, state])),
              ]
            : rows,
    [[]],
);

/** The height of a plate in the smallest picture, where its text is no smaller than a text may be. */
const HEIGHT = 41;
const areaOf = ({ x, y, width, left }: PlateSpot): { from: number; to: number; y: number } => ({
    from: x - left * width,
    to: x + (1 - left) * width,
    y,
});
const meet = (one: PlateSpot, other: PlateSpot): boolean => {
    const [a, b] = [areaOf(one), areaOf(other)];
    return Math.abs(a.y - b.y) < HEIGHT && a.from < b.to && b.from < a.to;
};

describe('the plates of the garden', () => {
    it('keep apart and stay in the narrow picture', () => {
        expect(ROWS).toHaveLength(1 + 5 + 25 + 125);
        const wrong = ROWS.flatMap(row =>
            [0, 1, 2, 3].flatMap(barrels =>
                [0, 1, 2, 3].flatMap(beds => {
                    const spots = keptApart([
                        ...Array.from({ length: beds }, (_, index) => bedPlate(index, beds)),
                        ...drawnBarrels(Array.from({ length: barrels }, (_, index) => barrel(index))).map(
                            ({ plate }) => plate,
                        ),
                        ...drawnMowers(row.map(mower)).map(({ plate }) => plate),
                    ]);
                    const isOut = spots.some(spot => {
                        const { from, to } = areaOf(spot);
                        return from < NARROW_GARDEN_VIEW.x || to > NARROW_GARDEN_VIEW.x + NARROW_GARDEN_VIEW.width;
                    });
                    const doMeet = spots.some((one, index) => spots.slice(index + 1).some(other => meet(one, other)));
                    const isTooNarrow = spots.some(({ width }) => width < 80);
                    return isOut || doMeet || isTooNarrow
                        ? [`${row.join()} · ${barrels} · ${beds}: ${[isOut, doMeet, isTooNarrow].join()}`]
                        : [];
                }),
            ),
        );
        expect(wrong).toEqual([]);
    });

    it('give way to each other alike', () => {
        const [one, other, alone] = keptApart([
            { x: 0, y: 0, width: 200, left: 0.5 },
            { x: 106, y: 10, width: 200, left: 0.5 },
            { x: 50, y: 90, width: 200, left: 0.5 },
        ]);
        expect([one.width, other.width, alone.width]).toEqual([100, 100, 200]);
    });
});

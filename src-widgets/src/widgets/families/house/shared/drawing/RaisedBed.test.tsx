/**
 * A raised bed under snow: nothing of its soil looks through.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { NEUTRAL, OutsideContext } from './outside';
import RaisedBed from './RaisedBed';

type Point = readonly [number, number];

/** The points along a path of straight and quadratic pieces. */
function pointsAlong(d: string): Point[] {
    const points: Point[] = [];
    let control: Point = [0, 0];
    for (const [, command, numbers] of d.matchAll(/([MQTH])([^A-Za-z]*)/g)) {
        const at = (numbers.match(/-?[\d.]+/g) ?? []).map(Number);
        const from = points.at(-1) ?? [at[0], at[1]];
        const to: Point = command === 'H' ? [at[0], from[1]] : [at.at(-2)!, at.at(-1)!];
        control =
            command === 'Q'
                ? [at[0], at[1]]
                : command === 'T'
                  ? [2 * from[0] - control[0], 2 * from[1] - control[1]]
                  : [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
        for (let step = 0; step <= 100; step++) {
            const t = step / 100;
            const on = (axis: 0 | 1): number =>
                (1 - t) ** 2 * from[axis] + 2 * t * (1 - t) * control[axis] + t ** 2 * to[axis];
            points.push([on(0), on(1)]);
        }
    }
    return points;
}

describe('a raised bed', () => {
    it.each([86, 154])('lies wholly under the snow at a width of %d', width => {
        const drawn = document.createElement('div');
        drawn.innerHTML = renderToStaticMarkup(
            <OutsideContext.Provider value={{ ...NEUTRAL, season: 'winter', snow: true }}>
                <svg>
                    <RaisedBed
                        width={width}
                        height={20}
                    >
                        {null}
                    </RaisedBed>
                </svg>
            </OutsideContext.Provider>,
        );
        const soil = pointsAlong(drawn.querySelector('[data-house-bed] path')!.getAttribute('d')!);
        const snow = pointsAlong(drawn.querySelector('[data-house-snow]')!.getAttribute('d')!);
        // The box covers the soil from 3 on.
        const peeking = soil.filter(
            ([x, y]) => y < 3 && !snow.some(([sx, sy]) => Math.abs(sx - x) < width / 50 && sy <= y),
        );
        expect(peeking).toEqual([]);
    });
});

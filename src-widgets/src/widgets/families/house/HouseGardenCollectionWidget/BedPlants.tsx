/**
 * What grows in the beds of the widget „Garten“ beside the tomatoes of the family (`RaisedBed`): salad and flowers, each
 * fresh or withered.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/BedPlants
 * @remarks
 * Drawn from the left end of the bed at the height of its soil, in a `Drawing`. Which of them a Beet has says nothing of
 * it: they only tell the beds apart.
 */
import type { ReactElement } from 'react';

import { tinted } from '@/widgets/families/house/shared/drawing/dayPhase';
import { path, spot } from '@/widgets/families/house/shared/drawing/pathText';
import { Tomatoes, WITHERED, type PlantsProps } from '@/widgets/families/house/shared/drawing/RaisedBed';

/** Where the heads of salad stand, in shares of the bed, and how large each is. */
const HEADS = [
    [0.14, 14],
    [0.38, 15],
    [0.62, 14],
    [0.86, 15],
] as const;

/** The leaves of a head from the outer ones to the heart, in shares of its size: middle, half width and height. */
const HEAD_LEAVES = [
    ['#4f9a45', 0, -0.55, 1.15, 0.75],
    ['#6fb956', -0.45, -0.75, 0.62, 0.6],
    ['#62ad4e', 0.5, -0.72, 0.6, 0.58],
    ['#9bd678', 0, -0.95, 0.56, 0.5],
] as const;

/** Salad. */
function Salad({ width, wilted = false }: PlantsProps): ReactElement {
    const heads = HEADS.map(([share, size]) => ({ x: width * share, r: size }));
    return wilted ? (
        <path
            d={heads
                .map(
                    ({ x, r }) =>
                        path`M${x - r} 0q${-r * 0.4} ${-r * 0.5} ${r * 0.4} ${-r * 0.5} ${r * 0.6} ${-r * 0.3} ${r * 1.2} 0 ${r * 0.7} 0 ${r * 0.4} ${r * 0.5}z`,
                )
                .join('')}
            fill={tinted(WITHERED[0])}
        />
    ) : (
        <>
            {HEAD_LEAVES.map(([green, dx, dy, rx, ry]) => (
                <path
                    key={green}
                    d={heads.map(({ x, r }) => spot(x + dx * r, dy * r, rx * r, ry * r)).join('')}
                    fill={tinted(green)}
                />
            ))}
        </>
    );
}

/** Where the flowers stand, in shares of the bed, how high each is and its colour. */
const FLOWERS = [
    [0.12, 34, '#f2c230'],
    [0.31, 44, '#e2557a'],
    [0.5, 38, '#ffffff'],
    [0.69, 46, '#f2c230'],
    [0.88, 35, '#e2557a'],
] as const;
const PETALS = Array.from({ length: 6 }, (_, index) => (index * Math.PI) / 3);

/** Flowers. */
function Flowers({ width, wilted = false }: PlantsProps): ReactElement {
    const all = FLOWERS.map(([share, h, color]) => ({ x: width * share, h, color }));
    const stems = {
        d: all
            .map(({ x, h }) =>
                wilted
                    ? path`M${x} 0Q${x} ${-h * 0.75} ${x + 8} ${-h * 0.72}q6 1 7 9`
                    : path`M${x} 0V${-h}M${x} ${-h * 0.4}q8-3 11-10M${x} ${-h * 0.3}q-8-2-11-9`,
            )
            .join(''),
        fill: 'none',
        strokeWidth: 2.6,
        strokeLinecap: 'round',
    } as const;
    return wilted ? (
        <>
            <path
                {...stems}
                stroke={tinted(WITHERED[1])}
            />
            <path
                d={all.map(({ x, h }) => spot(x + 15, 2 - h * 0.6, 4.5)).join('')}
                fill={tinted('#b58a4a')}
            />
        </>
    ) : (
        <>
            <path
                {...stems}
                stroke={tinted('#4c9440')}
            />
            {[...new Set(all.map(({ color }) => color))].map(color => (
                <path
                    key={color}
                    d={all
                        .filter(one => one.color === color)
                        .flatMap(({ x, h }) =>
                            PETALS.map(at => spot(x + 5.5 * Math.cos(at), 5.5 * Math.sin(at) - h, 3.8)),
                        )
                        .join('')}
                    fill={tinted(color)}
                />
            ))}
            <path
                d={all.map(({ x, h }) => spot(x, -h, 3.6)).join('')}
                fill={tinted('#7a4a1c')}
            />
        </>
    );
}

/** What grows in the beds, one after the other. */
export const PLANTS = [Tomatoes, Salad, Flowers] as const;

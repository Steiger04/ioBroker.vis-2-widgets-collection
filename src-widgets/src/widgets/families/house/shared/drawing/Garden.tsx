/**
 * The land around the drawn house: hills, firs, two trees and the ground, with what the season brings.
 *
 * @module widgets/families/house/shared/drawing/Garden
 * @remarks
 * It reaches far beyond the part of the drawing a picture is sure to show, so a wide widget has no empty edge. Without
 * a season it is green and bare of flowers.
 */
import { memo, type ReactElement } from 'react';

import type { Building } from '../deviceList';
import { ink, tinted } from './dayPhase';
import Fir from './Fir';
import InGarden from './InGarden';
import { useDrawnOutside } from './outside';
import { usePaint } from './paints';
import { path, spot } from './pathText';
import { BUILDING_PLANS } from './places';

/** The edge of the land, far outside every picture. */
const EDGE = 2000;

/**
 * A chain of hills.
 *
 * @param y - How high it lies.
 * @param height - How high a hill is.
 * @param length - How long it is.
 * @param uneven - How much higher every third one is, in shares.
 * @returns The path of the land it bounds.
 */
export function hills(y: number, height: number, length: number, uneven: number): string {
    let line = `M${-EDGE} ${y}`;
    for (let x = -EDGE, index = 0; x < EDGE; x += length, index++) {
        const up = index % 2 ? 1 : -1;
        line += path`q${length / 2} ${up * height * (index % 3 ? 1 : 1 + uneven)} ${length} 0`;
    }
    return `${line}V900H${-EDGE}z`;
}

/** The firs: how far from the middle of the house, in 300 units, and how high. */
const FIRS = [
    [-1.02, 0.4],
    [-1.2, 0.56],
    [1.06, 0.44],
    [1.24, 0.62],
    [-1.46, 0.46],
    [1.5, 0.5],
    [-1.75, 0.66],
    [1.78, 0.7],
    [-2.1, 0.5],
    [-2.4, 0.6],
    [2.1, 0.46],
    [2.45, 0.58],
    [-2.8, 0.5],
    [2.85, 0.66],
] as const;

/** How far from the middle the trees stand; outwards beside a terrace or a garden, so neither hides the other. */
const TREES = { left: 438, right: 486 } as const;
const ASIDE: Readonly<Record<Building, Readonly<Record<'left' | 'right', number>>>> = {
    house: { left: 560, right: 640 },
    bungalow: { left: 590, right: 662 },
    // Nothing lies beside it.
    flat: TREES,
};

/** The leaves of a tree, from the back to the light: middle and radius, for a tree 330 high. */
const LEAVES = [
    [
        'leafDark',
        [
            [-62, -190, 48],
            [58, -182, 50],
            [-30, -150, 44],
            [34, -146, 42],
            [0, -262, 50],
        ],
    ],
    [
        'leaf',
        [
            [-44, -222, 50],
            [40, -228, 52],
            [-4, -196, 60],
            [-74, -168, 34],
            [76, -160, 34],
        ],
    ],
    [
        'leafLight',
        [
            [-34, -244, 26],
            [12, -274, 28],
            [52, -240, 24],
            [-66, -196, 20],
            [4, -214, 24],
        ],
    ],
] as const;

/** The branches of a tree, the thick and the thin ones, and where snow lies on them. */
const BRANCHES = [
    [8, 'M0-110Q-12-170-62-214M0-118Q8-180 54-228M0-120Q-2-200 4-284'],
    [
        4,
        'M-30-180Q-70-186-88-176M-44-196Q-46-240-40-262M26-192Q66-192 86-204M40-212Q40-252 52-272M1-210Q-22-246-24-286M2-236Q22-262 26-300',
    ],
] as const;
const SNOW_ON_BRANCHES = 'M-4-150Q-16-178-62-219M7-172Q20-200 54-233M-34-186Q-70-191-88-180M30-197Q66-197 86-208';

/** The blossoms of a tree in spring, every third one smaller. */
const BLOSSOMS = [
    [-80, -176],
    [-58, -226],
    [-20, -286],
    [20, -240],
    [64, -262],
    [84, -190],
    [40, -176],
    [-26, -176],
    [-44, -262],
    [0, -232],
    [58, -214],
    [-92, -150],
    [24, -296],
    [92, -160],
]
    .map(([x, y], index) => spot(x, y, index % 3 ? 5 : 7))
    .join('');

/**
 * A tree in leaf, in blossom or bare.
 *
 * @param props - Component props.
 * @param props.x - Its foot.
 * @param props.y - Its foot.
 * @param props.h - Its height.
 * @returns The tree.
 */
export function Tree({ x, y, h }: { x: number; y: number; h: number }): ReactElement {
    const { season, snow } = useDrawnOutside();
    return (
        <g transform={`translate(${x} ${y}) scale(${h / 330})`}>
            <path
                d="M-11 4Q-5-60-7-128L7-128Q6-60 12 4z"
                fill={ink('trunk')}
            />
            {season === 'winter' ? (
                <g
                    fill="none"
                    strokeLinecap="round"
                >
                    {BRANCHES.map(([width, d]) => (
                        <path
                            key={width}
                            d={d}
                            stroke={ink('trunk')}
                            strokeWidth={width}
                        />
                    ))}
                    {snow ? (
                        <path
                            d={SNOW_ON_BRANCHES}
                            stroke={ink('snow')}
                            strokeWidth={5}
                        />
                    ) : null}
                </g>
            ) : (
                LEAVES.map(([color, circles]) => (
                    <path
                        key={color}
                        d={circles.map(([cx, cy, r]) => spot(cx, cy, r)).join('')}
                        fill={ink(color)}
                    />
                ))
            )}
            {season === 'spring' ? (
                <path
                    d={BLOSSOMS}
                    fill={tinted('#ffffff')}
                />
            ) : null}
        </g>
    );
}

/**
 * The garden of a Bauform, behind the building.
 *
 * @param props - Component props.
 * @param props.form - The Bauform.
 * @param props.terrace - Whether a terrace lies at its left side.
 * @param props.garden - Whether the garden of a room lies at its right side.
 * @returns The land.
 */
export const Garden = memo(function Garden({
    form,
    terrace,
    garden,
}: {
    form: Building;
    terrace: boolean;
    garden: boolean;
}): ReactElement {
    const paint = usePaint();
    const { middle } = BUILDING_PLANS[form];
    // Around the low house nothing towers.
    const low = form === 'bungalow';
    const tree = low ? 330 : 440;
    return (
        <>
            <path
                d={hills(-74, 26, 420, 0.5)}
                fill={ink('hillFar')}
            />
            <path
                d={hills(-38, 18, 560, 0.3)}
                fill={ink('hillNear')}
            />
            {FIRS.map(([offset, height]) => (
                <Fir
                    key={offset}
                    x={middle + offset * 300}
                    y={Math.abs(offset) * 13 - 9}
                    h={440 * height * (low ? 0.8 : 1)}
                />
            ))}
            <Tree
                x={middle - (terrace ? ASIDE[form] : TREES).left}
                y={6}
                h={tree * 0.76}
            />
            <Tree
                x={middle + (garden ? ASIDE[form] : TREES).right}
                y={4}
                h={tree * 0.7}
            />
            <path
                d={`M${-EDGE} 14Q-900-16 ${middle}-1T${EDGE} 14V900H${-EDGE}z`}
                fill={paint('ground')}
            />
            <InGarden
                form={form}
                terrace={terrace}
                garden={garden}
            />
        </>
    );
});

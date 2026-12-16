/**
 * The land around the drawn house: hills, firs, two trees and the ground.
 *
 * @module widgets/families/house/shared/drawing/Garden
 * @remarks
 * It reaches far beyond the part of the drawing a picture is sure to show, so a wide widget has no empty edge. Green,
 * as the house knows no season.
 */
import { memo, type ReactElement } from 'react';

import type { Building } from '../deviceList';
import { ink } from './dayPhase';
import { usePaint } from './paints';
import { path } from './pathText';
import { BUILDING_PLANS } from './places';

/** The edge of the land, far outside every picture. */
const EDGE = 2000;

/** A chain of hills. */
function hills(y: number, height: number, length: number, uneven: number): string {
    let line = `M${-EDGE} ${y}`;
    for (let x = -EDGE, index = 0; x < EDGE; x += length, index++) {
        const up = index % 2 ? 1 : -1;
        line += path`q${length / 2} ${up * height * (index % 3 ? 1 : 1 + uneven)} ${length} 0`;
    }
    return `${line}V900H${-EDGE}z`;
}

/** The three skirts of a fir: where one ends, how far it reaches down from the next, how wide it is. */
const SKIRTS = [
    [0.62, 0, 0.62],
    [0.36, 0.3, 0.82],
    [0.04, 0.56, 1],
] as const;

/** A fir with the light on one side. */
function Fir({ x, y, h }: { x: number; y: number; h: number }): ReactElement {
    const w = h * 0.27;
    return (
        <>
            <path
                d={path`M${x - h * 0.025} ${y + 2}h${h * 0.05}v${-h * 0.1}h${-h * 0.05}z`}
                fill="#3a2a2a"
            />
            {SKIRTS.map(([end, start, width]) => {
                const low = y - h * end;
                const top = y - h * (1 - start * 0.62);
                const half = w * width;
                const right = path`M${x} ${top}Q${x + half * 0.35} ${low - h * 0.1} ${x + half} ${low}`;
                return (
                    <g key={end}>
                        <path
                            d={`${right}${path`Q${x} ${low + h * 0.07} ${x - half} ${low}Q${x - half * 0.35} ${low - h * 0.1} ${x} ${top}z`}`}
                            fill={ink('fir')}
                        />
                        <path
                            d={`${right}${path`Q${x + half * 0.5} ${low - h * 0.05} ${x + half * 0.36} ${low - h * 0.04}Q${x + half * 0.1} ${low - h * 0.14} ${x} ${top}z`}`}
                            fill={ink('firLight')}
                            opacity={0.55}
                        />
                    </g>
                );
            })}
        </>
    );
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

/** A tree in leaf. */
function Tree({ x, y, h }: { x: number; y: number; h: number }): ReactElement {
    return (
        <g transform={`translate(${x} ${y}) scale(${h / 330})`}>
            <path
                d="M-11 4Q-5-60-7-128L7-128Q6-60 12 4z"
                fill={ink('trunk')}
            />
            {LEAVES.map(([color, circles]) => (
                <g
                    key={color}
                    fill={ink(color)}
                >
                    {circles.map(([cx, cy, r]) => (
                        <circle
                            key={`${cx}`}
                            cx={cx}
                            cy={cy}
                            r={r}
                        />
                    ))}
                </g>
            ))}
        </g>
    );
}

/**
 * The garden of a Bauform, behind the building.
 *
 * @param props - Component props.
 * @param props.form - The Bauform.
 * @returns The land.
 */
export const Garden = memo(function Garden({ form }: { form: Building }): ReactElement {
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
                x={middle - 438}
                y={6}
                h={tree * 0.76}
            />
            <Tree
                x={middle + 486}
                y={4}
                h={tree * 0.7}
            />
            <path
                d={`M${-EDGE} 14Q-900-16 ${middle}-1T${EDGE} 14V900H${-EDGE}z`}
                fill={paint('ground')}
            />
        </>
    );
});

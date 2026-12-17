/**
 * A raised bed of the drawn garden and what grows in it.
 *
 * @module widgets/families/house/shared/drawing/RaisedBed
 * @remarks
 * Drawn from the upper left corner of its box at 0/0, in a `Drawing`: the plants stand above, the box below. The bed
 * knows the season, its plants only how they look in leaf: in spring every bed has seedlings, in winter none has any.
 * What is no plant, such as a sprinkler, stands there all year (`fixture`).
 * Where the soil is known to be dry it is light and cracked, and the plants that can hang their leaves.
 */
import type { ReactElement, ReactNode } from 'react';

import { tinted } from './dayPhase';
import LyingSnow from './LyingSnow';
import { useDrawnOutside } from './outside';
import { path, spot } from './pathText';

const SOIL = '#563b29';
const DRY_SOIL = { color: '#c9a877', crack: '#8d7049' } as const;
const BOX = { side: '#9a6c45', edge: '#b9895c', joint: '#7a5333' } as const;
const SEEDLING = { stem: '#5aa648', leaf: '#7cc463' } as const;

/** Where the seedlings stand, in shares of the bed. */
const SEEDLINGS = [0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 0.92] as const;

const Seedlings = ({ width }: { width: number }): ReactElement => (
    <path
        d={SEEDLINGS.map(
            share =>
                path`M${width * share} 0v-9M${width * share} -6q-7-1-8-7 7 0 8 6M${width * share} -8q6-1 7-7-6 0-7 6`,
        ).join('')}
        fill={tinted(SEEDLING.leaf)}
        stroke={tinted(SEEDLING.stem)}
        strokeWidth={2}
    />
);

/** Where the tomatoes stand, in shares of the bed, and how high each is. */
const TOMATOES = [
    [0.17, 52],
    [0.5, 60],
    [0.83, 55],
] as const;

/** The leaves of a tomato: how high on its stem, and where each points. */
const TOMATO_LEAVES = [
    [0.3, -17, -7],
    [0.46, 17, -8],
    [0.62, -15, -8],
    [0.78, 14, -7],
    [0.93, -10, -9],
] as const;
const TOMATO_GREENS = ['#68b155', '#4c9440'] as const;

/** The same of one that hangs its leaves, and the greens of what has withered. */
const HANGING_LEAVES = [
    [0.5, -16, 10],
    [0.74, 15, 12],
    [0.93, -12, 12],
] as const;
export const WITHERED = ['#b1a65d', '#9a9550'] as const;

/** The fruits of a tomato: beside the stem, how high on it, and how large each is when it is ripe. */
const FRUITS = [
    [-9, 0.36, 4.6],
    [9, 0.52, 4.6],
    [-7, 0.68, 4.2],
] as const;

/** How ripe they are by the season: their colours and their size. Without a season there are none. */
const RIPENESS = {
    summer: { colors: ['#e2412f', '#e2412f', '#ee8a2c'], size: 0.88 },
    autumn: { colors: ['#d9351f', '#d9351f', '#e2412f'], size: 1 },
} as const;

/** Props of what grows in a bed. */
export interface PlantsProps {
    /** The width of the bed. */
    readonly width: number;
    /** Whether the plants want water. */
    readonly wilted?: boolean;
}

/**
 * Tomatoes at their stakes.
 *
 * @param props - Component props, see {@link PlantsProps}.
 * @param props.width - The width of their bed.
 * @param props.wilted - Whether they hang their leaves.
 * @returns The plants.
 */
export function Tomatoes({ width, wilted = false }: PlantsProps): ReactElement {
    const { season } = useDrawnOutside();
    const ripe = !wilted && (season === 'summer' || season === 'autumn') ? RIPENESS[season] : undefined;
    const greens = wilted ? WITHERED : TOMATO_GREENS;
    const leaves = wilted ? HANGING_LEAVES : TOMATO_LEAVES;
    const [tip, reach, droop] = wilted ? [6, 0.95, 9] : [1, 1, 7];
    const all = TOMATOES.map(([share, height]) => ({ x: width * share, height }));
    return (
        <>
            <path
                d={all.map(({ x, height }) => path`M${x + 5} 0V${-height - 6}`).join('')}
                stroke={tinted('#a3754d')}
                strokeWidth={2.4}
                strokeLinecap="round"
            />
            <path
                d={all
                    .map(({ x, height }) => path`M${x} 0Q${x - 3} ${-height * 0.5} ${x + tip} ${-height * reach}`)
                    .join('')}
                fill="none"
                stroke={tinted(greens[1])}
                strokeWidth={3}
            />
            {greens.map((green, nth) => (
                <path
                    key={green}
                    d={all
                        .flatMap(({ x, height }) =>
                            leaves
                                .filter((_leaf, index) => index % greens.length === nth)
                                .map(
                                    ([at, dx, dy]) =>
                                        path`M${x} ${-height * at}q${dx * 0.6} ${dy - 6} ${dx} ${dy}q${-dx * 0.3} ${droop} ${-dx} ${-dy}z`,
                                ),
                        )
                        .join('')}
                    fill={tinted(green)}
                />
            ))}
            {ripe
                ? FRUITS.map(([beside, at, size], index) => (
                      <path
                          key={at}
                          d={all.map(({ x, height }) => spot(x + beside, -height * at, size * ripe.size)).join('')}
                          fill={tinted(ripe.colors[index])}
                      />
                  ))
                : null}
        </>
    );
}

/** Props of {@link RaisedBed}. */
export interface RaisedBedProps {
    readonly width: number;
    /** How high its box is. */
    readonly height: number;
    /** Whether its soil is dry. */
    readonly dry?: boolean;
    /** What grows in it, from its left end at the height of the soil. */
    readonly children: ReactNode;
    /** What stands in it whatever the season, from the same point and in front of the plants. */
    readonly fixture?: ReactNode;
}

/**
 * A raised bed.
 *
 * @param props - Component props, see {@link RaisedBedProps}.
 * @param props.width - Its width.
 * @param props.height - The height of its box.
 * @param props.dry - Whether its soil is dry.
 * @param props.children - What grows in it.
 * @param props.fixture - What stands in it all year.
 * @returns The bed.
 */
export default function RaisedBed({
    width: w,
    height: h,
    dry = false,
    children,
    fixture,
}: RaisedBedProps): ReactElement {
    const { season } = useDrawnOutside();
    const grown = season === 'winter' ? 'bare' : season === 'spring' ? 'seedlings' : 'plants';
    return (
        <g data-house-bed={grown}>
            <path
                d={path`M2 5Q${w * 0.05} -7 ${w * 0.2} -7H${w * 0.8}Q${w * 0.95} -7 ${w - 2} 5z`}
                fill={tinted(dry ? DRY_SOIL.color : SOIL)}
            />
            {dry ? (
                <path
                    data-house-soil="dry"
                    d={path`M${w * 0.14} -6l5 4-3 4M${w * 0.42} -7l-4 5 5 4M${w * 0.7} -6l5 4-2 4`}
                    fill="none"
                    stroke={tinted(DRY_SOIL.crack)}
                    strokeWidth={1.4}
                />
            ) : null}
            {grown === 'seedlings' ? <Seedlings width={w} /> : null}
            {grown === 'plants' ? children : null}
            {fixture}
            <path
                d={path`M-3 3h${w + 6}v${h}h${-w - 6}z`}
                fill={tinted(BOX.side)}
            />
            <path
                d={path`M-3 3h${w + 6}v3h${-w - 6}z`}
                fill={tinted(BOX.edge)}
            />
            <path
                d={path`M-3 ${3 + h / 2}h${w + 6}M4 3v${h}M${w - 4} 3v${h}`}
                stroke={tinted(BOX.joint)}
                strokeWidth={1.6}
            />
            <LyingSnow
                d={path`M-4 4Q${w * 0.02} -13 ${w * 0.24} -11Q${w * 0.5} -8 ${w * 0.74} -12Q${w * 0.98} -13 ${w + 4} 4z`}
            />
        </g>
    );
}

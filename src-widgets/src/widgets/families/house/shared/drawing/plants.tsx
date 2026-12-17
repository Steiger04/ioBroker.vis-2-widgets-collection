/**
 * What stands outside by the season: tulips, flowers in a pot, pumpkins, a small fir.
 *
 * @module widgets/families/house/shared/drawing/plants
 * @remarks
 * Each is drawn around the middle of its foot at `x`/`y`, in a `Drawing`, in fixed colours under the light of the
 * phase (`tinted`).
 */
import type { ReactElement } from 'react';

import { tinted } from './dayPhase';
import { path, spot } from './pathText';

/** Where something stands. */
export interface Standing {
    readonly x: number;
    readonly y: number;
}

/** The flower of a tulip, as a closed piece of a path: many of one colour make one path. */
export const tulipFlower = ({ x, y }: Standing, h: number): string =>
    path`M${x - h * 0.17} ${y - h}l${h * 0.1} ${h * 0.1} ${h * 0.07} ${-h * 0.14} ${h * 0.07} ${h * 0.14} ${h * 0.1} ${-h * 0.1}v${h * 0.24}q${-h * 0.02} ${h * 0.16} ${-h * 0.17} ${h * 0.16}t${-h * 0.17} ${-h * 0.16}z`;

/** The stem and the leaves of a tulip, as a piece of a path that is stroked. */
export const tulipStem = ({ x, y }: Standing, h: number): string =>
    path`M${x} ${y}q${h * 0.06} ${-h * 0.4} 0 ${-h * 0.66}M${x} ${y}q${-h * 0.3} ${-h * 0.14} ${-h * 0.3} ${-h * 0.5}M${x} ${y}q${h * 0.3} ${-h * 0.1} ${h * 0.32} ${-h * 0.42}`;

/** The colours of the tulips. */
export const TULIPS = ['#e8483f', '#f2c230', '#e2557a', '#fff3e0'] as const;

/** The green of stems and leaves. */
export const STEM = '#4f8a3c';

/** A pot with its rim. */
export const Pot = ({ color = '#b5653c' }: { color?: string }): ReactElement => (
    <>
        <path
            d="M-12-20h24l-4 20H-8zM-14-23h28v6h-28z"
            fill={tinted(color)}
        />
        <path
            d="M-12-17h24v2.5h-24z"
            fill="rgba(0, 0, 0, 0.2)"
        />
    </>
);

/** Tulips beside each other. */
export function Tulips({
    all,
    stroke,
}: {
    /** Where each stands, how high it is and its colour. */
    all: readonly (Standing & { readonly h: number; readonly color: string })[];
    /** How thick a stem is. */
    stroke: number;
}): ReactElement {
    const colors = [...new Set(all.map(({ color }) => color))];
    return (
        <>
            <path
                d={all.map(one => tulipStem(one, one.h)).join('')}
                fill="none"
                stroke={tinted(STEM)}
                strokeWidth={stroke}
                strokeLinecap="round"
            />
            {colors.map(color => (
                <path
                    key={color}
                    d={all
                        .filter(one => one.color === color)
                        .map(one => tulipFlower(one, one.h))
                        .join('')}
                    fill={tinted(color)}
                />
            ))}
        </>
    );
}

/** Red flowers in their leaves, above a pot. */
export const RedFlowers = (): ReactElement => (
    <>
        <path
            d={[
                [-10, -29],
                [10, -29],
                [0, -35],
                [-5, -26],
                [6, -25],
            ]
                .map(([x, y]) => spot(x, y, 7.5))
                .join('')}
            fill={tinted('#4f8f3f')}
        />
        <path
            d={[
                [-11, -34],
                [-2, -40],
                [8, -36],
                [13, -28],
                [-6, -29],
                [4, -30],
            ]
                .map(([x, y]) => spot(x, y, 3.8))
                .join('')}
            fill={tinted('#e2414f')}
        />
    </>
);

/** A pumpkin. */
export const Pumpkin = ({ x, y, size }: Standing & { size: number }): ReactElement => (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
        <path
            d="M0-17q1-5 5-7"
            fill="none"
            stroke={tinted('#5c6b2e')}
            strokeWidth={3.4}
            strokeLinecap="round"
        />
        <path
            d={spot(-9, -9, 8, 9.5) + spot(9, -9, 8, 9.5)}
            fill={tinted('#c9601a')}
        />
        <path
            d={spot(0, -9, 7.6, 10.4)}
            fill={tinted('#e97f25')}
        />
    </g>
);

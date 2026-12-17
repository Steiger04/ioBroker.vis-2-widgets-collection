/**
 * What the season brings into the garden, before the house: tulips, a meadow in flower and a parasol, fallen leaves, a
 * snowman.
 *
 * @module widgets/families/house/shared/drawing/InGarden
 * @remarks
 * Where snow lies it covers everything but the snowman, who stands only in winter. Without a season there is nothing.
 * A terrace takes the place of the snowman: he stands before the house then, smaller, where no name is. The parasol
 * stands only beside a house that has nothing at its sides; the picture would cut through it.
 */
import { memo, type ReactElement } from 'react';

import type { Building } from '../deviceList';
import { ink, tinted } from './dayPhase';
import { isOvercast, useDrawnOutside } from './outside';
import { scattered, spot } from './pathText';
import { BUILDING_PLANS } from './places';
import { TULIPS, Tulips } from './plants';

/** Spots in their colours: one path for each. */
type Spots = readonly (readonly [color: string, d: string])[];

/** Gathers what is scattered by its colour. */
function byColor(all: readonly (readonly [color: string, d: string])[]): Spots {
    const gathered = new Map<string, string>();
    for (const [color, d] of all) {
        gathered.set(color, (gathered.get(color) ?? '') + d);
    }
    return [...gathered];
}

const next = scattered(11);
const one = <T,>(all: readonly T[]): T => all[Math.floor(next() * all.length)];

/** The tulips in a row, from the middle of the house. */
const TULIP_ROW = Array.from({ length: 26 }, (_, index) => ({
    x: Math.round(-620 + index * 50 + next() * 26),
    y: Math.round(34 + next() * 22),
    h: Math.round(15 + next() * 6),
    color: one(TULIPS),
}));

const MEADOW = byColor(
    Array.from({ length: 60 }, () => [
        one(['#ffffff', '#ffd94a', '#ffffff', '#f08aa5']),
        spot(-640 + next() * 1300, 24 + next() * 34, 1.8 + next() * 1.6),
    ]),
);

/** The fallen leaves, most of them under the two trees. */
const FALLEN = byColor(
    Array.from({ length: 120 }, () => {
        const x = next() < 0.6 ? (next() < 0.5 ? -440 : 470) + (next() + next() - 1) * 190 : -620 + next() * 1260;
        return [
            one(['#d9772b', '#c4511f', '#e8a535', '#9c4a22']),
            spot(x, 15 + next() * 42, 3.4 + next() * 3, 1.6 + next() * 1.3, Math.round(next() * 60 - 30)),
        ];
    }),
);

const Scattered = ({ spots }: { spots: Spots }): ReactElement => (
    <>
        {spots.map(([color, d]) => (
            <path
                key={color}
                d={d}
                fill={tinted(color)}
            />
        ))}
    </>
);

/** A parasol and a chair, in dry weather. */
const Parasol = (): ReactElement => (
    <g
        transform="translate(-400 44)"
        strokeLinecap="round"
    >
        <path
            d="M2 0V-118"
            stroke={tinted('#e9e2d4')}
            strokeWidth={5}
            strokeLinecap="butt"
        />
        <path
            d="M-66-84Q-52-126 2-128Q56-126 70-84z"
            fill={tinted('#f7f1e4')}
        />
        <path
            d="M-66-84Q-52-126 2-128Q-32-114-34-84zM-10-84Q-8-116 2-128Q12-116 14-84zM38-84Q36-114 2-128Q56-126 70-84z"
            fill={tinted('#e2574c')}
        />
        <path
            d="M-58 0l40-34M-50-28l44 28"
            stroke={tinted('#8a5f3d')}
            strokeWidth={4.5}
        />
        <path
            d="M-64-46q16 30 52 30"
            fill="none"
            stroke={tinted('#3f8fc9')}
            strokeWidth={7}
        />
    </g>
);

/** Where he stands before the house: between the pot beside the front door and the name of the garage. */
const BEFORE_HOUSE: Readonly<Record<Building, number>> = { house: 120, bungalow: 142, flat: 120 };

/** A snowman; his white is the snow around him. */
const Snowman = ({ x, size }: { x: number; size: number }): ReactElement => (
    <g
        data-house-snowman=""
        transform={`translate(${x} 50) scale(${size})`}
    >
        <path
            d={spot(0, -17, 20) + spot(0, -45, 14.5) + spot(0, -67, 10.5)}
            fill={ink('snow')}
        />
        <path
            d="M8-6a20 20 0 0 0 4-26q-2 18-16 27z"
            fill="#0b2347"
            opacity={0.12}
        />
        <path
            d="M-13-47l-19-13M13-47l18-15"
            stroke="#4a3428"
            strokeWidth={2.6}
            strokeLinecap="round"
        />
        <path
            d={`M-11-76h22v4h-22zM-7-92h14v17h-14z${spot(-3, -70, 1.5)}${spot(5, -70, 1.5)}${spot(1, -46, 1.7)}${spot(1, -38, 1.7)}`}
            fill="#222b3d"
        />
        <path
            d="M-10-60q10 7 20 0v5q-10 7-20 0zM5-56l6 16-6 1-4-15z"
            fill={tinted('#d5483a')}
        />
        <path
            d="M1-67l13 2.6-13 2z"
            fill={tinted('#ee8a2c')}
        />
    </g>
);

/**
 * What the season brings.
 *
 * @param props - Component props.
 * @param props.form - The Bauform the garden lies around.
 * @param props.terrace - Whether a terrace lies at its left side.
 * @param props.garden - Whether the garden of a room lies at its right side.
 * @returns Its things; nothing without a season.
 */
const InGarden = memo(function InGarden({
    form,
    terrace,
    garden,
}: {
    form: Building;
    terrace: boolean;
    garden: boolean;
}): ReactElement | null {
    const outside = useDrawnOutside();
    const { season, snow } = outside;
    const { view, middle } = BUILDING_PLANS[form];
    const low = form === 'bungalow';
    if (snow) {
        return season === 'winter' ? (
            <Snowman
                x={terrace ? BEFORE_HOUSE[form] : view.x + (low ? 34 : 46)}
                size={low || terrace ? 0.66 : 1}
            />
        ) : null;
    }
    return (
        <g transform={`translate(${middle} 0)`}>
            {season === 'spring' ? (
                <Tulips
                    all={TULIP_ROW}
                    stroke={1.8}
                />
            ) : null}
            {season === 'summer' ? <Scattered spots={MEADOW} /> : null}
            {season === 'summer' && !terrace && !garden && !isOvercast(outside) ? <Parasol /> : null}
            {season === 'autumn' ? <Scattered spots={FALLEN} /> : null}
        </g>
    );
});

export default InGarden;

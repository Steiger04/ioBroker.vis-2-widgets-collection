/**
 * The flower box under the window of the widget „Raum“: tulips in spring, red flowers in summer, heather and pumpkins
 * in autumn.
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/FlowerBox
 * @remarks
 * Drawn for a window 92 units wide and 64 high from 0/0, in a `Drawing`.
 */
import type { ReactElement } from 'react';

import { tinted } from '@/widgets/families/house/shared/drawing/dayPhase';
import { useDrawnOutside } from '@/widgets/families/house/shared/drawing/outside';
import { path, spot } from '@/widgets/families/house/shared/drawing/pathText';
import { Pumpkin, Tulips, TULIPS } from '@/widgets/families/house/shared/drawing/plants';

/** Where the plants stand. */
const PLANTS = Array.from({ length: 10 }, (_, index) => ({ index, x: 10 + index * 8 }));

/** The foot of the plants, behind the rim of the box. */
const FOOT = 74;

const IN_ROW = PLANTS.map(({ index, x }) => ({
    x,
    y: FOOT,
    h: 13 + (index % 3) * 2.5,
    color: TULIPS[index % 3],
}));

/** The leaves and the flowers of the summer. */
const LEAVES = PLANTS.map(({ index, x }) => spot(x, 70 - (index % 2) * 2, 5)).join('');
const FLOWERS = PLANTS.map(({ index, x }) => spot(x - 2 + (index % 3) * 2, 66.5 + (index % 2) * 3, 2.5)).join('');

/** The heather, in two colours. */
const HEATHER = ['#7d4a8c', '#a3527f'].map((color, turn) => ({
    color,
    d: PLANTS.filter(({ index }) => index % 2 === turn)
        .map(({ x }) => path`M${x} ${FOOT}q-1-6-3-9M${x} ${FOOT}v-11M${x} ${FOOT}q1-6 3-9`)
        .join(''),
}));

/**
 * The box.
 *
 * @returns The box with the plants of the season; nothing in winter and without a season.
 */
export default function FlowerBox(): ReactElement | null {
    const { season } = useDrawnOutside();
    if (!season || season === 'winter') {
        return null;
    }
    return (
        <g data-house-flower-box={season}>
            {season === 'spring' ? (
                <Tulips
                    all={IN_ROW}
                    stroke={1.8}
                />
            ) : null}
            {season === 'summer' ? (
                <>
                    <path
                        d={LEAVES}
                        fill={tinted('#4f8f3f')}
                    />
                    <path
                        d={FLOWERS}
                        fill={tinted('#e2414f')}
                    />
                </>
            ) : null}
            {season === 'autumn'
                ? HEATHER.map(({ color, d }) => (
                      <path
                          key={color}
                          d={d}
                          fill="none"
                          stroke={tinted(color)}
                          strokeWidth={2.6}
                          strokeLinecap="round"
                      />
                  ))
                : null}
            <path
                d="M4 72h84l-3 13H7z"
                fill={tinted('#8a5a3c')}
            />
            <path
                d="M4 72h84v3H4z"
                fill="rgba(255, 255, 255, 0.16)"
            />
            {season === 'autumn' ? (
                <>
                    <Pumpkin
                        x={20}
                        y={73}
                        size={0.5}
                    />
                    <Pumpkin
                        x={70}
                        y={73}
                        size={0.42}
                    />
                </>
            ) : null}
        </g>
    );
}

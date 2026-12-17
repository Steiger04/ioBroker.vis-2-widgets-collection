/**
 * A Regentonne, drawn: a window in its side shows how high the water stands.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/Barrel
 * @remarks
 * In a `Drawing`, standing at the height 0 around the middle 0. One nobody knows the level of is pale, its window has a
 * question mark and no water: an empty window is an empty barrel. Where it stands is the picture's to say
 * (`GardenBarrels`).
 */
import type { ReactElement } from 'react';

import { tinted } from '@/widgets/families/house/shared/drawing/dayPhase';
import LyingSnow from '@/widgets/families/house/shared/drawing/LyingSnow';
import { spot } from '@/widgets/families/house/shared/drawing/pathText';

/** Its size. */
export const BARREL = { width: 40, height: 56 } as const;

/** The window in its side. */
const WINDOW = { x: -6, y: -49, width: 12, height: 42 } as const;

/**
 * The Regentonne.
 *
 * @param props - Component props.
 * @param props.level - How much of it is full (%); without it nobody knows.
 * @returns The Regentonne.
 */
export default function Barrel({ level }: { level: number | undefined }): ReactElement {
    const water = level === undefined ? 0 : (WINDOW.height * level) / 100;
    return (
        <g opacity={level === undefined ? 0.6 : undefined}>
            <ellipse
                cy={1}
                rx={25}
                ry={4}
                fill="#0b2347"
                opacity={0.22}
            />
            <path
                d="M-18-56Q-23-28-17 0H17Q23-28 18-56z"
                fill={tinted('#3f6b4e')}
            />
            <path
                d="M-19.6-44Q0-41 19.6-44V-40.5Q0-37.5-20-40.5zM-19.4-15Q0-12 19.4-15V-11.5Q0-8.5-18.9-11.5zM-21-60H21V-54H-21z"
                fill={tinted('#2d5039')}
            />
            <rect
                {...WINDOW}
                rx={3}
                fill={tinted('#1d2f2a')}
            />
            {water > 0 ? (
                <rect
                    x={WINDOW.x + 1.5}
                    y={WINDOW.y + WINDOW.height - water}
                    width={WINDOW.width - 3}
                    height={water}
                    rx={1.5}
                    fill={tinted('#58b4f0')}
                />
            ) : null}
            {level === undefined ? (
                <>
                    <path
                        d="M-3.2-31.4q0-3.4 3.2-3.4t3.2 3q0 2-2 3-1.2.7-1.2 2"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth={1.9}
                        strokeLinecap="round"
                    />
                    <path
                        d={spot(0, -23.6, 1.3)}
                        fill="#ffffff"
                    />
                </>
            ) : null}
            <LyingSnow d="M-22-59Q-20-68-8-67 4-71 13-66 22-65 22-59z" />
        </g>
    );
}

/**
 * The sprinkler of a bed, with its water.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/Sprinkler
 * @remarks
 * In a `Drawing`, from the upper left corner of the bed's box at 0/0. Full water is water the valve reports. While the
 * valve is told something, or does not answer, the water is pale: it may be running. A valve that reports closed, and
 * one nobody knows anything of, has the sprinkler alone; what is known stands on the plate and is read aloud.
 */
import type { ReactElement } from 'react';

import { tinted } from '@/widgets/families/house/shared/drawing/dayPhase';
import { path } from '@/widgets/families/house/shared/drawing/pathText';
import type { WaterStatus } from '@/widgets/families/house/shared/waterStatus';

/** How high the water rises and how far it reaches to a side, in shares of the width of the bed. */
const JET = { height: 62, reach: 0.56 } as const;

/** Where the jets come down, in shares of the reach. */
const JETS = [-1, -0.72, -0.42, -0.14, 0.14, 0.42, 0.72, 1] as const;

/** How clearly the water is seen by where it stands; none is drawn where it does not run. */
const WATER: Readonly<Partial<Record<WaterStatus['kind'], number>>> = {
    running: 1,
    opening: 0.45,
    closing: 0.45,
    unclear: 0.45,
};

/**
 * The sprinkler.
 *
 * @param props - Component props.
 * @param props.width - The width of the bed.
 * @param props.water - Where its water stands.
 * @returns The sprinkler; nothing for a bed without a valve.
 */
export default function Sprinkler({
    width,
    water,
}: {
    width: number;
    water: WaterStatus['kind'];
}): ReactElement | null {
    if (water === 'none') {
        return null;
    }
    const reach = width * JET.reach;
    const clear = WATER[water];
    return (
        <g
            data-garden-water={water}
            transform={`translate(${width / 2} -4)`}
        >
            {clear ? (
                <g opacity={clear}>
                    <ellipse
                        cy={10}
                        rx={reach * 1.05}
                        ry={7}
                        fill="#bfe4ff"
                        opacity={0.34}
                    />
                    <path
                        className={water === 'running' ? 'house-water' : undefined}
                        d={JETS.map(
                            to =>
                                path`M0 0Q${reach * to * 0.5} ${-JET.height * (1.75 - Math.abs(to) * 0.55)} ${reach * to} 9`,
                        ).join('')}
                        fill="none"
                        stroke="#e4f4ff"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeDasharray="5 7"
                    />
                </g>
            ) : null}
            <path
                d="M-2 8V-1h4v9z"
                fill={tinted('#2b3547')}
            />
        </g>
    );
}

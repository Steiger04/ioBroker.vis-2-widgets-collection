/**
 * The balcony of the drawn flat, with what its room shows. Its floor and its railing belong to the wall (`Building`).
 *
 * @module widgets/families/house/shared/drawing/Balcony
 * @remarks
 * Drawn from its upper left corner at 0/0: where the window behind it ends. The string of lights hangs between two
 * posts above the railing, its door stands at the end of the window.
 */
import type { ReactElement } from 'react';

import { ink } from './dayPhase';
import { DoorLeaf, Garland, isLit, OutdoorSmoke, type Bulb, type OutdoorLook } from './outdoorParts';
import { usePaint } from './paints';
import { path } from './pathText';

/** How high above the floor the string hangs, and how far its posts reach above it. */
const STRING = { up: 26, post: 4, bulb: 12 } as const;

/** Props of {@link Balcony}. */
export interface BalconyProps extends OutdoorLook {
    readonly width: number;
    readonly height: number;
}

/**
 * The balcony.
 *
 * @param props - Component props, see {@link BalconyProps}.
 * @param props.width - Its width.
 * @param props.height - From the end of the window to its lower edge.
 * @param props.hasLamp - Whether its room has a lamp.
 * @param props.window - How open its door is.
 * @returns What stands on it.
 */
export default function Balcony({ width: w, height: h, hasLamp, ...look }: BalconyProps): ReactElement {
    const paint = usePaint();
    const lit = isLit(look);
    const ends = [3, w - 3] as const;
    const count = Math.floor((ends[1] - ends[0]) / STRING.bulb);
    const step = (ends[1] - ends[0]) / count;
    return (
        <>
            <ellipse
                className="house-fade"
                cx={w / 2}
                cy={-STRING.up + 10}
                rx={w * 0.66}
                ry={34}
                fill={paint('glow')}
                opacity={lit ? 1 : 0}
            />
            {look.smoke === 'smoke' ? (
                <OutdoorSmoke
                    x={w / 2}
                    y={0}
                    rx={w * 0.8}
                    ry={58}
                />
            ) : null}
            <DoorLeaf
                window={look.window}
                x={w - 14}
                y={h - 15}
                width={22}
                height={62}
            />
            {hasLamp ? (
                <>
                    <path
                        d={ends.map(x => path`M${x} ${-STRING.up - STRING.post}V${h - 10}`).join('')}
                        stroke={ink('frame')}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                    />
                    <Garland
                        cord={path`M${ends[0]} ${-STRING.up}` + path`q${step / 2} 8 ${step} 0`.repeat(count)}
                        bulbs={Array.from({ length: count }, (_, index): Bulb => [
                            ends[0] + (index + 0.5) * step,
                            -STRING.up + 5,
                        ])}
                        size={2.2}
                        lit={lit}
                    />
                </>
            ) : null}
        </>
    );
}

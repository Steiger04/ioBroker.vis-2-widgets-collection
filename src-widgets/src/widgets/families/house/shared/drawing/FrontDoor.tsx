/**
 * The front door of the drawn house.
 *
 * @module widgets/families/house/shared/drawing/FrontDoor
 * @remarks
 * Drawn around the middle of its sill at 0/0, in a `Drawing`. An unlocked lock gleams.
 */
import type { ReactElement } from 'react';

import { ink } from './dayPhase';
import LyingSnow from './LyingSnow';
import { usePaint } from './paints';
import { path } from './pathText';

/** The gleam of an unlocked lock. */
function Gleam({ x, y, unlocked }: { x: number; y: number; unlocked: boolean }): ReactElement {
    const paint = usePaint();
    return (
        <g
            className="house-fade"
            opacity={unlocked ? 1 : 0}
        >
            <circle
                cx={x}
                cy={y}
                r={17}
                fill={paint('glow')}
            />
            <circle
                cx={x}
                cy={y}
                r={7}
                fill="none"
                stroke="#ffd88f"
                strokeWidth={3}
            />
        </g>
    );
}

/** Props of {@link FrontDoor}. */
export interface FrontDoorProps {
    /** Its height. */
    readonly height: number;
    readonly unlocked: boolean;
}

/**
 * The door of a house of its own, with the wreath of the season.
 *
 * @param props - Component props, see {@link FrontDoorProps}.
 * @param props.height - Its height.
 * @param props.unlocked - Whether its lock is open.
 * @returns The door.
 */
export default function FrontDoor({ height: h, unlocked }: FrontDoorProps): ReactElement {
    return (
        <>
            <path
                d={path`M-36 0v${-h - 7}h72V0z`}
                fill={ink('frame')}
            />
            <path
                d={path`M-29 0v${-h}h58V0z`}
                fill={ink('door')}
            />
            <path
                d={path`M-22-8v${60 - h}h44v${h - 60}zM-22 ${44 - h}v-36h44v36z`}
                fill="none"
                stroke="rgba(0, 0, 0, 0.28)"
                strokeWidth={2.5}
            />
            <circle
                cy={26 - h}
                r={15}
                fill="none"
                stroke={ink('wreath')}
                strokeWidth={8}
            />
            <circle
                cy={41 - h}
                r={4}
                fill={ink('berry')}
            />
            <circle
                cx={21}
                cy={-h * 0.46}
                r={3.4}
                fill="#e8d7b0"
            />
            <Gleam
                x={21}
                y={-h * 0.46}
                unlocked={unlocked}
            />
            <path
                d="M-41 0h82v9h10v9h-102v-9h10z"
                fill={ink('base')}
            />
            <LyingSnow d="M-41 1q6-7 18-5h24q22 3 40 4zM-51 11q4-7 10-4v3zM41 9q9-5 10 2z" />
        </>
    );
}

/**
 * The entrance of a block of flats: two leaves of glass.
 *
 * @param props - Component props.
 * @param props.unlocked - Whether its lock is open.
 * @returns The entrance.
 */
export function Entrance({ unlocked }: { unlocked: boolean }): ReactElement {
    return (
        <>
            <path
                d="M-38 0v-94h76V0z"
                fill={ink('frame')}
            />
            <path
                d="M-31 0v-87h30V0zM1 0v-87h30V0z"
                fill={ink('door')}
            />
            <path
                d="M-25-14v-66h18v66zM7-14v-66h18v66z"
                fill={ink('neighbour')}
            />
            <path
                d="M-48-96h96v-9h-96z"
                fill={ink('roof')}
            />
            <LyingSnow d="M-50-104q2-9 14-8 40-5 70 0 14-1 16 8z" />
            <circle
                cy={-44}
                r={3.4}
                fill="#e8d7b0"
            />
            <Gleam
                x={0}
                y={-44}
                unlocked={unlocked}
            />
        </>
    );
}

/**
 * A robotic mower and its station, drawn.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/Mower
 * @remarks
 * In a `Drawing`, its wheels at the height 0 and its nose to the right. What it does is seen on the mower itself, so it
 * is told from the other states without its motion and without the text beside it. One nobody knows anything of is pale
 * and has a question mark. Where it stands is the picture's to say (`GardenMowers`).
 */
import type { ReactElement } from 'react';

import { ink, tinted } from '@/widgets/families/house/shared/drawing/dayPhase';
import LyingSnow from '@/widgets/families/house/shared/drawing/LyingSnow';
import { usePaint } from '@/widgets/families/house/shared/drawing/paints';
import { spot } from '@/widgets/families/house/shared/drawing/pathText';
import type { MowerState } from '@/widgets/families/house/shared/mowerSituation';

/** What is drawn of a mower: its state, or that nobody knows it. */
export type MowerLook = MowerState | 'unknown';

/** The colours of its hood with the stripe on it; one that is off has lost them. */
const HOOD = { on: ['#e9edf2', '#ef7d2a'], off: ['#a9b1bb', '#87807b'] } as const;

/** The light at its nose by what it does; none is lit on one that is off, or that nobody knows. */
const LIGHTS: Readonly<Partial<Record<MowerLook, string>>> = {
    mowing: '#8ff0b5',
    returning: '#8ff0b5',
    docked: '#8ff0b5',
    ready: '#8ff0b5',
    paused: '#ffc35c',
    stuck: '#ff5a46',
};

/** The grass that flies behind it. */
const CUTTINGS = 'M-29-5l-9-6M-31-2l-12-1M-29-9l-5-8M-37-4l-8-5M-35-13l-7-4';

/** A sign above its nose, so it stays clear of the plate. */
const Sign = ({ children, fill }: { children: ReactElement; fill: string }): ReactElement => (
    <g transform="translate(31 -20)">
        <circle
            r={9.5}
            fill={fill}
        />
        {children}
    </g>
);

/**
 * The mower.
 *
 * @param props - Component props.
 * @param props.look - What it does.
 * @returns The mower.
 */
export default function Mower({ look }: { look: MowerLook }): ReactElement {
    const paint = usePaint();
    const stuck = look === 'stuck';
    const [hood, stripe] = HOOD[look === 'off' ? 'off' : 'on'];
    const light = LIGHTS[look];
    const body = (
        <>
            <ellipse
                cy={1}
                rx={27}
                ry={4}
                fill="#0b2347"
                opacity={0.22}
            />
            <path
                d="M-25-4Q-26-15-12-17.5L6-18.5Q22-17 26-4z"
                fill={tinted(hood)}
            />
            <path
                d="M-25-4Q-25.5-9-21-13L18-13Q24-9 26-4z"
                fill={tinted('#39424f')}
            />
            <path
                d="M-8-18.3L5-18.8Q12-18 16-14H-12z"
                fill={tinted(stripe)}
            />
            <path
                d={spot(-14, -5, 7.5) + spot(17, -3, 4.5)}
                fill={tinted('#1b222d')}
            />
            <path
                d={spot(-14, -5, 3)}
                fill={tinted('#8794a3')}
            />
            <path
                d={spot(22, -9, 1.9)}
                // A light does not darken with the evening.
                fill={light ?? tinted('#59636f')}
            />
        </>
    );
    return (
        <>
            {stuck ? (
                // Still: only smoke goes on pulsing.
                <circle
                    cy={-10}
                    r={52}
                    fill={paint('alarm')}
                    opacity={0.75}
                />
            ) : null}
            <g
                transform={stuck ? 'rotate(-13)' : undefined}
                opacity={look === 'unknown' ? 0.5 : undefined}
            >
                {body}
            </g>
            {stuck ? (
                <path
                    d="M12 4q9-9 22-6 11 2 11 8H10z"
                    fill={tinted('#8a6a4a')}
                />
            ) : null}
            {look === 'mowing' ? (
                <path
                    d={CUTTINGS}
                    stroke={ink('leafLight')}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                />
            ) : null}
            {look === 'paused' ? (
                <Sign fill="#ffc35c">
                    <path
                        d="M-4.5-5h3V5h-3zM1.5-5h3V5h-3z"
                        fill="#14181e"
                    />
                </Sign>
            ) : null}
            {look === 'unknown' ? (
                <Sign fill="#14181e">
                    <>
                        <path
                            d="M-3.2-2.4q0-3.4 3.2-3.4t3.2 3q0 2-2 3-1.2.7-1.2 2"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth={1.9}
                            strokeLinecap="round"
                        />
                        <path
                            d={spot(0, 5.4, 1.3)}
                            fill="#ffffff"
                        />
                    </>
                </Sign>
            ) : null}
        </>
    );
}

/**
 * The station a mower charges in; the mower stands in front of it.
 *
 * @returns The station.
 */
export const MowerStation = (): ReactElement => (
    <g data-garden-station="">
        <path
            d="M-30 2h62l-3-4h-56z"
            fill={tinted('#59636f')}
        />
        <path
            d="M26 0h9v-30q0-4-4.5-4t-4.500 4z"
            fill={tinted('#39424f')}
        />
        <path
            d="M28.500-26h4v7h-4z"
            fill="#5fd18b"
        />
        <LyingSnow d="M24-33q1-6 6.500-6t6.500 6z" />
    </g>
);

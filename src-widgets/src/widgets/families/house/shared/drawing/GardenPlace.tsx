/**
 * The garden beside the drawn house: a raised bed on the lawn, with what its room shows.
 *
 * @module widgets/families/house/shared/drawing/GardenPlace
 * @remarks
 * The place a room has, not the land around the house (`Garden`). Drawn from its left end at 0, the lawn before it at
 * 0. The bed is the place itself and always there; the lights along the path, the gate and the smoke are the devices'.
 * Left of the bed the lawn is kept free.
 */
import { memo, type ReactElement } from 'react';

import { tinted } from './dayPhase';
import { isLit, OutdoorSmoke, PathLights, type OutdoorLook } from './outdoorParts';
import { path } from './pathText';
import RaisedBed, { Tomatoes } from './RaisedBed';

/** The bed: its size, and how far back it stands. */
const BED = { width: 118, height: 17, back: 38 } as const;

/** How far the path with its lights is away from each end of the bed. */
const PATH = 22;

/** How far from its right end the garden has its last light. */
const END = 14;

/** The gate in the fence at the back, between its two posts. */
const GATE = { x: 18, back: 43, width: 25, height: 34, pickets: 5 } as const;

/** Where the leaf of the gate points from its post: along the fence, and towards the viewer. */
const SWUNG = { closed: [1, 0], tilted: [0.82, 0.4], open: [-0.62, 0.5] } as const;

/** A gate that says how open it is; nothing where nobody knows. */
function Gate({ window: leaf }: Pick<OutdoorLook, 'window'>): ReactElement | null {
    if (!leaf) {
        return null;
    }
    const { width: w, height: h, pickets } = GATE;
    const [along, forward] = SWUNG[leaf];
    const at = (share: number): readonly [x: number, y: number] => [w * along * share, w * forward * share];
    const [endX, endY] = at(1);
    return (
        <g
            data-house-leaf={leaf}
            transform={`translate(${GATE.x} ${-GATE.back})`}
            stroke={tinted('#f3ecdd')}
            strokeLinecap="round"
        >
            <path
                d={path`M-3 0v${-h - 5}M${w + 3} 0v${-h - 5}`}
                stroke={tinted('#8a5f3d')}
                strokeWidth={4.4}
            />
            <path
                d={
                    path`M0 -8L${endX} ${endY - 8}M0 ${8 - h}L${endX} ${endY + 8 - h}` +
                    Array.from({ length: pickets }, (_, index) => {
                        const [x, y] = at((index + 0.5) / pickets);
                        return path`M${x} ${y - 2}v${4 - h}`;
                    }).join('')
                }
                strokeWidth={2.4}
            />
        </g>
    );
}

/** The bed, which no report of a device changes. */
const Bed = memo(function Bed(): ReactElement {
    return (
        <RaisedBed
            width={BED.width}
            height={BED.height}
        >
            <Tomatoes width={BED.width} />
        </RaisedBed>
    );
});

/** Props of {@link GardenPlace}. */
export interface GardenPlaceProps extends OutdoorLook {
    /** How wide it is. */
    readonly width: number;
}

/**
 * The garden of a room.
 *
 * @param props - Component props, see {@link GardenPlaceProps}.
 * @param props.width - How wide it is.
 * @param props.hasLamp - Whether its room has a lamp.
 * @returns The garden.
 */
export default function GardenPlace({ width, hasLamp, ...look }: GardenPlaceProps): ReactElement {
    const right = width - END;
    const bed = right - PATH - BED.width;
    return (
        <>
            <Gate window={look.window} />
            <g transform={`translate(${bed} ${-BED.back})`}>
                <Bed />
            </g>
            {hasLamp ? (
                <PathLights
                    feet={[
                        [bed - PATH, -4],
                        [right, -4],
                    ]}
                    lit={isLit(look)}
                />
            ) : null}
            {look.smoke === 'smoke' ? (
                <OutdoorSmoke
                    x={bed + BED.width / 2}
                    y={-58}
                    rx={BED.width * 0.85}
                    ry={62}
                />
            ) : null}
        </>
    );
}

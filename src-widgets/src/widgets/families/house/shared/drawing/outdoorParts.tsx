/**
 * What a place outside the walls shows of its room: a string of lights or lights along a path, the leaf of its door,
 * smoke.
 *
 * @module widgets/families/house/shared/drawing/outdoorParts
 * @remarks
 * The counterpart of `RoomWindow` where there is no window to look into. Only what the room has is drawn: no lamp, no
 * lights; a closed door lies in the wall and is not seen.
 */
import type { ReactElement } from 'react';

import type { WaterStatus } from '../waterStatus';
import { tinted } from './dayPhase';
import LyingSnow from './LyingSnow';
import type { MowerLook } from './Mower';
import { usePaint } from './paints';
import { path, spot } from './pathText';
import type { RoomLook } from './RoomWindow';

/** What a place outside shows. */
export interface OutdoorLook extends RoomLook {
    /** Whether the room has a lamp. */
    readonly hasLamp: boolean;
    /** The water of its bed that is to be seen, by where it stands; only a garden has any. */
    readonly water?: WaterStatus['kind'];
    /** What its mower does; only a garden has one. */
    readonly mower?: MowerLook;
}

/**
 * Whether light is to be seen: smoke outshines it.
 *
 * @param look - What the place shows.
 * @param look.light - Its light.
 * @param look.smoke - Its smoke.
 * @returns Whether it is.
 */
export const isLit = ({ light, smoke }: RoomLook): boolean => light === 'on' && smoke !== 'smoke';

/** Where a bulb hangs. */
export type Bulb = readonly [x: number, y: number];

/** Props of {@link Garland}. */
export interface GarlandProps {
    /** The path of its cord. */
    readonly cord: string;
    readonly bulbs: readonly Bulb[];
    /** Half the width of a bulb that is off. */
    readonly size: number;
    readonly lit: boolean;
}

/**
 * A string of lights.
 *
 * @param props - Component props, see {@link GarlandProps}.
 * @param props.cord - Its cord.
 * @param props.bulbs - Where its bulbs hang.
 * @param props.size - How large they are.
 * @param props.lit - Whether they burn.
 * @returns The string.
 */
export function Garland({ cord, bulbs, size, lit }: GarlandProps): ReactElement {
    const paint = usePaint();
    return (
        <g data-house-garland={lit ? 'on' : 'off'}>
            <path
                d={cord}
                fill="none"
                stroke="#1d2b45"
                strokeWidth={1.3}
                opacity={0.75}
            />
            <path
                d={bulbs.map(([x, y]) => spot(x, y, size)).join('')}
                fill="#dfe6ee"
                opacity={0.85}
            />
            <g
                className="house-fade"
                opacity={lit ? 1 : 0}
            >
                {bulbs.map(([x, y]) => (
                    <circle
                        key={x}
                        cx={x}
                        cy={y}
                        r={size * 5}
                        fill={paint('glow')}
                    />
                ))}
                <path
                    d={bulbs.map(([x, y]) => spot(x, y, size * 1.4)).join('')}
                    fill="#ffe9b8"
                />
            </g>
        </g>
    );
}

/** How large a light of the path is drawn. */
const PATH_LIGHT = 1.15;

/** Props of {@link PathLights}. */
export interface PathLightsProps {
    /** Where the foot of each stands. */
    readonly feet: readonly (readonly [x: number, y: number])[];
    readonly lit: boolean;
}

/**
 * Lights along a path.
 *
 * @param props - Component props, see {@link PathLightsProps}.
 * @param props.feet - Where they stand.
 * @param props.lit - Whether they burn.
 * @returns The lights.
 */
export function PathLights({ feet, lit }: PathLightsProps): ReactElement {
    const paint = usePaint();
    const shining = { className: 'house-fade', opacity: lit ? 1 : 0 };
    return (
        <g data-house-path-lights={lit ? 'on' : 'off'}>
            {feet.map(([x, y]) => (
                <g
                    key={x}
                    transform={`translate(${x} ${y}) scale(${PATH_LIGHT})`}
                >
                    <g {...shining}>
                        <ellipse
                            cy={1}
                            rx={38}
                            ry={9}
                            fill="#ffd07a"
                            opacity={0.6}
                        />
                        <circle
                            cy={-24}
                            r={34}
                            fill={paint('glow')}
                        />
                    </g>
                    <path
                        d="M-2 0h4v-20h-4zM-9-29h18l-4-5h-10z"
                        fill={tinted('#2b3547')}
                    />
                    <path
                        d="M-6-20h12v-9h-12z"
                        fill={tinted('#93a0ae')}
                    />
                    <path
                        d="M-6-20h12v-9h-12z"
                        fill="#ffe3a0"
                        {...shining}
                    />
                    <LyingSnow d="M-9-30q2-7 9-7t9 7z" />
                </g>
            ))}
        </g>
    );
}

/** Props of {@link DoorLeaf}. */
export interface DoorLeafProps {
    readonly window: RoomLook['window'];
    /** Where its foot stands in the wall; it swings to the right. */
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/**
 * The leaf of the door to the outside, seen from its edge: swung out, or tilted.
 *
 * @param props - Component props, see {@link DoorLeafProps}.
 * @param props.window - How open it is.
 * @param props.x - Where it hangs.
 * @param props.y - Its foot.
 * @param props.width - How far it swings out.
 * @param props.height - How high it is.
 * @returns The leaf; nothing while it is closed, or nobody knows.
 */
export function DoorLeaf({ window: leaf, x, y, width: w, height: h }: DoorLeafProps): ReactElement | null {
    if (leaf !== 'open' && leaf !== 'tilted') {
        return null;
    }
    return (
        <g
            data-house-leaf={leaf}
            transform={`translate(${x} ${y})`}
        >
            <path
                d={leaf === 'open' ? path`M0 ${-h}L${w} ${9 - h}V10L0 0z` : path`M0 0L${w * 0.5} ${4 - h}L0 ${-h}z`}
                fill="rgba(170, 220, 250, 0.42)"
                stroke="#e8f4ff"
                strokeWidth={4}
                strokeLinejoin="round"
            />
        </g>
    );
}

/** Props of {@link OutdoorSmoke}. */
export interface OutdoorSmokeProps {
    /** Its middle. */
    readonly x: number;
    readonly y: number;
    readonly rx: number;
    readonly ry: number;
}

/**
 * Smoke in the open: the red of every alarm of the drawing.
 *
 * @param props - Component props, see {@link OutdoorSmokeProps}.
 * @param props.x - Its middle.
 * @param props.y - Its middle.
 * @param props.rx - Half its width.
 * @param props.ry - Half its height.
 * @returns The smoke.
 */
export function OutdoorSmoke({ x, y, rx, ry }: OutdoorSmokeProps): ReactElement {
    const at = { cx: x, cy: y, rx, ry, fill: usePaint()('alarm') };
    return (
        <>
            {/* There is no pane that stays red while it pulses. */}
            <ellipse
                {...at}
                opacity={0.6}
            />
            <ellipse
                className="house-pulse"
                {...at}
            />
        </>
    );
}

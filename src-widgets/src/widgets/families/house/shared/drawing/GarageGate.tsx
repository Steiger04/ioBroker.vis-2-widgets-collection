/**
 * The garage beside the drawn house: its gate stands for the window of the room.
 *
 * @module widgets/families/house/shared/drawing/GarageGate
 * @remarks
 * Drawn from its upper left corner at 0/0, in a `Drawing`. Its light shows in the panes of the gate's upper row. Open
 * is the gate pushed up, tilted a gap above the ground.
 */
import type { ReactElement } from 'react';

import { ink } from './dayPhase';
import { usePaint } from './paints';
import { path } from './pathText';
import type { Rect } from './places';
import type { RoomLook } from './RoomWindow';

/** The wall beside the gate and above it. */
const JAMB = 16;
const LINTEL = 28;
const ROWS = 4;
const PANES = 4;

/** How far the gate is pushed up, in shares of its height. */
const RAISED = { closed: 0, tilted: 0.3, open: 0.8 } as const;

/** The car behind the gate, its wheels on the ground. */
const Car = ({ width, height }: { width: number; height: number }): ReactElement => (
    <g transform={`translate(0 ${height})`}>
        <path
            d={path`M12-6v-22q0-5 6-6l8-16q2-4 7-4h${width - 66}q5 0 7 4l8 16q6 1 6 6v22z`}
            fill="#7d2b2b"
        />
        <path
            d={path`M30-35l6-13h${width - 72}l6 13z`}
            fill="#26384f"
        />
        <path
            d={path`M16-26h12v7h-12zM${width - 28}-26h12v7h-12z`}
            fill="#ff7a5c"
        />
    </g>
);

/** Props of {@link GarageGate}. */
export interface GarageGateProps extends RoomLook {
    readonly garage: Rect;
}

/**
 * The gate of the garage.
 *
 * @param props - Component props, see {@link GarageGateProps}.
 * @param props.garage - The garage it belongs to.
 * @param props.light - The light behind it.
 * @param props.window - How open it is.
 * @param props.smoke - Smoke behind it.
 * @returns The gate.
 */
export default function GarageGate({ garage, light, window: gate, smoke }: GarageGateProps): ReactElement {
    const paint = usePaint();
    const width = garage.width - 2 * JAMB;
    const height = garage.height - LINTEL;
    const row = height / ROWS;
    const pane = (width - 8) / PANES;
    const alarm = smoke === 'smoke';
    const lit = light === 'on' && !alarm;
    const fade = { className: 'house-fade', opacity: lit ? 1 : 0 };
    const panes = (fill: string): ReactElement[] =>
        Array.from({ length: PANES }, (_, index) => (
            <rect
                key={index}
                x={7 + index * pane}
                y={4}
                width={pane - 6}
                height={row - 10}
                fill={fill}
            />
        ));
    return (
        <>
            <ellipse
                cx={garage.width / 2}
                cy={LINTEL + row / 2}
                rx={garage.width * 0.62}
                ry={row * 2.2}
                fill={paint('glow')}
                {...fade}
            />
            {alarm ? (
                <ellipse
                    className="house-pulse"
                    cx={garage.width / 2}
                    cy={garage.height * 0.6}
                    rx={garage.width}
                    ry={garage.height}
                    fill={paint('alarm')}
                />
            ) : null}
            <svg
                x={JAMB}
                y={LINTEL}
                width={width}
                height={height}
            >
                <rect
                    width={width}
                    height={height}
                    fill="#0a1830"
                />
                <rect
                    width={width}
                    height={height}
                    fill={paint('lit')}
                    {...fade}
                />
                <Car
                    width={width}
                    height={height}
                />
                <g
                    className="house-gate"
                    style={{ transform: `translateY(${-height * RAISED[gate ?? 'closed']}px)` }}
                >
                    <rect
                        width={width}
                        height={height}
                        fill={ink('roof')}
                    />
                    {Array.from({ length: ROWS }, (_, index) => (
                        <rect
                            key={index}
                            y={index * row}
                            width={width}
                            height={row - 2}
                            fill={ink('gate')}
                        />
                    ))}
                    {panes(ink('glass'))}
                    <g {...fade}>{panes(paint('lit'))}</g>
                </g>
                {alarm ? (
                    <rect
                        width={width}
                        height={height}
                        fill="#ff3b28"
                    />
                ) : null}
            </svg>
        </>
    );
}

/**
 * The window of a room as it is drawn: its light, how open it is, and smoke behind it.
 *
 * @module widgets/families/house/shared/drawing/RoomWindow
 * @remarks
 * Drawn from its upper left corner at 0/0, in a `Drawing`. What is not known is drawn as a dark, closed window; the
 * caller says beside it that nobody knows. Smoke outshines the light.
 */
import type { ReactElement } from 'react';

import type { RoomSituation } from '../roomSituations';
import { ink } from './dayPhase';
import LyingSnow from './LyingSnow';
import { usePaint } from './paints';
import { path } from './pathText';
import type { WindowShape } from './places';
import RoomInterior from './RoomInterior';

/** What a room shows in the drawing. */
export type RoomLook = Pick<RoomSituation, 'light' | 'window' | 'smoke'>;

/** The night behind an open window. */
const DARK = '#06142c';
const SASH = { stroke: '#e8f4ff', strokeLinejoin: 'round' } as const;

/** The window when it is closed: the bars between its panes and, on a tall one, the crossbar. */
function Bars({ width, height, panes, make }: WindowShape): ReactElement {
    const upright = Array.from(
        { length: panes - 1 },
        (_, index) => path`M${(width * (index + 1)) / panes} 0v${height}`,
    ).join('');
    return (
        <g
            fill="none"
            stroke={ink('frame')}
            strokeWidth={4}
        >
            {upright ? <path d={upright} /> : null}
            {make === 'pane' ? (
                <path
                    d={path`M0 ${height * 0.32}h${width}`}
                    strokeWidth={2.5}
                />
            ) : null}
        </g>
    );
}

/** The sash of an open window, swung out or tilted, with the dark gap it leaves. */
function Sash({ shape: { width: w, height: h, make }, open }: { shape: WindowShape; open: boolean }): ReactElement {
    if (make === 'low') {
        return (
            <>
                <path
                    d={path`M0 0h${w}v${open ? h : 7}H0z`}
                    fill={DARK}
                    opacity={0.7}
                />
                <path
                    d={open ? path`M0 0L-7-13H${w + 7}L${w} 0z` : path`M-6 8H${w + 6}L${w} ${h}H0z`}
                    fill="rgba(170, 220, 250, 0.42)"
                    strokeWidth={4}
                    {...SASH}
                />
            </>
        );
    }
    return (
        <>
            <path
                d={path`M0 0h${w}v7H0z`}
                fill={DARK}
            />
            {open ? (
                <>
                    {make === 'pane' ? (
                        <path
                            className="house-curtain"
                            d={path`M3 0h${w * 0.34}q6 ${h * 0.5} -3 ${h * 0.92}q${-w * 0.1} 9 ${-w * 0.17} 0t${-w * 0.17} 0z`}
                            fill="#f2f8ff"
                            opacity={0.86}
                        />
                    ) : null}
                    <path
                        d={
                            make === 'narrow'
                                ? // It swings away from the door it stands beside.
                                  path`M${w}-3l14 8V${h + 11}L${w} ${h + 3}z`
                                : path`M0-3L${-w * 0.36} 7V${h + 14}L0 ${h + 3}z`
                        }
                        fill="rgba(170, 220, 250, 0.42)"
                        strokeWidth={4}
                        {...SASH}
                    />
                </>
            ) : (
                <path
                    d={path`M-7 10H${w + 7}L${w} ${h}H0z`}
                    fill="rgba(170, 220, 250, 0.3)"
                    strokeWidth={4.5}
                    {...SASH}
                />
            )}
            {make === 'pane' ? (
                <path
                    className="house-air"
                    d={path`M${w * 0.5} ${h * 0.2}q18-20 36-8t40-10M${w * 0.56} ${h * 0.42}q20-16 36-5t44-8`}
                    fill="none"
                    stroke="#bfeaff"
                    strokeWidth={2.6}
                    strokeLinecap="round"
                />
            ) : null}
        </>
    );
}

/** Props of {@link RoomWindow}. */
export interface RoomWindowProps extends RoomLook {
    readonly shape: WindowShape;
}

/**
 * The window of a room.
 *
 * @param props - Component props, see {@link RoomWindowProps}.
 * @param props.shape - How it is made.
 * @param props.light - The light behind it.
 * @param props.window - How open it is.
 * @param props.smoke - Smoke behind it.
 * @returns The window.
 */
export default function RoomWindow({ shape, light, window: sash, smoke }: RoomWindowProps): ReactElement {
    const paint = usePaint();
    const { width: w, height: h, make, interior } = shape;
    const low = make === 'low';
    const alarm = smoke === 'smoke';
    const lit = light === 'on' && !alarm;
    const ajar = sash === 'open' || sash === 'tilted';
    return (
        <>
            <ellipse
                className="house-fade"
                cx={w / 2}
                cy={h / 2}
                rx={w * 1.15}
                ry={h * (low ? 2.4 : 1.25)}
                fill={paint('glow')}
                opacity={lit ? 1 : 0}
            />
            {alarm ? (
                <ellipse
                    className="house-pulse"
                    cx={w / 2}
                    cy={h / 2}
                    rx={Math.max(w * 1.9, 70)}
                    ry={low ? 92 : h * 1.8}
                    fill={paint('alarm')}
                />
            ) : null}
            <rect
                x={-5}
                y={-5}
                width={w + 10}
                height={h + 10}
                rx={2}
                fill={ink('frame')}
            />
            <svg
                width={w}
                height={h}
            >
                <rect
                    width={w}
                    height={h}
                    fill={ink('glass')}
                />
                <path
                    d={path`M0 ${h * 0.7}L${w * 0.45} 0h${w * 0.2}L0 ${h}z`}
                    fill={ink('shine')}
                />
                <g
                    className="house-fade"
                    opacity={lit ? 1 : 0}
                >
                    <rect
                        width={w}
                        height={h}
                        fill={paint('lit')}
                    />
                    <RoomInterior
                        interior={interior}
                        width={w}
                        height={h}
                    />
                </g>
                {alarm ? (
                    <rect
                        width={w}
                        height={h}
                        fill="#ff3b28"
                    />
                ) : null}
            </svg>
            {ajar ? (
                <Sash
                    shape={shape}
                    open={sash === 'open'}
                />
            ) : (
                <Bars {...shape} />
            )}
            <path
                d={path`M-9 ${h + 5}h${w + 18}v5H-9z`}
                fill={ink('frame')}
            />
            {low ? null : (
                <LyingSnow d={path`M-9 ${h + 5}q4-7 14-6 ${w * 0.4}-5 ${w * 0.6} 0 12-3 ${w * 0.4 - 5} 2 6 1 8 4z`} />
            )}
        </>
    );
}

/**
 * What is to be seen behind the lit window of a place.
 *
 * @module widgets/families/house/shared/drawing/RoomInterior
 * @remarks
 * Each interior fits a window of any size: its measures are shares of the pane, its things keep their size.
 */
import type { ReactElement } from 'react';

import { useDrawnOutside } from './outside';
import { path, spot } from './pathText';
import type { Interior } from './places';

const DARK = '#8a4d1c';
const WOOD = '#a85c28';
const PLANK = '#b8692a';
const CLOTH = '#fff6d8';
const FIGURE = '#6d3a17';
const GREEN = '#5b6b33';

/** Draws an interior into a pane of a size. */
type Draw = (w: number, h: number) => ReactElement;

/** A circle. */
const dot = (cx: number, cy: number, r: number, fill: string): ReactElement => (
    <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={fill}
    />
);

/** What stands in the corner of the living room: a plant, at Christmas the tree with its lights. */
function LivingCorner({ x, h }: { x: number; h: number }): ReactElement {
    return useDrawnOutside().christmas ? (
        <g data-house-christmas="">
            <path
                d={path`M${x} ${h * 0.12}l7 18h-4l8 17h-5l9 19h-30l9-19h-5l8-17h-4z`}
                fill={GREEN}
            />
            <path
                d={
                    spot(x, h * 0.1, 3) +
                    spot(x - 3, h * 0.42, 1.7) +
                    spot(x + 4, h * 0.5, 1.7) +
                    spot(x - 4, h * 0.66, 1.7) +
                    spot(x + 6, h * 0.7, 1.7)
                }
                fill={CLOTH}
            />
        </g>
    ) : (
        <>
            <path
                d={path`M${x} ${h * 0.66}q-3-20-15-24 12-1 14 11-1-20 3-27 5 9 3 27 4-13 14-12-12 5-15 25z`}
                fill={GREEN}
            />
            <path
                d={path`M${x - 9} ${h * 0.66}h17l-3 ${h * 0.34}h-11z`}
                fill={WOOD}
            />
        </>
    );
}

const INTERIORS: Readonly<Record<Interior, Draw>> = {
    kitchen: (w, h) => (
        <>
            <path
                d={path`M${w * 0.3} 0v${h * 0.26}M${w * 0.7} 0v${h * 0.26}`}
                stroke={DARK}
                strokeWidth={1.5}
            />
            <path
                d={path`M${w * 0.3 - 8} ${h * 0.36}q8-14 16 0zM${w * 0.7 - 8} ${h * 0.36}q8-14 16 0z`}
                fill={DARK}
            />
            <path
                d={path`M0 ${h * 0.8}h${w}v${h * 0.2}H0z`}
                fill={PLANK}
            />
            <path
                d={path`M${w * 0.12} ${h * 0.8}v-12h15v12zM${w * 0.55} ${h * 0.8}q-2-17 7-17t7 17zM${w * 0.8} ${h * 0.8}v-19h5v19z`}
                fill={DARK}
            />
        </>
    ),
    living: (w, h) => (
        <>
            <LivingCorner
                x={w * 0.74}
                h={h}
            />
            <path
                d={path`M6 ${h}V${h * 0.74}q0-8 8-8h${w * 0.38}q8 0 8 8V${h}z`}
                fill={WOOD}
            />
            <path
                d={path`M${w * 0.12} ${h * 0.16}h22v17h-22z`}
                fill="#d98a3c"
            />
        </>
    ),
    hall: (w, h) => (
        <>
            <path
                d={path`M3 ${h * 0.3}h${w - 6}`}
                stroke={DARK}
                strokeWidth={2}
            />
            <path
                d={path`M${w * 0.3} ${h * 0.3}q-7 26-4 40h12q2-22-5-40z`}
                fill={WOOD}
            />
        </>
    ),
    bath: (w, h) => (
        <>
            <path
                d={path`M${w * 0.1} ${h * 0.62}h${w * 0.5}`}
                stroke={DARK}
                strokeWidth={2.5}
            />
            <path
                d={path`M${w * 0.16} ${h * 0.62}v-13h6v13zM${w * 0.34} ${h * 0.62}v-18h5v18zM${w * 0.68} ${h * 0.18}h13v30h-13z`}
                fill={WOOD}
            />
        </>
    ),
    bedroom: (w, h) => (
        <>
            <path
                d={path`M${w * 0.62} ${h}V${h * 0.2}h${w * 0.4}V${h}z`}
                fill={PLANK}
            />
            <path
                d={path`M${w * 0.18} ${h * 0.62}h18l-5-15h-8z`}
                fill={CLOTH}
            />
            <path
                d={path`M${w * 0.28} ${h * 0.62}v${h * 0.4}`}
                stroke={DARK}
                strokeWidth={2}
            />
        </>
    ),
    children: (w, h) => (
        <>
            <path
                d={path`M0 5q${w / 2} 18 ${w} 0`}
                fill="none"
                stroke={DARK}
            />
            <path
                d={path`M${w * 0.14} 8l5 12 5-10zM${w * 0.36} 12l5 12 5-12zM${w * 0.58} 12l5 12 5-13z`}
                fill="#c24f3a"
            />
            <path
                d={path`M${w * 0.7} ${h}V${h * 0.5}l-7-5 3-5 11 4v${h * 0.22}h13V${h}h-4v-11h-9v11z`}
                fill={DARK}
            />
        </>
    ),
    study: (w, h) => (
        <>
            {dot(w * 0.34, h * 0.46, 8.5, FIGURE)}
            <path
                d={path`M${w * 0.34 - 17} ${h}q0-27 17-27t17 27z`}
                fill={FIGURE}
            />
            <path
                d={path`M${w * 0.62} ${h * 0.5}h23v17h-23zM${w * 0.62 + 10} ${h * 0.5 + 17}h3v9h-3z`}
                fill={DARK}
            />
            <path
                d={path`M0 ${h * 0.88}h${w}v${h * 0.12}H0z`}
                fill={WOOD}
            />
        </>
    ),
    laundry: (w, h) => (
        <>
            <rect
                x={w * 0.16}
                y={3}
                width={20}
                height={h}
                fill="#fff3d4"
            />
            {dot(w * 0.16 + 10, h * 0.62, 5.5, DARK)}
            <path
                d={path`M${w * 0.55} 0v8m8-8v12m8-12v7`}
                stroke={WOOD}
                strokeWidth={4}
            />
        </>
    ),
};

/**
 * An interior.
 *
 * @param props - Component props.
 * @param props.interior - Which one.
 * @param props.width - The width of the pane.
 * @param props.height - Its height.
 * @returns The things in the room.
 */
export default function RoomInterior({
    interior,
    width,
    height,
}: {
    interior: Interior;
    width: number;
    height: number;
}): ReactElement {
    return INTERIORS[interior](width, height);
}

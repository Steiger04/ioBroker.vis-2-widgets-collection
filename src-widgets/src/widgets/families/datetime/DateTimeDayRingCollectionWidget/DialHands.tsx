/**
 * The hour hand, the minute hand and the centre of the clock face.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/DialHands
 * @remarks
 * They read „now“ by the minute and jump each minute: the minute hand onto the next tick, the hour hand by half a
 * degree. Each is a slim stem that carries a strong rounded blade, over a faint shadow on the face. Drawn in the Werttext (`currentColor`: the widget's text colour, else what the frame gives). Without a time there are
 * none, and no centre either.
 */
import type { ReactElement } from 'react';

import { useNow } from '@/widgets/families/datetime/shared/now';
import { useOwnTextColour } from '@/widgets/families/datetime/shared/ownTextColour';
import { hourAngleOf, minuteAngleOf } from './dialAxis';
import type { DialLine } from './dialPlan';

/** Props of {@link DialHands}. */
export interface DialHandsProps {
    readonly diameter: number;
    readonly hour: DialLine;
    readonly minute: DialLine;
    /** The radius of the centre. */
    readonly centre: number;
}

/** A layer of the face, as large as it; in the widget's own text colour where one is set. */
export const layerOf = (
    diameter: number,
    color?: string,
): Pick<React.SVGProps<SVGSVGElement>, 'width' | 'height' | 'viewBox' | 'style' | 'aria-hidden'> => ({
    width: diameter,
    height: diameter,
    viewBox: `0 0 ${diameter} ${diameter}`,
    'aria-hidden': true,
    style: { position: 'absolute', inset: 0, overflow: 'visible', ...(color && { color }) },
});

/** Where the blade of a hand begins, as a part of its length from the centre, and how strong its stem is, at least 1 px. */
const BLADE = { from: 0.27, stem: 0.34 } as const;

/** The shadow the hands throw on the face: how far it falls down, as a part of the face, and how dark it is. */
const SHADOW = { down: 0.012, opacity: 0.26 } as const;

/**
 * The strokes of a hand with a blade, pointing up.
 *
 * @param middle - The centre of the face.
 * @param line - The hand.
 * @param line.length - How long it is.
 * @param line.width - How strong it is.
 * @returns The stem and the blade.
 */
const bladeOf = (middle: number, { length, width }: DialLine): ReactElement => (
    <>
        <line
            x1={middle}
            y1={middle}
            x2={middle}
            y2={middle - length * BLADE.from}
            stroke="currentColor"
            strokeWidth={Math.max(1, width * BLADE.stem)}
        />
        <line
            x1={middle}
            y1={middle - length * BLADE.from - width / 2}
            x2={middle}
            y2={middle - length + width / 2}
            stroke="currentColor"
            strokeWidth={width}
            strokeLinecap="round"
        />
    </>
);

/**
 * A hand: a line from the centre (or from behind it) upwards, turned by its angle.
 *
 * @param props - Component props.
 * @param props.name - Which hand it is.
 * @param props.middle - The centre of the face.
 * @param props.angle - Its angle, clockwise from the top.
 * @param props.line - How long and how strong it is.
 * @param props.hasBlade - Whether it is a blade on a stem; else one line.
 * @param props.tail - How far it reaches behind the centre.
 * @returns The hand.
 */
export function Hand({
    name,
    middle,
    angle,
    line,
    hasBlade = false,
    tail = 0,
}: {
    name: 'hour' | 'minute' | 'second';
    middle: number;
    angle: number;
    line: DialLine;
    hasBlade?: boolean;
    tail?: number;
}): ReactElement {
    return (
        <g
            data-datetime-hand={name}
            transform={`rotate(${angle} ${middle} ${middle})`}
        >
            {hasBlade ? (
                bladeOf(middle, line)
            ) : (
                <line
                    x1={middle}
                    y1={middle + tail}
                    x2={middle}
                    y2={middle - line.length}
                    stroke="currentColor"
                    strokeWidth={line.width}
                    strokeLinecap="round"
                />
            )}
        </g>
    );
}

/**
 * The two hands and the centre.
 *
 * @param props - See {@link DialHandsProps}.
 * @param props.diameter - The face's diameter.
 * @param props.hour - The hour hand.
 * @param props.minute - The minute hand.
 * @param props.centre - The radius of the centre.
 * @returns The hands, as large as the face; nothing without a time.
 */
export default function DialHands({ diameter, hour, minute, centre }: DialHandsProps): ReactElement | null {
    const now = useNow('minute');
    const color = useOwnTextColour();
    if (!now) {
        return null;
    }
    const middle = diameter / 2;

    const angles = { hour: hourAngleOf(now.at, now.zone), minute: minuteAngleOf(now.at, now.zone) };

    return (
        <svg {...layerOf(diameter, color)}>
            <g
                color="#000000"
                opacity={SHADOW.opacity}
                transform={`translate(0 ${SHADOW.down * diameter})`}
            >
                <g transform={`rotate(${angles.hour} ${middle} ${middle})`}>{bladeOf(middle, hour)}</g>
                <g transform={`rotate(${angles.minute} ${middle} ${middle})`}>{bladeOf(middle, minute)}</g>
            </g>
            <Hand
                name="hour"
                middle={middle}
                angle={angles.hour}
                line={hour}
                hasBlade
            />
            <Hand
                name="minute"
                middle={middle}
                angle={angles.minute}
                line={minute}
                hasBlade
            />
            <circle
                data-datetime-centre=""
                cx={middle}
                cy={middle}
                r={centre}
                fill="currentColor"
            />
        </svg>
    );
}

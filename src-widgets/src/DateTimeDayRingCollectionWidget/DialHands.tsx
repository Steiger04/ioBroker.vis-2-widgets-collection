/**
 * The hour hand, the minute hand and the centre of the clock face.
 *
 * @module DateTimeDayRingCollectionWidget/DialHands
 * @remarks
 * They read „now“ by the minute and jump each minute: the minute hand onto the next tick, the hour hand by half a
 * degree. Drawn in the Werttext (`currentColor`: the widget's text colour, else what the frame gives). Without a time there are
 * none, and no centre either.
 */
import type { ReactElement } from 'react';

import { useNow } from '../lib/datetime/now';
import { useOwnTextColour } from '../lib/datetime/ownTextColour';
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

/**
 * A hand: a line from the centre (or from behind it) upwards, turned by its angle.
 *
 * @param props - Component props.
 * @param props.name - Which hand it is.
 * @param props.middle - The centre of the face.
 * @param props.angle - Its angle, clockwise from the top.
 * @param props.line - How long and how strong it is.
 * @param props.tail - How far it reaches behind the centre.
 * @returns The hand.
 */
export function Hand({
    name,
    middle,
    angle,
    line,
    tail = 0,
}: {
    name: 'hour' | 'minute' | 'second';
    middle: number;
    angle: number;
    line: DialLine;
    tail?: number;
}): ReactElement {
    return (
        <g
            data-datetime-hand={name}
            transform={`rotate(${angle} ${middle} ${middle})`}
        >
            <line
                x1={middle}
                y1={middle + tail}
                x2={middle}
                y2={middle - line.length}
                stroke="currentColor"
                strokeWidth={line.width}
                strokeLinecap="round"
            />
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

    return (
        <svg {...layerOf(diameter, color)}>
            <Hand
                name="hour"
                middle={middle}
                angle={hourAngleOf(now.at, now.zone)}
                line={hour}
            />
            <Hand
                name="minute"
                middle={middle}
                angle={minuteAngleOf(now.at, now.zone)}
                line={minute}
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

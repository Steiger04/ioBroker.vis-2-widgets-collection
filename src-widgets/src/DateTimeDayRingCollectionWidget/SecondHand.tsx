/**
 * The second hand of the clock face.
 *
 * @module DateTimeDayRingCollectionWidget/SecondHand
 * @remarks
 * It reads „now“ by the second and jumps each second on the family's beat, without a transition; in the Werttext.
 * Without a time there is none.
 */
import type { ReactElement } from 'react';

import { useNow } from '../lib/datetime/now';
import { useOwnTextColour } from '../lib/datetime/ownTextColour';
import { secondAngleOf } from './dialAxis';
import { Hand, layerOf } from './DialHands';
import type { DialLine } from './dialPlan';

/** Props of {@link SecondHand}. */
export interface SecondHandProps {
    readonly diameter: number;
    readonly line: DialLine & { readonly tail: number };
}

/**
 * The second hand.
 *
 * @param props - See {@link SecondHandProps}.
 * @param props.diameter - The face's diameter.
 * @param props.line - How long and how strong it is, and how far it reaches behind the centre.
 * @returns The hand, as large as the face; nothing without a time.
 */
export default function SecondHand({ diameter, line }: SecondHandProps): ReactElement | null {
    const now = useNow('second');
    const color = useOwnTextColour();
    if (!now) {
        return null;
    }

    return (
        <svg {...layerOf(diameter, color)}>
            <Hand
                name="second"
                middle={diameter / 2}
                angle={secondAngleOf(now.at)}
                line={line}
                tail={line.tail}
            />
        </svg>
    );
}

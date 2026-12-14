/**
 * The second hand of the clock face.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/SecondHand
 * @remarks
 * It reads „now“ by the second and jumps each second on the family's beat, without a transition; in the
 * Bedienakzent (`widgets/families/datetime/shared/familyTones`), in the widget's own text colour where one is set, over the centre of the other two.
 * Without a time there is none.
 */
import { useTheme } from '@mui/material/styles';
import type { ReactElement } from 'react';

import { familyAccent } from '@/widgets/families/datetime/shared/familyTones';
import { useNow } from '@/widgets/families/datetime/shared/now';
import { useOwnTextColour } from '@/widgets/families/datetime/shared/ownTextColour';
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
    const own = useOwnTextColour();
    const accent = familyAccent(useTheme());
    if (!now) {
        return null;
    }

    const middle = diameter / 2;

    return (
        <svg {...layerOf(diameter, own ?? accent)}>
            <Hand
                name="second"
                middle={middle}
                angle={secondAngleOf(now.at)}
                line={line}
                tail={line.tail}
            />
            <circle
                data-datetime-hub=""
                cx={middle}
                cy={middle}
                r={2.4 * line.width}
                fill="currentColor"
            />
        </svg>
    );
}

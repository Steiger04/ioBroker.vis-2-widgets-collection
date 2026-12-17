/**
 * The question mark on what nobody knows anything of.
 *
 * @module widgets/families/house/shared/drawing/QuestionMark
 */
import type { ReactElement } from 'react';

import { path, spot } from './pathText';

/**
 * The question mark.
 *
 * @param props - Component props.
 * @param props.y - How far its middle is below 0.
 * @returns The question mark, around the middle 0.
 */
export default function QuestionMark({ y = 0 }: { y?: number }): ReactElement {
    return (
        <>
            <path
                d={path`M-3.2 ${y - 2.4}q0-3.4 3.2-3.4t3.2 3q0 2-2 3-1.2.7-1.2 2`}
                fill="none"
                stroke="#ffffff"
                strokeWidth={1.9}
                strokeLinecap="round"
            />
            <path
                d={spot(0, y + 5.4, 1.3)}
                fill="#ffffff"
            />
        </>
    );
}

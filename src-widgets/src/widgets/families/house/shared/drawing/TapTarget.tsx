/**
 * A part of the drawn house that says what it shows and, where there is something to do, can be tapped.
 *
 * @module widgets/families/house/shared/drawing/TapTarget
 * @remarks
 * Read aloud as one thing: its state and, as long as a tap does something, what. It takes the tap on its whole area
 * and nowhere else: what is drawn may reach over a neighbour, like the light around a window. With the keyboard it is
 * a button like any other: Enter or Space, a held key counts once. While a tap does nothing for the moment it stays a
 * button, so the focus is not lost; a part that has nothing to do any more keeps the focus it has, but is not reached
 * by it.
 */
import type { KeyboardEvent, ReactElement, ReactNode } from 'react';

import { translate } from '@/core/util/translate';
import type { Deed } from '../houseActions';
import type { HouseAction } from '../HouseOperation';
import { deedText } from '../operationTexts';
import type { Rect } from './places';

/** How the focus shows on a part, for the element around the drawing. Dark on light: it stands out from every colour. */
export const TAP_FOCUS_SX = {
    '& .house-tap': { outline: 'none' },
    '& .house-tap:focus-visible > .house-focus': {
        stroke: '#ffffff',
        strokeWidth: 4,
        filter: 'drop-shadow(0 0 2px #14181e) drop-shadow(0 0 1px #14181e)',
    },
} as const;

/** What the calling part knows of a tap. */
export interface Tap {
    /** What it does, in words; nothing while it does nothing for the moment. */
    readonly hint?: string;
    /** Whether it does nothing for the moment. */
    readonly held: boolean;
    readonly onTap: () => void;
}

/** What a part of the picture does when it is tapped, as simple values: a part is drawn anew only when they change. */
export interface Tappable {
    /** What a tap does; in a preview `choose` a room or `take` a free place, none where there is nothing to do. */
    readonly does?: Deed | 'choose' | 'take';
    /** Whether it does nothing for the moment. */
    readonly held?: boolean;
}

/**
 * What a tap does, from what can be operated there.
 *
 * @param action - The action; none where there is nothing to do.
 * @returns It as simple values.
 */
export const tappable = (action: HouseAction | undefined): Tappable =>
    action ? { does: action.does, held: !!action.held } : {};

/**
 * The tap of a part.
 *
 * @param part - What the part does.
 * @param part.does - What a tap does.
 * @param part.held - Whether it does nothing for the moment.
 * @param onTap - Does it.
 * @param hint - What taking a free place does, in words.
 * @returns The tap; none where there is nothing to do.
 */
export const tapOf = ({ does, held = false }: Tappable, onTap: () => void, hint?: string): Tap | undefined =>
    does && {
        hint: held
            ? undefined
            : does === 'take'
              ? hint
              : does === 'choose'
                ? translate('house_tipp_raum_bearbeiten')
                : deedText(does),
        held,
        onTap,
    };

/** Props of {@link TapTarget}. */
export interface TapTargetProps {
    /** What it shows, as it is read aloud; without it the part is silent and can not be tapped. */
    readonly says?: string;
    /** What a tap does; none where there is nothing to do. */
    readonly tap?: Tap;
    /** The area that takes the tap; it is framed while the focus is on it. */
    readonly area: Rect;
    /** The marks of the part (`data-…`). */
    readonly marks: Readonly<Record<`data-${string}`, string>>;
    /** Its drawing; none where it lies over a picture of its own. */
    readonly children?: ReactNode;
}

/**
 * The part.
 *
 * @param props - Component props, see {@link TapTargetProps}.
 * @param props.says - What it shows, as it is read aloud.
 * @param props.tap - What a tap does.
 * @param props.area - The area that takes the tap.
 * @param props.marks - Its marks.
 * @param props.children - Its drawing.
 * @returns The part.
 */
export default function TapTarget({ says, tap, area, marks, children }: TapTargetProps): ReactElement {
    if (!says) {
        return (
            <g
                aria-hidden
                pointerEvents="none"
                {...marks}
            >
                {children}
            </g>
        );
    }
    const onKeyDown = (event: KeyboardEvent): void => {
        if (event.key === 'Enter' || event.key === ' ') {
            // Space scrolls the page else.
            event.preventDefault();
            if (!event.repeat) {
                tap?.onTap();
            }
        }
    };
    return (
        <g
            className="house-tap"
            role={tap ? 'button' : 'img'}
            aria-label={tap?.hint ? `${says}. ${tap.hint}` : says}
            aria-disabled={tap?.held || undefined}
            tabIndex={tap ? 0 : -1}
            style={{ cursor: tap && !tap.held ? 'pointer' : undefined }}
            {...(tap ? { onClick: tap.onTap, onKeyDown } : {})}
            {...marks}
        >
            {children ? <g pointerEvents="none">{children}</g> : null}
            <rect
                className="house-focus"
                {...area}
                rx={6}
                // Nothing to see, but there for the pointer.
                fill="transparent"
            />
        </g>
    );
}

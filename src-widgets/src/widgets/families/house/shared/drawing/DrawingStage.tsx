/**
 * The stage of a drawn picture: its view as large as it fits the element around it, standing on the lower edge, with the
 * texts that stand on it.
 *
 * @module widgets/families/house/shared/drawing/DrawingStage
 * @remarks
 * The drawing is an `svg` with the view as its `viewBox`; what reaches beyond the view is seen to every edge. A text on
 * it is an element of the page (`.house-label`), so it never gets smaller than a text may be.
 */
import { Box } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import { SCALE_BOUNDS } from '@/widgets/families/shared/scaleRule';
import type { Rect } from './places';
import { TAP_FOCUS_SX } from './TapTarget';

/** The size of a name in units of the drawing. */
const LABEL_TEXT = 17;

/** What stays free on each side of a text (em). */
export const LABEL_PADDING = 0.6;

/**
 * A measure of the drawing on the page; the stage names its unit.
 *
 * @param count - The measure in units of the drawing.
 * @returns The length.
 */
export const units = (count: number): string => `calc(var(--house-unit) * ${count})`;

/**
 * The unit at which a part of the drawing just fits the box around the stage.
 *
 * @param part - The part.
 * @param part.width - Its width.
 * @param part.height - Its height.
 * @returns The unit.
 */
export const unitOf = ({ width, height }: Rect): string => `calc(min(100cqw, 100cqh * ${width / height}) / ${width})`;

/** The stage. Its unit comes from the box around it by container units, so no size is measured. */
const stageSx = (view: Rect): object => ({
    '--house-unit': unitOf(view),
    position: 'absolute',
    bottom: 0,
    left: '50%',
    width: units(view.width),
    height: units(view.height),
    transform: 'translateX(-50%)',
    '& > svg': {
        position: 'absolute',
        left: 0,
        top: 0,
        width: '100%',
        height: '100%',
        overflow: 'visible',
        pointerEvents: 'auto',
    },
    '& .house-label': {
        position: 'absolute',
        display: 'flex',
        alignItems: 'center',
        gap: '0.35em',
        boxSizing: 'border-box',
        transform: 'translateX(-50%)',
        px: `${LABEL_PADDING}em`,
        borderRadius: 999,
        fontSize: `max(${SCALE_BOUNDS.minText}px, ${units(LABEL_TEXT)})`,
        fontWeight: 500,
        lineHeight: 1.5,
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
        '&[data-house-tap]': { pointerEvents: 'auto', cursor: 'pointer' },
        '& > span': { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' },
    },
    ...TAP_FOCUS_SX,
});

/**
 * How a picture looks that is not of now: grey.
 *
 * @param current - Whether it is of now.
 * @returns The filter.
 */
export const filterOf = (current: boolean): string => (current ? 'none' : 'grayscale(0.9)');

/** Props of {@link DrawingStage}. */
export interface DrawingStageProps {
    /** The part of the drawing that is always seen. */
    readonly view: Rect;
    /** Whether what stands on it is of now; also `true` where something around it says so. */
    readonly current?: boolean;
    /** What is different in a small box, after the styles of the stage. */
    readonly sx?: object;
    readonly children: ReactNode;
}

/**
 * The stage in the element around it. Nothing but what stands on it takes a tap.
 *
 * @param props - Component props, see {@link DrawingStageProps}.
 * @param props.view - The part of the drawing that is always seen.
 * @param props.current - Whether what stands on it is of now.
 * @param props.sx - What is different in a small box.
 * @param props.children - What stands on it.
 * @returns The stage.
 */
const DrawingStage = ({ view, current = true, sx, children }: DrawingStageProps): ReactElement => (
    <Box
        sx={{
            position: 'absolute',
            inset: 0,
            containerType: 'size',
            pointerEvents: 'none',
            filter: filterOf(current),
        }}
    >
        <Box sx={[stageSx(view), sx ?? {}]}>{children}</Box>
    </Box>
);

export default DrawingStage;

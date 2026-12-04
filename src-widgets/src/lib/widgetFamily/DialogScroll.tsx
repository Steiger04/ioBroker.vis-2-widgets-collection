/**
 * The content of a Mini-Dialog that leaves nothing out: what its area does not hold scrolls (ADR-0122
 * Nachtrag 2026-12-04, a widget that shows everything).
 *
 * @module lib/widgetFamily/DialogScroll
 * @remarks
 * The content is drawn for a box as high as it needs, at least the area's. Whether it scrolls follows
 * from the area alone, never from what a scrollbar leaves of it: the two could chase each other.
 * Scrolling, the area is one stop of the Tab key with a visible focus, moved by the arrow keys (the
 * browser's), and carries `data-widget-family-scroll`.
 */
import { Box } from '@mui/material';
import { useState, type ReactElement, type ReactNode } from 'react';

import useCardSurface from '../../hooks/useCardSurface';
import useElementDimensions from '../../hooks/useElementDimensions';
import type { MeasuredBox } from './stageRule';

/** The room for the focus ring beside the content, in px. */
const FOCUS_ROOM = 4;

/** Props of {@link DialogScroll}. */
export interface DialogScrollProps {
    /** The dialog's measured area. */
    area: MeasuredBox;
    /** The height everything needs in an area, in px. */
    heightIn: (area: MeasuredBox) => number;
    /** The scrolling area's accessible name. */
    label: string;
    /** Draws everything for its box. */
    children: (box: MeasuredBox) => ReactNode;
}

/**
 * The dialog's content, scrolling where its area does not hold it.
 *
 * @param props - Component props, see {@link DialogScrollProps}.
 * @param props.area - The dialog's measured area.
 * @param props.heightIn - The height everything needs in an area.
 * @param props.label - The scrolling area's accessible name.
 * @param props.children - Draws everything for its box.
 * @returns The content in its area.
 */
export default function DialogScroll({ area, heightIn, label, children }: DialogScrollProps): ReactElement {
    // On a surface of the type's own the primary colour need not read; its text colour does.
    const onSurface = useCardSurface()?.text;
    const scrolls = heightIn(area) > area.height;
    // A scrollbar may take width: the content is drawn for what it leaves.
    const [content, setContent] = useState<HTMLElement | null>(null);
    const { width: left = area.width } = useElementDimensions(content);
    const width = scrolls ? Math.min(left, area.width) : area.width;
    const height = scrolls ? Math.max(area.height, heightIn({ ...area, width })) : area.height;

    return (
        <Box
            {...(scrolls
                ? { tabIndex: 0, role: 'group', 'aria-label': label, 'data-widget-family-scroll': '' }
                : undefined)}
            sx={{
                height: '100%',
                boxSizing: 'border-box',
                // Reaches into the area's spacing, so the focus ring keeps off the content.
                mx: `${-FOCUS_ROOM}px`,
                px: `${FOCUS_ROOM}px`,
                ...(scrolls ? { overflowX: 'hidden', overflowY: 'scroll' } : undefined),
                '&:focus-visible': {
                    outline: '2px solid',
                    outlineColor: onSurface ?? 'primary.main',
                    outlineOffset: -2,
                },
            }}
        >
            <Box
                ref={setContent}
                sx={{ height: scrolls ? height : '100%' }}
            >
                {children({ width, height })}
            </Box>
        </Box>
    );
}

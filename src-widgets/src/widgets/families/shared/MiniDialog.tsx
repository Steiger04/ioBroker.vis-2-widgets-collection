/**
 * The Mini-Dialog (ADR-0122 Nr. 6, 7; ADR-0123 Nr. 6): the full layout a Mini
 * tile opens, in a hull of its own.
 *
 * @module widgets/families/shared/MiniDialog
 * @remarks
 * No Collection frame: a title line (the translated type name, the close button) above the content
 * area. The area is measured here and published through the same `ContentBoxContext` the frame uses
 * (ADR-0098: a widget part without the frame measures itself), so the content reads one hook; before
 * the first measurement it shows nothing. The hull keeps the collection theme's four Theme-Ecken and
 * holds title line and content out of them by the Eckeneinzug (ADR-0125 no. 6, ADR-0122 addendum
 * 2026-11-28, no. 3), so the measured area lies inside it; the title line takes its Linienlage by
 * the rule's line operation, as the frame's header does (ADR-0125 review addendum no. 8, addendum
 * "lines on flat surfaces"). Inside, {@link InMiniDialogContext} tells the size-stage
 * module that it draws in the dialog: no `ansicht` cap, never below Einfach, no dialog of its own.
 *
 * The dialog is a MUI `Dialog`: focus trap, Escape and backdrop close come with it, and its portal
 * keeps the collection theme and context, which travel through React context. Returning the focus
 * to the tile is the opener's part (the tile may be gone by then). The content is any node: a type may
 * open one of its entries here.
 */
import Close from '@mui/icons-material/Close';
import { Box, Dialog, IconButton, Typography, useTheme } from '@mui/material';
import { createContext, useMemo, useState, type ReactElement, type ReactNode } from 'react';

import { ContentBoxContext, type ContentBox } from '@/core/widget/useContentBox';
import { CardElementContext } from '@/core/widget/useCardElement';
import { CardSurfaceContext, focusRingSx, surfaceTextSx, type CardSurface } from '@/core/widget/useCardSurface';
import useElementDimensions from '@/core/util/useElementDimensions';
import {
    PAINTED_ROUNDED_SURFACE,
    cornerGeometryOf,
    cornerInset,
    linePlace,
    sideBySide,
    type SurfaceShape,
} from '@/core/theme/cornerInset';
import { translate } from '@/core/util/translate';
import { useReducedMotion } from './motion';
import { measuredBoxOf, type MeasuredBox } from './stageRule';
import { neutralColors } from './neutralColors';

/** Whether the content draws inside the Mini-Dialog; provided by {@link MiniDialog} only. */
export const InMiniDialogContext = createContext(false);

/** Height of the title line in px (the design's). */
const TITLE_HEIGHT = 56;

/** The title line's own spacing above and at the right of the close button, in px (the design's). */
const TITLE_SPACING = { top: 6, right: 8 } as const;

/** Height of the title line's row below its own spacing on top, in px: the line the rule keeps the ends of. */
const TITLE_ROW = TITLE_HEIGHT - TITLE_SPACING.top;

/** How far the title text stands in from the content area's edge, in px (the design's). */
const TITLE_INDENT = 12;

/** Distance of the dialog from the screen edges in px. */
const SCREEN_MARGIN = 16;

/** Props of {@link MiniDialog}. */
export interface MiniDialogProps {
    /** Whether the dialog is open. */
    open: boolean;
    /** Closes the dialog (close button, Escape, backdrop). */
    onClose: () => void;
    /** The title line: the translated type name. */
    title: string;
    /** The dialog's accessible name: the Bezeichnung, else the type name. */
    label: string;
    /**
     * The type's Mini-Dialog size (its start size less the standard Inhaltsabstand,
     * `widgets/families/shared/startArrangement`): the content area's size within the screen.
     */
    size: MeasuredBox;
    /**
     * The content area's inner spacing in px, at the sides and below: the type's Inhaltsabstand
     * (ADR-0122 Nachtrag 2026-11-27), so the dialog keeps the same space as the widget. It counts
     * towards the hull's Eckeneinzug per side — the larger of the two applies.
     */
    inset: number;
    /**
     * A surface of the type's own: it stands still behind title line and content area, opaque as the
     * dialog is. Absent: the dialog's own.
     */
    surface?: CardSurface;
    /** The content, drawn once the area is measured. */
    children: ReactNode;
}

/**
 * The Mini-Dialog.
 *
 * @param props - Component props, see {@link MiniDialogProps}.
 * @param props.open - Whether the dialog is open.
 * @param props.onClose - Closes the dialog.
 * @param props.title - The translated type name.
 * @param props.label - The accessible name.
 * @param props.size - The type's Mini-Dialog size of the content area.
 * @param props.inset - The content area's inner spacing in px.
 * @param props.surface - A surface of the type's own behind all of it.
 * @param props.children - The content.
 * @returns The dialog.
 */
export default function MiniDialog({
    open,
    onClose,
    title,
    label,
    size,
    inset,
    surface: ownSurface,
    children,
}: MiniDialogProps): ReactElement {
    const reducedMotion = useReducedMotion();
    const theme = useTheme();
    const quiet = neutralColors(theme);
    const [area, setArea] = useState<HTMLElement | null>(null);
    // The area's content box: inside its padding, so inside the Eckeneinzug (ADR-0125 no. 6). Measured
    // here, not through the frame's seam: an injected frame box stands for the widget, not the dialog.
    const { width, height } = useElementDimensions(area);
    const box = useMemo<ContentBox>(() => ({ width, height }), [width, height]);
    // The paper's size: on a small screen the browser scales its corners down to fit, the inset follows.
    const [paper, setPaper] = useState<HTMLElement | null>(null);
    const paperSize = measuredBoxOf(useElementDimensions(paper));

    // The hull keeps title line and content out of its Theme-Ecken by the Eckeneinzug — the same rule
    // and source as the frame; the spacing each keeps already counts towards it, never the sum. The
    // area lies below the title line: only its sides and bottom meet the paper's edge.
    const geometry = cornerGeometryOf(theme);
    // The paper paints (colour and shadow) and keeps its four Theme-Ecken (ADR-0125 no. 6).
    const surface: SurfaceShape = { ...PAINTED_ROUNDED_SURFACE, size: paperSize };
    const areaInset = cornerInset(geometry, surface, inset);
    const areaSpacing = areaInset.total;
    // The title line is a line across the paper, as the frame's header is (ADR-0125 review addendum
    // no. 8): it takes its Linienlage by the rule's line operation — between its own spacing on top
    // and the inset of the two corners there, at the place that costs the paper least, its ends out
    // of every arc at its height. Until the paper is measured it lies at that inset.
    const titleLine = linePlace(geometry, surface, { edge: 'top', spacing: TITLE_SPACING.top, height: TITLE_ROW });
    const titleSpacing = sideBySide(
        { top: titleLine.edge, right: titleLine.right, bottom: 0, left: titleLine.left },
        { top: TITLE_SPACING.top, right: TITLE_SPACING.right, bottom: 0, left: inset + TITLE_INDENT },
    ).total;
    // What the title line grows by over its own spacing on top comes off the area: the window keeps
    // its size (the type's dialog size, ADR-0122 no. 7), the measured area is what lies inside the inset.
    const titleGrowth = titleSpacing.top - TITLE_SPACING.top;

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth={false}
            disableRestoreFocus
            transitionDuration={reducedMotion ? 0 : undefined}
            slotProps={{
                paper: {
                    ref: setPaper,
                    'aria-label': label,
                    // The title line names the type; the Bezeichnung labels the dialog (ADR-0123 Nr. 6).
                    'aria-labelledby': undefined,
                    sx: {
                        width: size.width,
                        maxWidth: `calc(100% - ${2 * SCREEN_MARGIN}px)`,
                        maxHeight: `calc(100% - ${2 * SCREEN_MARGIN}px)`,
                        m: `${SCREEN_MARGIN}px`,
                        overflow: 'hidden',
                        ...(ownSurface && { background: ownSurface.paint, ...surfaceTextSx(ownSurface) }),
                    },
                },
            }}
        >
            <Box
                sx={{
                    flex: 'none',
                    // What the top gains over the title line's own spacing, the line grows by.
                    height: TITLE_HEIGHT + titleGrowth,
                    boxSizing: 'border-box',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                    p: `${titleSpacing.top}px ${titleSpacing.right}px 0 ${titleSpacing.left}px`,
                }}
            >
                <Typography
                    data-widget-family-dialog-title=""
                    variant="subtitle2"
                    noWrap
                    sx={{ color: quiet.label, letterSpacing: '0.04em' }}
                >
                    {title}
                </Typography>
                <IconButton
                    aria-label={translate('widget_family_dialog_close')}
                    onClick={onClose}
                    disableRipple={reducedMotion}
                    sx={{
                        width: 44,
                        height: 44,
                        color: ownSurface?.text ?? 'text.primary',
                        // The ripple is the button's only sign of the keyboard focus; without it, a ring.
                        ...(reducedMotion && { '&.Mui-focusVisible': focusRingSx(ownSurface) }),
                    }}
                >
                    <Close sx={{ fontSize: 20 }} />
                </IconButton>
            </Box>
            <Box
                ref={setArea}
                data-widget-family-dialog-box=""
                sx={{
                    flex: '0 1 auto',
                    height: size.height - titleGrowth,
                    minHeight: 0,
                    boxSizing: 'border-box',
                    p: `0 ${areaSpacing.right}px ${areaSpacing.bottom}px ${areaSpacing.left}px`,
                    overflow: 'hidden',
                }}
            >
                {measuredBoxOf(box) ? (
                    <InMiniDialogContext.Provider value>
                        <CardElementContext.Provider value={paper}>
                            <CardSurfaceContext.Provider value={ownSurface}>
                                <ContentBoxContext.Provider value={box}>{children}</ContentBoxContext.Provider>
                            </CardSurfaceContext.Provider>
                        </CardElementContext.Provider>
                    </InMiniDialogContext.Provider>
                ) : null}
            </Box>
        </Dialog>
    );
}

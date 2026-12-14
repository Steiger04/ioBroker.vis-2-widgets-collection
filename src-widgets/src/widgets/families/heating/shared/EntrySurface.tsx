/**
 * The box of a house type's entry with its tap surface (ADR-0122 Nr. 10, Nachtrag 2026-11-28 and
 * 2026-11-29 K6): a tap on the entry, or its keyboard equivalent, opens the entry dialog.
 *
 * @module widgets/families/heating/shared/EntrySurface
 * @remarks
 * The box owns the stacking rule, so no entry can forget it: it positions itself, opens a stacking
 * context of its own and puts the surface last, after the caller's children. The caller hands only
 * its children, the entry's name, open/onOpen and the frame (`sx`); the frame never overrides the
 * rule.
 *
 * One button over the whole entry, as the Mini tile's (`SizeStages`): the entry stays its visual
 * layout, the button lies over it and takes its corners. The entry's own controls (± of its
 * set-point) are buttons of their own beside it, never inside it — a button in a button is invalid
 * and a screen reader needs both targets apart; they stand above it in {@link Raised}, which also
 * catches a tap on a disabled control, so that tap opens nothing either. The box's own stacking
 * context keeps that raised layer inside the entry: it never shows through a widget lying above.
 * The Abblendung (ADR-0124 Nachtrag 2026-11-29) of a raised control lies on its raised layer
 * (`Raised dimmed`), never on a part around it: an opacity below 1 opens a stacking context, and a
 * part holding the raised layer would sink it below the surface — the tap on ± would open the
 * dialog instead of stepping.
 * The button is a native one: focus, Enter and Space come from the platform. Its accessible name is
 * the entry's name.
 *
 * An entry that stands as an **Erhöhte Fläche** (`raised`, ADR-0124 Nachtrag 2026-11-29 design
 * review: the entry cards of the Raumübersicht) takes the Neutralstufe's first level as its
 * background and the Haarlinie as its edge, both translucent; under the pointer the box takes the
 * level's hover in place of its rest (the tap surface is a layer above the content: a colour of its
 * own would lie over the content and stack on the rest); its content lies on that level, so its
 * labels are stepped against it (`widgets/families/shared/neutralSurface`). Any other entry lies on the card
 * bare, its hover the faint translucent primary of a resting pill.
 *
 * In the editor the host's edit overlay takes the tap, unless the widget is locked — then it opens
 * as at runtime; there is no edit path of its own (ADR-0122 Nr. 8).
 */
import { Box, ButtonBase, useTheme, type SxProps, type Theme } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import { useReducedMotion } from '@/widgets/families/shared/motion';
import { OnRaisedSurface } from '@/widgets/families/shared/neutralSurface';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { dimmedSx } from './zoneStatus';

/** Props of {@link EntrySurface}. */
export interface EntrySurfaceProps {
    /** The entry's content; its own controls wrapped in {@link Raised}. */
    children?: ReactNode;
    /** The entry's name: the surface's accessible name. */
    name: string;
    /** Whether the entry's dialog is open. */
    open: boolean;
    /** Opens the entry's dialog; the surface is where the focus returns on closing. */
    onOpen: (opener: HTMLElement) => void;
    /**
     * Whether the entry stands as an Erhöhte Fläche of the first level with its Haarlinie; the box
     * then owns its background, edge and hover.
     */
    raised?: boolean;
    /**
     * The entry's frame: layout, padding, corners (and, unless `raised`, its border). Position,
     * stacking and a raised entry's surface stay the box's.
     */
    sx?: SxProps<Theme>;
    /** The entry's data attributes, set on the box. */
    [data: `data-${string}`]: string | number | undefined;
}

/** The stacking rule of every entry box; applied after the caller's frame, so it always holds. */
const STACKING = { position: 'relative', isolation: 'isolate' } as const;

/** The marker of the tap surface, by which a raised box takes its hover. */
const SURFACE_ATTRIBUTE = 'data-heating-entry-open';

/**
 * An entry's box: the children, then the tap surface over the whole box.
 *
 * @param props - Component props, see {@link EntrySurfaceProps}.
 * @param props.children - The entry's content.
 * @param props.name - The entry's name.
 * @param props.open - Whether the entry's dialog is open.
 * @param props.onOpen - Opens the entry's dialog.
 * @param props.raised - Whether the entry stands as an Erhöhte Fläche with its Haarlinie.
 * @param props.sx - The entry's frame.
 * @returns The box with the surface as its last child.
 */
export default function EntrySurface({
    children,
    name,
    open,
    onOpen,
    raised = false,
    sx,
    ...data
}: EntrySurfaceProps): ReactElement {
    const reducedMotion = useReducedMotion();
    const quiet = neutralColors(useTheme());
    const transition = reducedMotion ? 'none' : 'background-color 150ms';
    const surface = raised
        ? {
              bgcolor: quiet.raised.first.surface,
              // The translucent Haarlinie lies over the card beneath, not over the box's own surface.
              backgroundClip: 'padding-box',
              border: 1,
              borderColor: quiet.hairline,
              transition,
              [`&:has(> [${SURFACE_ATTRIBUTE}]:hover)`]: { bgcolor: quiet.raised.first.hover },
          }
        : undefined;
    return (
        <Box
            {...data}
            sx={[...(Array.isArray(sx) ? sx : [sx]), surface, STACKING]}
        >
            {raised ? <OnRaisedSurface level="first">{children}</OnRaisedSurface> : children}
            <ButtonBase
                {...{ [SURFACE_ATTRIBUTE]: '' }}
                aria-label={name}
                aria-haspopup="dialog"
                aria-expanded={open}
                disableRipple={reducedMotion}
                onClick={event => onOpen(event.currentTarget)}
                sx={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 0,
                    borderRadius: 'inherit',
                    transition,
                    '&:hover': raised ? undefined : { bgcolor: quiet.hover },
                    '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
                }}
            />
        </Box>
    );
}

/**
 * An entry's own control above its tap surface (and above the Mini tile's button): tapping it never
 * opens the dialog.
 *
 * @param props - Component props.
 * @param props.children - The control.
 * @param props.dimmed - Whether the control is drawn at the Abblendung; the layer itself fades, so
 * the control stays above the surface.
 * @returns The control, raised; nothing without one.
 */
export function Raised({ children, dimmed = false }: { children: ReactNode; dimmed?: boolean }): ReactElement | null {
    const reducedMotion = useReducedMotion();
    return children == null ? null : (
        <Box
            sx={{ position: 'relative', zIndex: 1, display: 'flex', flex: 'none', ...dimmedSx(dimmed, reducedMotion) }}
        >
            {children}
        </Box>
    );
}

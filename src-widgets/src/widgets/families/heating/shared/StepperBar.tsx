/**
 * The Stepper-Leiste (CONTEXT; ADR-0124 Nachtrag 2026-11-29 design review): the ± of a set-point that
 * stands in one line of an entry card.
 *
 * @module widgets/families/heating/shared/StepperBar
 * @remarks
 * One bar across the card as the second level of the Erhöhte Fläche, without a line; − and + at its
 * ends (bare Bedienakzent signs, `SetpointStepButton variant="sign"`, each in its `Raised` layer), the
 * set-point between them. Its content lies on the second level ({@link OnRaisedSurface}), so labels
 * and Werttexte in it are stepped against the bar.
 *
 * Stacking (ADR-0122 Nachtrag 2026-11-29 K6): the bar lies inside an entry box and opens no stacking
 * context of its own — only the keys stand above the box's tap surface, the bar's middle stays part of
 * it (a tap there opens the entry). Its surface is a layer of its own beneath the box's content
 * (`z-index: -1` inside the box's stacking context), so the Abblendung fades the surface with the zone
 * without fading the part holding the raised keys; the keys fade on their own raised layer.
 */
import { Box, useTheme } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import { useReducedMotion } from '@/widgets/families/shared/motion';
import { OnRaisedSurface } from '@/widgets/families/shared/neutralSurface';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { dimmedSx } from './zoneStatus';

/** Props of {@link StepperBar}. */
export interface StepperBarProps {
    /** The − key in its raised layer; none without a set-point to step. */
    readonly start?: ReactNode;
    /** The + key in its raised layer; none without a set-point to step. */
    readonly end?: ReactNode;
    /** The set-point between them: label and value. */
    readonly children?: ReactNode;
    /** Whether the bar's surface is drawn at the Abblendung (its zone unreachable). */
    readonly dimmed: boolean;
    /** The bar's height in px: a key's edge. */
    readonly height: number;
    /** Its corner radius in px. */
    readonly radius: number;
    /** Between a key and the set-point, in spacing units. */
    readonly gapUnits: number;
}

/**
 * A Stepper-Leiste.
 *
 * @param props - Component props, see {@link StepperBarProps}.
 * @param props.start - The − key.
 * @param props.end - The + key.
 * @param props.children - The set-point.
 * @param props.dimmed - Whether the surface fades.
 * @param props.height - The bar's height in px.
 * @param props.radius - Its corner radius in px.
 * @param props.gapUnits - Between a key and the set-point.
 * @returns The bar.
 */
export default function StepperBar({
    start,
    end,
    children,
    dimmed,
    height,
    radius,
    gapUnits,
}: StepperBarProps): ReactElement {
    const reducedMotion = useReducedMotion();
    const { second } = neutralColors(useTheme()).raised;
    return (
        <Box
            data-heating-stepper=""
            sx={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: gapUnits,
                minHeight: height,
                borderRadius: `${radius}px`,
            }}
        >
            <Box
                data-heating-stepper-surface=""
                aria-hidden
                sx={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: -1,
                    borderRadius: 'inherit',
                    bgcolor: second.surface,
                    ...dimmedSx(dimmed, reducedMotion),
                }}
            />
            {start}
            <Box sx={{ flex: 1, minWidth: 0, display: 'flex', justifyContent: 'center' }}>
                <OnRaisedSurface level="second">{children}</OnRaisedSurface>
            </Box>
            {end}
        </Box>
    );
}

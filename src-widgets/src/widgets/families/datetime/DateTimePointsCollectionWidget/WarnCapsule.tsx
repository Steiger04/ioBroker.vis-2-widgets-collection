/**
 * The Warnkapsel of a Zeitpunkte value (ADR-0124 Nachtrag 2026-12-05): it follows only whether its Warnschwelle is
 * reached; the digits inside it tick on their own (ADR-0129, Nachtrag 2026-12-08 no. 2).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/WarnCapsule
 */
import { Box, useTheme } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import { useRaisedLevel } from '@/widgets/families/shared/neutralSurface';
import { tintedSurface } from '@/widgets/families/shared/tintedSurface';
import WarningTriangle from '@/widgets/families/shared/WarningTriangle';
import { capsuleSizes } from './pointsPlan';

/**
 * The Warnkapsel around a value: tinted in the Meldungsfarbe (`palette.error`) with the triangle, its text 4.5:1 on
 * the tint, never filled (ADR-0124 Nachtrag 2026-12-05). Its room stays while it does not warn, so the value never
 * moves.
 *
 * @param props - Component props.
 * @param props.warn - Whether it warns.
 * @param props.font - The size of the value in px.
 * @param props.children - The value.
 * @returns The capsule.
 */
export default function WarnCapsule({
    warn,
    font,
    children,
}: {
    readonly warn: boolean;
    readonly font: number;
    readonly children: ReactNode;
}): ReactElement {
    const theme = useTheme();
    const { surface, text } = tintedSurface(theme, theme.palette.error?.main, useRaisedLevel());
    const { padX, padY, sign, gap } = capsuleSizes(font);
    return (
        <Box
            component="span"
            data-datetime-warning={warn ? '' : undefined}
            sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: `${gap}px`,
                px: `${padX}px`,
                py: `${padY}px`,
                borderRadius: 999,
                bgcolor: warn ? surface : 'transparent',
                color: warn ? text : undefined,
            }}
        >
            <Box
                component="span"
                sx={{ display: 'inline-flex', visibility: warn ? undefined : 'hidden' }}
            >
                <WarningTriangle
                    width={sign}
                    height={sign}
                    color="currentColor"
                    data-datetime-warning-sign=""
                />
            </Box>
            {children}
        </Box>
    );
}

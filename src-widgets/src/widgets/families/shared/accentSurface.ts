/**
 * The Bedienakzent on the surface the calling part lies on (ADR-0124 Nachtrag 2026-11-29 design
 * review).
 *
 * @module widgets/families/shared/accentSurface
 * @remarks
 * On a level of the Erhöhte Fläche the accent is mixed over that level, not against the paper. The part
 * need not know where it lies; the raised part names its level (`widgets/families/shared/neutralSurface`).
 */
import { useTheme } from '@mui/material';

import { accentColors, type AccentColors } from './accentColors';
import { useRaisedLevel } from './neutralSurface';

/**
 * The Bedienakzent where the calling part lies (`accentColors`): on the widget's card mixed against
 * the paper, on a level of the Erhöhte Fläche over that level.
 *
 * @returns The Bedienakzent's colours.
 */
export function useAccentColors(): AccentColors {
    return accentColors(useTheme(), useRaisedLevel());
}

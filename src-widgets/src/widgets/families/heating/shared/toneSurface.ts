/**
 * The Tönung on the surface the calling part lies on (ADR-0124 Nachtrag 2026-11-29 design review); the
 * Bedienakzent's counterpart is `widgets/families/shared/accentSurface`.
 *
 * @module widgets/families/heating/shared/toneSurface
 * @remarks
 * On a level of the Erhöhte Fläche it is mixed over that level, not against the paper: a chip or the
 * Hinweiszeile on an entry card. The part need not know where it lies; the
 * raised part names its level (`widgets/families/shared/neutralSurface`).
 */
import { useTheme } from '@mui/material';

import { useRaisedLevel } from '@/widgets/families/shared/neutralSurface';
import { toneColors, type HeatingTone, type ToneColors } from './tones';

/**
 * The colours of a tone where the calling part lies (`toneColors`): on the widget's card mixed against
 * the paper, on a level of the Erhöhte Fläche over that level.
 *
 * @param tone - The tone; none for a part without one (a quiet Hinweiszeile).
 * @returns The tone's colours; `undefined` without a tone.
 */
export function useToneColors(tone: HeatingTone): ToneColors;
export function useToneColors(tone: HeatingTone | undefined): ToneColors | undefined;
export function useToneColors(tone: HeatingTone | undefined): ToneColors | undefined {
    const theme = useTheme();
    const level = useRaisedLevel();
    return tone ? toneColors(theme, tone, level) : undefined;
}

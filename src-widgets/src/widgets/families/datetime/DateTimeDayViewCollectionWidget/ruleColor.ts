/**
 * The colour of the lines between the parts of the Tagesblick.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/ruleColor
 */
import { alpha } from '@mui/material/styles';

import useCardSurface from '@/core/widget/useCardSurface';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';

/** How much of the text colour a line has on the sky: the grey of the cards looks brown on its blue. */
const ON_SKY = 0.35;

/**
 * The colour of a line where the calling part lies.
 *
 * @returns The quiet line of the cards; on the sky its one text colour, thinned.
 */
export function useRuleColor(): string {
    const { line } = useNeutralColors();
    const sky = useCardSurface();
    return sky ? alpha(sky.text, ON_SKY) : line;
}

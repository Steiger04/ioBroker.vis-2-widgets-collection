/**
 * The Jetzt-Marke on a drawn day: the sun in the light of its hour, at night a small cool light.
 *
 * @module widgets/families/datetime/shared/lightMark
 * @remarks
 * The Himmelsstreifen and the 24-hour ring mark „now“ alike, each in its own measures. A bright core in a dark edge
 * (`NOW_MARK`): one of the two stands out from whatever lies beneath; the light around it is ornament. Without a sun
 * (no place) it is the core alone. Plain gradients, without filter or blending, for a wall tablet to carry it. Pure.
 */
import { sunLight } from './courseColors';
import { NOW_MARK } from '@/widgets/families/shared/sky';
import { HORIZON } from '@/widgets/families/shared/sun';

/** From how high on, in degrees, the core of the sun is no redder than that of a higher one. */
const WARM = 14;

/** The colours of the mark. */
export interface LightMark {
    /** Its middle: hot by day, cool at night. */
    readonly core: string;
    /** Its core towards the edge. */
    readonly rim: string;
    /** Its dark edge. */
    readonly edge: string;
    /**
     * The light around it.
     *
     * @param opacity - How opaque, 0 to 1.
     * @returns The colour; nothing to see without a sun.
     */
    readonly light: (opacity: number) => string;
}

/**
 * The mark at a height of the sun.
 *
 * @param height - The height in degrees (`widgets/families/shared/sun`); none without a place.
 * @returns Its colours.
 */
export function lightMarkOf(height: number | undefined): LightMark {
    const { core, edge } = NOW_MARK;
    if (height === undefined) {
        return { core, rim: core, edge, light: () => 'transparent' };
    }
    const light = (opacity: number): string => sunLight(height, opacity);
    return height > HORIZON
        ? { core: '#fff8e6', rim: sunLight(Math.max(height, WARM), 1), edge, light }
        : { core, rim: '#ccd8ff', edge, light };
}

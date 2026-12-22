/**
 * The light of a scene: the sun, the sky and what the ground throws back, by the Tagesphase.
 *
 * @module widgets/families/house/shared/rendering/workshop/look/light
 * @remarks
 * Fixed, as the colours of the drawing are (ADR-0147). The colours of the sky are what the drawing has there.
 */
import type { OutsideDescription } from '../../../drawing/pictureDescription';
import { phaseColors } from '../../../drawing/dayPhase';
import { sunTop } from '../../../drawing/outside';
import type { Three } from '../kit/Kit';

/** How a scene is lit. */
export interface Light {
    readonly sun: {
        readonly color: string;
        readonly power: number;
        /** Where it shines from. */
        readonly from: Three;
        /** How wide it is: how soft the edges of its shadows are. */
        readonly wide: number;
    };
    /** The dome of the sky, whose light comes from everywhere above. */
    readonly dome: { readonly zenith: string; readonly horizon: string; readonly power: number };
    /** What reaches every corner: from above, and from the ground. */
    readonly bounce: { readonly above: string; readonly below: string; readonly power: number };
    /** The sky as it is seen, from top to bottom. */
    readonly sky: {
        readonly top: string;
        readonly middle: string;
        readonly low: string;
        /** Where the sun is seen, in shares of the picture from the top; none where it is not. */
        readonly sunFromTop?: number;
    };
    /** The haze far away: its colour, where it begins behind the front wall and where it closes. */
    readonly haze: { readonly color: string; readonly from: number; readonly to: number };
    readonly exposure: number;
    /** How much what shines glows beyond its edge. */
    readonly glow: number;
}

/** The light of the day. */
const DAY = {
    sun: { color: '#fff2de', power: 3.9, from: [-0.62, 0.72, 0.82], wide: 0.035 },
    dome: { zenith: '#9cc4f0', horizon: '#e6f0fb', power: 2.7 },
    bounce: { above: '#e8effa', below: '#d6cfa6', power: 0.95 },
    haze: { color: '#cfe4ef', from: 60, to: 6400 },
    exposure: 0.98,
    glow: 0.05,
} as const satisfies Omit<Light, 'sky'>;

/**
 * The light outside.
 *
 * @param outside - What it is like outside.
 * @returns The light.
 */
export function lightOf(outside: OutsideDescription): Light {
    const { phase, sun } = outside;
    const { skyTop, skyMiddle, skyLow } = phaseColors(phase);
    return {
        ...DAY,
        sky: {
            top: skyTop,
            middle: skyMiddle,
            low: skyLow,
            ...(sun === undefined ? {} : { sunFromTop: sunTop(sun) / 100 }),
        },
    };
}

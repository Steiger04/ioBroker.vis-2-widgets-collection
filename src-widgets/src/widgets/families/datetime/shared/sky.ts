/**
 * The Himmelstöne: what colour the sky has while the sun stands at a height.
 *
 * @module widgets/families/datetime/shared/sky
 * @remarks
 * Fixed, the only colours of the family that do not come from the theme (ADR-0124 Nachtrag 2026-12-04).
 * They follow the height of the sun and not the minutes to sunrise, so a polar day needs no rule of its own. Pure.
 */
import { alphaOf } from '@/core/util/colorDerivation';
import { solidMix } from '@/core/theme/contrast';
import { sunHeight, type GeoPoint } from '@/widgets/families/shared/sun';

/** The colours of the sky, each opaque. */
export interface SkyTones {
    /** High up. */
    readonly top: string;
    /** At the horizon. */
    readonly low: string;
}

/** The sky at the heights of the sun where it is one thing only, in degrees; in between it changes evenly. */
const TONES: readonly (SkyTones & { readonly height: number })[] = [
    // Night, once the last of the dusk is gone.
    { height: -12, top: '#1a2868', low: '#24388c' },
    // Dusk.
    { height: -4, top: '#5846a8', low: '#e8703c' },
    // Low sun.
    { height: 1, top: '#5a94dc', low: '#f0a050' },
    // Day.
    { height: 8, top: '#3c8ce0', low: '#62acf0' },
];

/**
 * The colours of the sky.
 *
 * @param height - The height of the sun in degrees (`widgets/families/shared/sun`).
 * @returns Its colours.
 */
export function skyAt(height: number): SkyTones {
    const next = TONES.find(tones => height < tones.height) ?? TONES[TONES.length - 1];
    const last = TONES[Math.max(0, TONES.indexOf(next) - 1)];
    const share = next === last ? 1 : (height - last.height) / (next.height - last.height);
    const between = (edge: keyof SkyTones): string => solidMix(next[edge], last[edge], share) ?? next[edge];
    return { top: between('top'), low: between('low') };
}

/** How strongly the sky covers the Widget-Fläche. */
const STRENGTH = 0.9;

/**
 * The colour of the sky at a moment, as a drawing lays it over the Widget-Fläche: its tone at the horizon, nine
 * tenths strong.
 *
 * @param at - The moment, in ms.
 * @param place - Where the sun is seen from.
 * @returns The colour, translucent.
 */
export function skyColorAt(at: number, place: GeoPoint): string {
    return alphaOf(skyAt(sunHeight(at, place)).low, STRENGTH) ?? '';
}

/** The Jetzt-Marke on the sky: one of its two colours stands out from whatever lies beneath. */
export const NOW_MARK = { core: '#ffffff', edge: '#101418' } as const;

/**
 * The Weckhimmel: the sky at the moment a Wecker rings, as the colours its card is painted in (ADR-0136 Nachtrag
 * 2026-12-13).
 *
 * @module widgets/families/datetime/shared/wakeSky
 * @remarks
 * Fixed colours, as the Himmelstöne (`widgets/families/datetime/shared/sky`): a painting, not the physics of `widgets/families/datetime/DateTimeDayViewCollectionWidget/sceneSky`. Text
 * stands on it, so from the top down to its lowest line the sky is never brighter than {@link WAKE_PAPER}, on which the
 * texts of the scene hold 4.5:1; only the strip over the horizon, where nothing is written, takes the full light of
 * the sun. The ground is dark at every hour: the Wochentag keys stand on it. It follows the height of the sun alone.
 * Pure.
 */
import { solidMix } from '@/core/theme/contrast';

/** The colours of the Weckhimmel at one height of the sun, each opaque. */
export interface WakeSky {
    /** High up. */
    readonly top: string;
    /** Behind the lowest line of text. */
    readonly mid: string;
    /** At the horizon. */
    readonly low: string;
    /** The light round the sun. */
    readonly glow: string;
    /** The far ridge, in the haze. */
    readonly far: string;
    /** The ground the keys stand on. */
    readonly ground: string;
    /** How clear the stars are, 0 to 1. */
    readonly stars: number;
}

/** The brightest the sky is behind a text: what the colours of the scene are stepped against. */
export const WAKE_PAPER = '#255c99';

/** The sky at heights of the sun, in degrees; in between it changes evenly. */
const KEYS: readonly (Omit<WakeSky, 'stars'> & { readonly height: number })[] = [
    // Night.
    { height: -18, top: '#050916', mid: '#101a3c', low: '#22305f', glow: '#3a4c86', far: '#0c1530', ground: '#040711' },
    // The first light.
    { height: -12, top: '#080f28', mid: '#1b2355', low: '#4b4a8c', glow: '#7f6fb0', far: '#141b42', ground: '#060917' },
    // The blue hour.
    { height: -7, top: '#0f1a47', mid: '#383277', low: '#c0688c', glow: '#f08c86', far: '#2a2456', ground: '#0a0d22' },
    // Dawn.
    { height: -3, top: '#182a63', mid: '#573a7a', low: '#ff8f62', glow: '#ffb27a', far: '#46305f', ground: '#100f27' },
    // The sun comes up.
    { height: 0, top: '#1d3b7c', mid: '#75426f', low: '#ffb368', glow: '#ffd79a', far: '#5f3c5c', ground: '#14122a' },
    { height: 4, top: '#1f4d92', mid: '#5d4f80', low: '#ffd08c', glow: '#ffe6b8', far: '#5a5474', ground: '#14203a' },
    // Morning.
    { height: 10, top: '#184a8c', mid: '#375c8c', low: '#ffe3b4', glow: '#fff1d2', far: '#426a8c', ground: '#12293f' },
    // Day.
    { height: 22, top: '#134588', mid: '#255c99', low: '#b5dcf4', glow: '#e6f5ff', far: '#3f7796', ground: '#10303f' },
    { height: 60, top: '#0f3f82', mid: '#205995', low: '#9fd0f2', glow: '#dcf0ff', far: '#377392', ground: '#0e3040' },
];

/** The sun's heights between which the stars fade: all there, none. */
const STARS = { all: -13, none: -5 } as const;

/**
 * The colours of the Weckhimmel.
 *
 * @param height - The height of the sun in degrees (`widgets/families/datetime/shared/sun`).
 * @returns Its colours.
 */
export function wakeSkyAt(height: number): WakeSky {
    const found = KEYS.findIndex(key => height < key.height);
    const next = found < 0 ? KEYS.length - 1 : found;
    const last = Math.max(0, next - 1);
    const [from, to] = [KEYS[last], KEYS[next]];
    const share = from === to ? 1 : Math.min(1, (height - from.height) / (to.height - from.height));
    const between = (part: keyof Omit<WakeSky, 'stars'>): string => solidMix(to[part], from[part], share) ?? to[part];
    return {
        top: between('top'),
        mid: between('mid'),
        low: between('low'),
        glow: between('glow'),
        far: between('far'),
        ground: between('ground'),
        stars: Math.max(0, Math.min(1, (STARS.none - height) / (STARS.none - STARS.all))),
    };
}

/** How high the sun stands at noon where no place is known. */
const NOON = 45;

/**
 * The height of the sun where no place is known: as on the day of the equinox, up at six and down at eighteen.
 *
 * @param minutes - The time of day in minutes after midnight.
 * @returns The height in degrees.
 */
export const heightWithoutPlace = (minutes: number): number => -NOON * Math.cos((minutes / 720) * Math.PI);

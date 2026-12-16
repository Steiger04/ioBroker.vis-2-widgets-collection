/**
 * The light outside the drawn house: day, evening or night by the height of the sun, and the colours of the drawing
 * in each.
 *
 * @module widgets/families/house/shared/drawing/dayPhase
 * @remarks
 * The colours are fixed, as a picture's are, and come from no palette slot (ADR-0124, the exception of the
 * Himmelstöne): the house looks the same on a dark card, a light one and under glass. They are CSS variables on the
 * picture, so a new phase recolours the drawing without drawing it again. „Evening“ is the dawn as well. Pure.
 */
import type { CSSProperties } from 'react';

/** How light it is outside. */
export type DayPhase = 'day' | 'evening' | 'night';

/** How far from the horizon the evening reaches, in degrees: below, the civil twilight is over. */
const EVENING_REACH = 6;

/**
 * The phase of the day at a height of the sun.
 *
 * @param height - The height of the sun in degrees; none without a location: a neutral day.
 * @returns The phase.
 */
export function dayPhaseOf(height: number | undefined): DayPhase {
    if (height === undefined || height > EVENING_REACH) {
        return 'day';
    }
    return height >= -EVENING_REACH ? 'evening' : 'night';
}

type Rgb = readonly [number, number, number];

/** The colour the evening and the night lay over what grows, and how much of it. */
const VEIL: Readonly<Record<DayPhase, readonly [Rgb, number]>> = {
    day: [[255, 255, 255], 0],
    evening: [[122, 88, 128], 0.42],
    night: [[12, 34, 74], 0.62],
};

/** What grows, by day. */
const GROWTH = {
    hillFar: '#8fbf83',
    hillNear: '#74ab62',
    groundFar: '#86bd62',
    groundNear: '#5c9a48',
    leaf: '#6aa84f',
    leafDark: '#4b8739',
    leafLight: '#86bf66',
    trunk: '#6b4a38',
    firLight: '#4f8a70',
} as const;

/** The sky from top to bottom, and what people built. */
const BUILT = {
    day: {
        skyTop: '#3f86c9',
        skyMiddle: '#85bbe4',
        skyLow: '#dcecf6',
        wall: '#f0e6d6',
        wallGarage: '#d9d3c8',
        wood: '#a9714b',
        roof: '#3f4754',
        fir: '#2f6353',
        frame: '#ffffff',
        glass: '#5d82a2',
        shine: '#9dbfd8',
        door: '#b5443b',
        base: '#a9b0b8',
        gate: '#b9c3cc',
        brick: '#a05a48',
        neighbour: '#6f91ad',
    },
    evening: {
        skyTop: '#2f5796',
        skyMiddle: '#c98aa0',
        skyLow: '#ffc48d',
        wall: '#c4aba4',
        wallGarage: '#a79aa5',
        wood: '#855a52',
        roof: '#343a52',
        fir: '#2b4a58',
        frame: '#f3e7e4',
        glass: '#42567f',
        shine: '#c48f9d',
        door: '#a5413a',
        base: '#8a8296',
        gate: '#a59fae',
        brick: '#8a5350',
        neighbour: '#8d7f92',
    },
    night: {
        skyTop: '#061430',
        skyMiddle: '#133a70',
        skyLow: '#4f82b4',
        wall: '#7188ab',
        wallGarage: '#566c90',
        wood: '#4b3f4d',
        roof: '#1d2b45',
        fir: '#123550',
        frame: '#dbe6f3',
        glass: '#0f2544',
        shine: '#1d3c66',
        door: '#8e3b35',
        base: '#3c5070',
        gate: '#7288a8',
        brick: '#6b4a52',
        neighbour: '#5d7391',
    },
} as const;

/** A colour of the drawing that follows the phase. */
export type PhaseColor = keyof typeof GROWTH | keyof (typeof BUILT)['day'];

const rgbOf = (hex: string): Rgb => [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16)) as unknown as Rgb;

/** A colour of what grows under the veil of a phase. */
const veiled = (hex: string, phase: DayPhase): string => {
    const [veil, share] = VEIL[phase];
    return `rgb(${rgbOf(hex)
        .map((part, index) => Math.round(part * (1 - share) + veil[index] * share))
        .join(', ')})`;
};

/**
 * The colours of the drawing in a phase.
 *
 * @param phase - The phase.
 * @returns Every colour.
 */
export const phaseColors = (phase: DayPhase): Record<PhaseColor, string> => ({
    ...BUILT[phase],
    ...(Object.fromEntries(Object.entries(GROWTH).map(([name, hex]) => [name, veiled(hex, phase)])) as Record<
        keyof typeof GROWTH,
        string
    >),
});

/** A colour of the drawing as its CSS variable. */
export const ink = (name: PhaseColor): string => `var(--house-${name})`;

/**
 * The colours of a phase as CSS variables, for the element around everything that uses {@link ink}.
 *
 * @param phase - The phase.
 * @returns The variables.
 */
export const phaseVariables = (phase: DayPhase): CSSProperties =>
    Object.fromEntries(Object.entries(phaseColors(phase)).map(([name, color]) => [`--house-${name}`, color]));

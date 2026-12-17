/**
 * The light outside the drawn house: day, evening or night by the height of the sun, and the colours of the drawing
 * in each, by the season, the weather and the snow.
 *
 * @module widgets/families/house/shared/drawing/dayPhase
 * @remarks
 * The colours are fixed, as a picture's are, and come from no palette slot (ADR-0124, the exception of the
 * Himmelstöne): the house looks the same on a dark card, a light one and under glass. They are CSS variables on the
 * picture, so a new phase recolours the drawing without drawing it again. „Evening“ is the dawn as well. Without a
 * season it is as green as in summer. Pure.
 */
import type { CSSProperties } from 'react';

import type { Season } from '../season';
import { isOvercast, NEUTRAL, type Outside } from './outside';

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

/** What grows the whole year, by day. */
const EVERGREEN = { trunk: '#6b4a38', firLight: '#4f8a70' } as const;

/** What grows with the season, by day. In winter the trees are bare. */
const GROWTH = {
    spring: {
        hillFar: '#a9cf9a',
        hillNear: '#93c07e',
        groundFar: '#a6cf7e',
        groundNear: '#79b05a',
        leaf: '#f3bccd',
        leafDark: '#df97b2',
        leafLight: '#fad8e2',
    },
    summer: {
        hillFar: '#8fbf83',
        hillNear: '#74ab62',
        groundFar: '#86bd62',
        groundNear: '#5c9a48',
        leaf: '#6aa84f',
        leafDark: '#4b8739',
        leafLight: '#86bf66',
    },
    autumn: {
        hillFar: '#c9b27a',
        hillNear: '#b9985c',
        groundFar: '#b7ad66',
        groundNear: '#8f8c4c',
        leaf: '#e08a2e',
        leafDark: '#b9601f',
        leafLight: '#efab45',
    },
    winter: {
        hillFar: '#a9b5a8',
        hillNear: '#98a594',
        groundFar: '#a5ad8c',
        groundNear: '#858f70',
        leaf: '#8a7a6a',
        leafDark: '#7a6a5c',
        leafLight: '#9a8a7a',
    },
} as const satisfies Readonly<Record<Season, object>>;

/** The wreath on the front door and its berry. */
const WREATH = {
    spring: { wreath: '#7fae5a', berry: '#f3a6bd' },
    summer: { wreath: '#5d8f4a', berry: '#f6d04d' },
    autumn: { wreath: '#b5652a', berry: '#f0b04a' },
    winter: { wreath: '#2f6b4b', berry: '#d5483a' },
} as const satisfies Readonly<Record<Season, object>>;

/** Lying snow: on the hills, on the ground and on what stands there. */
const SNOW = {
    day: { hillFar: '#b4cfe4', hillNear: '#cfe1ef', groundFar: '#f6fafd', groundNear: '#c4d9ea', snow: '#ffffff' },
    evening: { hillFar: '#8a83a8', hillNear: '#b09cb8', groundFar: '#e3cdd6', groundNear: '#8f93bd', snow: '#f7e3e0' },
    night: { hillFar: '#2a517e', hillNear: '#3a6796', groundFar: '#8fb3db', groundNear: '#1c3b69', snow: '#c6dcf4' },
} as const satisfies Readonly<Record<DayPhase, object>>;

/** The clouds, the near and the far ones. */
const CLOUDS = {
    day: { cloud: '#ffffff', cloudFar: '#e3ecf4' },
    evening: { cloud: '#eec3bd', cloudFar: '#c79aa6' },
    night: { cloud: '#2f4c74', cloudFar: '#243e63' },
} as const satisfies Readonly<Record<DayPhase, object>>;

/** A closed sky and its clouds. */
const OVERCAST = {
    day: { skyTop: '#8494a6', skyMiddle: '#a8b5c1', skyLow: '#d0d8df', cloud: '#c2ccd6', cloudFar: '#a3b0bd' },
    evening: { skyTop: '#4a5573', skyMiddle: '#857c96', skyLow: '#bfa3a4', cloud: '#8d88a2', cloudFar: '#716e8a' },
    night: { skyTop: '#0b1628', skyMiddle: '#1c3048', skyLow: '#3b5672', cloud: '#2a3f59', cloudFar: '#1f3148' },
} as const satisfies Readonly<Record<DayPhase, object>>;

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

/** A colour of the drawing that follows the light, the season and the weather. */
export type PhaseColor =
    | keyof typeof EVERGREEN
    | keyof (typeof GROWTH)['summer']
    | keyof (typeof WREATH)['summer']
    | keyof (typeof SNOW)['day']
    | keyof (typeof CLOUDS)['day']
    | keyof (typeof BUILT)['day'];

const rgbOf = (hex: string): Rgb => [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16)) as unknown as Rgb;

/** The colours of what grows under the veil of a phase. */
function veiled<Name extends string>(colors: Readonly<Record<Name, string>>, phase: DayPhase): Record<Name, string> {
    const [veil, share] = VEIL[phase];
    const under = (hex: string): string =>
        `rgb(${rgbOf(hex)
            .map((part, index) => Math.round(part * (1 - share) + veil[index] * share))
            .join(', ')})`;
    return Object.fromEntries(Object.entries<string>(colors).map(([name, hex]) => [name, under(hex)])) as Record<
        Name,
        string
    >;
}

/**
 * The colours of the drawing.
 *
 * @param phase - The phase of the day.
 * @param outside - What it is like outside.
 * @returns Every colour.
 */
export function phaseColors(phase: DayPhase, outside: Outside = NEUTRAL): Record<PhaseColor, string> {
    const season = outside.season ?? 'summer';
    return {
        ...BUILT[phase],
        ...CLOUDS[phase],
        ...veiled({ ...EVERGREEN, ...GROWTH[season] }, phase),
        ...WREATH[season],
        snow: SNOW[phase].snow,
        // What grows lies under it, and it lights the firs.
        ...(outside.snow ? { ...SNOW[phase], firLight: SNOW[phase].snow } : {}),
        ...(isOvercast(outside) ? OVERCAST[phase] : {}),
    };
}

/** A colour of the drawing as its CSS variable. */
export const ink = (name: PhaseColor): string => `var(--house-${name})`;

/** How much of the veil lies over what stands by the house: flowers and pots stay to be seen at night. */
const NEARBY = 0.6;

/**
 * A fixed colour of something small outside, in the light of the phase.
 *
 * @param hex - The colour by day.
 * @returns The colour, for an element under {@link phaseVariables}.
 */
export const tinted = (hex: string): string => `color-mix(in srgb, ${hex}, var(--house-veil))`;

/** The opacity of what is only seen when it is dark outside: the light of a lamp; for an element under {@link phaseVariables}. */
export const IN_THE_DARK = 'var(--house-dark)';

/**
 * The colours as CSS variables, for the element around everything that uses {@link ink} and {@link tinted}.
 *
 * @param phase - The phase of the day.
 * @param outside - What it is like outside.
 * @returns The variables.
 */
export function phaseVariables(phase: DayPhase, outside: Outside = NEUTRAL): CSSProperties {
    const [veil, share] = VEIL[phase];
    return {
        ...Object.fromEntries(
            Object.entries(phaseColors(phase, outside)).map(([name, color]) => [`--house-${name}`, color]),
        ),
        '--house-veil': `rgb(${veil.join(', ')}) ${Math.round(share * NEARBY * 100)}%`,
        '--house-dark': phase === 'day' ? 0 : 1,
    } as CSSProperties;
}

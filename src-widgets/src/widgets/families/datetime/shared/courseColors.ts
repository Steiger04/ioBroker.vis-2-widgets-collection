/**
 * The colours of the Tageskurve: the light of the hour, from the night over the glow at the horizon to noon.
 *
 * @module widgets/families/datetime/shared/courseColors
 * @remarks
 * Like the Himmelstöne they come from no theme (ADR-0124 Nachtrag 2026-12-13). The colours of the line are stepped until
 * each holds 3:1 on every card, on every stop of a Theme-Verlauf, and under Glas over black and over white as well; the
 * light around the sun is no sign of its own and stays as it is. Pure.
 */
import type { Theme } from '@mui/material/styles';

import {
    MIN_GRAPHIC_CONTRAST,
    blackOrWhite,
    contrastOrNone,
    drawnOver,
    oncePerTheme,
    readableOnAll,
    rgbOf,
    type Rgb,
} from '@/widgets/families/shared/colorStepping';
import { sunGrounds, type SunGround } from './sunColors';

/** Colours by the height of the sun in degrees, ascending; between two of them they mix. */
type Scale = readonly (readonly [height: number, color: Rgb])[];

/** The line on a dark card. */
const ON_DARK: Scale = [
    [-18, [98, 116, 184]],
    [-8, [110, 118, 204]],
    [-3, [172, 106, 184]],
    [0, [255, 110, 72]],
    [5, [255, 158, 62]],
    [14, [255, 196, 84]],
    [30, [255, 206, 108]],
    [62, [255, 216, 138]],
];

/** The line on a light card. */
const ON_LIGHT: Scale = [
    [-18, [92, 110, 172]],
    [-8, [94, 98, 190]],
    [-3, [156, 80, 168]],
    [0, [224, 70, 36]],
    [5, [222, 104, 8]],
    [14, [212, 126, 0]],
    [62, [204, 134, 0]],
];

/** The light of the sun. */
const LIGHT: Scale = [
    [-18, [108, 132, 236]],
    [-6, [142, 116, 236]],
    [0, [255, 108, 60]],
    [6, [255, 150, 48]],
    [14, [255, 172, 56]],
    [62, [255, 184, 78]],
];

/** The heights at which the line takes a colour of its own: close together where it changes fast. */
const HEIGHTS = [-18, -12, -8, -6, -4.5, -3, -2, -1, 0, 1, 2, 3.5, 5, 8, 11, 14, 22, 30, 45, 62];

/** The contrast each colour of the line is stepped to: a mix of two of them may hold a trace less than both. */
const STEPPED_CONTRAST = MIN_GRAPHIC_CONTRAST + 0.1;

/** How much of the line at least shows where the sun has yet to pass. */
const LEAST_AHEAD = 0.5;

/** The colour of a scale at a height. */
function colorAt(scale: Scale, height: number): Rgb {
    const next = scale.findIndex(([at]) => at >= height);
    if (next <= 0) {
        return next === 0 ? scale[0][1] : scale[scale.length - 1][1];
    }
    const [[low, from], [high, to]] = [scale[next - 1], scale[next]];
    const share = (height - low) / (high - low);
    const channel = (index: 0 | 1 | 2): number => Math.round(from[index] + share * (to[index] - from[index]));
    return [channel(0), channel(1), channel(2)];
}

const textOf = ([r, g, b]: Rgb, opacity = 1): string => `rgba(${r}, ${g}, ${b}, ${opacity})`;

/** The colours of the line. */
export interface CourseColors {
    /**
     * The colour where the sun stands at a height, at least 3:1 on every card.
     *
     * @param height - The height in degrees.
     * @returns The colour.
     */
    readonly lineAt: (height: number) => string;
    /** How opaque the line is where the sun has yet to pass: as faint as it may be. */
    readonly ahead: number;
    /** Whether the card is dark. */
    readonly isDark: boolean;
}

/**
 * The colours of the line of the Tageskurve.
 *
 * @param theme - The resolved collection theme.
 * @param ground - What it is drawn on.
 * @returns The colours.
 */
export const courseColors = oncePerTheme((theme: Theme, ground?: SunGround): CourseColors => {
    const cards = sunGrounds(theme, ground);
    const isDark = blackOrWhite(cards[0]) === '#fff';
    const stepped: Scale = HEIGHTS.map(height => [
        height,
        rgbOf(readableOnAll(cards, textOf(colorAt(isDark ? ON_DARK : ON_LIGHT, height)), STEPPED_CONTRAST)),
    ]);
    const holds = (opacity: number): boolean =>
        stepped.every(([, color]) =>
            cards.every(card => contrastOrNone(drawnOver(card, textOf(color, opacity)), card) >= STEPPED_CONTRAST),
        );
    let ahead = LEAST_AHEAD;
    while (ahead < 1 && !holds(ahead)) {
        ahead = Math.min(1, ahead + 0.05);
    }
    return { lineAt: height => textOf(colorAt(stepped, height)), ahead, isDark };
});

/**
 * The light the sun throws around it at a height.
 *
 * @param height - The height in degrees.
 * @param opacity - How opaque, 0 to 1.
 * @returns The colour.
 */
export const sunLight = (height: number, opacity: number): string => textOf(colorAt(LIGHT, height), opacity);

/**
 * The Verlaufs-Lesung — the one reading of a linear or radial gradient.
 *
 * @module lib/helper/gradientReading
 * @remarks
 * A gradient is taken apart once ({@link readGradient}): its stops with their text, channels and
 * position. What the Collection needs from a gradient follows from that reading — the
 * Repräsentative Vollfarbe, the tint at an opacity, the points the Kontrastprüfung measures and
 * the ECharts stops — so no caller finds stops on its own.
 *
 * Every stop's colour is one a colour calculation reads, by the shared reading of a solid
 * (`lib/helper/solidChannels`: hex, `rgb(a)`, `hsl(a)`, `color(srgb …)`), or `transparent`, which
 * CSS draws as a fade (premultiplied) in its neighbour's colour at alpha 0. A stop no colour
 * calculation reads (a colour name, `var(…)`, a colour outside sRGB) is never skipped — the
 * remaining stops would be spread over the gradient as if it were not there, and every colour read
 * from them would be one the gradient does not show — so such a gradient has no reading.
 * Direction, shape and position words (also the legacy ones), interpolation spaces and colour
 * hints are no stops. Missing positions are placed as CSS places them (a missing first one at
 * 0 %, a missing last one at 100 %, the others evenly between their positioned neighbours); a stop
 * takes its first position.
 * Pure, never throws.
 */

import { alpha } from '@mui/material/styles';

import { isGradientColor } from './colorValidation';
import { forCalculation, solidChannelsOf, type ColorChannels } from './solidChannels';
import { splitTopLevel } from './splitTopLevel';

/** One stop of a gradient. */
export interface GradientStop {
    /** The stop's colour as written; `transparent` in lower case. */
    readonly text: string;
    /** Its position, 0–100: as given in percent, else spread evenly between its neighbours. */
    readonly position: number;
    /** Its sRGB channels; absent for `transparent`, which draws its neighbour's colour at alpha 0. */
    readonly channels?: ColorChannels;
}

/** A colour stop in echarts `LinearGradient.colorStops` (offset 0–1). */
export interface EchartsColorStop {
    offset: number;
    color: string;
}

/**
 * A plain-object echarts linear gradient (`areaStyle.color` / `color`), accepted by echarts
 * without needing `graphic.LinearGradient`.
 */
export interface EchartsLinearGradient {
    type: 'linear';
    x: number;
    y: number;
    x2: number;
    y2: number;
    colorStops: EchartsColorStop[];
}

/** A gradient, read once, and what follows from it. */
export interface GradientReading {
    /** The gradient function. */
    readonly kind: 'linear' | 'radial';
    /** The stops, sorted by position. */
    readonly stops: readonly GradientStop[];
    /**
     * The Repräsentative Vollfarbe: the colour at 50 %, interpolated channel by channel between the
     * stops around it, as `rgb(…)` or `rgba(…)` (8-bit channels, alpha to three decimals);
     * `undefined` when every stop is `transparent`.
     */
    readonly representative: string | undefined;
    /**
     * The opaque colours the gradient shows, stop by stop, as the Kontrastprüfung measures them;
     * `undefined` when a stop is transparent or translucent — what lies beneath it is unknown.
     */
    readonly points: readonly ColorChannels[] | undefined;
    /**
     * The gradient as it paints at an opacity: each stop's own alpha times the opacity, written as
     * MUI's `alpha()` writes it; geometry, positions, `transparent` stops and spacing as given.
     *
     * @param opacity - Alpha in [0, 1].
     * @returns The tinted gradient, or `undefined` without a Repräsentative Vollfarbe.
     */
    tint(opacity: number): string | undefined;
    /**
     * The echarts linear gradient (ADR-0008 r4 line-family area): the gradient line centred in the
     * [0, 1] box along the CSS direction; a fade to `transparent` in the colour it fades, two stops
     * at one offset where the neighbours differ. `undefined` for a radial gradient, one not written
     * out to its closing parenthesis, or one of `transparent` stops only.
     */
    readonly echarts: EchartsLinearGradient | undefined;
}

/** A word that may stand in a gradient's arguments before its first stop. */
const LEADING_WORD =
    /^(?:to|at|top|bottom|left|right|center|circle|ellipse|closest-side|closest-corner|farthest-side|farthest-corner|contain|cover|[-+]?[\d.]+[a-z%]*)$/i;

/**
 * Whether an argument before a gradient's first stop is no stop: a direction (`to …`, an angle, a
 * legacy side such as `top` or `left top`), a radial shape, size or position (`circle`,
 * `at 30% 40%`, a legacy `center` or `circle cover`), or an interpolation space (`in oklch`).
 */
const isLeadingArgument = (arg: string): boolean =>
    /^in\s/i.test(arg) || arg.split(/\s+/).every(word => LEADING_WORD.test(word));

/** A colour hint between two stops: a lone position. */
const COLOR_HINT = /^[-+]?[\d.]+[a-z%]*$/i;

/** The stop that stands for nothing a colour calculation reads, yet CSS draws as a fade. */
const TRANSPARENT = 'transparent';

/** A stop as the reading keeps it: where its colour stands in the gradient text. */
interface ReadStop extends GradientStop {
    /** Offset of the colour in the gradient text. */
    readonly start: number;
}

/** 8-bit channels and an alpha to three decimals, as painted. */
interface Rgba {
    r: number;
    g: number;
    b: number;
    a: number;
}

/** Channels rounded to 8 bits, the alpha to three decimals. */
const rounded = (channels: ColorChannels, a = channels.alpha): Rgba => ({
    r: Math.round(channels.r),
    g: Math.round(channels.g),
    b: Math.round(channels.b),
    a: Math.round(a * 1000) / 1000,
});

/**
 * The channels a stop draws towards a partner stop. A `transparent` stop draws as CSS interpolates
 * it (premultiplied): the colour of the stop it fades from or to, at alpha 0 — the partner's, else
 * the nearest readable stop's.
 *
 * @param stops - All stops, sorted by position.
 * @param index - The stop.
 * @param partner - The other stop of the segment, if there is one.
 * @returns The channels, or undefined when no stop of the gradient is readable.
 */
function channelsAt(stops: readonly GradientStop[], index: number, partner?: number): Rgba | undefined {
    const own = stops[index].channels;
    if (own) {
        return rounded(own);
    }
    const order = [
        ...(partner === undefined ? [] : [partner]),
        ...stops.map((_stop, i) => i).sort((a, b) => Math.abs(a - index) - Math.abs(b - index) || a - b),
    ];
    const source = order.map(i => stops[i].channels).find(channels => channels !== undefined);
    return source && rounded(source, 0);
}

/** `rgb(…)` when opaque, else `rgba(…)`. */
const format = (rgb: Rgba | undefined): string | undefined =>
    rgb && (rgb.a === 1 ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${rgb.a})`);

/**
 * The colour at 50 %: the exact stop there, else linear interpolation of every channel between the
 * stops around it; the nearest stop where all lie on one side.
 *
 * @param stops - The stops, sorted by position (at least two).
 */
function midpointOf(stops: readonly GradientStop[]): string | undefined {
    const exact = stops.findIndex(stop => stop.position === 50);
    if (exact !== -1) {
        return format(channelsAt(stops, exact));
    }
    const upper = stops.findIndex(stop => stop.position > 50);
    const lower = upper === -1 ? stops.length - 1 : upper - 1;
    if (upper === -1 || lower === -1) {
        return format(channelsAt(stops, upper === -1 ? lower : upper));
    }
    // A transparent end takes the other's colour (premultiplied, as CSS draws it).
    const from = channelsAt(stops, lower, upper);
    const to = channelsAt(stops, upper, lower);
    if (!from || !to) {
        return undefined;
    }
    const range = stops[upper].position - stops[lower].position;
    if (range === 0) {
        return format(to);
    }
    const factor = (50 - stops[lower].position) / range;
    const mix = (a: number, b: number): number => a + (b - a) * factor;
    return format({
        r: Math.round(mix(from.r, to.r)),
        g: Math.round(mix(from.g, to.g)),
        b: Math.round(mix(from.b, to.b)),
        a: Math.round(mix(from.a, to.a) * 1000) / 1000,
    });
}

/** Map a CSS `to <side>` keyword to a unit direction vector (screen coords, y points down). */
const SIDE_VECTORS: Record<string, [number, number]> = {
    top: [0, -1],
    bottom: [0, 1],
    left: [-1, 0],
    right: [1, 0],
};

/**
 * Parse a CSS gradient direction prefix (`to bottom` / `90deg` / empty) into a unit direction
 * vector the gradient runs TOWARD. CSS angle convention: 0deg = to top, increasing clockwise;
 * screen y is down, so direction = (sin θ, −cos θ). Empty → default `to bottom`.
 */
const parseCssGradientDirection = (prefix: string): [number, number] => {
    const p = prefix.trim().toLowerCase();
    if (!p) {
        return [0, 1]; // CSS default gradient direction = to bottom
    }
    if (p.endsWith('deg')) {
        const deg = parseFloat(p);
        if (!Number.isFinite(deg)) {
            return [0, 1];
        }
        const rad = (deg * Math.PI) / 180;
        return [Math.sin(rad), -Math.cos(rad)];
    }
    if (p.startsWith('to ')) {
        const sides = p.slice(3).split(/\s+/).filter(Boolean);
        let dx = 0;
        let dy = 0;
        for (const s of sides) {
            const v = SIDE_VECTORS[s];
            if (v) {
                dx += v[0];
                dy += v[1];
            }
        }
        if (dx === 0 && dy === 0) {
            return [0, 1];
        }
        const len = Math.hypot(dx, dy);
        return [dx / len, dy / len];
    }
    return [0, 1];
};

/**
 * The echarts stops one CSS stop draws. A `transparent` stop fades as CSS draws it (premultiplied):
 * towards each neighbour in that neighbour's colour at alpha 0 — two stops at one offset where the
 * neighbours differ.
 *
 * @param stops - All stops, sorted by position; at least one readable.
 * @param index - The stop.
 */
function echartsStopsOf(stops: readonly GradientStop[], index: number): EchartsColorStop[] {
    const offset = stops[index].position / 100;
    if (stops[index].channels) {
        return [{ offset, color: stops[index].text }];
    }
    const sides = [index - 1, index + 1].filter(side => side >= 0 && side < stops.length);
    const colors = sides
        .map(side => channelsAt(stops, index, side))
        .map(rgb => (rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0)` : TRANSPARENT));
    return [...new Set(colors)].map(color => ({ offset, color }));
}

/**
 * The echarts linear gradient of a reading.
 *
 * @param leading - The arguments before the first stop.
 * @param stops - The stops, sorted by position; at least one readable.
 */
function echartsOf(leading: readonly string[], stops: readonly GradientStop[]): EchartsLinearGradient {
    const [dx, dy] = parseCssGradientDirection(leading.join(' '));
    // Round to 6 decimals: sin/cos of non-cardinal angles leave FP noise (e.g. cos 90° ≈ 6e-17)
    // that is invisible to the renderer but breaks exact-equality assertions / clean values.
    const round6 = (n: number): number => Math.round(n * 1e6) / 1e6;
    return {
        type: 'linear',
        x: round6(0.5 - dx / 2),
        y: round6(0.5 - dy / 2),
        x2: round6(0.5 + dx / 2),
        y2: round6(0.5 + dy / 2),
        colorStops: stops.flatMap((_stop, index) => echartsStopsOf(stops, index)),
    };
}

/**
 * The gradient text with every readable stop tinted.
 *
 * @param value - The gradient text as given.
 * @param stops - Its stops.
 * @param opacity - Alpha in [0, 1].
 * @returns The tinted text, or undefined when MUI cannot calculate with a stop.
 */
function tinted(value: string, stops: readonly ReadStop[], opacity: number): string | undefined {
    let result = '';
    let last = 0;
    for (const stop of [...stops].sort((a, b) => a.start - b.start)) {
        if (!stop.channels) {
            continue;
        }
        let tint: string;
        try {
            tint = alpha(forCalculation(stop.text), stop.channels.alpha * opacity);
        } catch {
            return undefined;
        }
        result += value.slice(last, stop.start) + tint;
        last = stop.start + stop.text.length;
    }
    return result + value.slice(last);
}

/**
 * The positions of the stops as CSS places them: a missing first one at 0 %, a missing last one at
 * 100 %, a run of missing ones spread evenly between the positioned neighbours around it.
 *
 * @param given - Each stop's position in percent, if one is written (and finite).
 * @returns Every stop's position.
 */
function spreadPositions(given: readonly (number | undefined)[]): number[] {
    const positions = given.map(position =>
        position !== undefined && Number.isFinite(position) ? position : undefined,
    );
    const last = positions.length - 1;
    positions[0] ??= 0;
    positions[last] ??= 100;
    for (let i = 1; i < last; i++) {
        if (positions[i] === undefined) {
            const next = positions.findIndex((position, j) => j > i && position !== undefined);
            const before = positions[i - 1] as number;
            positions[i] = before + ((positions[next] as number) - before) / (next - i + 1);
        }
    }
    return positions as number[];
}

/**
 * Reads a linear or radial gradient once (see the module remarks for the rules).
 *
 * @param value - A colour value; only a linear or radial gradient has a reading.
 * @returns The reading, or `undefined` for no gradient the Collection reads: a solid colour, a
 *   conic or repeating gradient, one with a stop no colour calculation reads or with fewer than two
 *   stops.
 * @example
 * readGradient('linear-gradient(90deg, #ff0000 0%, #0000ff 100%)')?.representative // → 'rgb(128, 0, 128)'
 * readGradient('linear-gradient(red, #000000)') // → undefined
 */
export function readGradient(value: string | null | undefined): GradientReading | undefined {
    if (typeof value !== 'string' || !isGradientColor(value)) {
        return undefined;
    }
    const open = value.indexOf('(');
    const close = value.lastIndexOf(')');
    const inner = close > open ? value.slice(open + 1, close) : value.slice(open + 1);
    const leading: string[] = [];
    const found: { text: string; start: number; given?: number; channels?: ColorChannels }[] = [];
    let cursor = 0;
    for (const arg of splitTopLevel(inner)) {
        const start = inner.indexOf(arg, cursor);
        cursor = start + arg.length;
        if (found.length === 0 && isLeadingArgument(arg)) {
            leading.push(arg);
            continue;
        }
        if (COLOR_HINT.test(arg)) {
            continue;
        }
        const [text, ...positions] = splitTopLevel(arg, ' ').filter(Boolean);
        if (text === undefined) {
            return undefined;
        }
        const transparent = text.toLowerCase() === TRANSPARENT;
        const channels = transparent ? undefined : solidChannelsOf(text);
        if (!transparent && !channels) {
            return undefined;
        }
        const given = positions[0]?.endsWith('%') ? parseFloat(positions[0]) : undefined;
        found.push({ text: transparent ? TRANSPARENT : text, start: open + 1 + start, given, channels });
    }
    if (found.length < 2) {
        return undefined;
    }
    const positions = spreadPositions(found.map(({ given }) => given));
    const stops: ReadStop[] = found
        .map(({ text, start, channels }, index) => ({
            text,
            start,
            position: positions[index],
            ...(channels ? { channels } : {}),
        }))
        .sort((a, b) => a.position - b.position);
    const kind = value.trimStart().slice(0, 'linear'.length).toLowerCase() === 'linear' ? 'linear' : 'radial';
    const representative = midpointOf(stops);
    const opaque = stops.every(stop => stop.channels?.alpha === 1);
    return {
        kind,
        stops: stops.map(({ text, position, channels }) => ({ text, position, ...(channels ? { channels } : {}) })),
        representative,
        points: opaque ? stops.map(stop => stop.channels as ColorChannels) : undefined,
        tint: opacity => (representative === undefined ? undefined : tinted(value, stops, opacity)),
        echarts:
            kind === 'linear' && close > open && representative !== undefined ? echartsOf(leading, stops) : undefined,
    };
}

/**
 * Color derivations that never throw.
 *
 * @module lib/helper/colorDerivation
 * @remarks
 * MUI's `alpha()` / `lighten()` throw on every value they cannot decompose — a
 * gradient, a color name, `transparent`, a CSS variable ("MUI: Unsupported …
 * color"). Every derivation outside ECharts and the configurator goes through
 * this module instead: the value is first reduced to its Repräsentative
 * Vollfarbe — a solid color a color
 * calculation reads stands for itself, a gradient for its color at the
 * midpoint, anything else for none — and a value without one derives
 * `undefined`, never an exception.
 *
 * Derivation only: which CSS property paints a value (gradient → `background`,
 * solid → `backgroundColor`) stays with its consumers (ADR-0097).
 */

import { alpha, decomposeColor, hslToRgb, lighten } from '@mui/material/styles';

import { isGradientColor } from './colorValidation';
import { extractColorFromValue } from './extractColorFromValue';

/** `rgb()` / `hsl()` in CSS's space syntax, an alpha after a slash. */
const SPACE_SYNTAX = /^(rgb|hsl)a?\(\s*([^\s,/]+)\s+([^\s,/]+)\s+([^\s,/]+)\s*(?:\/\s*([^\s,/]+)\s*)?\)$/;

/**
 * A solid value as MUI's parser can calculate with it. MUI splits `rgb()` / `hsl()` on commas
 * only, so the space syntax CSS also reads comes out as `rgba(51, , , 0.5)` — hand it over in
 * the comma syntax. Trailing whitespace goes too: in a `#rgba` MUI counts it as a fifth digit.
 * So does the letter case: CSS reads `RGB(…)`, MUI's parser only knows the lower-case names.
 */
function forCalculation(value: string): string {
    const solid = value.trimEnd().toLowerCase();
    const match = SPACE_SYNTAX.exec(solid);
    if (!match) {
        return solid;
    }
    const [, name, first, second, third, opacity] = match;
    if (opacity === undefined) {
        return `${name}(${first}, ${second}, ${third})`;
    }
    const fraction = opacity.endsWith('%') ? parseFloat(opacity) / 100 : parseFloat(opacity);
    return `${name}a(${first}, ${second}, ${third}, ${fraction})`;
}

/**
 * Whether a colour calculation reads a solid value: MUI's `decomposeColor` (the parser behind
 * `alpha`/`lighten`) on the form {@link forCalculation} hands it.
 * MUI's parser throws on few malformed values: `#xyz` or `hsl(foo)` pass it with channels that
 * are no colour, and a derivation from them would write CSS the browser drops. Those read as nothing.
 */
function calculationReads(value: string): boolean {
    try {
        const channels: readonly number[] = decomposeColor(forCalculation(value)).values;
        return channels.length >= 3 && channels.length <= 4 && channels.every(channel => Number.isFinite(channel));
    } catch {
        return false;
    }
}

/**
 * The Repräsentative Vollfarbe of a color value.
 *
 * @param value - Any color value: hex, rgb(a), hsl(a), a gradient, a CSS color name/keyword/variable, or nothing.
 * @returns A gradient's interpolated color at 50 %; any other value a color
 *   calculation reads (hex in every length, rgb(a), hsl(a), `color()`,
 *   each in any letter case) UNCHANGED, never trimmed; `undefined` for a value none reads — a color name,
 *   `transparent`, `var(…)`, a gradient without hex/rgb stops, a value starting
 *   with whitespace, `''` and `null`/`undefined`.
 * @remarks
 * The color calculation itself is the criterion: before this module the hover
 * tints and shadows called MUI's `alpha()`/`lighten()` on the stored value, so
 * every value MUI reads as given keeps its legacy derivation — including one
 * the picker rejects (`hsl()`, `#rgba`) and one with trailing whitespace, which
 * MUI reads past. MUI throws on a value starting with whitespace, so that one
 * has none. The derivations below hand MUI the value in the form its parser
 * knows ({@link forCalculation}), so their output is MUI's own.
 * @example
 * solidOf('#ff0000') // → '#ff0000'
 * solidOf('hsl(0, 100%, 50%)') // → 'hsl(0, 100%, 50%)'
 * solidOf('linear-gradient(90deg, #ff0000 0%, #0000ff 100%)') // → 'rgb(128, 0, 128)'
 * solidOf('transparent') // → undefined
 */
export function solidOf(value: string | null | undefined): string | undefined {
    if (typeof value !== 'string') {
        return undefined;
    }
    if (isGradientColor(value)) {
        return extractColorFromValue(value) ?? undefined;
    }
    return calculationReads(value) ? value : undefined;
}

/** A colour's sRGB channels: red, green and blue 0..255, alpha 0..1. */
export interface ColorChannels {
    r: number;
    g: number;
    b: number;
    alpha: number;
}

/**
 * The sRGB channels of a value's Repräsentative Vollfarbe, as the derivations read it — for a
 * calculation of its own (the Kontrastprüfung, `lib/theme/contrast`).
 *
 * @param value - Any color value (see {@link solidOf}).
 * @returns The channels, or `undefined` when the value has none or names a colour space other than
 *   sRGB (`color(display-p3 …)`). Never throws.
 * @example
 * channelsOf('rgba(0, 0, 0, 0.6)') // → { r: 0, g: 0, b: 0, alpha: 0.6 }
 * channelsOf('transparent') // → undefined
 */
export function channelsOf(value: string | null | undefined): ColorChannels | undefined {
    const solid = solidOf(value);
    if (solid === undefined) {
        return undefined;
    }
    try {
        let color = decomposeColor(forCalculation(solid));
        if (color.type === 'hsl' || color.type === 'hsla') {
            color = decomposeColor(hslToRgb(forCalculation(solid)));
        }
        const values: readonly number[] = color.values;
        const scale = color.type === 'color' ? 255 : 1;
        if (color.type === 'color' && color.colorSpace !== 'srgb') {
            return undefined;
        }
        const [r, g, b] = values.map(channel => channel * scale);
        const alphaChannel = values.length > 3 ? values[3] : 1;
        return [r, g, b, alphaChannel].every(Number.isFinite) ? { r, g, b, alpha: alphaChannel } : undefined;
    } catch {
        return undefined;
    }
}

/**
 * The value's Repräsentative Vollfarbe at the given opacity.
 *
 * @param value - Any color value (see {@link solidOf}).
 * @param opacity - Alpha in [0, 1] (MUI `alpha` semantics).
 * @returns The tinted color as MUI writes it (rgba(), hsla(), …), or `undefined` when the value has no
 *   Repräsentative Vollfarbe or MUI cannot calculate with it. Never throws.
 */
export function alphaOf(value: string | null | undefined, opacity: number): string | undefined {
    const solid = solidOf(value);
    if (solid === undefined) {
        return undefined;
    }
    try {
        return alpha(forCalculation(solid), opacity);
    } catch {
        return undefined;
    }
}

/** A colour inside a gradient: hex, `rgb(a)()` or `hsl(a)()`. */
const COLOR_TOKEN = /#[0-9a-f]{3,8}\b|(?:rgb|hsl)a?\([^)]*\)/gi;

/**
 * The value as it paints at an opacity: a solid as {@link alphaOf}, a gradient stop by stop — each
 * stop's own alpha times the opacity, the geometry and positions as given.
 *
 * @param value - Any color value (see {@link solidOf}).
 * @param opacity - Alpha in [0, 1].
 * @returns The tinted value, or `undefined` when the value (or a stop of the gradient) has no
 *   Repräsentative Vollfarbe. Never throws.
 * @example
 * tintOf('linear-gradient(90deg, #ff0000 0%, #0000ff 100%)', 0.5)
 * // → 'linear-gradient(90deg, rgba(255, 0, 0, 0.5) 0%, rgba(0, 0, 255, 0.5) 100%)'
 */
export function tintOf(value: string | null | undefined, opacity: number): string | undefined {
    if (typeof value !== 'string' || !isGradientColor(value)) {
        return alphaOf(value, opacity);
    }
    if (solidOf(value) === undefined) {
        return undefined;
    }
    let unreadable = false;
    const tinted = value.replace(COLOR_TOKEN, token => {
        const channels = channelsOf(token);
        const stop = channels && alphaOf(token, channels.alpha * opacity);
        if (stop === undefined) {
            unreadable = true;
            return token;
        }
        return stop;
    });
    return unreadable ? undefined : tinted;
}

/**
 * The value's Repräsentative Vollfarbe, lightened.
 *
 * @param value - Any color value (see {@link solidOf}).
 * @param coefficient - Lightening in [0, 1] (MUI `lighten` semantics).
 * @returns The lightened color as MUI writes it, or `undefined` when the value has no Repräsentative
 *   Vollfarbe or MUI cannot calculate with it. Never throws.
 */
export function lightenOf(value: string | null | undefined, coefficient: number): string | undefined {
    const solid = solidOf(value);
    if (solid === undefined) {
        return undefined;
    }
    try {
        return lighten(forCalculation(solid), coefficient);
    } catch {
        return undefined;
    }
}

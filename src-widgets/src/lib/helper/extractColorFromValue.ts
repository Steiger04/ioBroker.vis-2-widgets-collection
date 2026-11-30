/**
 * Extracts a usable color from a color value or gradient.
 *
 * @module lib/helper/extractColorFromValue
 * @remarks
 * For normal colors (Hex, RGB, RGBA), the value is returned unchanged.
 * For gradients (linear-gradient, radial-gradient), the color at 50% position
 * is calculated through linear interpolation between adjacent color stops.
 *
 * This is useful for extracting a representative color from gradients to use
 * in contexts that only support solid colors (e.g., icon colors, text colors).
 *
 * Uses centralized COLOR_PATTERNS from colorValidation.ts for consistency.
 */

import { COLOR_PATTERNS } from './colorValidation';
import { solidChannelsOf } from './solidChannels';

/**
 * Color stop interface for gradient parsing
 */
interface ColorStop {
    color: string; // Original color string (hex, rgb, rgba)
    position: number; // Position 0-100
}

/**
 * RGB color interface with alpha channel
 */
interface RGBColor {
    r: number; // 0-255
    g: number; // 0-255
    b: number; // 0-255
    a: number; // 0-1 (Alpha)
}

/**
 * Converts a hex color string to RGB color object.
 *
 * Supports 3, 6, and 8 character hex formats:
 * - #RGB (3 chars) → expands to #RRGGBB
 * - #RRGGBB (6 chars) → standard format
 * - #RRGGBBAA (8 chars) → includes alpha channel
 *
 * @param hex - Hex color string with leading #
 * @returns RGB color object or null if invalid format
 */
function hexToRGB(hex: string): RGBColor | null {
    if (!hex || typeof hex !== 'string') {
        return null;
    }

    const match = hex.match(COLOR_PATTERNS.HEX);

    if (!match) {
        return null;
    }

    let hexValue = match[1];

    // Expand 3-char hex to 6-char
    if (hexValue.length === 3) {
        hexValue = hexValue
            .split('')
            .map(char => char + char)
            .join('');
    }

    // Parse RGB values
    const r = parseInt(hexValue.substring(0, 2), 16);
    const g = parseInt(hexValue.substring(2, 4), 16);
    const b = parseInt(hexValue.substring(4, 6), 16);

    // Parse alpha if present (8-char hex)
    let a = 1.0;
    if (hexValue.length === 8) {
        const alphaValue = parseInt(hexValue.substring(6, 8), 16);
        a = Math.round((alphaValue / 255) * 1000) / 1000; // Round to 3 decimals
    }

    return { r, g, b, a };
}

/**
 * Converts an RGB/RGBA string to RGB color object.
 *
 * Supports both rgb() and rgba() formats.
 * Alpha defaults to 1.0 for rgb() format.
 *
 * @param rgb - RGB or RGBA string
 * @returns RGB color object or null if invalid format
 */
function rgbToRGB(rgb: string): RGBColor | null {
    if (!rgb || typeof rgb !== 'string') {
        return null;
    }

    const match = rgb.match(COLOR_PATTERNS.RGB);

    if (!match) {
        return null;
    }

    // Extract values from the match
    const components = rgb.match(/\d+\.?\d*/g);
    if (!components || components.length < 3) {
        return null;
    }

    const r = parseInt(components[0], 10);
    const g = parseInt(components[1], 10);
    const b = parseInt(components[2], 10);
    const a = components[3] !== undefined ? parseFloat(components[3]) : 1.0;

    // Validate ranges
    if (r < 0 || r > 255 || g < 0 || g > 255 || b < 0 || b > 255 || a < 0 || a > 1) {
        return null;
    }

    return { r, g, b, a: Math.round(a * 1000) / 1000 }; // Round to 3 decimals
}

/**
 * Parses a color string to RGB color object.
 *
 * Dispatcher function that detects color format and calls appropriate parser.
 * Supports: Hex (#RGB, #RRGGBB, #RRGGBBAA), RGB, and RGBA formats.
 *
 * @param color - Color string in any supported format
 * @returns RGB color object or null if invalid format
 */
function parseColorToRGB(color: string): RGBColor | null {
    if (!color || typeof color !== 'string') {
        return null;
    }

    const trimmedColor = color.trim();

    // Hex format
    if (trimmedColor.startsWith('#')) {
        return hexToRGB(trimmedColor);
    }

    // RGB/RGBA format - case-insensitive
    if (trimmedColor.toLowerCase().startsWith('rgb')) {
        return rgbToRGB(trimmedColor);
    }

    return null;
}

/**
 * Parses a gradient stop's colour: hex and rgb(a) as {@link parseColorToRGB}, every other solid a
 * colour calculation reads (`hsl(a)`, `color(srgb …)`) by the shared reading of
 * `lib/helper/solidChannels` — so a gradient reads the stops a solid colour may be. A solid value
 * itself keeps its own reading ({@link extractColorFromValue}).
 *
 * @param color - The stop's colour.
 * @returns RGB color object or null if no colour calculation reads it
 */
function parseStopColor(color: string): RGBColor | null {
    const rgb = parseColorToRGB(color);
    if (rgb) {
        return rgb;
    }
    const channels = solidChannelsOf(color.trim());
    return channels
        ? {
              r: Math.round(channels.r),
              g: Math.round(channels.g),
              b: Math.round(channels.b),
              a: Math.round(channels.alpha * 1000) / 1000,
          }
        : null;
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

/**
 * Splits a text at the separators outside any parentheses, each part trimmed.
 *
 * @param text - The text, e.g. the arguments of a CSS function.
 * @param separator - The separating character.
 */
function splitTopLevel(text: string, separator = ','): string[] {
    const parts: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (char === '(') {
            depth++;
        } else if (char === ')') {
            depth--;
        } else if (char === separator && depth === 0) {
            parts.push(text.slice(start, i).trim());
            start = i + 1;
        }
    }
    parts.push(text.slice(start).trim());
    return parts;
}

/** A gradient taken apart: the arguments before its first stop and its stops, sorted by position. */
interface ParsedGradient {
    leading: string[];
    stops: ColorStop[];
}

/**
 * Takes a gradient apart. Every stop's colour must be one a colour calculation reads (hex, `rgb()`,
 * `hsl()`, …) or `transparent`: a stop it cannot read (a colour name, `var(…)`) is never skipped —
 * the remaining stops would be spread over the gradient as if it were not there, and every colour
 * read from them would be one the gradient does not show — so such a gradient has none. Vendor
 * prefixes, direction, shape and position words (also the legacy ones) and colour hints are ignored.
 * Missing positions are distributed evenly; a stop takes its first position.
 *
 * @param gradient - Gradient string (linear-gradient or radial-gradient).
 * @returns The leading arguments and the stops, or null for no gradient with two stops.
 */
function parseGradient(gradient: string): ParsedGradient | null {
    if (!gradient || typeof gradient !== 'string') {
        return null;
    }
    const open = gradient.indexOf('(');
    if (open === -1) {
        return null;
    }
    const close = gradient.lastIndexOf(')');
    const args = splitTopLevel(close > open ? gradient.slice(open + 1, close) : gradient.slice(open + 1));
    const leading: string[] = [];
    const found: { color: string; position?: number }[] = [];
    for (const arg of args) {
        if (found.length === 0 && isLeadingArgument(arg)) {
            leading.push(arg);
            continue;
        }
        if (COLOR_HINT.test(arg)) {
            continue;
        }
        const [color, ...positions] = splitTopLevel(arg, ' ').filter(Boolean);
        if (color === undefined || (color.toLowerCase() !== TRANSPARENT && !parseStopColor(color))) {
            return null;
        }
        const position = positions[0]?.endsWith('%') ? parseFloat(positions[0]) : undefined;
        found.push({ color: color.toLowerCase() === TRANSPARENT ? TRANSPARENT : color, position });
    }
    if (found.length < 2) {
        return null; // Invalid gradient: need at least 2 color stops
    }
    const stops = found.map(({ color, position }, index) => ({
        color,
        // Position explicitly specified, else evenly distributed
        position: position !== undefined && Number.isFinite(position) ? position : (index / (found.length - 1)) * 100,
    }));
    // Sort by position (ascending)
    stops.sort((a, b) => a.position - b.position);
    return { leading, stops };
}

/**
 * Parses gradient color stops from a gradient string ({@link parseGradient}).
 *
 * @param gradient - Gradient string (linear-gradient or radial-gradient)
 * @returns Array of color stops sorted by position, or null if invalid
 */
function parseGradientColorStops(gradient: string): ColorStop[] | null {
    return parseGradient(gradient)?.stops ?? null;
}

/**
 * The channels a stop draws towards a partner stop. A `transparent` stop draws as CSS interpolates
 * it (premultiplied): the colour of the stop it fades from or to, at alpha 0 — the partner's, else
 * the nearest readable stop's.
 *
 * @param stops - All stops, sorted by position.
 * @param index - The stop.
 * @param partner - The other stop of the segment, if there is one.
 * @returns The channels, or null when no stop of the gradient is readable.
 */
function channelsAt(stops: readonly ColorStop[], index: number, partner?: number): RGBColor | null {
    if (stops[index].color !== TRANSPARENT) {
        return parseStopColor(stops[index].color);
    }
    const order = [
        ...(partner === undefined ? [] : [partner]),
        ...stops.map((_stop, i) => i).sort((a, b) => Math.abs(a - index) - Math.abs(b - index) || a - b),
    ];
    const source = order.find(i => stops[i].color !== TRANSPARENT);
    const rgb = source === undefined ? null : parseStopColor(stops[source].color);
    return rgb && { ...rgb, a: 0 };
}

/**
 * Interpolates color at 50% position between color stops.
 *
 * Finds two adjacent color stops around 50% position and performs linear
 * interpolation for RGB and alpha channels. Handles edge cases where all
 * stops are below or above 50%, or there's an exact stop at 50%.
 *
 * @param colorStops - Array of color stops sorted by position
 * @returns Interpolated color as rgba() string, or null if invalid
 */
function interpolateColorAt50(colorStops: ColorStop[]): string | null {
    if (!colorStops || colorStops.length < 2) {
        return null;
    }
    const format = (rgb: RGBColor | null): string | null =>
        rgb && (rgb.a === 1 ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${rgb.a})`);

    // Find exact stop at 50%
    const exact = colorStops.findIndex(stop => stop.position === 50);
    if (exact !== -1) {
        return format(channelsAt(colorStops, exact));
    }

    // Find adjacent stops around 50%
    let lower = -1;
    let upper = -1;

    for (let i = 0; i < colorStops.length; i++) {
        if (colorStops[i].position <= 50) {
            lower = i;
        }
        if (colorStops[i].position > 50 && upper === -1) {
            upper = i;
            break;
        }
    }

    // Edge case: All stops below 50%
    if (upper === -1 && lower !== -1) {
        return format(channelsAt(colorStops, lower));
    }

    // Edge case: All stops above 50%
    if (lower === -1 && upper !== -1) {
        return format(channelsAt(colorStops, upper));
    }

    // Should not happen with valid gradient, but defensive check
    if (lower === -1 || upper === -1) {
        return null;
    }

    // Parse both colors; a transparent end takes the other's colour (premultiplied, as CSS draws it)
    const lowerRGB = channelsAt(colorStops, lower, upper);
    const upperRGB = channelsAt(colorStops, upper, lower);

    if (!lowerRGB || !upperRGB) {
        return null;
    }

    // Calculate interpolation factor
    const range = colorStops[upper].position - colorStops[lower].position;

    // Handle division by zero (identical positions)
    if (range === 0) {
        return format(upperRGB);
    }

    const factor = (50 - colorStops[lower].position) / range;

    // Interpolate each channel
    const r = Math.round(lowerRGB.r + (upperRGB.r - lowerRGB.r) * factor);
    const g = Math.round(lowerRGB.g + (upperRGB.g - lowerRGB.g) * factor);
    const b = Math.round(lowerRGB.b + (upperRGB.b - lowerRGB.b) * factor);
    const a = Math.round((lowerRGB.a + (upperRGB.a - lowerRGB.a) * factor) * 1000) / 1000; // 3 decimals

    return format({ r, g, b, a });
}

/**
 * Extracts a usable color from a color value or gradient.
 *
 * For normal colors (Hex, RGB, RGBA), the value is returned unchanged.
 * For gradients (linear-gradient, radial-gradient), the color at 50% position
 * is calculated through linear interpolation between adjacent color stops.
 *
 * This is useful for extracting a representative color from gradients to use
 * in contexts that only support solid colors (e.g., icon colors, text colors).
 *
 * @param value - Color value (Hex, RGB, RGBA) or gradient (linear/radial)
 * @returns The color as string (for gradients: interpolated color at 50%), or null on error
 * @example
 * // Normal colors (returned unchanged)
 * extractColorFromValue('#ff0000') // → '#ff0000'
 * extractColorFromValue('rgba(255, 0, 0, 0.5)') // → 'rgba(255, 0, 0, 0.5)'
 * @example
 * // Linear gradient with explicit stops
 * extractColorFromValue('linear-gradient(90deg, #ff0000 0%, #00ff00 50%, #0000ff 100%)')
 * // → 'rgba(0, 255, 0, 1)' (exact color at 50%)
 * @example
 * // Invalid inputs
 * extractColorFromValue(null) // → null
 * extractColorFromValue('invalid-color') // → null
 */
export function extractColorFromValue(value: string | null | undefined): string | null {
    // Null/undefined check
    if (value == null) {
        return null;
    }

    // Type guard for string
    if (typeof value !== 'string') {
        return null;
    }

    // Trim and empty check
    const trimmedValue = value.trim();
    if (trimmedValue === '') {
        return null;
    }

    // Check if value is a gradient using centralized pattern
    const isGradient = COLOR_PATTERNS.GRADIENT_PREFIX.test(trimmedValue);

    // For solid colors, validate and return unchanged
    if (!isGradient) {
        // Validate that it's a valid color format
        const validColor = parseColorToRGB(trimmedValue);
        if (!validColor) {
            return null;
        }
        return trimmedValue;
    }

    // For gradients, parse and interpolate at 50%
    try {
        const colorStops = parseGradientColorStops(trimmedValue);
        if (!colorStops) {
            return null;
        }

        const interpolatedColor = interpolateColorAt50(colorStops);
        return interpolatedColor;
    } catch {
        // Parse error: return null
        return null;
    }
}

/**
 * Extracts the ordered colour stops from a CSS gradient string.
 *
 * Unlike {@link extractColorFromValue} (which interpolates ONE representative colour at 50%),
 * this returns every stop colour in gradient order — for consumers that need the full stop list.
 * echarts `visualMap.inRange.color` is exactly such a consumer: a value→colour scale IS a
 * gradient, represented as an ordered colour array.
 *
 * @param value - Colour value (gradient or solid).
 * @returns Ordered colour strings (hex/rgb/rgba) in gradient order, or `null` if `value` is not a
 *   gradient.
 * @example
 * extractGradientColors('linear-gradient(90deg, #ff0000 0%, #0000ff 100%)') // → ['#ff0000', '#0000ff']
 * extractGradientColors('#ff0000') // → null (solid colour, not a gradient)
 */
export function extractGradientColors(value: string | null | undefined): string[] | null {
    if (value == null || typeof value !== 'string') {
        return null;
    }
    const trimmed = value.trim();
    if (!trimmed || !COLOR_PATTERNS.GRADIENT_PREFIX.test(trimmed)) {
        return null;
    }
    const stops = parseGradientColorStops(trimmed);
    return stops && stops.length ? stops.map(stop => stop.color) : null;
}

// ─── echarts LinearGradient (area fill, ADR-0008 r4 line-family) ─────────────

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
function echartsStopsOf(stops: readonly ColorStop[], index: number): EchartsColorStop[] {
    const offset = stops[index].position / 100;
    if (stops[index].color !== TRANSPARENT) {
        return [{ offset, color: stops[index].color }];
    }
    const sides = [index - 1, index + 1].filter(side => side >= 0 && side < stops.length);
    const colors = sides
        .map(side => channelsAt(stops, index, side))
        .map(rgb => (rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0)` : TRANSPARENT));
    return [...new Set(colors)].map(color => ({ offset, color }));
}

/**
 * Parse a CSS `linear-gradient(...)` string into an echarts {@link EchartsLinearGradient} for use
 * as `areaStyle.color` (ADR-0008 r4 line-family gradient area). Honours the CSS angle/direction
 * (D5): e.g. `linear-gradient(180deg, …)` → top→bottom; `linear-gradient(90deg, …)` → left→right.
 *
 * The gradient line is centered in the [0,1] box along the parsed direction, so any angle renders
 * correctly. Only `linear-gradient` is supported (radial → `null`, callers fall back to flat).
 * Stops keep their CSS order; missing positions are distributed evenly (CSS semantics).
 *
 * @param value - CSS gradient string.
 * @returns The echarts linear-gradient object, or `null` if `value` is not a linear gradient.
 * @example
 * toEchartsLinearGradient('linear-gradient(180deg, #8ec6ad 0%, #ffe 100%)')
 * // → { type:'linear', x:0.5, y:0, x2:0.5, y2:1, colorStops:[{offset:0,color:'#8ec6ad'},{offset:1,color:'#ffe'}] }
 */
export function toEchartsLinearGradient(value: string | null | undefined): EchartsLinearGradient | null {
    if (value == null || typeof value !== 'string') {
        return null;
    }
    const trimmed = value.trim();
    if (!/^linear-gradient\(/i.test(trimmed)) {
        return null;
    }
    const open = trimmed.indexOf('(');
    const close = trimmed.lastIndexOf(')');
    if (open === -1 || close === -1 || close < open) {
        return null;
    }
    const parsed = parseGradient(trimmed.slice(0, close + 1));
    if (!parsed) {
        return null;
    }
    const { leading, stops } = parsed;
    if (stops.every(stop => stop.color === TRANSPARENT)) {
        return null;
    }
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
        colorStops: stops.flatMap((stop, index) => echartsStopsOf(stops, index)),
    };
}

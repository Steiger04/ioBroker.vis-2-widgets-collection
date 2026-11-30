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
 * What may stand before a gradient's first stop: a direction (`to …`, an angle), a radial shape,
 * size or position, or an interpolation space (`in oklch`).
 */
const LEADING_ARGUMENT =
    /^(?:to\s|in\s|at\s|circle\b|ellipse\b|closest-|farthest-|[-+]?[\d.]+(?:deg|grad|rad|turn|[a-z%]*)(?:\s|$))/i;

/** A colour hint between two stops: a lone position. */
const COLOR_HINT = /^[-+]?[\d.]+[a-z%]*$/i;

/** A stop whose colour a colour calculation reads: hex or `rgb()` / `rgba()`. */
const READABLE_STOP = /^(?:#[0-9a-f]{3,8}|rgba?\()/i;

/**
 * Whether every colour stop of a gradient is one a colour calculation reads. A stop it cannot read
 * (a colour name, `transparent`, `var(…)`, `hsl()`) is never skipped: the remaining stops would
 * be spread over the gradient as if it were not there, and every colour read from them would be
 * one the gradient does not show.
 *
 * @param gradient - Gradient string (linear-gradient or radial-gradient).
 * @returns True when every stop is hex or rgb(a).
 */
function readsEveryStop(gradient: string): boolean {
    const open = gradient.indexOf('(');
    const close = gradient.lastIndexOf(')');
    const inner = close > open ? gradient.slice(open + 1, close) : gradient.slice(open + 1);
    const args: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < inner.length; i++) {
        const char = inner[i];
        if (char === '(') {
            depth++;
        } else if (char === ')') {
            depth--;
        } else if (char === ',' && depth === 0) {
            args.push(inner.slice(start, i).trim());
            start = i + 1;
        }
    }
    args.push(inner.slice(start).trim());

    return args.every(
        (arg, index) => READABLE_STOP.test(arg) || COLOR_HINT.test(arg) || (index === 0 && LEADING_ARGUMENT.test(arg)),
    );
}

/**
 * Parses gradient color stops from a gradient string.
 *
 * Extracts color values and positions from linear-gradient or radial-gradient strings.
 * Missing positions are distributed evenly (0%, 50%, 100% for 3 stops, etc.).
 * Vendor prefixes and direction keywords are ignored. A gradient with a stop no colour
 * calculation reads ({@link readsEveryStop}) has none.
 *
 * @param gradient - Gradient string (linear-gradient or radial-gradient)
 * @returns Array of color stops sorted by position, or null if invalid
 */
function parseGradientColorStops(gradient: string): ColorStop[] | null {
    if (!gradient || typeof gradient !== 'string') {
        return null;
    }
    if (!readsEveryStop(gradient)) {
        return null;
    }

    const colorStopRegex = /(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))\s*(\d+(?:\.\d+)?%)?/gi;
    const matches = Array.from(gradient.matchAll(colorStopRegex));

    if (matches.length < 2) {
        return null; // Invalid gradient: need at least 2 color stops
    }

    const colorStops: ColorStop[] = matches.map((match, index) => {
        const color = match[1];
        let position: number;

        if (match[2]) {
            // Position explicitly specified
            position = parseFloat(match[2]);
        } else {
            // Calculate evenly distributed position
            position = (index / (matches.length - 1)) * 100;
        }

        return { color, position };
    });

    // Sort by position (ascending)
    colorStops.sort((a, b) => a.position - b.position);

    return colorStops;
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

    // Find exact stop at 50%
    const exactStop = colorStops.find(stop => stop.position === 50);
    if (exactStop) {
        const rgb = parseColorToRGB(exactStop.color);
        if (!rgb) {
            return null;
        }
        return rgb.a === 1 ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${rgb.a})`;
    }

    // Find adjacent stops around 50%
    let lowerStop: ColorStop | null = null;
    let upperStop: ColorStop | null = null;

    for (let i = 0; i < colorStops.length; i++) {
        if (colorStops[i].position <= 50) {
            lowerStop = colorStops[i];
        }
        if (colorStops[i].position > 50 && !upperStop) {
            upperStop = colorStops[i];
            break;
        }
    }

    // Edge case: All stops below 50%
    if (!upperStop && lowerStop) {
        const rgb = parseColorToRGB(lowerStop.color);
        if (!rgb) {
            return null;
        }
        return rgb.a === 1 ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${rgb.a})`;
    }

    // Edge case: All stops above 50%
    if (!lowerStop && upperStop) {
        const rgb = parseColorToRGB(upperStop.color);
        if (!rgb) {
            return null;
        }
        return rgb.a === 1 ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${rgb.a})`;
    }

    // Should not happen with valid gradient, but defensive check
    if (!lowerStop || !upperStop) {
        return null;
    }

    // Parse both colors
    const lowerRGB = parseColorToRGB(lowerStop.color);
    const upperRGB = parseColorToRGB(upperStop.color);

    if (!lowerRGB || !upperRGB) {
        return null;
    }

    // Calculate interpolation factor
    const range = upperStop.position - lowerStop.position;

    // Handle division by zero (identical positions)
    if (range === 0) {
        const rgb = upperRGB;
        return rgb.a === 1 ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${rgb.a})`;
    }

    const factor = (50 - lowerStop.position) / range;

    // Interpolate each channel
    const r = Math.round(lowerRGB.r + (upperRGB.r - lowerRGB.r) * factor);
    const g = Math.round(lowerRGB.g + (upperRGB.g - lowerRGB.g) * factor);
    const b = Math.round(lowerRGB.b + (upperRGB.b - lowerRGB.b) * factor);
    const a = Math.round((lowerRGB.a + (upperRGB.a - lowerRGB.a) * factor) * 1000) / 1000; // 3 decimals

    // Return as rgba string
    return a === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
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
    const inner = trimmed.slice(open + 1, close);
    // Direction prefix = everything before the first colour token (# or rgb()/rgba()).
    const firstColor = inner.search(/#[0-9a-fA-F]|rgba?\(/i);
    const dirPrefix = firstColor === -1 ? '' : inner.slice(0, firstColor).replace(/[,;]?\s*$/, '');
    const stopsStr = firstColor === -1 ? inner : inner.slice(firstColor);
    const [dx, dy] = parseCssGradientDirection(dirPrefix);
    const stops = parseGradientColorStops(`linear-gradient(${stopsStr})`);
    if (!stops || !stops.length) {
        return null;
    }
    // Round to 6 decimals: sin/cos of non-cardinal angles leave FP noise (e.g. cos 90° ≈ 6e-17)
    // that is invisible to the renderer but breaks exact-equality assertions / clean values.
    const round6 = (n: number): number => Math.round(n * 1e6) / 1e6;
    return {
        type: 'linear',
        x: round6(0.5 - dx / 2),
        y: round6(0.5 - dy / 2),
        x2: round6(0.5 + dx / 2),
        y2: round6(0.5 + dy / 2),
        colorStops: stops.map(s => ({ offset: s.position / 100, color: s.color })),
    };
}

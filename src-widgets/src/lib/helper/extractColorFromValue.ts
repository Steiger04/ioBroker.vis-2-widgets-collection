/**
 * Extracts a usable color from a color value or gradient.
 *
 * @module lib/helper/extractColorFromValue
 * @remarks
 * Adapters over the Verlaufs-Lesung (`lib/helper/gradientReading`): a gradient's Repräsentative
 * Vollfarbe, its stop colours and its echarts form. A solid colour keeps its own, frozen reading
 * (hex and comma `rgb()` / `rgba()` only — the Button-Group tints read it, ADR-0004).
 */

import { COLOR_PATTERNS, isGradientColor } from './colorValidation';
import { readGradient, type EchartsLinearGradient } from './gradientReading';

export type { EchartsColorStop, EchartsLinearGradient } from './gradientReading';

/**
 * Whether {@link extractColorFromValue} passes a solid colour on — its frozen reading (ADR-0004):
 * `#rgb`, `#rrggbb`, `#rrggbbaa`, and `rgb()` / `rgba()` in comma syntax with channels 0–255
 * and an alpha 0–1, read digit by digit (so `.5` reads as 5 and has none).
 *
 * @param color - Trimmed colour text.
 */
function isFrozenSolid(color: string): boolean {
    if (COLOR_PATTERNS.HEX.test(color)) {
        return true;
    }
    if (!COLOR_PATTERNS.RGB.test(color)) {
        return false;
    }
    const [r, g, b, a = 1] = (color.match(/\d+\.?\d*/g) ?? []).map(component => parseFloat(component));
    return [r, g, b].every(channel => channel >= 0 && channel <= 255) && a >= 0 && a <= 1;
}

/**
 * Extracts a usable color from a color value or gradient.
 *
 * For solid colours (hex, comma `rgb()` / `rgba()`), the trimmed value is returned unchanged.
 * For gradients (linear-gradient, radial-gradient), its Repräsentative Vollfarbe: the color at the
 * 50% position, interpolated between the adjacent color stops (`lib/helper/gradientReading`).
 *
 * This is useful for extracting a representative color from gradients to use
 * in contexts that only support solid colors (e.g., icon colors, text colors).
 *
 * @param value - Color value (hex, rgb, rgba) or gradient (linear/radial)
 * @returns The color as string (for gradients: interpolated color at 50%), or null on error
 * @example
 * // Normal colors (returned unchanged)
 * extractColorFromValue('#ff0000') // → '#ff0000'
 * extractColorFromValue('rgba(255, 0, 0, 0.5)') // → 'rgba(255, 0, 0, 0.5)'
 * @example
 * // Linear gradient with explicit stops
 * extractColorFromValue('linear-gradient(90deg, #ff0000 0%, #00ff00 50%, #0000ff 100%)')
 * // → 'rgb(0, 255, 0)' (exact color at 50%)
 * @example
 * // Invalid inputs
 * extractColorFromValue(null) // → null
 * extractColorFromValue('invalid-color') // → null
 */
export function extractColorFromValue(value: string | null | undefined): string | null {
    if (typeof value !== 'string') {
        return null;
    }
    const trimmed = value.trim();
    if (!isGradientColor(trimmed)) {
        return isFrozenSolid(trimmed) ? trimmed : null;
    }
    return readGradient(trimmed)?.representative ?? null;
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
 * @returns Ordered colour strings as written (`transparent` in lower case) in gradient order, or
 *   `null` if `value` is no gradient the Verlaufs-Lesung reads.
 * @example
 * extractGradientColors('linear-gradient(90deg, #ff0000 0%, #0000ff 100%)') // → ['#ff0000', '#0000ff']
 * extractGradientColors('#ff0000') // → null (solid colour, not a gradient)
 */
export function extractGradientColors(value: string | null | undefined): string[] | null {
    return readGradient(value?.trim())?.stops.map(stop => stop.text) ?? null;
}

// ─── echarts LinearGradient (area fill, ADR-0008 r4 line-family) ─────────────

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
    return readGradient(value?.trim())?.echarts ?? null;
}

/**
 * Centralized colour patterns and predicates.
 *
 * @module lib/helper/colorValidation
 * @remarks
 * - The two solid patterns (`COLOR_PATTERNS`): hex (`#rgb`, `#rrggbb`, `#rrggbbaa`) and comma
 *   `rgb()` / `rgba()` — the frozen solid reading of `extractColorFromValue` (ADR-0004) and the
 *   fallback of the Regeln für Farbeingaben without a browser. Every other colour calculation reads
 *   a solid by `lib/helper/solidChannels` (hex in every length, `rgb(a)`, `hsl(a)`, `color()`).
 * - The gradient predicates, the one place that says what a gradient is: {@link isCssGradient}
 *   (a text that is any CSS gradient function — the Regeln für Farbeingaben), {@link namesCssGradient}
 *   (a text that names one anywhere — the theme's palette and surfaces) and {@link isGradientColor}
 *   (a gradient the Collection reads: linear or radial, by the Verlaufs-Lesung
 *   `lib/helper/gradientReading`).
 */

/**
 * The solid colour patterns of the frozen hex/rgb reading.
 *
 * @remarks
 * Used by:
 * - the Regeln für Farbeingaben (`colorInputRules`: hex/rgb fallback without `CSS.supports`)
 * - extractColorFromValue (its frozen solid reading, ADR-0004)
 */
export const COLOR_PATTERNS = {
    /**
     * Hex color validation: #RGB, #RRGGBB, #RRGGBBAA
     */
    HEX: /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/,

    /**
     * RGB/RGBA validation: rgb(r, g, b) or rgba(r, g, b, a)
     */
    RGB: /^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(,\s*[\d.]+\s*)?\)$/i,
} as const;

/** The start of a gradient the Collection reads: `linear-gradient(` or `radial-gradient(`. */
const READ_GRADIENT = /^(?:linear|radial)-gradient\(/i;

/** The start of any CSS gradient function, also `conic-` and `repeating-…-gradient(`. */
const ANY_GRADIENT = /^(?:repeating-)?(?:linear|radial|conic)-gradient\(/i;

/** The name of a CSS gradient function anywhere in a text. */
const GRADIENT_NAME = /\b(?:linear|radial|conic)-gradient\b/i;

/**
 * Whether a text is meant as a gradient: any CSS gradient function — linear, radial or conic,
 * repeating or not — usable or not. What a solid-only colour field rejects as a gradient
 * (Regeln für Farbeingaben) and what the theme stores as a Theme-Verlauf instead of a palette
 * colour, so its validation reports it at the surface.
 *
 * @param value - Anything; only a text, trimmed, can be one.
 * @example
 * isCssGradient('conic-gradient(red, blue)') // true
 * isCssGradient('#ff0000') // false
 */
export function isCssGradient(value: unknown): value is string {
    return typeof value === 'string' && ANY_GRADIENT.test(value.trim());
}

/**
 * Whether a text names a CSS gradient function anywhere — linear, radial or conic, also behind a
 * vendor prefix, `repeating-` or other text, with or without its parenthesis: what the theme takes
 * as meant for a gradient. The palette rejects such a text as no colour, and a theme surface stores
 * it as its Theme-Verlauf, so the validation reports it at the surface. Wider than
 * {@link isCssGradient}, which the Regeln für Farbeingaben use.
 *
 * @param value - Anything; only a text can name one.
 * @example
 * namesCssGradient('-webkit-linear-gradient(red, blue)') // true
 * namesCssGradient('#ff0000') // false
 */
export function namesCssGradient(value: unknown): value is string {
    return typeof value === 'string' && GRADIENT_NAME.test(value);
}

/**
 * Whether a colour value is a gradient the Collection reads: a linear or radial one (the Verlaufs-
 * Lesung, `lib/helper/gradientReading`). A conic or repeating gradient is none.
 *
 * @param value - Color string, trimmed before the check.
 * @returns true if a linear or radial gradient, false otherwise
 * @example
 * isGradientColor('linear-gradient(red, blue)') // true
 * isGradientColor('radial-gradient(circle, red, blue)') // true
 * isGradientColor('#ff0000') // false
 * isGradientColor('') // false
 */
export function isGradientColor(value: string | null | undefined): boolean {
    return typeof value === 'string' && READ_GRADIENT.test(value.trim());
}

/**
 * The browser's own CSS colour check, `CSS.supports('color', text)` — the common base of the
 * Regeln für Farbeingaben (`colorInputRules.isBrowserCssColor`) and the theme validation
 * (`lib/theme/validateTheme.isValidCssColor`, ADR-0020). Where no `CSS.supports` exists (node)
 * it has no answer; each caller keeps its own fallback (the rules: hex / `rgb()` only; the theme
 * validation: accept).
 *
 * @param text - Trimmed colour text.
 * @returns The browser's verdict, or undefined without `CSS.supports`.
 */
export function supportsCssColor(text: string): boolean | undefined {
    const css = (globalThis as { CSS?: { supports?: (property: string, value: string) => boolean } }).CSS;
    return typeof css?.supports === 'function' ? css.supports('color', text) : undefined;
}

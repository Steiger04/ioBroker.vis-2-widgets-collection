/**
 * Reads a computed CSS `padding` shorthand per side, for DOM tests.
 *
 * @module lib/testing/paddingSides
 */

/**
 * Expands a computed `padding` shorthand (1–4 values) to its four sides in px.
 *
 * @param padding - The computed shorthand, e.g. `'9px 17px'`; empty for no padding.
 * @returns `[top, right, bottom, left]` in px; all 0 for an empty value.
 */
export function paddingSides(padding: string): [number, number, number, number] {
    const values =
        padding.trim() === ''
            ? [0]
            : padding
                  .trim()
                  .split(/\s+/)
                  .map(value => parseFloat(value));
    const [top, right = top, bottom = top, left = right] = values;
    return [top, right, bottom, left];
}

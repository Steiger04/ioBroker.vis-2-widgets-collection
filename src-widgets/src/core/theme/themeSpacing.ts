/**
 * The theme's spacing in px, as the theme draws it (ADR-0125 addendum "closing architecture review"
 * no. 2).
 *
 * @module core/theme/themeSpacing
 * @remarks
 * Code that counts with the theme's spacing — the frame's Eckeneinzug, the runtime dialogs, the
 * heating family's size stages, Light2's modal width — reads it here, not from `theme.spacing()`
 * as a string: with the Theme Studio's CSS variables on, `theme.spacing(k)` answers
 * `calc(k * var(--vis2c-spacing))` (or the bare `var(…)` for one unit), which does not parse as px.
 * The variable is resolved from the theme's own style sheets, else from the fallback the expression
 * carries (a theme fresh from `createTheme` has one, one a ThemeProvider rebuilt has none). A value
 * set only in the user's own CSS is not seen — no measurement in the document (ADR-0122 addendum
 * 2026-11-27). A spacing given as a string without CSS variables (`calc(k * 0.75rem)`) reads the
 * same way, so a spacing does not jump when the CSS variables are switched. A spacing that does not
 * read as px at all counts as MUI's standard 8 px a unit.
 * Cached per theme: a theme with CSS variables builds its style sheets to answer.
 */
import type { Theme } from '@mui/material/styles';

/** MUI's standard spacing unit in px — what a spacing stands in for that does not read as px. */
const STANDARD_SPACING_PX = 8;

/**
 * The px of one rem in the theme: its root font size (`typography.htmlFontSize`), else the browser's
 * standard 16 px.
 *
 * @param theme - The theme.
 * @returns The px of one rem.
 */
export function rootFontPx(theme: Theme): number {
    return theme.typography.htmlFontSize ?? 16;
}

/**
 * A CSS length in px, if it reads as one: a number, `…px`, or `…rem` at the theme's root size.
 *
 * @param value - The CSS value.
 * @param rootPx - The px of one rem.
 * @returns The px, or `undefined`.
 */
export function cssLengthPx(value: unknown, rootPx: number): number | undefined {
    if (typeof value === 'number') {
        return value;
    }
    const match = typeof value === 'string' ? /^\s*(-?\d*\.?\d+)(px|rem)\s*$/.exec(value) : null;
    if (!match) {
        return undefined;
    }
    return parseFloat(match[1]) * (match[2] === 'rem' ? rootPx : 1);
}

/**
 * A line height as a factor of the font, if it is one: a number, also written as text.
 *
 * @param value - The CSS `line-height`.
 * @returns The factor, or `undefined` (a length, `normal`).
 */
export function lineHeightFactor(value: unknown): number | undefined {
    return typeof value === 'number' || /^\s*\d*\.?\d+\s*$/.test(String(value)) ? Number(value) : undefined;
}

/**
 * A spacing as an expression: with CSS variables on `calc(0.5 * var(--vis2c-spacing))`, or the bare
 * `var(…)` for one unit — with the theme's value as fallback when the theme is fresh from
 * `createTheme`, without once a ThemeProvider has rebuilt it; for a spacing given as a string
 * without CSS variables `calc(0.5 * 0.75rem)`. Groups: factor, variable, fallback, length.
 */
const SPACING_EXPRESSION =
    /^\s*(?:calc\(\s*(-?\d*\.?\d+)\s*\*\s*)?(?:var\(\s*(--[\w-]+)\s*(?:,\s*([^()]+?)\s*)?\)|(-?\d*\.?\d+(?:px|rem)))\s*\)?\s*$/;

/** A theme with CSS variables on: it writes its variables' values into style sheets. */
type CssVarsSheets = { generateStyleSheets?: () => Array<Record<string, unknown>> };

/**
 * The value a theme with CSS variables gives a variable: the first style sheet that sets it.
 *
 * @param theme - The theme.
 * @param name - The variable, e.g. `--vis2c-spacing`.
 * @returns The value, or `undefined`.
 */
function cssVarValueOf(theme: Theme, name: string): unknown {
    for (const sheet of (theme as CssVarsSheets).generateStyleSheets?.() ?? []) {
        for (const css of Object.values(sheet)) {
            if (css && typeof css === 'object' && name in css) {
                return (css as Record<string, unknown>)[name];
            }
        }
    }
    return undefined;
}

/**
 * A theme spacing in px, if it reads as one: a length ({@link cssLengthPx}), or the unit of a
 * spacing expression times its factor — the unit a length, or with CSS variables on the variable's
 * value in the theme (its fallback when the theme sets none).
 *
 * @param theme - The theme.
 * @param units - The spacing units.
 * @returns The px, or `undefined`.
 */
function readSpacingPx(theme: Theme, units: number): number | undefined {
    const rootPx = rootFontPx(theme);
    const value: unknown = theme.spacing(units);
    const match = typeof value === 'string' ? SPACING_EXPRESSION.exec(value) : null;
    if (!match) {
        return cssLengthPx(value, rootPx);
    }
    const unit = cssLengthPx(match[2] === undefined ? match[4] : (cssVarValueOf(theme, match[2]) ?? match[3]), rootPx);
    return unit === undefined ? undefined : unit * (match[1] === undefined ? 1 : parseFloat(match[1]));
}

/** The px per theme and spacing units. */
const spacingPxCache = new WeakMap<Theme, Map<number, number>>();

/**
 * The theme's spacing in px — with CSS variables on as well.
 *
 * @param theme - The theme the spacing is drawn in.
 * @param units - The spacing units.
 * @returns The px; for a spacing that does not read as px, 8 px a unit (MUI's standard).
 */
export function themeSpacingPx(theme: Theme, units: number): number {
    let perTheme = spacingPxCache.get(theme);
    if (!perTheme) {
        perTheme = new Map();
        spacingPxCache.set(theme, perTheme);
    }
    let px = perTheme.get(units);
    if (px === undefined) {
        px = readSpacingPx(theme, units) ?? units * STANDARD_SPACING_PX;
        perTheme.set(units, px);
    }
    return px;
}

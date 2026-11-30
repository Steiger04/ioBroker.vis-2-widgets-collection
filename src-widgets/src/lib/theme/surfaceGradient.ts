/**
 * The Theme-Verlauf of the Grundfläche and the Widget-Fläche (ADR-0126 no. 5).
 *
 * @module lib/theme/surfaceGradient
 * @remarks
 * A surface may paint a linear or radial gradient. It is stored in its own non-MUI theme key
 * (`surfaceGradient.default` / `surfaceGradient.paper`, beside `corners` and `widgetFrame`),
 * never in the palette: MUI computes with the palette, and menus, popovers, charts and every colour
 * calculation need a solid colour.
 *
 * One source: the gradient is the surface's value; its palette slot
 * (`palette.background.default` / `.paper`) carries the gradient's Repräsentative Vollfarbe. The
 * resolution derives it ({@link withSurfaceGradients}) — a stored solid of the same surface does not
 * count — so no writer can leave gradient and solid apart.
 */

import type { Theme } from '@mui/material/styles';

import { solidOf } from '../helper/colorDerivation';
import type { SurfaceGradients, ThemeSurface, UserTheme } from './themeTypes';
import { isPlainObject } from './themeUtils';
import { isThemeGradient } from './validateTheme';

/** The two theme surfaces, Grundfläche first. */
export const THEME_SURFACES: readonly ThemeSurface[] = ['default', 'paper'];

/** The usable Theme-Verlauf of a theme's surfaces; empty without one. */
function usableGradients(theme: object): SurfaceGradients {
    const stored: unknown = (theme as Record<string, unknown>).surfaceGradient;
    const usable: SurfaceGradients = {};
    if (isPlainObject(stored)) {
        for (const surface of THEME_SURFACES) {
            const gradient = stored[surface];
            if (isThemeGradient(gradient)) {
                usable[surface] = gradient;
            }
        }
    }
    return usable;
}

/**
 * The user theme as the resolution takes it: each usable Theme-Verlauf gives its surface's palette
 * slot its Repräsentative Vollfarbe; an unusable one (the studio draft reaches the resolution
 * unchecked) falls away and its surface inherits like an unset one. Returns the input itself for a
 * theme without the key.
 *
 * @param theme - The user theme (stored or the studio draft).
 * @returns The theme with only usable gradients, their solids in the palette.
 */
export function withSurfaceGradients(theme: UserTheme): UserTheme {
    if (theme.surfaceGradient === undefined) {
        return theme;
    }
    const { surfaceGradient: _stored, ...rest } = theme;
    const usable = usableGradients(theme);
    if (Object.keys(usable).length === 0) {
        return rest;
    }
    const palette = isPlainObject(theme.palette) ? theme.palette : {};
    const background = isPlainObject(palette.background) ? palette.background : {};
    const solids = Object.fromEntries(
        Object.entries(usable).map(([surface, gradient]) => [surface, solidOf(gradient)]),
    );
    return { ...rest, palette: { ...palette, background: { ...background, ...solids } }, surfaceGradient: usable };
}

/**
 * The Theme-Verlauf a surface of the resolved collection theme paints, if it has one.
 *
 * @param theme - The resolved collection theme ({@link module:lib/theme/resolveCollectionTheme}).
 * @param surface - The Grundfläche (`default`) or the Widget-Fläche (`paper`).
 * @returns The gradient; `undefined` for a surface that paints its palette colour.
 */
export function surfaceGradientOf(theme: Theme | undefined, surface: ThemeSurface): string | undefined {
    return theme ? usableGradients(theme)[surface] : undefined;
}

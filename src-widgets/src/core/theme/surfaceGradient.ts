/**
 * The Theme-Verlauf of the Grundfläche and the Widget-Fläche (ADR-0126 no. 5).
 *
 * @module core/theme/surfaceGradient
 * @remarks
 * A surface may paint a linear or radial gradient. It is stored in its own non-MUI theme key
 * (`surfaceGradient.default` / `surfaceGradient.paper`, beside `corners` and `widgetFrame`),
 * never in the palette: MUI computes with the palette, and menus, popovers, charts and every colour
 * calculation need a solid colour.
 *
 * One source: the gradient is the surface's value; its palette slot
 * (`palette.background.default` / `.paper`) carries the gradient's Repräsentative Vollfarbe. The
 * resolution derives it ({@link withSurfaceGradients}) — a stored solid of the same surface does not
 * count — so no writer can leave gradient and solid apart. A surface's colour is written through
 * {@link setThemeValue}, which keeps one of the two stored: a gradient replaces the solid, a solid
 * the gradient, and clearing clears both.
 */

import type { Theme } from '@mui/material/styles';

import { solidOf } from '@/core/util/colorDerivation';
import { namesCssGradient } from '@/core/util/colorValidation';
import { resolvedSurfacesOf } from './resolvedSurfaces';
import type { SurfaceGradients, ThemeSurface, UserTheme } from './themeTypes';
import { getNestedValue, isPlainObject, setNestedValue } from './themeUtils';
import { isThemeGradient } from './validateTheme';

/** The two theme surfaces, Grundfläche first. */
export const THEME_SURFACES: readonly ThemeSurface[] = ['default', 'paper'];

/** The usable Theme-Verlauf of a user theme's surfaces; empty without one. */
function usableGradients(theme: UserTheme): SurfaceGradients {
    const stored: unknown = theme.surfaceGradient;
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
 * The Theme-Verlauf a surface of the resolved collection theme paints, if it has one — as the
 * resolution decided it ({@link module:core/theme/resolvedSurfaces}), checked nowhere else.
 *
 * @param theme - The resolved collection theme ({@link module:core/theme/resolveCollectionTheme}).
 * @param surface - The Grundfläche (`default`) or the Widget-Fläche (`paper`).
 * @returns The gradient; `undefined` for a surface that paints its palette colour (and on a theme that
 *   did not come from the resolution).
 */
export function surfaceGradientOf(theme: Theme | undefined, surface: ThemeSurface): string | undefined {
    return resolvedSurfacesOf(theme)?.gradients[surface];
}

/**
 * A surface of the resolved collection theme as it paints: its Theme-Verlauf where it has one,
 * else its palette colour.
 *
 * @param theme - The resolved collection theme.
 * @param surface - The Grundfläche (`default`) or the Widget-Fläche (`paper`).
 * @returns The gradient or the solid colour.
 */
export function surfacePaintOf(theme: Theme, surface: ThemeSurface): string {
    return surfaceGradientOf(theme, surface) ?? theme.palette.background[surface];
}

/** The palette path of a surface: `palette.background.default` / `palette.background.paper`. */
export const palettePathOf = (surface: ThemeSurface): string => `palette.background.${surface}`;

/** The path of a surface's Theme-Verlauf: `surfaceGradient.default` / `surfaceGradient.paper`. */
export const gradientPathOf = (surface: ThemeSurface): string => `surfaceGradient.${surface}`;

/** The surface whose palette colour a theme path names, if it names one. */
export function surfaceOfPath(path: string): ThemeSurface | undefined {
    return THEME_SURFACES.find(surface => palettePathOf(surface) === path);
}

/**
 * Writes a theme value at a path — the one writer of the Studio and the Theme-Auftrag. A surface's
 * colour (at its palette path) is stored once: a gradient as its Theme-Verlauf, the palette solid
 * removed; a solid in the palette, the Theme-Verlauf removed; `undefined` removes both (Erben).
 * Every other path is set as it is ({@link setNestedValue}).
 *
 * @param theme - The theme; never changed.
 * @param path - Dot-separated theme path.
 * @param value - The value; `undefined` clears it.
 * @returns The new theme.
 */
export function setThemeValue(theme: UserTheme, path: string, value: unknown): UserTheme {
    const surface = surfaceOfPath(path);
    if (!surface) {
        return setNestedValue(theme, path, value);
    }
    const gradient = namesCssGradient(value);
    const cleared = setNestedValue(theme, gradient ? palettePathOf(surface) : gradientPathOf(surface), undefined);
    return setNestedValue(cleared, gradient ? gradientPathOf(surface) : palettePathOf(surface), value);
}

/**
 * The stored value of a theme colour — for a surface its Theme-Verlauf, else its palette colour.
 *
 * @param theme - The user theme.
 * @param path - Dot-separated theme path of the colour.
 * @returns The stored value, or `undefined` while it inherits.
 */
export function themeColorAt(theme: UserTheme, path: string): string | undefined {
    const surface = surfaceOfPath(path);
    const gradient = surface && getNestedValue<unknown>(theme, gradientPathOf(surface));
    const value = gradient ?? getNestedValue<unknown>(theme, path);
    return typeof value === 'string' ? value : undefined;
}

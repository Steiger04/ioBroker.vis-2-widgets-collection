/**
 * The surfaces of the resolved collection theme, decided once (ADR-0126 no. 4 and 5, Nachtrag 2026-11-30).
 *
 * @module core/theme/resolvedSurfaces
 * @remarks
 * {@link module:core/theme/resolveCollectionTheme.resolveCollectionTheme} decides the Theme-Verlauf of
 * each surface and the glass once and leaves them on the created theme under one untyped key, as it
 * does with the corner geometry (ADR-0125, "Not taken": no typed key on the MUI theme). Only the
 * guarded reader here reads that key; the surface readers
 * ({@link module:core/theme/surfaceGradient.surfaceGradientOf},
 * {@link module:core/theme/surfaceGradient.surfacePaintOf},
 * {@link module:core/theme/surfaceMaterial.surfaceMaterialOf}) answer through it and check nothing again.
 */

import type { Theme } from '@mui/material/styles';

import type { Glass } from './surfaceMaterial';
import type { SurfaceGradients } from './themeTypes';
import { isPlainObject } from './themeUtils';

/**
 * The theme key the resolution leaves the decided surfaces under — only on a theme with a usable
 * Theme-Verlauf or Glas.
 */
export const RESOLVED_SURFACES_KEY = 'resolvedSurfaces';

/** The surfaces as the resolution decided them. */
export interface ResolvedSurfaces {
    /** The usable Theme-Verlauf per surface; a surface without one is absent. */
    readonly gradients: SurfaceGradients;
    /**
     * The glass the surfaces paint: the opacity already with its contrast-safe lower bound where the
     * theme sets none, the blur with its standard; absent for opaque surfaces.
     */
    readonly glass?: Glass;
}

/**
 * The surfaces a resolved collection theme carries.
 *
 * @param theme - The collection theme (`useTheme()` below the CollectionProvider).
 * @returns The decided surfaces, or `undefined` for a theme without a usable Theme-Verlauf or Glas
 *   (and for a theme that did not come from `resolveCollectionTheme`).
 */
export function resolvedSurfacesOf(theme: Theme | undefined): ResolvedSurfaces | undefined {
    const surfaces: unknown = theme && (theme as unknown as Record<string, unknown>)[RESOLVED_SURFACES_KEY];
    return isPlainObject(surfaces) && isPlainObject(surfaces.gradients)
        ? (surfaces as unknown as ResolvedSurfaces)
        : undefined;
}

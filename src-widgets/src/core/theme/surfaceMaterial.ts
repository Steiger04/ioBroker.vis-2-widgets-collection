/**
 * The Flächenmaterial of the theme surfaces (ADR-0126 no. 4).
 *
 * @module core/theme/surfaceMaterial
 * @remarks
 * Deckend (the standard: the key is absent) or Glas — one setting for both surfaces, stored in its
 * own non-MUI theme key `surfaceMaterial` beside `corners`, `widgetFrame` and `surfaceGradient`.
 * The resolution keeps only its usable values ({@link withSurfaceMaterial}), decides the glass once
 * ({@link resolvedGlass}) and the surfaces read it from the resolved collection theme
 * ({@link surfaceMaterialOf}).
 *
 * Under Glas a surface paints a translucent tint of the Widget-Fläche that blurs and saturates (180 %)
 * what lies behind, with a designed light rim and shadow ({@link glassSurfaceStyle}). Without
 * `backdrop-filter` support or with `prefers-reduced-transparency` the tint paints opaque. Glass
 * shows on the Rahmenfläche of an inheriting widget card (CollectionBase — the Dialog widget's hull
 * is one) and on the widgets' menus and popovers (the Popover paper of the resolved collection
 * theme, {@link withGlassPopovers}). Surfaces inside a glass card that would paint the Widget-Fläche
 * paint a lighter (light) or darker (dark) tint without a blur of its own ({@link innerGlassStyle});
 * CollectionBase publishes the glass of the card to them (`core/widget/useCardGlass`). A Theme-Verlauf of
 * the Widget-Fläche tints the glass of a card. The Theme Studio and the configurators render under other
 * themes, so glass never reaches them, and host elements stay untouched (ADR-0078).
 */

import type { Theme, ThemeOptions } from '@mui/material/styles';
import { deepmerge } from '@mui/utils';

import { tintOf } from '@/core/util/colorDerivation';
import { TEXT_ON_GLASS, minGlassOpacity } from './contrast';
import { resolvedSurfacesOf } from './resolvedSurfaces';
import { surfacePaintOf } from './surfaceGradient';
import type { SurfaceMaterial, UserTheme } from './themeTypes';
import { THEME_CONTROL_RANGES, getNestedValue, isPlainObject } from './themeUtils';

/** The blur of a glass whose own is unset (px). */
export const GLASS_BLUR_STANDARD = 20;

/** The saturation glass gives what it blurs — designed, not configurable. */
const GLASS_SATURATION = '180%';

/**
 * What dark glass leaves of the brightness behind it (its backdrop filter, ADR-0126 addendum
 * 2026-12-01 "glass look"): it darkens what lies behind instead of only mixing it with grey, so the
 * colours behind stay saturated and less tint is needed — designed, not configurable. Light glass
 * darkens nothing: its white tint is the lift a filter would give.
 */
export const GLASS_DARKENING = 0.6;

/** The at-rule under which a browser without backdrop blur paints the tint opaque. */
export const GLASS_UNSUPPORTED = '@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))';

/** The at-rule under which a device that asks for less transparency gets the tint opaque. */
export const REDUCED_TRANSPARENCY = '@media (prefers-reduced-transparency: reduce)';

/** The glass a surface paints: opacity 0.3..1 and blur in px. */
export interface Glass {
    opacity: number;
    blur: number;
    /** What the glass leaves of the brightness behind it ({@link GLASS_DARKENING} under dark glass); absent: 1. */
    brightness?: number;
}

/**
 * The light rim and shadows of glass per mode (ADR-0126, Liquid accents of the addendum 2026-12-01): a
 * bright ring, a highlight line above and a light reflex below; light glass also a white sheen over
 * its upper part (it lightens only, so it never weakens dark text). A floating surface (a menu) casts
 * the wide shadow; a card casts a close one that stays within its margin — the widget clips at its
 * box (`CARD_MARGIN` in core/widget/cardPaint), a wider one would show the box's square corners.
 */
const RIM = {
    light: {
        ring: 'rgba(255, 255, 255, 0.75)',
        top: 'rgba(255, 255, 255, 1)',
        bottom: 'rgba(255, 255, 255, 0.5)',
        sheen: 'inset 0 24px 32px -16px rgba(255, 255, 255, 0.45)',
        floating: '0 10px 30px rgba(0, 0, 0, 0.16)',
        card: '0 1px 3px rgba(0, 0, 0, 0.16)',
    },
    dark: {
        ring: 'rgba(255, 255, 255, 0.16)',
        top: 'rgba(255, 255, 255, 0.38)',
        bottom: 'rgba(255, 255, 255, 0.1)',
        sheen: undefined,
        floating: '0 12px 34px rgba(0, 0, 0, 0.45)',
        card: '0 1px 3px rgba(0, 0, 0, 0.45)',
    },
} as const;

/** Whether a value is a number within a slider range. */
const inRange = (value: unknown, { min, max }: { min: number; max: number }): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

/**
 * Whether a stored Flächenmaterial is Glas — whatever its opacity and blur hold.
 *
 * @param stored - The theme's `surfaceMaterial` value.
 */
export function isGlassMaterial(stored: unknown): stored is { kind: 'glass'; opacity?: unknown; blur?: unknown } {
    return isPlainObject(stored) && stored.kind === 'glass';
}

/** The usable values of a stored Flächenmaterial; `undefined` when it is not Glas. */
function usableMaterial(stored: unknown): SurfaceMaterial | undefined {
    if (!isGlassMaterial(stored)) {
        return undefined;
    }
    return {
        kind: 'glass',
        ...(inRange(stored.opacity, THEME_CONTROL_RANGES.glassOpacity) && { opacity: stored.opacity }),
        ...(inRange(stored.blur, THEME_CONTROL_RANGES.glassBlur) && { blur: stored.blur }),
    };
}

/**
 * The user theme as the resolution takes it: the Flächenmaterial with its usable values only — the
 * studio draft reaches the resolution unchecked; each unusable value falls away alone, a material
 * that is not Glas as a whole. Returns the input itself for a theme without the key.
 *
 * @param theme - The user theme (stored or the studio draft).
 * @returns The theme with a usable Flächenmaterial, or without one.
 */
export function withSurfaceMaterial(theme: UserTheme): UserTheme {
    if (theme.surfaceMaterial === undefined) {
        return theme;
    }
    const { surfaceMaterial: stored, ...rest } = theme;
    const usable = usableMaterial(stored);
    return usable ? { ...rest, surfaceMaterial: usable } : rest;
}

/** What the glass of a theme leaves of the brightness behind it: {@link GLASS_DARKENING} in dark mode, else 1. */
const glassBrightnessOf = (theme: Theme): number => (theme.palette.mode === 'dark' ? GLASS_DARKENING : 1);

/**
 * The contrast-safe lower bound of the glass opacity on a resolved theme: the lowest opacity at
 * which text primary and secondary hold 3:1 on glass (ADR-0126 addendum 2026-12-01) on the tint (the
 * Widget-Fläche — its Theme-Verlauf at every stop, which tints the glass) over pure black and pure
 * white, both darkened under dark glass — measured by the Kontrastprüfung alone ({@link minGlassOpacity}).
 *
 * @param theme - The resolved collection theme.
 * @returns The opacity 0..1, or `undefined` when no opacity reaches it or a colour is unreadable.
 */
export function glassLowerBound(theme: Theme): number | undefined {
    const { text } = theme.palette;
    const bound = minGlassOpacity(
        surfacePaintOf(theme, 'paper'),
        [text.primary, text.secondary],
        TEXT_ON_GLASS,
        glassBrightnessOf(theme),
    );
    return bound.kind === 'opacity' ? bound.opacity : undefined;
}

/**
 * The glass a usable Glas paints on a created theme — decided once, by the resolution: an unset
 * opacity takes the contrast-safe lower bound ({@link glassLowerBound}, within the slider, opaque
 * where none is reached), an unset blur {@link GLASS_BLUR_STANDARD}; dark glass darkens what lies
 * behind it ({@link GLASS_DARKENING}).
 *
 * @param theme - The created collection theme, its Theme-Verlauf already decided (it tints the glass).
 * @param material - The usable Flächenmaterial ({@link withSurfaceMaterial}).
 * @returns Opacity, blur and, under dark glass, the brightness it leaves.
 */
export function resolvedGlass(theme: Theme, material: SurfaceMaterial): Glass {
    const { min, max } = THEME_CONTROL_RANGES.glassOpacity;
    const brightness = glassBrightnessOf(theme);
    return {
        opacity: material.opacity ?? Math.min(max, Math.max(min, glassLowerBound(theme) ?? max)),
        blur: material.blur ?? GLASS_BLUR_STANDARD,
        ...(brightness < 1 && { brightness }),
    };
}

/**
 * The glass the surfaces of a resolved collection theme paint, if they paint glass — as the
 * resolution decided it ({@link resolvedGlass}), checked nowhere else.
 *
 * @param theme - The resolved collection theme ({@link module:core/theme/resolveCollectionTheme}).
 * @returns Opacity and blur; `undefined` for opaque surfaces (and on a theme that did not come from
 *   the resolution).
 */
export function surfaceMaterialOf(theme: Theme | undefined): Glass | undefined {
    return resolvedSurfacesOf(theme)?.glass;
}

/**
 * The tint of a surface inside a glass card — glass on glass (ADR-0126 no. 4): lighter in light mode,
 * darker in dark mode, away from the text colour, so text on it reads at least as well as on the glass
 * itself (whose lower bound the Kontrastprüfung guards). Light as approved (ADR-0126); dark mirrored,
 * at about 1.3:1 off Rauchglas over a white backdrop — the standoff of a level (ADR-0124).
 */
export const GLASS_INNER_TINT = {
    light: { color: '#ffffff', alpha: 0.42 },
    dark: { color: '#000000', alpha: 0.2 },
} as const;

/** Where a surface inside a glass card lies: on the card, or over contents that scroll beneath it. */
export type InnerGlassPlace = 'card' | 'scroll';

/**
 * The style of a surface inside a glass card that would paint the Widget-Fläche (the Inhaltsfläche,
 * a table's header bar): the inner tint ({@link GLASS_INNER_TINT}) without a blur of its own. Over
 * contents that scroll beneath it (a sticky header) it blurs them — the glass card is the backdrop
 * root, so the blur reaches only the card's own contents — and paints the tint opaque over the
 * Widget-Fläche without backdrop blur or with reduced transparency, so the rows never show through.
 *
 * @param theme - The resolved collection theme: its mode picks the tint.
 * @param glass - The glass of the card ({@link surfaceMaterialOf}).
 * @param place - On the card (standard) or over scrolling contents.
 * @returns The style.
 */
export function innerGlassStyle(theme: Theme, glass: Glass, place: InnerGlassPlace = 'card'): Record<string, unknown> {
    const { color, alpha } = GLASS_INNER_TINT[theme.palette.mode === 'dark' ? 'dark' : 'light'];
    const tint = tintOf(color, alpha) as string;
    if (place === 'card') {
        return { background: tint };
    }
    const paint = surfacePaintOf(theme, 'paper');
    const opaque = `linear-gradient(${tint}, ${tint}), ${paint}`;
    const filter = `blur(${glass.blur}px)`;
    return {
        background: tint,
        backdropFilter: filter,
        WebkitBackdropFilter: filter,
        [GLASS_UNSUPPORTED]: { background: opaque },
        [REDUCED_TRANSPARENCY]: { background: opaque, backdropFilter: 'none', WebkitBackdropFilter: 'none' },
    };
}

/** How the edge of a glass surface draws: its outline (the Umrandung) and its shadow. */
export interface GlassEdge {
    /** The surface keeps its own outline (MUI's outlined variant): no light ring of its own. */
    outlined: boolean;
    /**
     * The shadow the surface casts: none (its shadow level is 0), a card's (close, within the card
     * margin) or a floating surface's (wide).
     */
    shadow: 'none' | 'card' | 'floating';
}

/**
 * The style of a glass surface: the tint of what the surface paints opaque — the Widget-Fläche: on a
 * card its Theme-Verlauf (it tints the glass, ADR-0126 no. 5), on a menu its Vollfarbe — at the glass
 * opacity, blurring and
 * saturating what lies behind, the light rim (a ring unless the surface keeps its own outline, a
 * highlight above and a shade below — inset, so the box keeps its size) and the designed shadow
 * where the surface casts one; opaque without backdrop blur or with reduced transparency. The
 * radius stays the surface's own (Theme-Ecken, ADR-0125).
 *
 * @param theme - The resolved collection theme: its Widget-Fläche tints, its mode picks the rim.
 * @param glass - The glass ({@link surfaceMaterialOf}).
 * @param edge - Outline and shadow of the surface.
 * @param paint - What the surface paints opaque; absent: the Vollfarbe of the Widget-Fläche.
 * @returns The style, or `undefined` when the paint is no colour a calculation reads.
 */
export function glassSurfaceStyle(
    theme: Theme,
    glass: Glass,
    edge: GlassEdge,
    paint: string = theme.palette.background.paper,
): Record<string, unknown> | undefined {
    const tint = tintOf(paint, glass.opacity);
    if (tint === undefined) {
        return undefined;
    }
    const rim = RIM[theme.palette.mode === 'dark' ? 'dark' : 'light'];
    const darkening = glass.brightness !== undefined && glass.brightness < 1 ? ` brightness(${glass.brightness})` : '';
    const filter = `blur(${glass.blur}px) saturate(${GLASS_SATURATION})${darkening}`;
    const shadows = [
        ...(edge.outlined ? [] : [`inset 0 0 0 1px ${rim.ring}`]),
        `inset 0 1px 0 ${rim.top}`,
        `inset 0 -1px 0 ${rim.bottom}`,
        ...(rim.sheen ? [rim.sheen] : []),
        ...(edge.shadow === 'none' ? [] : [rim[edge.shadow]]),
    ];
    return {
        background: tint,
        backdropFilter: filter,
        WebkitBackdropFilter: filter,
        boxShadow: shadows.join(', '),
        [GLASS_UNSUPPORTED]: { background: paint },
        [REDUCED_TRANSPARENCY]: { background: paint, backdropFilter: 'none', WebkitBackdropFilter: 'none' },
    };
}

/**
 * The style of a surface that paints its own colour where the theme makes the surface glass: opaque,
 * without the blur and rim of the glass, MUI's shadow back — also under the glass's opaque fallbacks,
 * which would paint the Widget-Fläche (an own colour wins over the glass).
 *
 * @param background - The own colour (or gradient).
 * @returns The style, to lie over the glass of the theme.
 */
export function opaqueOverGlass(background: string): Record<string, unknown> {
    return {
        background,
        backdropFilter: 'none',
        WebkitBackdropFilter: 'none',
        boxShadow: 'var(--Paper-shadow)',
        [GLASS_UNSUPPORTED]: { background },
        [REDUCED_TRANSPARENCY]: { background },
    };
}

/** The edge of the widgets' popover paper under Glas: no outline of its own, a shadow. */
const POPOVER_EDGE: GlassEdge = { outlined: false, shadow: 'floating' };

/**
 * The light rim of the widgets' popover glass without its shadow — what a flat popup (a widget
 * without the card) keeps: the rim belongs to the material, the shadow to the card.
 *
 * @param theme - The resolved collection theme.
 * @returns The box-shadow of the rim, or `undefined` when the popovers paint no glass.
 */
export function flatPopoverRim(theme: Theme): string | undefined {
    const glass = surfaceMaterialOf(theme);
    const style = glass && glassSurfaceStyle(theme, glass, { ...POPOVER_EDGE, shadow: 'none' });
    return style?.boxShadow as string | undefined;
}

/**
 * Gives the Popover paper of the merged theme options glass while they carry Glas — every
 * Menu and the Select list render one, so the widgets' menus and popovers become glass. The style
 * reads the glass the resolution decided on the created theme ({@link surfaceMaterialOf}, its
 * Widget-Fläche and mode); a paper style already there (the Eckeneinzug, ADR-0125) is kept. A
 * widget's own popup colour still wins (its `sx`). Options without Glas come back as they are.
 *
 * @param options - The merged theme options; they carry only a usable Flächenmaterial ({@link withSurfaceMaterial}).
 * @returns The options, with glass on the Popover paper under Glas.
 */
export function withGlassPopovers(options: ThemeOptions): ThemeOptions {
    if ((options as UserTheme).surfaceMaterial === undefined) {
        return options;
    }
    const own = getNestedValue<unknown>(options, 'components.MuiPopover.styleOverrides.paper');
    const kept = isPlainObject(own) ? own : {};
    const paper = ({ theme }: { theme: Theme }): Record<string, unknown> => {
        const glass = surfaceMaterialOf(theme);
        const style = glass && glassSurfaceStyle(theme, glass, POPOVER_EDGE);
        return { ...style, ...kept };
    };
    return deepmerge(options, { components: { MuiPopover: { styleOverrides: { paper } } } });
}

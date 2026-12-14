/**
 * Type definitions for the user-supplied MUI theme.
 *
 * @module core/theme/themeTypes
 * @remarks
 * The structured theme wizard edits a plain {@link UserTheme} object (a partial
 * MUI `ThemeOptions`). These types describe that object model plus the
 * structured result returned by the deep validator
 * ({@link module:core/theme/validateTheme}).
 */

import type { Theme, ThemeOptions } from '@mui/material/styles';

import type { WidgetFramePresets } from './widgetFrame';

/**
 * One inlined woff2 face of a Google Font loaded by name in the wizard.
 *
 * @remarks
 * The configurator fetches the font from `fonts.googleapis.com` once, base64-
 * encodes the latin 400/700 woff2, and stores it here so it is permanent,
 * shared across clients, and offline-capable after the one-time fetch.
 */
export interface GoogleFontFace {
    /** Numeric CSS font-weight (e.g. `400`, `700`). */
    weight: number;
    /** Upper end of the weight range when one variable-font file serves several weights. */
    weightMax?: number;
    /** Inlined woff2 data URI (`data:font/woff2;base64,…`). */
    data: string;
}

/**
 * Map of Google Font family name → its inlined woff2 faces.
 *
 * @remarks
 * Keyed by the family name (e.g. `"Roboto"`); the runtime injects a `@font-face`
 * per entry. Lives on {@link UserTheme.googleFonts} so it persists in the ioBroker
 * theme state alongside the rest of the theme.
 */
export type GoogleFontsMap = Record<string, GoogleFontFace[]>;

/**
 * Per-corner border radii (px) for widget surfaces.
 *
 * @remarks
 * Custom non-MUI extension: MUI's `shape.borderRadius` is single-valued, so the
 * studio stores four radii here and the runtime injects them as a 4-value CSS
 * `border-radius` on the surface components (MuiPaper, MuiCard).
 */
export interface CornerRadii {
    topLeft?: number;
    topRight?: number;
    bottomRight?: number;
    bottomLeft?: number;
}

/** The two theme surfaces by their palette key: the Grundfläche (`default`) and the Widget-Fläche (`paper`). */
export type ThemeSurface = 'default' | 'paper';

/**
 * The Theme-Verlauf per surface (ADR-0126 no. 5): a linear or radial gradient the surface paints.
 *
 * @remarks
 * Custom non-MUI extension beside the palette: MUI computes with the palette, so the palette slot
 * of a surface with a gradient carries the gradient's Repräsentative Vollfarbe — set by the
 * resolution, never stored (core/theme/surfaceGradient).
 */
export type SurfaceGradients = Partial<Record<ThemeSurface, string>>;

/**
 * The Flächenmaterial of both theme surfaces (ADR-0126 no. 4): Glas with its opacity and blur.
 *
 * @remarks
 * Custom non-MUI extension. A theme without it paints opaque (Deckend); so does one whose `kind`
 * is missing. An unset opacity reads as the contrast-safe lower bound of the theme's colours, an
 * unset blur as 20 px (core/theme/surfaceMaterial).
 */
export interface SurfaceMaterial {
    /** The material: Glas — the only one besides the standard Deckend, which the key's absence means. */
    kind?: 'glass';
    /** Glass opacity 0.3..1 (the tint over what lies behind). */
    opacity?: number;
    /** Blur of what lies behind, 0..40 px. */
    blur?: number;
}

/**
 * A user-supplied partial MUI theme, edited via the structured form.
 *
 * @remarks
 * Mirrors MUI's `ThemeOptions` but every field is optional — the form only
 * ever produces a subset, and cleared fields are pruned before serialization.
 * `googleFonts` is a non-MUI extension holding Google Fonts loaded by name; `corners`,
 * `widgetFrame`, `surfaceGradient` and `surfaceMaterial` are non-MUI extensions as well.
 */
export type UserTheme = Partial<ThemeOptions> & {
    /** Google Fonts loaded by name, stored as inlined woff2 data URIs. */
    googleFonts?: GoogleFontsMap;
    /** Per-corner border radii (custom extension; MUI's shape.borderRadius is single-valued). */
    corners?: CornerRadii;
    /**
     * The Rahmenvorgaben: what the frame settings of every Collection widget read while the widget
     * leaves them unset (custom extension, ADR-0117; see core/theme/widgetFrame).
     */
    widgetFrame?: WidgetFramePresets;
    /** The Theme-Verlauf of the Grundfläche and the Widget-Fläche (custom extension, ADR-0126 no. 5). */
    surfaceGradient?: SurfaceGradients;
    /** The Flächenmaterial of both surfaces (custom extension, ADR-0126 no. 4). */
    surfaceMaterial?: SurfaceMaterial;
};

/**
 * Where a value sits in the theme object: the object keys (text) and list positions (numbers)
 * leading to it from the root; empty for the theme itself.
 */
export type ThemeValueKeys = readonly (string | number)[];

/**
 * One issue found while validating a {@link UserTheme}.
 */
export interface ThemeValidationIssue {
    /** Dot-separated path into the theme object, e.g. `"palette.primary.main"` — for display. */
    path: string;
    /**
     * The same location key by key. A key may itself contain a dot (`&.Mui-disabled`), so `path`
     * cannot be split back; code that needs the value's location reads this. The schema
     * validator sets it on every issue.
     */
    keys?: ThemeValueKeys;
    /**
     * `error` blocks saving and makes the value unusable when the stored theme is read (it falls
     * away there, the rest holds); `warning` is non-blocking.
     */
    severity: 'error' | 'warning';
    /** Human-readable message (English, used as a fallback). */
    message: string;
    /** Machine-readable code for localized mapping in the UI (e.g. `invalid-color`). */
    code?: string;
    /** Values for the localized message's `%s` placeholders, in order (e.g. a range's `[min, max]`). */
    params?: string[];
}

/**
 * Structured result returned by `validateThemeOptions`.
 */
export interface ThemeValidationResult {
    /** `true` when there are no `error`-severity issues. */
    isValid: boolean;
    /** The validated plain object, present only when `isValid` is `true`. */
    theme?: UserTheme;
    /** All issues (errors and warnings), possibly empty. */
    issues: ThemeValidationIssue[];
}

/**
 * Props shared by every structured theme form section.
 */
export interface ThemeFormSectionProps {
    /** Current theme object (immutable; edits go through `onChange`). */
    theme: UserTheme;
    /**
     * Sets a nested value at `path` (dot-separated). A `value` of `undefined`
     * clears the field and prunes now-empty parent objects.
     */
    onChange: (path: string, value: unknown) => void;
    /**
     * Resolved MUI theme (mode resolved against the vis-2 host, derived secondary
     * applied) used to display the effective color in each field. Color sections
     * read the effective value from here when no explicit override is set.
     */
    resolved?: Theme;
}

/**
 * Props of a studio-panel section (ADR-0020) — extends the base form props with the
 * field-level validation lookup, the colour pickers' theme-swatch presets, and the
 * controlled expanded state (the panel drives it for scroll-to-error).
 */
export interface StudioSectionProps extends ThemeFormSectionProps {
    /** Localized, human-readable validation error for a field path (undefined when valid). */
    errorFor?: (path: string) => string | undefined;
    /** Current theme colours, shown as the colour pickers' preset swatch row. */
    colorPresets?: string[];
    /** Controlled expanded state (panel-owned; enables expand-on-error-scroll). */
    expanded?: boolean;
    /** Expanded-state change callback (controlled mode). */
    onExpandedChange?: (expanded: boolean) => void;
}

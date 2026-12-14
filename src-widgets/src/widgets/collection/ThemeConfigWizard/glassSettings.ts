/**
 * The glass settings of the Flächenmaterial: one table for the Theme Studio, the Theme-Auftrag and
 * the error routing of the studio panel (ADR-0126 no. 4, ADR-0115 "one source per value").
 *
 * @module widgets/collection/ThemeConfigWizard/glassSettings
 * @remarks
 * {@link GLASS_SETTINGS} names, per setting — the material (Deckend / Glas), the opacity and the blur —
 * its path in the theme, its range in the stored measure, the unit its control shows, its label,
 * its writer and how its control shows the parameters of a validation issue. The settings are keyed
 * by the names of the Theme-Auftrag's fields. Three adapters read it, as the Widget-Rahmen table has
 * its own (ADR-0117): the studio's controls (`SurfaceMaterialField`), the Theme-Auftrag
 * (`themeOrder`) and the error routing of the studio panel. The theme stores the opacity as a share;
 * the studio shows it, and the order takes it, in percent.
 *
 * The ranges are the studio's sliders' ({@link THEME_CONTROL_RANGES}), which the theme schema and the
 * resolution read as well.
 */

import { isGlassMaterial } from '@/core/theme/surfaceMaterial';
import type { UserTheme } from '@/core/theme/themeTypes';
import { THEME_CONTROL_RANGES } from '@/core/theme/themeUtils';

/** The unit a number setting's control shows: percent of the stored share, or px as stored. */
type GlassUnit = '%' | 'px';

/** How many shown units one stored unit is. */
const SCALE: Readonly<Record<GlassUnit, number>> = { '%': 100, px: 1 };

/** A number setting of the glass: its slider in the studio, a number field of the order. */
interface GlassNumberSetting {
    readonly kind: 'number';
    /** The path of the stored value in the user theme. */
    readonly path: string;
    /** The translation key of the label — the studio's slider and the order's field alike. */
    readonly label: string;
    /** The range in the stored measure. */
    readonly range: { readonly min: number; readonly max: number };
    /** The unit the control shows. */
    readonly unit: GlassUnit;
    /** The paths whose validation errors its control reports, first match first. */
    readonly errorPaths: readonly string[];
}

/** The material setting: the studio's switch Deckend / Glas, a selection of the order. */
interface GlassMaterialSetting {
    readonly kind: 'material';
    readonly path: string;
    readonly label: string;
    /** The values of the switch and of the order's selection. */
    readonly values: readonly ['opaque', 'glass'];
    /** The paths whose validation errors the switch reports, first match first. */
    readonly errorPaths: readonly string[];
}

/** The glass settings, keyed by the names of the Theme-Auftrag's fields, in the order's order. */
export const GLASS_SETTINGS = {
    surfaceMaterial: {
        kind: 'material',
        path: 'surfaceMaterial',
        label: 'theme_studio_surface_material',
        values: ['opaque', 'glass'],
        // A material that does not exist errs at its kind, one of another shape at the key itself.
        errorPaths: ['surfaceMaterial.kind', 'surfaceMaterial'],
    },
    glassOpacity: {
        kind: 'number',
        path: 'surfaceMaterial.opacity',
        label: 'theme_studio_glass_opacity',
        range: THEME_CONTROL_RANGES.glassOpacity,
        unit: '%',
        errorPaths: ['surfaceMaterial.opacity'],
    },
    glassBlur: {
        kind: 'number',
        path: 'surfaceMaterial.blur',
        label: 'theme_studio_glass_blur',
        range: THEME_CONTROL_RANGES.glassBlur,
        unit: 'px',
        errorPaths: ['surfaceMaterial.blur'],
    },
} as const satisfies Record<string, GlassMaterialSetting | GlassNumberSetting>;

/** The name of a glass setting. */
export type GlassSettingKey = keyof typeof GLASS_SETTINGS;

/** The name of a number setting of the glass: every setting of the table whose kind is `number`. */
export type GlassNumberKey = {
    [Key in GlassSettingKey]: (typeof GLASS_SETTINGS)[Key]['kind'] extends 'number' ? Key : never;
}[GlassSettingKey];

/** Whether a glass setting is a number setting (opacity, blur), by its kind in the table. */
function isGlassNumberKey(key: GlassSettingKey): key is GlassNumberKey {
    return GLASS_SETTINGS[key].kind === 'number';
}

/** A stored value in the unit its control shows: a share as a whole percentage, px as stored. */
function shownIn(unit: GlassUnit, stored: number): number {
    const scale = SCALE[unit];
    return scale === 1 ? stored : Math.round(stored * scale);
}

/**
 * A stored value as the control of its setting shows it: the opacity's share as a whole percentage,
 * the blur as stored.
 *
 * @param key - The number setting.
 * @param stored - The value in the stored measure.
 */
export function shownGlassValue(key: GlassNumberKey, stored: number): number {
    return shownIn(GLASS_SETTINGS[key].unit, stored);
}

/**
 * The range of a number setting as its control shows it (the studio's slider, the order's field).
 *
 * @param key - The number setting.
 */
export function shownGlassRange(key: GlassNumberKey): { min: number; max: number } {
    const { min, max } = GLASS_SETTINGS[key].range;
    return { min: shownGlassValue(key, min), max: shownGlassValue(key, max) };
}

/** One write of a glass setting into the user theme: the value at the path (`undefined` removes it). */
export interface GlassWrite {
    path: string;
    value: unknown;
}

/**
 * What setting a glass setting to a value writes — the studio's controls and the Theme-Auftrag write
 * through it:
 *
 * - **Glas** keeps a glass that is set already (opacity and blur stay: nothing to write), else starts
 *   a bare one, whose opacity and blur the canvas decides;
 * - **Deckend** removes the key with opacity and blur;
 * - **opacity and blur** act only under Glas — the studio shows their sliders only there, and an order
 *   switches no material it was not asked for — and take a number of the range as their control
 *   shows it (the opacity in percent, stored as the share).
 *
 * @param theme - The theme so far (the studio draft, the order's theme); never changed.
 * @param key - The glass setting.
 * @param value - The value as the control shows it, unchecked.
 * @returns The write, or `undefined` when there is nothing to write: a value not of the setting's
 *   form or range, opacity or blur on a theme that is not glass, Glas on a glass theme.
 */
export function glassWrite(theme: UserTheme, key: GlassSettingKey, value: unknown): GlassWrite | undefined {
    const isGlass = isGlassMaterial(theme.surfaceMaterial);
    if (!isGlassNumberKey(key)) {
        const { path } = GLASS_SETTINGS[key];
        if (value === 'opaque') {
            return { path, value: undefined };
        }
        return value === 'glass' && !isGlass ? { path, value: { kind: 'glass' } } : undefined;
    }
    const setting = GLASS_SETTINGS[key];
    const { min, max } = shownGlassRange(key);
    if (!isGlass || typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
        return undefined;
    }
    return { path: setting.path, value: value / SCALE[setting.unit] };
}

/** The paths whose validation errors the glass controls report (not the panel's bottom alert). */
export const GLASS_ERROR_PATHS: readonly string[] = Object.values(GLASS_SETTINGS).flatMap(
    setting => setting.errorPaths,
);

/**
 * The validation error a glass setting's control reports: the first of its paths that has one.
 *
 * @param key - The glass setting.
 * @param errorFor - The panel's error lookup by path.
 */
export function glassErrorOf(
    key: GlassSettingKey,
    errorFor: ((path: string) => string | undefined) | undefined,
): string | undefined {
    for (const path of GLASS_SETTINGS[key].errorPaths) {
        const error = errorFor?.(path);
        if (error !== undefined) {
            return error;
        }
    }
    return undefined;
}

/**
 * The parameters of a validation issue as the control at its path shows them: the bounds of an
 * out-of-range opacity in percent (30–100, not 0.3–1), as its slider shows the value. Parameters of
 * other paths, and those that are no number (an open bound), stay.
 *
 * @param path - The issue's path.
 * @param params - The issue's parameters.
 */
export function glassIssueParams(path: string, params: readonly string[]): string[] {
    const setting = Object.values(GLASS_SETTINGS).find(one => one.path === path);
    if (setting?.kind !== 'number') {
        return [...params];
    }
    return params.map(param => {
        const stored = Number(param);
        return Number.isFinite(stored) ? String(shownIn(setting.unit, stored)) : param;
    });
}

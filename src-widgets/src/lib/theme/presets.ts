/**
 * The Vorlagen of the Theme Studio and the Farbwelt they set (ADR-0126 no. 1–3).
 *
 * @module lib/theme/presets
 * @remarks
 * A Vorlage is a curated, contrast-checked Farbwelt the user applies with one click as a starting
 * point. The Farbwelt ({@link FARBWELT_PATHS}) is the one definition of what a Vorlage sets, what
 * applying it replaces as a whole ({@link applyPreset}) and what the active detection compares
 * ({@link isPresetActive}): mode, both accents, both surfaces with their Theme-Verlauf and their
 * Flächenmaterial, text primary/secondary and divider.
 * Typography, corners, spacing, CSS variables, the Rahmenvorgaben and the status colours lie
 * outside it and survive; status colours stay at MUI's semantic defaults (ADR-0126 no. 2,
 * superseding ADR-0020 no. 3's palette-only merge). Every Vorlage holds WCAG 2.2 AA, a test over
 * the catalogue enforces it through the Kontrastprüfung ({@link module:lib/theme/contrast}).
 */

import { palettePathOf, themeColorAt } from './surfaceGradient';
import { isGlassMaterial } from './surfaceMaterial';
import type { ThemeSurface, UserTheme } from './themeTypes';
import { getNestedValue, sameTheme, setNestedValue } from './themeUtils';

/** One selectable Vorlage. */
export interface ThemePreset {
    /** Stable id (the Theme-Auftrag offers it). */
    id: string;
    /** i18n key for the display name. */
    labelKey: string;
    /** The Farbwelt the Vorlage sets: only keys of {@link FARBWELT_PATHS}. */
    theme: UserTheme;
}

/**
 * The Vorlagen in display order: the light ones (Hell), then the dark ones (Dunkel); in each group
 * Glas first, then the neutral one, then around the colour wheel (ADR-0126 no. 1). No Vorlage sets
 * a contrast text: MUI's pick (contrast threshold 3) reads ≥ 4.5:1 on every accent here.
 */
export const THEME_PRESETS: readonly ThemePreset[] = [
    // light, clear glass: the Flächenmaterial Glas at its contrast-safe lower bound
    {
        id: 'klarglas',
        labelKey: 'theme_studio_preset_klarglas',
        theme: {
            palette: {
                mode: 'light',
                primary: { main: '#0066cc' },
                secondary: { main: '#8944ab' },
                background: { default: '#eef1f6', paper: '#ffffff' },
                text: { primary: '#1d1d1f', secondary: '#3d3d41' },
                divider: '#d2d2d7',
            },
            surfaceMaterial: { kind: 'glass', opacity: 0.66, blur: 20 },
        },
    },
    // light, neutral slate
    {
        id: 'nebel',
        labelKey: 'theme_studio_preset_nebel',
        theme: {
            palette: {
                mode: 'light',
                primary: { main: '#475569' },
                secondary: { main: '#0f766e' },
                background: { default: '#f2f4f7', paper: '#ffffff' },
                text: { primary: '#111827', secondary: '#4b5563' },
                divider: '#e3e6eb',
            },
        },
    },
    // light, clean blue
    {
        id: 'daylight',
        labelKey: 'theme_studio_preset_daylight',
        theme: {
            palette: {
                mode: 'light',
                primary: { main: '#2563eb' },
                secondary: { main: '#0369a1' },
                background: { default: '#f4f7fb', paper: '#ffffff' },
                text: { primary: '#0f172a', secondary: '#475569' },
                divider: '#e2e8f0',
            },
        },
    },
    // light, teal
    {
        id: 'fjord',
        labelKey: 'theme_studio_preset_fjord',
        theme: {
            palette: {
                mode: 'light',
                primary: { main: '#0f766e' },
                secondary: { main: '#b45309' },
                background: { default: '#eff6f6', paper: '#ffffff' },
                text: { primary: '#0c2726', secondary: '#3d5c5a' },
                divider: '#d6e5e3',
            },
        },
    },
    // light, sage
    {
        id: 'salbei',
        labelKey: 'theme_studio_preset_salbei',
        theme: {
            palette: {
                mode: 'light',
                primary: { main: '#47785a' },
                secondary: { main: '#a4573a' },
                background: { default: '#f3f5f0', paper: '#ffffff' },
                text: { primary: '#1d2a21', secondary: '#4f5f54' },
                divider: '#dfe5db',
            },
        },
    },
    // light, warm ochre
    {
        id: 'sand',
        labelKey: 'theme_studio_preset_sand',
        theme: {
            palette: {
                mode: 'light',
                primary: { main: '#8a5a00' },
                secondary: { main: '#0f6b78' },
                background: { default: '#f7f3ea', paper: '#fffdf8' },
                text: { primary: '#2a2418', secondary: '#625641' },
                divider: '#e8e0cf',
            },
        },
    },
    // light, orange
    {
        id: 'mandarine',
        labelKey: 'theme_studio_preset_mandarine',
        theme: {
            palette: {
                mode: 'light',
                primary: { main: '#c2410c' },
                secondary: { main: '#0369a1' },
                background: { default: '#fbf5f0', paper: '#ffffff' },
                text: { primary: '#2a1c13', secondary: '#664f40' },
                divider: '#f0e1d6',
            },
        },
    },
    // light, raspberry
    {
        id: 'rose',
        labelKey: 'theme_studio_preset_rose',
        theme: {
            palette: {
                mode: 'light',
                primary: { main: '#be185d' },
                secondary: { main: '#6d28d9' },
                background: { default: '#fbf3f6', paper: '#ffffff' },
                text: { primary: '#2a1520', secondary: '#6a4858' },
                divider: '#f0dbe4',
            },
        },
    },
    // light, violet
    {
        id: 'lavendel',
        labelKey: 'theme_studio_preset_lavendel',
        theme: {
            palette: {
                mode: 'light',
                primary: { main: '#6d28d9' },
                secondary: { main: '#a21caf' },
                background: { default: '#f5f3fb', paper: '#ffffff' },
                text: { primary: '#1e1631', secondary: '#585072' },
                divider: '#e5e0f1',
            },
        },
    },
    // light, pearl: a subtle Theme-Verlauf of the Widget-Fläche
    {
        id: 'perlmutt',
        labelKey: 'theme_studio_preset_perlmutt',
        theme: {
            palette: {
                mode: 'light',
                primary: { main: '#4f46e5' },
                secondary: { main: '#be185d' },
                background: { default: '#f4f2f8' },
                text: { primary: '#1f1b2e', secondary: '#544f68' },
                divider: '#dedae9',
            },
            surfaceGradient: { paper: 'linear-gradient(135deg, #fdf1f7 0%, #f1f0fe 55%, #ecf4fe 100%)' },
        },
    },
    // dark, smoked glass: the Flächenmaterial Glas at its contrast-safe lower bound
    {
        id: 'rauchglas',
        labelKey: 'theme_studio_preset_rauchglas',
        theme: {
            palette: {
                mode: 'dark',
                primary: { main: '#4aa8ff' },
                secondary: { main: '#d08af5' },
                background: { default: '#1c1c1e', paper: '#2c2c2e' },
                text: { primary: '#f5f5f7', secondary: '#d1d1d6' },
                divider: '#3a3a3c',
            },
            surfaceMaterial: { kind: 'glass', opacity: 0.78, blur: 20 },
        },
    },
    // dark, neutral
    {
        id: 'mono',
        labelKey: 'theme_studio_preset_mono',
        theme: {
            palette: {
                mode: 'dark',
                primary: { main: '#d4d4d8' },
                secondary: { main: '#a1a1aa' },
                background: { default: '#161618', paper: '#232326' },
                text: { primary: '#ededef', secondary: '#a6a6ad' },
                divider: '#36363b',
            },
        },
    },
    // dark, cool cyan
    {
        id: 'graphit',
        labelKey: 'theme_studio_preset_graphit',
        theme: {
            palette: {
                mode: 'dark',
                primary: { main: '#38bdf8' },
                secondary: { main: '#818cf8' },
                background: { default: '#0f1216', paper: '#1a1e25' },
                text: { primary: '#e6e9ef', secondary: '#9ba4b3' },
                divider: '#2b313b',
            },
        },
    },
    // dark, night blue
    {
        id: 'mitternacht',
        labelKey: 'theme_studio_preset_mitternacht',
        theme: {
            palette: {
                mode: 'dark',
                primary: { main: '#7ea4ff' },
                secondary: { main: '#fbbf24' },
                background: { default: '#0b1020', paper: '#151b30' },
                text: { primary: '#e8ecf8', secondary: '#9ca6c6' },
                divider: '#262e48',
            },
        },
    },
    // dark, deep teal
    {
        id: 'tiefsee',
        labelKey: 'theme_studio_preset_tiefsee',
        theme: {
            palette: {
                mode: 'dark',
                primary: { main: '#2dd4bf' },
                secondary: { main: '#fb923c' },
                background: { default: '#071618', paper: '#0f2327' },
                text: { primary: '#e2f3f1', secondary: '#90b4b1' },
                divider: '#1e3b40',
            },
        },
    },
    // dark, emerald
    {
        id: 'smaragd',
        labelKey: 'theme_studio_preset_smaragd',
        theme: {
            palette: {
                mode: 'dark',
                primary: { main: '#34d399' },
                secondary: { main: '#fcd34d' },
                background: { default: '#0b130f', paper: '#14201a' },
                text: { primary: '#e3f2ea', secondary: '#94b1a2' },
                divider: '#22352b',
            },
        },
    },
    // dark, gold
    {
        id: 'bernstein',
        labelKey: 'theme_studio_preset_bernstein',
        theme: {
            palette: {
                mode: 'dark',
                primary: { main: '#fbbf24' },
                secondary: { main: '#7dd3fc' },
                background: { default: '#16120a', paper: '#221c12' },
                text: { primary: '#f4eddd', secondary: '#b5a88d' },
                divider: '#3a3121',
            },
        },
    },
    // dark, evening red: a Theme-Verlauf of the Widget-Fläche
    {
        id: 'sunset',
        labelKey: 'theme_studio_preset_sunset',
        theme: {
            palette: {
                mode: 'dark',
                primary: { main: '#fb923c' },
                secondary: { main: '#f472b6' },
                background: { default: '#160f12' },
                text: { primary: '#f8eaea', secondary: '#c9a6ab' },
                divider: '#402a2e',
            },
            surfaceGradient: { paper: 'linear-gradient(160deg, #2e1a17 0%, #29141c 50%, #211226 100%)' },
        },
    },
    // dark, violet
    {
        id: 'amethyst',
        labelKey: 'theme_studio_preset_amethyst',
        theme: {
            palette: {
                mode: 'dark',
                primary: { main: '#a78bfa' },
                secondary: { main: '#f0abfc' },
                background: { default: '#120d19', paper: '#1c1526' },
                text: { primary: '#ede7f8', secondary: '#aa9ec3' },
                divider: '#30263f',
            },
        },
    },
    // dark, northern lights: a Theme-Verlauf of the Widget-Fläche
    {
        id: 'aurora',
        labelKey: 'theme_studio_preset_aurora',
        theme: {
            palette: {
                mode: 'dark',
                primary: { main: '#5eead4' },
                secondary: { main: '#c4a1ff' },
                background: { default: '#0a0f17' },
                text: { primary: '#e7eef6', secondary: '#a0b1c4' },
                divider: '#263349',
            },
            surfaceGradient: { paper: 'linear-gradient(145deg, #0e2a29 0%, #13203a 55%, #1d1637 100%)' },
        },
    },
];

/**
 * The Farbwelt: the theme paths a Vorlage sets and applying one replaces as a whole — the one
 * definition the Übernahme and the active detection share. An accent is its whole palette slot
 * (main with its contrast text and shades), so no shade of a former accent outlives it. The
 * surfaces count with their Theme-Verlauf (ADR-0126 no. 5) and their Flächenmaterial (no. 4),
 * non-MUI keys beside the palette: a Vorlage without one removes it.
 */
export const FARBWELT_PATHS: readonly string[] = [
    'palette.mode',
    'palette.primary',
    'palette.secondary',
    'palette.background',
    'palette.text.primary',
    'palette.text.secondary',
    'palette.divider',
    'surfaceGradient',
    'surfaceMaterial',
];

/** What a surface paints: its colour and, under the Flächenmaterial Glas, the glass opacity. */
export interface SurfacePaint {
    /** The paint of the surface: a solid colour or a Theme-Verlauf. */
    paint: string;
    /** Glass opacity 0..1 when the surface is glass; absent when it paints opaque. */
    glassOpacity?: number;
}

/** The colours a Vorlage card shows and the AA gate measures. */
export interface PresetColors {
    mode: 'light' | 'dark' | undefined;
    primary: string | undefined;
    secondary: string | undefined;
    text: string | undefined;
    textSecondary: string | undefined;
    divider: string | undefined;
    /** The Grundfläche as it paints. */
    background: SurfacePaint | undefined;
    /** The Widget-Fläche as it paints. */
    paper: SurfacePaint | undefined;
}

/** A theme colour by path, when it is one. */
const colorAt = (theme: UserTheme, path: string): string | undefined => {
    const value = getNestedValue<unknown>(theme, path);
    return typeof value === 'string' ? value : undefined;
};

/**
 * A surface as it paints: its Theme-Verlauf, else its palette colour — the Widget-Fläche under Glas
 * at the glass opacity (the Grundfläche never paints glass: its only readers are the Dialog
 * widget's lines and close button, ADR-0126 no. 3).
 */
const surfaceAt = (theme: UserTheme, surface: ThemeSurface): SurfacePaint | undefined => {
    const paint = themeColorAt(theme, palettePathOf(surface));
    const glassOpacity =
        surface === 'paper' && isGlassMaterial(theme.surfaceMaterial) ? theme.surfaceMaterial.opacity : undefined;
    return paint === undefined ? undefined : { paint, ...(glassOpacity !== undefined && { glassOpacity }) };
};

/**
 * The colours of a Vorlage's Farbwelt: what its card shows and what the AA gate measures — the
 * surfaces as they paint, so the gate checks every stop of a Theme-Verlauf and glass over its
 * worst backdrop.
 */
export function presetColors(preset: ThemePreset): PresetColors {
    const { theme } = preset;
    const mode = getNestedValue<unknown>(theme, 'palette.mode');
    return {
        mode: mode === 'light' || mode === 'dark' ? mode : undefined,
        primary: colorAt(theme, 'palette.primary.main'),
        secondary: colorAt(theme, 'palette.secondary.main'),
        text: colorAt(theme, 'palette.text.primary'),
        textSecondary: colorAt(theme, 'palette.text.secondary'),
        divider: colorAt(theme, 'palette.divider'),
        background: surfaceAt(theme, 'default'),
        paper: surfaceAt(theme, 'paper'),
    };
}

/** One group of Vorlagen in the studio: Hell or Dunkel. */
export interface PresetGroup {
    mode: 'light' | 'dark';
    presets: ThemePreset[];
}

/** The Vorlagen grouped Hell, then Dunkel, each in catalogue order. */
export function presetGroups(): PresetGroup[] {
    return (['light', 'dark'] as const).map(mode => ({
        mode,
        presets: THEME_PRESETS.filter(preset => preset.theme.palette?.mode === mode),
    }));
}

/** A value with every colour lower-cased: `#38BDF8` from a hex input matches `#38bdf8`. */
const lowerCased = (value: unknown): unknown => {
    if (typeof value === 'string') {
        return value.toLowerCase();
    }
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        return Object.fromEntries(Object.entries(value).map(([key, one]) => [key, lowerCased(one)]));
    }
    return value;
};

/** Equality of two Farbwelt values, colours compared whatever their letter case. */
const sameFarbweltValue = (a: unknown, b: unknown): boolean =>
    sameTheme({ value: lowerCased(a) } as UserTheme, { value: lowerCased(b) } as UserTheme);

/**
 * Applies a Vorlage: its Farbwelt replaces the current one as a whole — a Farbwelt value the
 * Vorlage leaves out is removed — and everything outside the Farbwelt survives (ADR-0126 no. 2).
 * Discrete action: the caller records it as ONE undo step.
 */
export function applyPreset(current: UserTheme, preset: ThemePreset): UserTheme {
    return FARBWELT_PATHS.reduce(
        (theme, path) => setNestedValue(theme, path, getNestedValue<unknown>(preset.theme, path)),
        current,
    );
}

/**
 * True when the theme holds exactly the Vorlage's Farbwelt — applying it would change nothing.
 * Marks the active card; colours compare whatever their letter case.
 */
export function isPresetActive(theme: UserTheme, preset: ThemePreset): boolean {
    return FARBWELT_PATHS.every(path =>
        sameFarbweltValue(getNestedValue<unknown>(theme, path), getNestedValue<unknown>(preset.theme, path)),
    );
}

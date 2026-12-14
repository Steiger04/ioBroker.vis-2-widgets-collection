/**
 * The Vorlagen-Katalog (ADR-0126 no. 1–3): the approved Farbwelten, their groups and order, the
 * Farbwelt-Übernahme, the active detection over the whole Farbwelt and the AA gate. Expected
 * values are the approved Vorlagen values (ADR-0126) and the spec's order.
 *
 * @module widgets/collection/ThemeConfigWizard/presets.test
 */
import { describe, expect, it } from 'vitest';

import { createTheme, type Theme } from '@mui/material';

import en from '@/i18n/en.json';
import {
    AA_GRAPHIC,
    AA_TEXT,
    GLASS_BACKDROPS,
    TEXT_ON_GLASS,
    contrastRatio,
    glassMix,
    type Contrast,
} from '@/core/theme/contrast';
import { THEME_PRESETS, applyPreset, isPresetActive, presetColors, presetGroups, type ThemePreset } from './presets';
import { deltaE2000, labOf } from '@/testing/colorDifference';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { surfacePaintOf } from '@/core/theme/surfaceGradient';
import { GLASS_INNER_TINT, surfaceMaterialOf } from '@/core/theme/surfaceMaterial';
import { textPairs } from './textPairs';
import type { UserTheme } from '@/core/theme/themeTypes';
import { setNestedValue } from '@/core/theme/themeUtils';

/** The order of the spec, per group: Glas first, then neutral, then around the colour wheel. */
const SPEC_ORDER = {
    light: ['klarglas', 'nebel', 'daylight', 'fjord', 'salbei', 'sand', 'mandarine', 'rose', 'lavendel', 'perlmutt'],
    dark: [
        'rauchglas',
        'mono',
        'graphit',
        'mitternacht',
        'tiefsee',
        'smaragd',
        'bernstein',
        'sunset',
        'amethyst',
        'aurora',
    ],
} as const;

/**
 * The opaque Farbwelten as approved (ADR-0126):
 * mode, Grundfläche, Widget-Fläche, primary, secondary, text primary, text secondary, divider.
 */
const APPROVED: Record<string, readonly [string, string, string, string, string, string, string, string]> = {
    nebel: ['light', '#f2f4f7', '#ffffff', '#475569', '#0f766e', '#111827', '#4b5563', '#e3e6eb'],
    daylight: ['light', '#f4f7fb', '#ffffff', '#2563eb', '#0369a1', '#0f172a', '#475569', '#e2e8f0'],
    fjord: ['light', '#eff6f6', '#ffffff', '#0f766e', '#b45309', '#0c2726', '#3d5c5a', '#d6e5e3'],
    salbei: ['light', '#f3f5f0', '#ffffff', '#47785a', '#a4573a', '#1d2a21', '#4f5f54', '#dfe5db'],
    sand: ['light', '#f7f3ea', '#fffdf8', '#8a5a00', '#0f6b78', '#2a2418', '#625641', '#e8e0cf'],
    mandarine: ['light', '#fbf5f0', '#ffffff', '#c2410c', '#0369a1', '#2a1c13', '#664f40', '#f0e1d6'],
    rose: ['light', '#fbf3f6', '#ffffff', '#be185d', '#6d28d9', '#2a1520', '#6a4858', '#f0dbe4'],
    lavendel: ['light', '#f5f3fb', '#ffffff', '#6d28d9', '#a21caf', '#1e1631', '#585072', '#e5e0f1'],
    mono: ['dark', '#161618', '#232326', '#d4d4d8', '#a1a1aa', '#ededef', '#a6a6ad', '#36363b'],
    graphit: ['dark', '#0f1216', '#1a1e25', '#38bdf8', '#818cf8', '#e6e9ef', '#9ba4b3', '#2b313b'],
    mitternacht: ['dark', '#0b1020', '#151b30', '#7ea4ff', '#fbbf24', '#e8ecf8', '#9ca6c6', '#262e48'],
    tiefsee: ['dark', '#071618', '#0f2327', '#2dd4bf', '#fb923c', '#e2f3f1', '#90b4b1', '#1e3b40'],
    smaragd: ['dark', '#0b130f', '#14201a', '#34d399', '#fcd34d', '#e3f2ea', '#94b1a2', '#22352b'],
    bernstein: ['dark', '#16120a', '#221c12', '#fbbf24', '#7dd3fc', '#f4eddd', '#b5a88d', '#3a3121'],
    amethyst: ['dark', '#120d19', '#1c1526', '#a78bfa', '#f0abfc', '#ede7f8', '#aa9ec3', '#30263f'],
};

/**
 * The Vorlagen with a Theme-Verlauf of the Widget-Fläche as approved (ADR-0126): mode,
 * Grundfläche, the gradient, primary, secondary, text primary, text secondary, divider. The
 * gradient is the surface's one source (ADR-0126 no. 5): the approved solid `paper` beside it is
 * not stored, the resolution gives the palette slot the gradient's Repräsentative Vollfarbe. Perlmutt's
 * divider is fine-tuned from the approved #e3dfee to #dedae9: against the Vollfarbe that now paints
 * it keeps the approved 1.22:1 (spec: a tone may be corrected while the AA gate holds).
 */
const APPROVED_GRADIENT: Record<string, readonly [string, string, string, string, string, string, string, string]> = {
    perlmutt: [
        'light',
        '#f4f2f8',
        'linear-gradient(135deg, #fdf1f7 0%, #f1f0fe 55%, #ecf4fe 100%)',
        '#4f46e5',
        '#be185d',
        '#1f1b2e',
        '#544f68',
        '#dedae9',
    ],
    sunset: [
        'dark',
        '#160f12',
        'linear-gradient(160deg, #2e1a17 0%, #29141c 50%, #211226 100%)',
        '#fb923c',
        '#f472b6',
        '#f8eaea',
        '#c9a6ab',
        '#402a2e',
    ],
    aurora: [
        'dark',
        '#0a0f17',
        'linear-gradient(145deg, #0e2a29 0%, #13203a 55%, #1d1637 100%)',
        '#5eead4',
        '#c4a1ff',
        '#e7eef6',
        '#a0b1c4',
        '#263349',
    ],
};

/**
 * The glass Vorlagen as approved (ADR-0126): the Farbwelt (as above) and the glass opacity — the
 * contrast-safe lower bound for 3:1 on glass (ADR-0126 addendum 2026-12-01: Klarglas 53 %, Rauchglas 33 %
 * over the darkened backdrops); blur at its 20 px standard.
 */
const APPROVED_GLASS: Record<string, readonly [(typeof APPROVED)[string], number]> = {
    klarglas: [['light', '#eef1f6', '#ffffff', '#0066cc', '#8944ab', '#1d1d1f', '#3d3d41', '#d2d2d7'], 0.53],
    rauchglas: [['dark', '#1c1c1e', '#2c2c2e', '#4aa8ff', '#d08af5', '#f5f5f7', '#d1d1d6', '#3a3a3c'], 0.33],
};

/** The palette an approved row describes. */
const approvedPalette = ([
    mode,
    def,
    paper,
    primary,
    secondary,
    text,
    text2,
    divider,
]: (typeof APPROVED)[string]): Record<string, unknown> => ({
    mode,
    primary: { main: primary },
    secondary: { main: secondary },
    background: { default: def, paper },
    text: { primary: text, secondary: text2 },
    divider,
});

const byId = (id: string): ThemePreset => {
    const preset = THEME_PRESETS.find(one => one.id === id);
    if (!preset) {
        throw new Error(`no Vorlage ${id}`);
    }
    return preset;
};

/** The ratio of a measurable result, failing the test for an unreadable one. */
const ratioOf = (result: Contrast): number => {
    if (result.kind !== 'ratio') {
        throw new Error(`no ratio: ${JSON.stringify(result)}`);
    }
    return result.ratio;
};

describe('the Vorlagen-Katalog', () => {
    it('holds the 20 approved Vorlagen: 15 opaque, 3 with a Theme-Verlauf, 2 of glass', () => {
        expect(THEME_PRESETS).toHaveLength(20);
    });

    it('holds 10 light and 10 dark Vorlagen', () => {
        expect(presetGroups().map(group => group.presets.length)).toEqual([10, 10]);
    });

    it('holds only Vorlagen of the spec, each id once, rubin no longer', () => {
        const ids = THEME_PRESETS.map(preset => preset.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.filter(id => ![...SPEC_ORDER.light, ...SPEC_ORDER.dark].includes(id as never))).toEqual([]);
        expect(ids).not.toContain('rubin');
    });

    it('names every Vorlage by a translated key of its id', () => {
        for (const preset of THEME_PRESETS) {
            expect(preset.labelKey).toBe(`theme_studio_preset_${preset.id}`);
            expect((en as Record<string, string>)[preset.labelKey], preset.id).toBeTruthy();
        }
    });

    it('carries the Farbwelt of every opaque Vorlage as approved', () => {
        for (const [id, row] of Object.entries(APPROVED)) {
            expect(byId(id).theme, id).toEqual({ palette: approvedPalette(row) });
        }
    });

    it('carries the Farbwelt of every Vorlage with a Theme-Verlauf as approved', () => {
        for (const [id, [mode, def, gradient, primary, secondary, text, text2, divider]] of Object.entries(
            APPROVED_GRADIENT,
        )) {
            expect(byId(id).theme, id).toEqual({
                palette: {
                    mode,
                    primary: { main: primary },
                    secondary: { main: secondary },
                    background: { default: def },
                    text: { primary: text, secondary: text2 },
                    divider,
                },
                surfaceGradient: { paper: gradient },
            });
        }
    });

    it('carries the Farbwelt of each glass Vorlage as approved, at its glass opacity', () => {
        for (const [id, [row, opacity]] of Object.entries(APPROVED_GLASS)) {
            expect(byId(id).theme, id).toEqual({
                palette: approvedPalette(row),
                surfaceMaterial: { kind: 'glass', opacity, blur: 20 },
            });
        }
    });

    it('shows a glass Vorlage on its card as glass: its Widget-Fläche at the glass opacity', () => {
        expect(presetColors(byId('klarglas')).paper).toEqual({ paint: '#ffffff', glassOpacity: 0.53 });
        expect(presetColors(byId('rauchglas')).paper).toEqual({ paint: '#2c2c2e', glassOpacity: 0.33 });
        expect(presetColors(byId('nebel')).paper).toEqual({ paint: '#ffffff' });
    });

    it('groups Hell before Dunkel, each in the order of the spec', () => {
        const groups = presetGroups();
        expect(groups.map(group => group.mode)).toEqual(['light', 'dark']);
        for (const group of groups) {
            const ids = group.presets.map(preset => preset.id);
            expect(ids).toEqual(SPEC_ORDER[group.mode].filter(id => ids.includes(id)));
            expect(group.presets.every(preset => preset.theme.palette?.mode === group.mode)).toBe(true);
        }
        expect(groups.flatMap(group => group.presets)).toEqual([...THEME_PRESETS]);
    });
});

/** A theme with a whole own Farbwelt plus everything a Vorlage must leave. */
const OWN: UserTheme = {
    palette: {
        mode: 'light',
        primary: { main: '#ff5722', contrastText: '#000000', light: '#ff8a65' },
        secondary: { main: '#00bcd4' },
        background: { default: '#fafafa', paper: '#eeeeee' },
        text: { primary: '#212121', secondary: '#757575' },
        divider: '#bdbdbd',
        error: { main: '#b00020' },
        warning: { main: '#ff6f00' },
        info: { main: '#0277bd' },
        success: { main: '#2e7d32' },
    },
    typography: { fontFamily: '"Lobster", cursive', fontSize: 15 },
    shape: { borderRadius: 12 },
    corners: { topLeft: 8, bottomRight: 0 },
    spacing: 6,
    cssVariables: { cssVarPrefix: 'my' },
    widgetFrame: { noHeader: true, baseElevation: 4 },
    googleFonts: { Lobster: [{ weight: 400, data: 'data:font/woff2;base64,AAAA' }] },
};

describe('applying a Vorlage', () => {
    it('replaces the whole Farbwelt; status colours, typography, corners, spacing, CSS variables and Rahmenvorgaben stay', () => {
        expect(applyPreset(OWN, byId('graphit'))).toEqual({
            ...OWN,
            palette: {
                mode: 'dark',
                primary: { main: '#38bdf8' },
                secondary: { main: '#818cf8' },
                background: { default: '#0f1216', paper: '#1a1e25' },
                text: { primary: '#e6e9ef', secondary: '#9ba4b3' },
                divider: '#2b313b',
                error: { main: '#b00020' },
                warning: { main: '#ff6f00' },
                info: { main: '#0277bd' },
                success: { main: '#2e7d32' },
            },
        });
    });

    it('lands on the same theme whatever Farbwelt was there before', () => {
        const daylight = byId('daylight');
        expect(applyPreset(applyPreset(OWN, byId('mono')), daylight)).toEqual(applyPreset(OWN, daylight));
    });

    it('removes a Theme-Verlauf with a Vorlage that has none', () => {
        const withGradient = applyPreset(OWN, byId('aurora'));
        expect(withGradient.surfaceGradient).toEqual({ paper: APPROVED_GRADIENT.aurora[2] });

        expect(applyPreset(withGradient, byId('graphit'))).toEqual(applyPreset(OWN, byId('graphit')));
    });

    it('removes Glas with a Vorlage that has none', () => {
        const withGlass = applyPreset(OWN, byId('rauchglas'));
        expect(withGlass.surfaceMaterial).toEqual({ kind: 'glass', opacity: 0.33, blur: 20 });

        expect(applyPreset(withGlass, byId('graphit'))).toEqual(applyPreset(OWN, byId('graphit')));
    });

    it('replaces an own glass with the glass of a glass Vorlage', () => {
        const own = { ...OWN, surfaceMaterial: { kind: 'glass', opacity: 0.4, blur: 8 } } as const;
        expect(applyPreset(own, byId('klarglas')).surfaceMaterial).toEqual({ kind: 'glass', opacity: 0.53, blur: 20 });
    });

    it('replaces an own solid Widget-Fläche with the Theme-Verlauf of a Vorlage that has one', () => {
        const theme = applyPreset(OWN, byId('perlmutt'));
        expect(theme.palette?.background).toEqual({ default: '#f4f2f8' });
        expect(theme.surfaceGradient).toEqual({ paper: APPROVED_GRADIENT.perlmutt[2] });
    });

    it('leaves the theme untouched', () => {
        const before = JSON.stringify(OWN);
        applyPreset(OWN, byId('salbei'));
        expect(JSON.stringify(OWN)).toBe(before);
    });
});

describe('the active Vorlage', () => {
    it('is the one whose Farbwelt the theme holds, whatever else it holds', () => {
        const theme = applyPreset(OWN, byId('fjord'));
        expect(THEME_PRESETS.filter(preset => isPresetActive(theme, preset)).map(preset => preset.id)).toEqual([
            'fjord',
        ]);
    });

    it('matches colours whatever their letter case', () => {
        const theme = setNestedValue(applyPreset({}, byId('fjord')), 'palette.divider', '#D6E5E3');
        expect(isPresetActive(theme, byId('fjord'))).toBe(true);
    });

    it.each([
        ['the text', 'palette.text.secondary', '#000000'],
        ['the divider', 'palette.divider', '#ff0000'],
        ['an own contrast text', 'palette.primary.contrastText', '#ffffff'],
        ['the mode', 'palette.mode', 'light'],
    ])('is no longer active once %s leaves the Farbwelt', (_label, path, value) => {
        const theme = setNestedValue(applyPreset({}, byId('tiefsee')), path, value);
        expect(isPresetActive(theme, byId('tiefsee'))).toBe(false);
    });

    it('is no longer active once its Theme-Verlauf is gone, even with the gradient’s solid in its place', () => {
        const theme = applyPreset({}, byId('sunset'));
        const solid = resolveCollectionTheme(createTheme(), undefined, theme).palette.background.paper;
        const withoutGradient = setNestedValue(
            setNestedValue(theme, 'surfaceGradient', undefined),
            'palette.background.paper',
            solid,
        );

        expect(isPresetActive(theme, byId('sunset'))).toBe(true);
        expect(isPresetActive(withoutGradient, byId('sunset'))).toBe(false);
    });

    it('is no longer active once its glass changes or goes', () => {
        const theme = applyPreset({}, byId('klarglas'));
        expect(isPresetActive(theme, byId('klarglas'))).toBe(true);
        expect(isPresetActive(setNestedValue(theme, 'surfaceMaterial.opacity', 0.9), byId('klarglas'))).toBe(false);
        expect(isPresetActive(setNestedValue(theme, 'surfaceMaterial', undefined), byId('klarglas'))).toBe(false);
    });

    it('is not active for a theme that holds its Farbwelt plus glass', () => {
        const theme = setNestedValue(applyPreset({}, byId('nebel')), 'surfaceMaterial', { kind: 'glass' });
        expect(isPresetActive(theme, byId('nebel'))).toBe(false);
    });

    it('is not active for a theme that holds its Farbwelt plus a Theme-Verlauf', () => {
        const theme = setNestedValue(
            applyPreset({}, byId('nebel')),
            'surfaceGradient.paper',
            APPROVED_GRADIENT.perlmutt[2],
        );
        expect(isPresetActive(theme, byId('nebel'))).toBe(false);
    });

    it('is none for a theme without colours', () => {
        expect(THEME_PRESETS.some(preset => isPresetActive({}, preset))).toBe(false);
    });
});

/** A preset's Farbwelt resolved as the canvas renders it, on a host theme of its mode. */
const resolvedOf = (preset: ThemePreset): Theme =>
    resolveCollectionTheme(createTheme({ palette: { mode: preset.theme.palette?.mode } }), undefined, preset.theme);

/** One check of the AA gate: what it measures, whether it holds and what it found. */
interface GateCheck {
    name: string;
    holds: boolean;
    /** The ratio (two decimals) or the value no colour calculation reads. */
    found: string;
}

/** A check that holds when the contrast is measurable and within [min, max]. */
const check = (name: string, contrast: Contrast, min: number, max = Infinity): GateCheck =>
    contrast.kind === 'ratio'
        ? { name, holds: contrast.ratio >= min && contrast.ratio <= max, found: contrast.ratio.toFixed(2) }
        : { name, holds: false, found: contrast.value };

const SURFACE_NAMES = { default: 'Grundfläche', paper: 'Widget-Fläche' } as const;

/**
 * The AA gate of a Vorlage (ADR-0126 no. 3) on its resolved theme — what the canvas paints: every
 * text pair as the theme layer measures it (the studio hints measure the same pairs), the accents on
 * the Widget-Fläche, the contrast text on each accent and the subtle divider.
 */
const aaGate = (preset: ThemePreset): GateCheck[] => {
    const resolved = resolvedOf(preset);
    const { palette } = resolved;
    const paper = surfacePaintOf(resolved, 'paper');
    return [
        ...textPairs(resolved).map(pair =>
            check(
                `text ${pair.text} reads ≥ ${pair.minimum}:1 on the ${SURFACE_NAMES[pair.surface]}${pair.glass ? ' under glass' : ''}`,
                pair.contrast,
                pair.minimum,
            ),
        ),
        ...(['primary', 'secondary'] as const).map(slot =>
            check(
                `the ${slot} stands ≥ 3:1 on the Widget-Fläche`,
                contrastRatio(palette[slot].main, paper),
                AA_GRAPHIC,
            ),
        ),
        ...(['primary', 'secondary'] as const).map(slot =>
            check(
                `the contrast text on the ${slot} reads ≥ 4.5:1`,
                contrastRatio(palette[slot].contrastText, palette[slot].main),
                AA_TEXT,
            ),
        ),
        // The Vollfarbe the palette carries — a Theme-Verlauf's Repräsentative Vollfarbe.
        check(
            'the divider stays subtle: 1.2–1.6:1 on the solid of the Widget-Fläche',
            contrastRatio(palette.divider, palette.background.paper),
            1.2,
            1.6,
        ),
    ];
};

describe('the AA gate', () => {
    it('measures the four text pairs, the accents, their contrast texts and the divider', () => {
        expect(aaGate(byId('klarglas')).map(one => one.name)).toEqual([
            'text primary reads ≥ 4.5:1 on the Grundfläche',
            'text primary reads ≥ 3:1 on the Widget-Fläche under glass',
            'text secondary reads ≥ 4.5:1 on the Grundfläche',
            'text secondary reads ≥ 3:1 on the Widget-Fläche under glass',
            'the primary stands ≥ 3:1 on the Widget-Fläche',
            'the secondary stands ≥ 3:1 on the Widget-Fläche',
            'the contrast text on the primary reads ≥ 4.5:1',
            'the contrast text on the secondary reads ≥ 4.5:1',
            'the divider stays subtle: 1.2–1.6:1 on the solid of the Widget-Fläche',
        ]);
    });

    it('fails a Vorlage whose resolved theme reads below AA though every stored leaf passes', () => {
        // No text primary: it follows the primary #5b8c6a, 3.89:1 on white (the former Salbei, spec).
        // As an accent the primary passes (≥ 3:1); MUI's contrast text, white, reads 3.89:1 as well.
        const probe: ThemePreset = {
            id: 'probe',
            labelKey: 'theme_studio_preset_probe',
            theme: {
                palette: {
                    mode: 'light',
                    primary: { main: '#5b8c6a' },
                    secondary: { main: '#a4573a' },
                    background: { default: '#ffffff', paper: '#ffffff' },
                    text: { secondary: '#4f5f54' },
                    divider: '#dfe5db',
                },
            },
        };
        expect(
            aaGate(probe)
                .filter(one => !one.holds)
                .map(({ name, found }) => [name, found]),
        ).toEqual([
            ['text primary reads ≥ 4.5:1 on the Grundfläche', '3.89'],
            ['text primary reads ≥ 4.5:1 on the Widget-Fläche', '3.89'],
            ['the contrast text on the primary reads ≥ 4.5:1', '3.89'],
        ]);
    });
});

describe.each(THEME_PRESETS.map(preset => [preset.id, preset] as const))('the AA gate: %s', (_id, preset) => {
    it.each(aaGate(preset).map(one => [one.name, one] as const))('%s', (_name, one) => {
        expect(one.holds, one.found).toBe(true);
    });

    it.each(['primary', 'secondary'] as const)(
        'the %s does not look like the error colour of its mode: CIEDE2000 above 10',
        slot => {
            // Story 28: a red accent must not read as a fault. Above 10 two colours read as different
            // ones, not as one colour perceptibly changed (the common reading of the ΔE₀₀ scale).
            const { palette } = resolvedOf(preset);
            expect(deltaE2000(labOf(palette[slot].main), labOf(palette.error.main))).toBeGreaterThan(10);
        },
    );
});

/** A backdrop as the glass leaves it: each `#rrggbb` channel times the brightness, as the browser filters. */
const dimmed = (hex: string, brightness: number): string =>
    `#${[1, 3, 5]
        .map(at =>
            Math.round(parseInt(hex.slice(at, at + 2), 16) * brightness)
                .toString(16)
                .padStart(2, '0'),
        )
        .join('')}`;

describe.each(
    THEME_PRESETS.filter(preset => surfaceMaterialOf(resolvedOf(preset)) !== undefined).map(
        preset => [preset.id, preset] as const,
    ),
)('the AA gate under glass on glass: %s', (_id, preset) => {
    const resolved = resolvedOf(preset);
    const { opacity, brightness = 1 } = surfaceMaterialOf(resolved)!;
    const paint = surfacePaintOf(resolved, 'paper');
    const inner = GLASS_INNER_TINT[resolved.palette.mode === 'dark' ? 'dark' : 'light'];

    it.each([
        ['text primary', resolved.palette.text.primary],
        ['text secondary', resolved.palette.text.secondary],
    ])(
        '%s reads ≥ 3:1 on the inner tint over the glass, over black and white (darkened under dark glass)',
        (_label, text) => {
            for (const backdrop of GLASS_BACKDROPS) {
                const glass = glassMix(paint, opacity, dimmed(backdrop, brightness));
                const surface = glass && glassMix(inner.color, inner.alpha, glass);
                expect(surface).toBeDefined();
                expect(ratioOf(contrastRatio(text, surface!))).toBeGreaterThanOrEqual(TEXT_ON_GLASS);
            }
        },
    );
});

/**
 * resolveCollectionTheme — the one theme resolution shared by the canvas and the studio.
 *
 * @module core/theme/resolveCollectionTheme.test
 * @remarks
 * Pins the host→collection boundary (`sanitizeHostTheme`, ADR-0078) and the resolution chain
 * on top of it (derived secondary, text follows primary, corners, unusable colours inherit).
 *
 * Regression guard for the vis-2 React-19/MUI-9 era: the host theme is a
 * CSS-variables theme whose `vars` mirror (and `components` skin) must never
 * reach the collection theme — a leaked `vars` overrides the merged palette
 * inside every MUI component (`(theme.vars || theme).palette`), pinning all
 * surfaces to the host colors while palette-readers (resolvers, sx) re-theme
 * correctly. The fixture below mirrors the real gui-components host shape
 * (keys verified live against vis-2 with Admin 8 / gui-components 10).
 */

import { describe, expect, it } from 'vitest';

import { createTheme } from '@mui/material';

import { resolveCollectionTheme, sanitizeHostTheme } from './resolveCollectionTheme';
import { cornerGeometryOf } from './cornerInset';
import { clearThemeCache } from './createThemeCache';
import { RESOLVED_SURFACES_KEY } from './resolvedSurfaces';
import { surfaceGradientOf, surfacePaintOf } from './surfaceGradient';
import { glassLowerBound, surfaceMaterialOf } from './surfaceMaterial';
import type { Theme, ThemeOptions } from '@mui/material/styles';
import type { UserTheme } from './themeTypes';
import { getNestedValue } from './themeUtils';

/** A dark, palette-only user theme (accents and surfaces only). */
const USER_THEME: ThemeOptions = {
    palette: {
        mode: 'dark',
        primary: { main: '#f87171' },
        secondary: { main: '#fb7185' },
        background: { default: '#190d0d', paper: '#241414' },
    },
};

/**
 * MUI-9/cssVars-shaped host theme (data-only stand-in, no real MUI 9 needed):
 * literal palette + `vars` mirror + colorSchemes + component skin + function
 * closures + augmented typography + assorted MUI-9-only top-level keys.
 */
function buildMui9StyleHost(): Theme {
    return {
        breakpoints: { keys: ['xs'], values: { xs: 0 } },
        direction: 'ltr',
        spacing: (factor: number): string => `${factor * 8}px`,
        shape: { borderRadius: 10 },
        shadows: ['none', '0px 2px 1px -1px rgba(0,0,0,0.2)'],
        typography: {
            fontFamily: '"Inter", "Segoe UI", Roboto',
            fontSize: 14,
            pxToRem: (px: number): string => `${px / 14}rem`,
            body1: { fontFamily: '"Inter"', fontSize: '1rem' },
            body2: { fontFamily: '"Inter"', fontSize: '0.875rem' },
        } as unknown as Theme['typography'],
        transitions: { duration: { short: 200 } } as unknown as Theme['transitions'],
        zIndex: { drawer: 1200 },
        palette: {
            mode: 'dark',
            primary: { main: '#137BF8', dark: '#0B62D6', light: '#4B9BFA', contrastText: '#FFFFFF' },
            background: {
                default: '#0A121D',
                paper: '#121A26',
                defaultChannel: '10 18 29',
                paperChannel: '18 26 38',
            },
            getContrastText: (): string => '#fff',
            augmentColor: (): unknown => ({}),
        } as unknown as Theme['palette'],
        // cssVars machinery — the leak that pinned the surfaces:
        defaultColorScheme: 'dark',
        cssVarPrefix: 'mui',
        colorSchemeSelector: 'data',
        rootSelector: ':root',
        getCssVar: (): string => '',
        colorSchemes: { dark: { palette: { background: { paper: '#121A26' } } } },
        vars: { palette: { background: { paper: 'var(--mui-palette-background-paper)' } } },
        generateThemeVars: (): unknown[] => [],
        generateStyleSheets: (): unknown[] => [],
        generateSpacing: (): unknown => ({}),
        getColorSchemeSelector: (): string => ':root',
        shouldSkipGeneratingVar: (): boolean => false,
        opacity: {},
        overlays: [],
        font: {},
        applyStyles: (): Record<string, unknown> => ({}),
        internal_cache: { instance: 1 },
        unstable_sxConfig: {},
        unstable_sx: (): unknown => ({}),
        toRuntimeSource: '',
        alpha: (): string => '',
        lighten: (): string => '',
        darken: (): string => '',
        // admin component skin with hardcoded surface colors:
        components: {
            MuiPaper: {
                defaultProps: { elevation: 0 },
                styleOverrides: { root: { backgroundColor: '#121A26', backgroundImage: 'none' } },
            },
            MuiCard: { styleOverrides: { root: { backgroundColor: '#121A26' } } },
        },
        toolbar: {},
        saveToolbar: {},
        classes: {},
        motion: {},
        mixins: {},
        containerQueries: {},
    } as unknown as Theme;
}

describe('sanitizeHostTheme — host→collection boundary', () => {
    it('drops the cssVars machinery (vars, colorSchemes, generators)', () => {
        const sanitized = sanitizeHostTheme(buildMui9StyleHost());
        expect('vars' in sanitized).toBe(false);
        expect('colorSchemes' in sanitized).toBe(false);
        expect('cssVarPrefix' in sanitized).toBe(false);
        expect('colorSchemeSelector' in sanitized).toBe(false);
        expect('getCssVar' in sanitized).toBe(false);
        expect('generateThemeVars' in sanitized).toBe(false);
        expect('generateStyleSheets' in sanitized).toBe(false);
        expect('rootSelector' in sanitized).toBe(false);
        expect('opacity' in sanitized).toBe(false);
        expect('applyStyles' in sanitized).toBe(false);
    });

    it('drops the host component skin (no admin Paper/Card overrides)', () => {
        const sanitized = sanitizeHostTheme(buildMui9StyleHost());
        expect('components' in sanitized).toBe(false);
    });

    it('drops palette function closures and augmented typography', () => {
        const sanitized = sanitizeHostTheme(buildMui9StyleHost());
        expect('getContrastText' in (sanitized.palette as object)).toBe(false);
        expect('augmentColor' in (sanitized.palette as object)).toBe(false);
        const typography = sanitized.typography as Record<string, unknown>;
        expect('pxToRem' in typography).toBe(false);
        expect('body1' in typography).toBe(false);
        expect('body2' in typography).toBe(false);
        expect(typography.fontFamily).toBe('"Inter", "Segoe UI", Roboto');
    });

    it('keeps the inheritable DNA (palette values, shape, shadows, typography base)', () => {
        const sanitized = sanitizeHostTheme(buildMui9StyleHost());
        expect((sanitized.palette as Record<string, unknown>).mode).toBe('dark');
        expect((sanitized.shape as Record<string, unknown>).borderRadius).toBe(10);
        expect((sanitized.shadows as unknown[]).length).toBe(2);
        expect(sanitized.direction).toBe('ltr');
        expect('breakpoints' in sanitized).toBe(true);
        expect('zIndex' in sanitized).toBe(true);
    });
});

describe('merge chain over a sanitized MUI-9 host', () => {
    it('delivers the user background/primary and no vars leak into the created theme', () => {
        const theme = resolveCollectionTheme(buildMui9StyleHost(), {}, USER_THEME);

        // User theme wins on every key it sets:
        expect(theme.palette.background.paper).toBe('#241414');
        expect(theme.palette.background.default).toBe('#190d0d');
        expect(theme.palette.primary.main).toBe('#f87171');
        expect(theme.palette.mode).toBe('dark');

        // No cssVars leak: MUI components must read theme.palette (not a stale
        // vars mirror), and no host component skin may ride along:
        expect('vars' in theme).toBe(false);
        expect('colorSchemes' in theme).toBe(false);
        expect(Object.keys(theme.components ?? {})).toEqual([]);
    });
});

describe('resolveCollectionTheme — the effective colour', () => {
    /** A plain MUI host (light mode, non-default accents) — the studio passes the chrome theme. */
    const host = (): Theme =>
        createTheme({
            palette: {
                mode: 'light',
                primary: { main: '#137bf8' },
                secondary: { main: '#e91e63' },
                text: { primary: '#101418', secondary: '#5f6b7a' },
                background: { default: '#f3f5f8', paper: '#ffffff' },
                divider: '#dde3ea',
            },
        });

    it('inherits every unset colour from the host, text following the host primary', () => {
        const theme = resolveCollectionTheme(host(), {}, {});
        expect(theme.palette.primary.main).toBe('#137bf8');
        expect(theme.palette.secondary.main).toBe('#e91e63');
        expect(theme.palette.text.primary).toBe('#137bf8');
        expect(theme.palette.text.secondary).toBe('#5f6b7a');
        expect(theme.palette.background.paper).toBe('#ffffff');
        expect(theme.palette.mode).toBe('light');
    });

    it('derives the secondary from a user primary and lets the text follow it', () => {
        const theme = resolveCollectionTheme(host(), {}, { palette: { primary: { main: '#ff0000' } } });
        expect(theme.palette.primary.main).toBe('#ff0000');
        expect(theme.palette.secondary.main).toBe('#00ff00');
        expect(theme.palette.text.primary).toBe('#ff0000');
    });

    it('keeps an explicit user text colour', () => {
        const user: UserTheme = { palette: { primary: { main: '#ff0000' }, text: { primary: '#222222' } } };
        const theme = resolveCollectionTheme(host(), {}, user);
        expect(theme.palette.text.primary).toBe('#222222');
    });

    it('applies overrides between host and user theme (user wins)', () => {
        const theme = resolveCollectionTheme(
            host(),
            { typography: { fontSize: 12 }, shape: { borderRadius: 2 } },
            { shape: { borderRadius: 6 } },
        );
        expect(theme.typography.fontSize).toBe(12);
        expect(theme.shape.borderRadius).toBe(6);
    });

    it('injects per-corner radii into the rounded surfaces (a square one stays square, ADR-0125 no. 8)', () => {
        const user: UserTheme = { corners: { topLeft: 4, topRight: 8, bottomRight: 12, bottomLeft: 16 } };
        const theme = resolveCollectionTheme(host(), {}, user);
        const paper = theme.components?.MuiPaper?.styleOverrides as Record<string, { borderRadius?: string }>;
        expect(paper.rounded.borderRadius).toBe('4px 8px 12px 16px');
        expect(paper.root?.borderRadius).toBeUndefined();
        expect(theme.shape.borderRadius).toBe(4);
    });

    it.each(['nope', 'red', 'transparent'])(
        'lets a primary MUI cannot compute with (%s) inherit instead of throwing',
        value => {
            const theme = resolveCollectionTheme(host(), {}, { palette: { primary: { main: value } } });
            expect(theme.palette.primary.main).toBe('#137bf8');
            // Nothing to derive from: secondary and text inherit as if the primary were unset.
            expect(theme.palette.secondary.main).toBe('#e91e63');
            expect(theme.palette.text.primary).toBe('#137bf8');
        },
    );

    // The Studio's draft reaches the resolution unvalidated: what is typed there must not throw
    // in a component that computes with it (alpha/lighten/darken on text, surfaces, divider …).
    it.each<[string, string, object]>([
        ['text.primary', 'white', { text: { primary: 'white' } }],
        ['background.paper', 'white', { background: { paper: 'white' } }],
        ['divider', 'transparent', { divider: 'transparent' }],
        ['action.active', 'currentColor', { action: { active: 'currentColor' } }],
        ['grey.700', 'white', { grey: { 700: 'white' } }],
        ['error.light', 'red', { error: { main: '#d32f2f', light: 'red' } }],
        ['primary.contrastText', 'white', { primary: { main: '#137bf8', contrastText: 'white' } }],
    ])('lets a colour MUI cannot compute with at palette.%s inherit', (path, colour, palette) => {
        const theme = resolveCollectionTheme(host(), {}, { palette, spacing: 6 });
        // The colour is gone (the field inherits or MUI derives it), the rest of the draft holds.
        expect(getNestedValue<string>(theme.palette, path)).toEqual(expect.any(String));
        expect(getNestedValue<string>(theme.palette, path)).not.toBe(colour);
        expect(theme.spacing(1)).toBe('6px');
    });

    it('drops an unusable status colour but keeps the valid ones next to it', () => {
        const user: UserTheme = { palette: { error: { main: 'nope' }, success: { main: '#00aa00' } } };
        const theme = resolveCollectionTheme(host(), {}, user);
        expect(theme.palette.error.main).toBe(createTheme().palette.error.main);
        expect(theme.palette.success.main).toBe('#00aa00');
    });
});

describe('resolveCollectionTheme — CSS variables prefix (spec B17)', () => {
    // The vis-2 editor owns `--mui-*` on `:root`; the collection's variables must not collide.
    const host = createTheme({ palette: { primary: { main: '#137BF8' } } });
    const primaryVar = (userTheme: UserTheme): string | undefined =>
        // `vars` exists only on a CSS-variables theme (MUI types it on CssVarsTheme).
        (resolveCollectionTheme(host, undefined, userTheme) as Theme & { vars?: { palette: Theme['palette'] } }).vars
            ?.palette.primary.main;

    it.each<[string, UserTheme]>([
        ['cssVariables: true', { cssVariables: true }],
        ['an object without prefix', { cssVariables: {} }],
        ['an empty prefix', { cssVariables: { cssVarPrefix: '' } }],
        ['the reserved prefix mui', { cssVariables: { cssVarPrefix: 'mui' } }],
    ])('names the variables --vis2c-* for %s', (_label, userTheme) => {
        // MUI appends the resolved value as fallback: `var(--vis2c-palette-primary-main, #…)`.
        expect(primaryVar(userTheme)).toMatch(/^var\(--vis2c-palette-primary-main[,)]/);
    });

    it('keeps an own prefix', () => {
        expect(primaryVar({ cssVariables: { cssVarPrefix: 'my' } })).toMatch(/^var\(--my-palette-primary-main[,)]/);
    });

    it('creates no variables while they are off', () => {
        expect(primaryVar({})).toBeUndefined();
    });
});

describe('resolveCollectionTheme — a user mode other than the host mode', () => {
    /** The vis-2 standard dark host: white secondary text, dark surfaces. */
    const darkHost = (): Theme =>
        createTheme({
            palette: {
                mode: 'dark',
                primary: { main: '#4dabf5' },
                text: { primary: '#ffffff', secondary: '#ffffff' },
                background: { default: '#121212', paper: '#121212' },
            },
        });
    /** A light theme the user picked over the dark host (the Daylight preset). */
    const lightPreset: UserTheme = {
        palette: {
            mode: 'light',
            primary: { main: '#2563eb' },
            background: { default: '#f8fafc', paper: '#ffffff' },
        },
    };

    it("drops the host's mode-bound neutrals, so a light preset over a dark host stays readable", () => {
        const theme = resolveCollectionTheme(darkHost(), {}, lightPreset);
        const lightDefaults = createTheme({ palette: { mode: 'light' } }).palette;
        expect(theme.palette.mode).toBe('light');
        expect(theme.palette.text.secondary).toBe(lightDefaults.text.secondary);
        expect(theme.palette.text.disabled).toBe(lightDefaults.text.disabled);
        expect(theme.palette.divider).toBe(lightDefaults.divider);
        expect(theme.palette.action.hover).toBe(lightDefaults.action.hover);
        expect(theme.palette.background.paper).toBe('#ffffff');
        expect(theme.palette.text.primary).toBe('#2563eb');
    });

    it("takes the new mode's surfaces when the user sets only the mode", () => {
        const theme = resolveCollectionTheme(darkHost(), {}, { palette: { mode: 'light' } });
        const lightDefaults = createTheme({ palette: { mode: 'light' } }).palette;
        expect(theme.palette.background.paper).toBe(lightDefaults.background.paper);
        expect(theme.palette.background.default).toBe(lightDefaults.background.default);
        // The host accent stays the inherited DNA (ADR-0078 no. 2).
        expect(theme.palette.primary.main).toBe('#4dabf5');
    });

    it('keeps the host neutrals when the user mode matches the host mode', () => {
        const theme = resolveCollectionTheme(
            darkHost(),
            {},
            { palette: { mode: 'dark', primary: { main: '#34d399' } } },
        );
        expect(theme.palette.text.secondary).toBe('#ffffff');
        expect(theme.palette.background.paper).toBe('#121212');
    });

    it('keeps a neutral the user sets explicitly', () => {
        const theme = resolveCollectionTheme(
            darkHost(),
            {},
            {
                palette: { mode: 'light', text: { secondary: '#445566' }, divider: '#abcdef' },
            },
        );
        expect(theme.palette.text.secondary).toBe('#445566');
        expect(theme.palette.divider).toBe('#abcdef');
    });
});

describe('resolveCollectionTheme — user surfaces over the host neutrals', () => {
    /** The vis-2 modernDark host: opaque navy divider, slate secondary text, blue selection. */
    const modernDarkHost = (): Theme =>
        createTheme({
            palette: {
                mode: 'dark',
                primary: { main: '#137BF8' },
                divider: '#1E2837',
                text: { primary: '#E8EDF5', secondary: '#8B97A8', disabled: '#586576' },
                action: { hover: 'rgba(255, 255, 255, 0.05)', selected: 'rgba(19, 123, 248, 0.16)' },
                background: { default: '#0A121D', paper: '#121A26' },
            },
        });
    /** The Bernstein preset: same mode as the host, its own surfaces. */
    const bernstein: UserTheme = {
        palette: {
            mode: 'dark',
            primary: { main: '#fbbf24' },
            background: { default: '#18140a', paper: '#221c11' },
        },
    };

    it('lets a preset with its own surfaces take the neutrals of its mode instead of the host ones', () => {
        const theme = resolveCollectionTheme(modernDarkHost(), {}, bernstein);
        const darkDefaults = createTheme({ palette: { mode: 'dark' } }).palette;
        expect(theme.palette.divider).toBe(darkDefaults.divider);
        expect(theme.palette.text.secondary).toBe(darkDefaults.text.secondary);
        expect(theme.palette.text.disabled).toBe(darkDefaults.text.disabled);
        expect(theme.palette.action.hover).toBe(darkDefaults.action.hover);
        expect(theme.palette.action.selected).toBe(darkDefaults.action.selected);
        expect(theme.palette.background.paper).toBe('#221c11');
        expect(theme.palette.text.primary).toBe('#fbbf24');
    });

    it('keeps the host surface the user does not set', () => {
        const theme = resolveCollectionTheme(
            modernDarkHost(),
            {},
            {
                palette: { background: { paper: '#221c11' } },
            },
        );
        expect(theme.palette.background.default).toBe('#0A121D');
        expect(theme.palette.divider).toBe(createTheme({ palette: { mode: 'dark' } }).palette.divider);
    });

    it('keeps the host neutrals while the user sets no surface', () => {
        const theme = resolveCollectionTheme(modernDarkHost(), {}, { palette: { primary: { main: '#fbbf24' } } });
        expect(theme.palette.divider).toBe('#1E2837');
        expect(theme.palette.text.secondary).toBe('#8B97A8');
    });

    it('keeps a neutral the user sets next to the surfaces', () => {
        const theme = resolveCollectionTheme(
            modernDarkHost(),
            {},
            {
                palette: { ...bernstein.palette, divider: '#3a2f1a' },
            },
        );
        expect(theme.palette.divider).toBe('#3a2f1a');
    });
});

describe('resolveCollectionTheme — the corner geometry for the Eckeneinzug (ADR-0125)', () => {
    /** Theme-Ecken 96/0: top left and bottom right 96 px, the other two square. */
    const CORNERS_96_0 = { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 };

    it('carries the Theme-Ecken and the vis-2 radius of the host (modernDark: 10 px)', () => {
        const theme = resolveCollectionTheme(buildMui9StyleHost(), {}, { corners: CORNERS_96_0 });

        expect(cornerGeometryOf(theme)).toStrictEqual({ corners: CORNERS_96_0, baseRadius: 10 });
        // The single radius of the other components follows the top-left corner — not the vis-2 radius.
        expect(theme.shape.borderRadius).toBe(96);
    });

    it('carries it on a CSS-variables theme as well', () => {
        const theme = resolveCollectionTheme(buildMui9StyleHost(), {}, { cssVariables: true, corners: CORNERS_96_0 });

        expect(cornerGeometryOf(theme)).toStrictEqual({ corners: CORNERS_96_0, baseRadius: 10 });
    });

    it('carries none without Theme-Ecken', () => {
        expect(cornerGeometryOf(resolveCollectionTheme(buildMui9StyleHost(), {}, {}))).toBeUndefined();
    });

    it("counts from MUI's 4 px on a host without its own radius", () => {
        const theme = resolveCollectionTheme(createTheme(), {}, { corners: { topLeft: 24 } });

        expect(cornerGeometryOf(theme)?.baseRadius).toBe(4);
    });

    it('counts from the radius that applies without Theme-Ecken, a hand-written theme radius included', () => {
        const theme = resolveCollectionTheme(
            buildMui9StyleHost(),
            {},
            { shape: { borderRadius: 6 }, corners: { topLeft: 24 } },
        );

        expect(cornerGeometryOf(theme)?.baseRadius).toBe(6);
    });
});

describe('resolveCollectionTheme — menus, popovers and option lists keep the Eckeneinzug (ADR-0125 no. 6)', () => {
    /** Theme-Ecken 96/0: top left and bottom right 96 px, the other two square. */
    const CORNERS_96_0 = { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 };

    /** The popover paper's style override where its corners render (MUI marks it `rounded`). */
    const roundedPopoverPaper = (theme: Theme): Record<string, unknown> | undefined =>
        (theme.components?.MuiPopover?.styleOverrides?.paper as Record<string, Record<string, unknown>> | undefined)?.[
            '&.MuiPaper-rounded'
        ];

    it('pads every popover paper — menus and the Select list are popovers — by the inset of its corners', () => {
        // 96 over the 10 px vis-2 radius → 86 · 0.2929 ≈ 25.19 px; at 96/0 every side has one 96 corner.
        const theme = resolveCollectionTheme(buildMui9StyleHost(), {}, { corners: CORNERS_96_0 });

        const sides = String(roundedPopoverPaper(theme)?.padding)
            .split(' ')
            .map(side => parseFloat(side));
        expect(sides).toHaveLength(4);
        sides.forEach(side => expect(side).toBeCloseTo(25.19, 2));
    });

    it('pads only the sides whose corners ask for it (top left 24 px → top and left 4.10 px)', () => {
        const theme = resolveCollectionTheme(buildMui9StyleHost(), {}, { corners: { topLeft: 24 } });

        const [top, right, bottom, left] = String(roundedPopoverPaper(theme)?.padding)
            .split(' ')
            .map(side => parseFloat(side));
        expect(top).toBeCloseTo(4.1, 2);
        expect(right).toBe(0);
        expect(bottom).toBe(0);
        expect(left).toBeCloseTo(4.1, 2);
    });

    it('pads nothing without Theme-Ecken, nor with corners at the vis-2 radius', () => {
        expect(resolveCollectionTheme(buildMui9StyleHost(), {}, {}).components?.MuiPopover).toBeUndefined();
        const atBase = resolveCollectionTheme(
            buildMui9StyleHost(),
            {},
            { corners: { topLeft: 10, topRight: 10, bottomRight: 10, bottomLeft: 10 } },
        );
        expect(roundedPopoverPaper(atBase)).toBeUndefined();
    });

    it('leaves the dialogs to their own hulls: no dialog paper override', () => {
        // The Mini-Dialog (a MUI Dialog) keeps its inset in its own hull; the collection's other
        // dialogs opt in themselves — a theme-wide dialog padding would reach the Mini-Dialog too.
        const theme = resolveCollectionTheme(buildMui9StyleHost(), {}, { corners: CORNERS_96_0 });

        expect(theme.components?.MuiDialog).toBeUndefined();
    });
});

describe('resolveCollectionTheme — the Theme-Verlauf (ADR-0126 no. 5)', () => {
    /** Red to blue: its Repräsentative Vollfarbe, the colour at 50 %, is rgb(128, 0, 128). */
    const RED_BLUE = 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)';
    const host = (): Theme => createTheme({ palette: { mode: 'light' } });

    it.each(['default', 'paper'] as const)(
        'gives the palette slot of the %s surface the gradient’s Repräsentative Vollfarbe and the surfaces the gradient',
        surface => {
            const theme = resolveCollectionTheme(host(), {}, { surfaceGradient: { [surface]: RED_BLUE } });

            expect(theme.palette.background[surface]).toBe('rgb(128, 0, 128)');
            expect(surfaceGradientOf(theme, surface)).toBe(RED_BLUE);
        },
    );

    it('takes the gradient as the one source: a solid stored for the same surface does not count', () => {
        const theme = resolveCollectionTheme(
            host(),
            {},
            { palette: { background: { paper: '#ffffff' } }, surfaceGradient: { paper: RED_BLUE } },
        );

        expect(theme.palette.background.paper).toBe('rgb(128, 0, 128)');
    });

    it('lets the other surface inherit as without a gradient', () => {
        const theme = resolveCollectionTheme(host(), {}, { surfaceGradient: { paper: RED_BLUE } });

        expect(theme.palette.background.default).toBe(
            createTheme({ palette: { mode: 'light' } }).palette.background.default,
        );
        expect(surfaceGradientOf(theme, 'default')).toBeUndefined();
    });

    it("counts a gradient as an own surface: the host's neutrals fall as for a solid one", () => {
        const darkHost = createTheme({ palette: { mode: 'dark', divider: '#1E2837' } });
        const theme = resolveCollectionTheme(darkHost, {}, { surfaceGradient: { paper: RED_BLUE } });

        expect(theme.palette.divider).toBe(createTheme({ palette: { mode: 'dark' } }).palette.divider);
    });

    it('lets an unusable gradient of the unchecked studio draft inherit like an unset one', () => {
        const theme = resolveCollectionTheme(
            host(),
            {},
            { palette: { background: { paper: '#eeeeee' } }, surfaceGradient: { paper: 'conic-gradient(#fff, #000)' } },
        );

        expect(theme.palette.background.paper).toBe('#eeeeee');
        expect(surfaceGradientOf(theme, 'paper')).toBeUndefined();
    });

    it('resolves a theme without a gradient as before: no gradient on any surface', () => {
        const theme = resolveCollectionTheme(host(), {}, { palette: { background: { paper: '#eeeeee' } } });

        expect(theme.palette.background.paper).toBe('#eeeeee');
        expect(surfaceGradientOf(theme, 'paper')).toBeUndefined();
        expect(surfaceGradientOf(theme, 'default')).toBeUndefined();
    });
});

describe('resolveCollectionTheme — the Flächenmaterial (ADR-0126 no. 4)', () => {
    const host = (): Theme => createTheme({ palette: { mode: 'light' } });
    /** Klarglas as approved (ADR-0126): white Widget-Fläche, its two text colours. */
    const KLARGLAS_COLOURS: UserTheme = {
        palette: {
            mode: 'light',
            background: { paper: '#ffffff' },
            text: { primary: '#1d1d1f', secondary: '#3d3d41' },
        },
    };

    it('carries the glass to the resolved theme', () => {
        const theme = resolveCollectionTheme(
            host(),
            {},
            { surfaceMaterial: { kind: 'glass', opacity: 0.7, blur: 12 } },
        );

        expect(surfaceMaterialOf(theme)).toEqual({ opacity: 0.7, blur: 12 });
    });

    it('reads an unset blur as 20 px and an unset opacity as the contrast-safe lower bound', () => {
        // Klarglas' lower bound for 3:1 on glass (ADR-0126 addendum 2026-12-01): 53 %.
        const theme = resolveCollectionTheme(host(), {}, { ...KLARGLAS_COLOURS, surfaceMaterial: { kind: 'glass' } });

        expect(surfaceMaterialOf(theme)).toEqual({ opacity: 0.53, blur: 20 });
    });

    it('lets dark glass darken what lies behind it to 60 %, and bounds its opacity over the darkened backdrops', () => {
        // Rauchglas' lower bound for 3:1 over black and white × 0.6 (ADR-0126 addendum 2026-12-01): 33 %.
        const theme = resolveCollectionTheme(
            host(),
            {},
            {
                palette: {
                    mode: 'dark',
                    background: { paper: '#2c2c2e' },
                    text: { primary: '#f5f5f7', secondary: '#d1d1d6' },
                },
                surfaceMaterial: { kind: 'glass' },
            },
        );

        expect(surfaceMaterialOf(theme)).toEqual({ opacity: 0.33, blur: 20, brightness: 0.6 });
    });

    it('measures the lower bound over every stop of a tinting Theme-Verlauf, not its Vollfarbe', () => {
        // White at its middle (Klarglas: 66 % as a solid), but a stop of Rauchglas' dark paper on which
        // the dark text never reads: no opacity is safe, so an unset one paints opaque.
        const theme = resolveCollectionTheme(
            host(),
            {},
            {
                ...KLARGLAS_COLOURS,
                surfaceGradient: { paper: 'linear-gradient(90deg, #ffffff 0%, #ffffff 50%, #2c2c2e 100%)' },
                surfaceMaterial: { kind: 'glass' },
            },
        );

        expect(theme.palette.background.paper).toBe('rgb(255, 255, 255)');
        expect(glassLowerBound(theme)).toBeUndefined();
        expect(surfaceMaterialOf(theme)).toEqual({ opacity: 1, blur: 20 });
    });

    it('lets each unusable value of the unchecked studio draft fall away alone', () => {
        const theme = resolveCollectionTheme(
            host(),
            {},
            { ...KLARGLAS_COLOURS, surfaceMaterial: { kind: 'glass', opacity: 5, blur: 'soft' } as never },
        );

        expect(surfaceMaterialOf(theme)).toEqual({ opacity: 0.53, blur: 20 });
    });

    it('paints opaque for a material that is not glass', () => {
        const theme = resolveCollectionTheme(host(), {}, { surfaceMaterial: { kind: 'frosted' } as never });

        expect(surfaceMaterialOf(theme)).toBeUndefined();
    });

    it('resolves a theme without the key as before: opaque, no popover style of its own', () => {
        const theme = resolveCollectionTheme(host(), {}, KLARGLAS_COLOURS);

        expect(surfaceMaterialOf(theme)).toBeUndefined();
        expect(theme.components?.MuiPopover).toBeUndefined();
    });
});

describe('resolveCollectionTheme — the surfaces decided once (Theme-Verlauf and Glas)', () => {
    const RED_BLUE = 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)';
    const STORED = { surfaceGradient: { paper: RED_BLUE }, surfaceMaterial: { kind: 'glass', opacity: 0.7, blur: 12 } };

    it('carries them on a CSS-variables theme as well', () => {
        const theme = resolveCollectionTheme(buildMui9StyleHost(), {}, { cssVariables: true, ...STORED } as UserTheme);

        expect(surfaceGradientOf(theme, 'paper')).toBe(RED_BLUE);
        // The host is dark: its glass darkens what lies behind it.
        expect(surfaceMaterialOf(theme)).toEqual({ opacity: 0.7, blur: 12, brightness: 0.6 });
    });

    it('lets the readers read nothing on a theme that did not come from the resolution, stored keys or not', () => {
        const unresolved = createTheme(STORED as ThemeOptions);

        expect(surfaceGradientOf(unresolved, 'paper')).toBeUndefined();
        expect(surfacePaintOf(unresolved, 'paper')).toBe(unresolved.palette.background.paper);
        expect(surfaceMaterialOf(unresolved)).toBeUndefined();
    });

    it('decides them from the merged options alone: user themes that merge alike resolve alike, whichever came first', () => {
        const host = createTheme({ palette: { mode: 'light' } });
        // An override's blur (between host and user theme) and a user theme's own blur of the same value
        // merge to one set of options — later wins, so the override's blur holds where the user sets none.
        const overrides = { surfaceMaterial: { kind: 'glass', blur: 10 } } as ThemeOptions;
        const own: UserTheme = { surfaceMaterial: { kind: 'glass', blur: 10 } };
        const inherited: UserTheme = { surfaceMaterial: { kind: 'glass' } };

        for (const users of [
            [own, inherited],
            [inherited, own],
        ]) {
            clearThemeCache();
            const [first, second] = users.map(user => resolveCollectionTheme(host, overrides, user));

            expect(second).toBe(first);
            expect(surfaceMaterialOf(first)?.blur).toBe(10);
        }
    });

    it('resolves a theme without either key as before: no resolved surfaces on it', () => {
        const theme = resolveCollectionTheme(buildMui9StyleHost(), {}, USER_THEME);

        expect(Object.keys(theme)).not.toContain(RESOLVED_SURFACES_KEY);
    });

    it('carries no resolved surfaces when the studio draft holds neither a usable gradient nor glass', () => {
        const theme = resolveCollectionTheme(buildMui9StyleHost(), {}, {
            surfaceGradient: { paper: 'conic-gradient(#fff, #000)' },
            surfaceMaterial: { kind: 'frosted' },
        } as never);

        expect(Object.keys(theme)).not.toContain(RESOLVED_SURFACES_KEY);
    });
});

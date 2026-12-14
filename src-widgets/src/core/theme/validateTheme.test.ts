/**
 * validateThemeOptions — radius range boundaries, and where an issue sits.
 *
 * @module core/theme/validateTheme.test
 * @remarks
 * Guards the corner-radius ceiling: the slider
 * and the schema must share one limit, because an out-of-range value is an
 * ERROR — it blocks Save in the studio, and a stored one falls away at load
 * (`parseStoredTheme`). The 96/97 literals come from the spec, not from the
 * shared constant — the test must be able to disagree with the code.
 *
 * The issue location (`keys`) is what the stored-theme reader removes by, so it
 * is pinned here next to the display path.
 */

import { createTheme } from '@mui/material/styles';
import { describe, expect, it, vi } from 'vitest';

import { setThemeValue } from './surfaceGradient';
import { validateThemeOptions } from './validateTheme';

describe('validateThemeOptions: radius range', () => {
    it('accepts corner radii up to 96', () => {
        const result = validateThemeOptions({
            corners: { topLeft: 96, topRight: 96, bottomRight: 96, bottomLeft: 96 },
        });
        expect(result.issues.filter(issue => issue.severity === 'error')).toEqual([]);
        expect(result.isValid).toBe(true);
    });

    it('rejects a corner radius above 96 with number-out-of-range', () => {
        const result = validateThemeOptions({ corners: { topLeft: 97 } });
        expect(result.isValid).toBe(false);
        expect(result.issues).toContainEqual(
            expect.objectContaining({ path: 'corners.topLeft', code: 'number-out-of-range' }),
        );
    });

    it('carries the range bounds so the studio can name them', () => {
        const result = validateThemeOptions({ corners: { topLeft: -1 } });
        expect(result.issues).toContainEqual(
            expect.objectContaining({ path: 'corners.topLeft', code: 'number-out-of-range', params: ['0', '96'] }),
        );
    });

    it('accepts hand-written shape.borderRadius up to 96', () => {
        const result = validateThemeOptions({ shape: { borderRadius: 96 } });
        expect(result.issues.filter(issue => issue.severity === 'error')).toEqual([]);
        expect(result.isValid).toBe(true);
    });

    it('rejects hand-written shape.borderRadius above 96', () => {
        const result = validateThemeOptions({ shape: { borderRadius: 97 } });
        expect(result.isValid).toBe(false);
        expect(result.issues).toContainEqual(
            expect.objectContaining({ path: 'shape.borderRadius', code: 'number-out-of-range' }),
        );
    });
});

// ADR-0117: the Rahmenvorgaben are a known key; the bounds are the shadow field's (0–24), literals
// from the field definition before it lost its default.
describe('validateThemeOptions: the Rahmenvorgaben', () => {
    it('knows the key and accepts a shadow from 0 to 24', () => {
        for (const baseElevation of [0, 4, 24]) {
            const result = validateThemeOptions({ widgetFrame: { baseElevation } });
            expect(result.issues).toEqual([]);
            expect(result.isValid).toBe(true);
        }
    });

    it.each<[unknown, string, string[] | undefined]>([
        [25, 'number-out-of-range', ['0', '24']],
        [-1, 'number-out-of-range', ['0', '24']],
        ['deep', 'invalid-number', undefined],
    ])('reports the shadow %j at its field', (baseElevation, code, params) => {
        const result = validateThemeOptions({ widgetFrame: { baseElevation } });
        expect(result.isValid).toBe(false);
        expect(result.issues).toEqual([
            expect.objectContaining({
                path: 'widgetFrame.baseElevation',
                keys: ['widgetFrame', 'baseElevation'],
                severity: 'error',
                code,
                ...(params ? { params } : {}),
            }),
        ]);
    });
});

// The padding bounds are the field's before it lost its default (0–10); the five switches take a boolean.
describe('ticket 03: validateThemeOptions — the boolean and padding Rahmenvorgaben', () => {
    it('accepts the five switches as booleans and a padding from 0 to 10', () => {
        const result = validateThemeOptions({
            widgetFrame: {
                noHeader: true,
                noHeaderIcon: false,
                noFooter: true,
                outlined: false,
                outlinedFrame: true,
                basePadding: 0,
            },
        });
        expect(result.issues).toEqual([]);
        expect(validateThemeOptions({ widgetFrame: { basePadding: 10 } }).issues).toEqual([]);
    });

    it.each(['noHeader', 'noHeaderIcon', 'noFooter', 'outlined', 'outlinedFrame'])(
        'reports a %s that is no boolean at its field',
        key => {
            const result = validateThemeOptions({ widgetFrame: { [key]: 'false' } });
            expect(result.isValid).toBe(false);
            expect(result.issues).toEqual([
                expect.objectContaining({
                    path: `widgetFrame.${key}`,
                    keys: ['widgetFrame', key],
                    severity: 'error',
                }),
            ]);
        },
    );

    it('reports a padding beyond 10 at its field', () => {
        expect(validateThemeOptions({ widgetFrame: { basePadding: 11 } }).issues).toEqual([
            expect.objectContaining({
                path: 'widgetFrame.basePadding',
                code: 'number-out-of-range',
                params: ['0', '10'],
            }),
        ]);
    });
});

// MUI's shadows are a list: only a whole elevation draws one (Paper warns about any other).
describe('ticket 07: validateThemeOptions — a shadow preset that is no whole number', () => {
    it('reports the shadow 2.5 at its field; a padding of 0.5 stays valid', () => {
        expect(validateThemeOptions({ widgetFrame: { baseElevation: 2.5 } }).issues).toEqual([
            expect.objectContaining({
                path: 'widgetFrame.baseElevation',
                keys: ['widgetFrame', 'baseElevation'],
                severity: 'error',
                code: 'number-not-integer',
            }),
        ]);
        expect(validateThemeOptions({ widgetFrame: { basePadding: 0.5 } }).issues).toEqual([]);
    });
});

describe('validateThemeOptions: a colour of the palette', () => {
    it('reports a colour MUI cannot compute with, at its value', () => {
        const result = validateThemeOptions({ palette: { text: { primary: 'white' }, divider: '#101010' } });
        expect(result.isValid).toBe(false);
        expect(result.issues).toEqual([
            expect.objectContaining({
                path: 'palette.text.primary',
                keys: ['palette', 'text', 'primary'],
                severity: 'error',
                code: 'uncomputable-color',
            }),
        ]);
    });

    // A slot has alternative shapes. Without its main colour none of them is left, so the error
    // names the slot; the code still says why.
    it.each([
        ['alone', { main: 'transparent' }],
        ['beside a usable variant', { main: 'transparent', dark: '#800000' }],
    ])('reports an accent slot with such a colour as its main colour, %s, as the slot', (_label, slot) => {
        expect(validateThemeOptions({ palette: { primary: slot } }).issues).toEqual([
            expect.objectContaining({
                path: 'palette.primary',
                keys: ['palette', 'primary'],
                severity: 'error',
                code: 'uncomputable-color',
            }),
        ]);
    });

    // The rest of the slot is usable by itself: the error names the colour that is not.
    it.each([
        ['a variant', { main: '#ff0000', dark: 'red' }, ['dark']],
        ['its contrast text', { main: '#ff0000', contrastText: 'white' }, ['contrastText']],
        ['two variants', { main: '#ff0000', light: 'red', dark: 'white' }, ['light', 'dark']],
        ['a shade beside the main one', { 500: '#ff0000', 700: 'red' }, ['700']],
    ])('reports such a colour as %s of an accent slot at the colour', (_label, slot, broken) => {
        expect(validateThemeOptions({ palette: { primary: slot } }).issues).toEqual(
            broken.map(key =>
                expect.objectContaining({
                    path: `palette.primary.${key}`,
                    keys: ['palette', 'primary', key],
                    severity: 'error',
                    code: 'uncomputable-color',
                }),
            ),
        );
    });

    it('keeps reporting a setting with alternative shapes as a whole where its parts belong together', () => {
        const issues = validateThemeOptions({
            cssVariables: { cssVarPrefix: 'mine', colorSchemeSelector: 5 },
        }).issues.filter(issue => issue.severity === 'error');

        expect(issues).toEqual([expect.objectContaining({ path: 'cssVariables', code: 'invalid-type' })]);
    });

    it('keeps the wrong-type code for a slot whose colour is none to the browser', () => {
        vi.stubGlobal('CSS', { supports: (_property: string, value?: string): boolean => value !== 'nope' });
        try {
            expect(validateThemeOptions({ palette: { primary: { main: 'nope' } } }).issues).toEqual([
                expect.objectContaining({ path: 'palette.primary', code: 'invalid-type' }),
            ]);
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('keeps the wrong-type code for a slot that is broken in more than one way', () => {
        expect(validateThemeOptions({ palette: { primary: { main: 'red', light: 5 } } }).issues).toEqual([
            expect.objectContaining({ path: 'palette.primary', code: 'invalid-type' }),
        ]);
    });

    // MUI builds an accent from its `main`, or from the shade it takes for it; without either,
    // `createTheme` throws.
    it.each<[string, string, Record<string, string>]>([
        ['only variants', 'primary', { light: '#ffaaaa', dark: '#aa0000' }],
        ['shades without the main one', 'primary', { 300: '#ffaaaa', 700: '#aa0000' }],
        ['the main shade of the other accents', 'secondary', { 500: '#ff0000' }],
    ])('rejects an accent slot that holds %s', (_label, name, slot) => {
        expect(() => createTheme({ palette: { [name]: slot } })).toThrow();
        expect(validateThemeOptions({ palette: { [name]: slot } }).issues).toEqual([
            expect.objectContaining({ path: `palette.${name}`, severity: 'error', code: 'invalid-type' }),
        ]);
    });

    it.each<[string, string, Record<string, string>]>([
        ['its main shade', 'primary', { 500: '#ff0000', 300: '#ffaaaa' }],
        ['its main shade, which differs for secondary', 'secondary', { A400: '#ff0000' }],
    ])('accepts an accent slot that holds %s', (_label, name, slot) => {
        const palette = { [name]: slot };
        expect(() => createTheme({ palette })).not.toThrow();
        expect(validateThemeOptions({ palette })).toEqual({ isValid: true, theme: { palette }, issues: [] });
    });

    it('accepts hex, rgb(), hsl() and color()', () => {
        const palette = {
            primary: { main: '#1976d2', light: 'rgb(66, 165, 245)', dark: 'hsl(210, 79%, 46%)' },
            divider: 'rgba(0, 0, 0, 0.12)',
            background: { paper: '#fff', default: 'color(srgb 0.98 0.98 0.98)' },
        };
        expect(validateThemeOptions({ palette })).toEqual({ isValid: true, theme: { palette }, issues: [] });
    });
});

describe('validateThemeOptions: where an issue sits', () => {
    it('names the keys leading to the value, next to the display path', () => {
        const result = validateThemeOptions({ corners: { topLeft: -1 } });
        expect(result.issues).toContainEqual(
            expect.objectContaining({ path: 'corners.topLeft', keys: ['corners', 'topLeft'] }),
        );
    });

    it('keeps a key that contains a dot in one piece', () => {
        const result = validateThemeOptions({
            components: { MuiButton: { styleOverrides: { root: { '&.Mui-disabled': { color: null } } } } },
        });
        expect(result.issues).toContainEqual(
            expect.objectContaining({
                path: 'components.MuiButton.styleOverrides.root.&.Mui-disabled.color',
                keys: ['components', 'MuiButton', 'styleOverrides', 'root', '&.Mui-disabled', 'color'],
            }),
        );
    });

    it('names a list entry by its position', () => {
        const result = validateThemeOptions({ shadows: ['none', 5] });
        expect(result.issues).toContainEqual(expect.objectContaining({ path: 'shadows[1]', keys: ['shadows', 1] }));
    });

    it('names an unknown key the same way', () => {
        const result = validateThemeOptions({ palette: { myOwnKey: 1 } });
        expect(result.issues).toContainEqual(
            expect.objectContaining({ path: 'palette.myOwnKey', severity: 'warning', keys: ['palette', 'myOwnKey'] }),
        );
    });

    it('names the theme itself with no key', () => {
        const result = validateThemeOptions([1]);
        expect(result.issues).toContainEqual(expect.objectContaining({ path: '', keys: [] }));
    });
});

/** A linear Theme-Verlauf of hex stops (Perlmutt, as approved in ADR-0126). */
const PEARL = 'linear-gradient(135deg, #fdf1f7 0%, #f1f0fe 55%, #ecf4fe 100%)';

describe('validateThemeOptions: the Theme-Verlauf (ADR-0126 no. 5)', () => {
    it.each([
        ['a linear one on the Widget-Fläche', { paper: PEARL }],
        ['a radial one on the Grundfläche', { default: 'radial-gradient(circle, #ffffff 0%, rgb(0, 0, 0) 100%)' }],
        ['both surfaces at once', { default: PEARL, paper: PEARL }],
        ['one of hsl() stops', { paper: 'linear-gradient(135deg, hsl(330, 70%, 97%) 0%, hsl(214, 85%, 96%) 100%)' }],
    ])('accepts %s', (_label, surfaceGradient) => {
        const result = validateThemeOptions({ surfaceGradient });
        expect(result.issues).toEqual([]);
        expect(result.isValid).toBe(true);
    });

    it.each([
        ['a solid colour', '#ffffff'],
        ['a conic gradient', 'conic-gradient(#ffffff, #000000)'],
        ['a repeating gradient', 'repeating-linear-gradient(90deg, #ffffff 0%, #000000 10%)'],
        ['a gradient without a stop a colour calculation reads', 'linear-gradient(90deg, red, blue)'],
        ['a gradient with one such stop', 'linear-gradient(90deg, #ffffff, blue)'],
        ['a gradient fading to transparent', 'linear-gradient(90deg, #ffffff, transparent)'],
        ['an unfinished gradient', 'linear-gradient(90deg, #ffffff'],
        ['no text', 7],
    ])('reports %s as no usable gradient, at its surface', (_label, paper) => {
        expect(validateThemeOptions({ surfaceGradient: { paper } }).issues).toEqual([
            expect.objectContaining({
                path: 'surfaceGradient.paper',
                keys: ['surfaceGradient', 'paper'],
                severity: 'error',
                code: 'invalid-gradient',
            }),
        ]);
    });

    it.each([
        ['with a vendor prefix', '-webkit-linear-gradient(90deg, #ffffff, #000000)'],
        ['behind other text', 'foo linear-gradient(red, blue)'],
        ['without its parenthesis', 'linear-gradient red blue'],
        ['without its closing parenthesis', 'linear-gradient(red, blue'],
    ])('reports a text naming a gradient function %s as no colour in the palette', (_label, paper) => {
        expect(validateThemeOptions({ palette: { background: { paper } } }).issues).toEqual([
            expect.objectContaining({ path: 'palette.background.paper', severity: 'error', code: 'invalid-color' }),
        ]);
    });

    it.each([
        ['with a vendor prefix', '-webkit-linear-gradient(90deg, #ffffff, #000000)'],
        ['behind other text', 'foo linear-gradient(red, blue)'],
        ['without its parenthesis', 'linear-gradient red blue'],
        ['without its closing parenthesis', 'linear-gradient(red, blue'],
    ])('reports a text naming a gradient function %s, written to a surface, at its Theme-Verlauf', (_label, text) => {
        const theme = setThemeValue({}, 'palette.background.paper', text);
        expect(validateThemeOptions(theme).issues).toEqual([
            expect.objectContaining({ path: 'surfaceGradient.paper', severity: 'error', code: 'invalid-gradient' }),
        ]);
    });

    it('keeps a gradient in a palette colour invalid', () => {
        const result = validateThemeOptions({ palette: { background: { paper: PEARL } } });
        expect(result.isValid).toBe(false);
        expect(result.issues).toEqual([
            expect.objectContaining({ path: 'palette.background.paper', severity: 'error', code: 'invalid-color' }),
        ]);
    });
});

describe('validateThemeOptions: the Flächenmaterial (ADR-0126 no. 4)', () => {
    it.each([
        ['glass with opacity and blur', { kind: 'glass', opacity: 0.66, blur: 20 }],
        ['glass alone (opacity and blur at their standard)', { kind: 'glass' }],
        ['the lower bounds of both sliders', { kind: 'glass', opacity: 0.3, blur: 0 }],
        ['the upper bounds', { kind: 'glass', opacity: 1, blur: 40 }],
    ])('accepts %s', (_label, surfaceMaterial) => {
        const result = validateThemeOptions({ surfaceMaterial });
        expect(result.issues).toEqual([]);
        expect(result.isValid).toBe(true);
    });

    it.each([
        ['a material that does not exist', { kind: 'frosted' }, 'kind'],
        ['an opacity below the slider', { kind: 'glass', opacity: 0.1 }, 'opacity'],
        ['an opacity above 100 %', { kind: 'glass', opacity: 1.5 }, 'opacity'],
        ['an opacity as text', { kind: 'glass', opacity: '0.7' }, 'opacity'],
        ['a negative blur', { kind: 'glass', blur: -1 }, 'blur'],
        ['a blur beyond the slider', { kind: 'glass', blur: 41 }, 'blur'],
    ])('reports %s as an error at its value', (_label, surfaceMaterial, key) => {
        expect(validateThemeOptions({ surfaceMaterial }).issues).toEqual([
            expect.objectContaining({
                path: `surfaceMaterial.${key}`,
                keys: ['surfaceMaterial', key],
                severity: 'error',
            }),
        ]);
    });

    it('reports a material that does not exist with its code and the materials there are', () => {
        expect(validateThemeOptions({ surfaceMaterial: { kind: 'frosted' } }).issues).toEqual([
            expect.objectContaining({ code: 'invalid-choice', params: ['glass'] }),
        ]);
    });
});

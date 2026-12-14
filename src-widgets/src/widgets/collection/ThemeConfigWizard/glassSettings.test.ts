/**
 * The glass settings at their seam: per setting its path, its range as stored and as shown, its
 * label, its writer and the issue parameters as its control shows them (ADR-0126 no. 4, ADR-0115).
 * Expected values are the studio's and the Theme-Auftrag's as of the Theme-Vorlagen merge.
 *
 * @module widgets/collection/ThemeConfigWizard/glassSettings.test
 */
import { describe, expect, it } from 'vitest';

import type { UserTheme } from '@/core/theme/themeTypes';
import {
    GLASS_ERROR_PATHS,
    GLASS_SETTINGS,
    glassErrorOf,
    glassIssueParams,
    glassWrite,
    shownGlassRange,
    shownGlassValue,
} from './glassSettings';

/** A theme that is glass, with opacity and blur set. */
const GLASS: UserTheme = { palette: { mode: 'light' }, surfaceMaterial: { kind: 'glass', opacity: 0.5, blur: 8 } };
/** A theme that is opaque. */
const OPAQUE: UserTheme = { palette: { mode: 'light' } };

describe('the glass settings: one table for Studio, Theme-Auftrag and error routing', () => {
    it('names material, opacity and blur under the names of the order, with path and label of the studio', () => {
        expect(Object.entries(GLASS_SETTINGS).map(([name, setting]) => [name, setting.path, setting.label])).toEqual([
            ['surfaceMaterial', 'surfaceMaterial', 'theme_studio_surface_material'],
            ['glassOpacity', 'surfaceMaterial.opacity', 'theme_studio_glass_opacity'],
            ['glassBlur', 'surfaceMaterial.blur', 'theme_studio_glass_blur'],
        ]);
        expect(GLASS_SETTINGS.surfaceMaterial.values).toEqual(['opaque', 'glass']);
    });

    it('stores the opacity as a share 0.3 to 1 and shows it in percent, 30 to 100', () => {
        expect(GLASS_SETTINGS.glassOpacity.range).toEqual({ min: 0.3, max: 1 });
        expect(GLASS_SETTINGS.glassOpacity.unit).toBe('%');
        expect(shownGlassRange('glassOpacity')).toEqual({ min: 30, max: 100 });
        expect(shownGlassValue('glassOpacity', 0.66)).toBe(66);
        expect(shownGlassValue('glassOpacity', 0.784)).toBe(78);
    });

    it('stores and shows the blur in px, 0 to 40', () => {
        expect(GLASS_SETTINGS.glassBlur.range).toEqual({ min: 0, max: 40 });
        expect(GLASS_SETTINGS.glassBlur.unit).toBe('px');
        expect(shownGlassRange('glassBlur')).toEqual({ min: 0, max: 40 });
        expect(shownGlassValue('glassBlur', 12.5)).toBe(12.5);
    });
});

describe('glassWrite: the one writer of the glass settings', () => {
    it('Glas starts a bare glass on an opaque theme', () => {
        expect(glassWrite(OPAQUE, 'surfaceMaterial', 'glass')).toEqual({
            path: 'surfaceMaterial',
            value: { kind: 'glass' },
        });
    });

    it('Glas keeps a glass that is set already: nothing to write', () => {
        expect(glassWrite(GLASS, 'surfaceMaterial', 'glass')).toBeUndefined();
    });

    it('Deckend removes the material with its opacity and blur', () => {
        expect(glassWrite(GLASS, 'surfaceMaterial', 'opaque')).toEqual({ path: 'surfaceMaterial', value: undefined });
    });

    it.each([['frosted'], ['Glass'], [true], [undefined]])('writes no material %s', value => {
        expect(glassWrite(OPAQUE, 'surfaceMaterial', value)).toBeUndefined();
    });

    it('writes opacity in percent as the share, and blur in px, on a theme that is glass', () => {
        expect(glassWrite(GLASS, 'glassOpacity', 70)).toEqual({ path: 'surfaceMaterial.opacity', value: 0.7 });
        expect(glassWrite(GLASS, 'glassOpacity', 66)).toEqual({ path: 'surfaceMaterial.opacity', value: 0.66 });
        expect(glassWrite(GLASS, 'glassBlur', 12)).toEqual({ path: 'surfaceMaterial.blur', value: 12 });
    });

    it('takes both ends of the range as shown: opacity 30 to 100 %, blur 0 to 40 px', () => {
        expect(glassWrite(GLASS, 'glassOpacity', 30)?.value).toBe(0.3);
        expect(glassWrite(GLASS, 'glassOpacity', 100)?.value).toBe(1);
        expect(glassWrite(GLASS, 'glassBlur', 0)?.value).toBe(0);
        expect(glassWrite(GLASS, 'glassBlur', 40)?.value).toBe(40);
    });

    it.each<[string, 'glassOpacity' | 'glassBlur', unknown]>([
        ['an opacity below the range', 'glassOpacity', 29],
        ['an opacity above the range', 'glassOpacity', 101],
        ['an opacity as the stored share', 'glassOpacity', 0.66],
        ['an opacity as text', 'glassOpacity', '66'],
        ['a blur beyond the range', 'glassBlur', 41],
        ['a negative blur', 'glassBlur', -1],
        ['a blur that is no number', 'glassBlur', Number.NaN],
    ])('writes nothing for %s', (_label, key, value) => {
        expect(glassWrite(GLASS, key, value)).toBeUndefined();
    });

    it('writes opacity and blur only on a theme that is glass', () => {
        expect(glassWrite(OPAQUE, 'glassOpacity', 70)).toBeUndefined();
        expect(glassWrite(OPAQUE, 'glassBlur', 12)).toBeUndefined();
    });
});

describe('the error routing of the glass settings', () => {
    it('reports at the glass controls the errors of the material, its kind, the opacity and the blur', () => {
        expect([...GLASS_ERROR_PATHS].sort()).toEqual([
            'surfaceMaterial',
            'surfaceMaterial.blur',
            'surfaceMaterial.kind',
            'surfaceMaterial.opacity',
        ]);
    });

    it('shows at the switch the error of the kind before the error of the material', () => {
        const errors = new Map([
            ['surfaceMaterial', 'shape'],
            ['surfaceMaterial.kind', 'choice'],
            ['surfaceMaterial.blur', 'range'],
        ]);
        const errorFor = (path: string): string | undefined => errors.get(path);

        expect(glassErrorOf('surfaceMaterial', errorFor)).toBe('choice');
        expect(glassErrorOf('surfaceMaterial', path => (path === 'surfaceMaterial' ? 'shape' : undefined))).toBe(
            'shape',
        );
        expect(glassErrorOf('glassBlur', errorFor)).toBe('range');
        expect(glassErrorOf('glassOpacity', errorFor)).toBeUndefined();
        expect(glassErrorOf('glassOpacity', undefined)).toBeUndefined();
    });

    it('shows the bounds of an out-of-range opacity in percent, as its slider does', () => {
        expect(glassIssueParams('surfaceMaterial.opacity', ['0.3', '1'])).toEqual(['30', '100']);
        expect(glassIssueParams('surfaceMaterial.opacity', ['-∞', '1'])).toEqual(['-∞', '100']);
    });

    it('keeps the parameters of every other path', () => {
        expect(glassIssueParams('surfaceMaterial.blur', ['0', '40'])).toEqual(['0', '40']);
        expect(glassIssueParams('surfaceMaterial.kind', ['glass'])).toEqual(['glass']);
        expect(glassIssueParams('typography.fontSize', ['0.5'])).toEqual(['0.5']);
    });
});

/**
 * The theme's spacing in px, with and without CSS variables (ADR-0125 addendum "closing
 * architecture review" no. 2).
 *
 * @module core/theme/themeSpacing.test
 * @remarks
 * With the Theme Studio's CSS variables on, `theme.spacing()` answers a `var()` expression; the
 * px come from the theme's own value of the variable. A spacing that does not read as px counts as
 * MUI's 8 px a unit.
 */
import { describe, expect, it } from 'vitest';

import { createTheme, type ThemeOptions } from '@mui/material/styles';

import { resolveCollectionTheme } from './resolveCollectionTheme';
import { themeSpacingPx } from './themeSpacing';

describe('themeSpacingPx', () => {
    it.each<[string, ThemeOptions, number, number]>([
        ['the standard theme', {}, 3, 24],
        ['a theme without CSS variables, spacing 6 px', { spacing: 6 }, 2, 12],
        [
            'CSS variables with a prefix, spacing 16 px',
            { spacing: 16, cssVariables: { cssVarPrefix: 'vis2c' } },
            1.5,
            24,
        ],
        ['CSS variables `true`, one unit (the bare var())', { spacing: 16, cssVariables: true }, 1, 16],
        ['CSS variables `true`, no unit', { spacing: 16, cssVariables: true }, 0, 0],
        ['CSS variables with a spacing in rem: 0.75 rem = 12 px', { spacing: '0.75rem', cssVariables: true }, 2, 24],
        ['a spacing in rem without CSS variables: 0.75 rem = 12 px', { spacing: '0.75rem' }, 2, 24],
        [
            'a spacing in rem at the theme root size 10 px: 0.75 rem = 7.5 px',
            { spacing: '0.75rem', typography: { htmlFontSize: 10 } },
            2,
            15,
        ],
        ['a spacing in px as a string without CSS variables', { spacing: '6px' }, 1.5, 9],
        ['a spacing that does not read as px (em): 8 px a unit', { spacing: (k: number) => `${k}em` }, 2, 16],
    ])('reads %s', (_case, options, units, px) => {
        expect(themeSpacingPx(createTheme(options), units)).toBe(px);
    });

    it('reads the collection theme the Theme Studio resolves with CSS variables on', () => {
        const theme = resolveCollectionTheme(createTheme(), {}, { spacing: 6, cssVariables: true });

        // The collection theme answers in `--vis2c-spacing`: 2 × 6 px.
        expect(theme.spacing(2)).toMatch(/var\(--vis2c-spacing/);
        expect(themeSpacingPx(theme, 2)).toBe(12);
    });
});

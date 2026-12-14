/**
 * The text on a card that is sky: readable over every colour the sky has, on every theme.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/skyCard.test
 */
import { createTheme, type Theme } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';

import type { CardSurface } from '@/core/widget/useCardSurface';
import { readGradient } from '@/core/util/gradientReading';
import { createChromeTheme } from '@/widgets/collection/ThemeConfigWizard/chromeTheme';
import { AA_TEXT, contrastRatio, glassContrast, solidMix, type Contrast } from '@/core/theme/contrast';
import { THEME_PRESETS } from '@/widgets/collection/ThemeConfigWizard/presets';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { surfaceMaterialOf } from '@/core/theme/surfaceMaterial';
import type { UserTheme } from '@/core/theme/themeTypes';
import { skyCard } from './skyCard';

const resolved = (host: Theme, theme: UserTheme = {}): Theme => resolveCollectionTheme(host, undefined, theme);

/** The Vorlagen, by their names. */
const PRESETS = THEME_PRESETS.map(({ id, theme }): [string, Theme] => [
    id,
    resolved(createChromeTheme(theme.palette?.mode ?? 'light'), theme),
]);

/** Every theme there is to choose, and vis-2 without one. */
const THEMES: [string, Theme][] = [
    ['vis-2 light', resolved(createChromeTheme('light'))],
    ['vis-2 dark', resolved(createChromeTheme('dark'))],
    ['MUI light', resolved(createTheme({ palette: { mode: 'light' } }))],
    ['MUI dark', resolved(createTheme({ palette: { mode: 'dark' } }))],
    ...PRESETS,
];

/** What a user may have chosen; the last ones no calculation reads. */
const OWN_COLORS = [
    '#ffffff',
    '#000000',
    '#ff0000',
    '#ff9800',
    '#ffeb3b',
    '#4caf50',
    '#33b5e5',
    '#888888',
    'rgba(255, 255, 255, 0.7)',
    'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)',
    'red',
    'var(--my-text)',
];

/** The day and the night: the sky changes with these heights of the sun and stays beyond them. */
const HEIGHTS = Array.from({ length: 23 }, (_, i) => i - 13.5);

/** The colours a surface shows from top to bottom, opaque. */
function shownColors({ paint }: CardSurface): string[] {
    const [top, low] = (readGradient(paint)?.points ?? []).map(({ r, g, b }) => `rgb(${r}, ${g}, ${b})`);
    return Array.from({ length: 11 }, (_, i) => solidMix(low, top, i / 10) ?? 'unreadable');
}

/** The weakest contrast of the text: on the card, under Glas in front of black and white as well. */
function weakest(theme: Theme, surface: CardSurface): number {
    const glass = surfaceMaterialOf(theme);
    const seen = shownColors(surface).flatMap((color): Contrast[] => [
        contrastRatio(surface.text, color),
        ...(glass
            ? [glassContrast(surface.text, color, Math.max(glass.opacity, surface.glassOpacity), glass.brightness)]
            : []),
    ]);
    return Math.min(...seen.map(one => (one.kind === 'ratio' ? one.ratio : 0)));
}

describe('text on the sky', () => {
    it.each(THEMES)('holds 4.5:1 all day: %s', (_name, theme) => {
        for (const color of [theme.palette.text.primary, ...OWN_COLORS]) {
            const surfaceAt = skyCard(theme, color);
            const ratios = HEIGHTS.map(height => (surfaceAt ? weakest(theme, surfaceAt(height)) : 0));

            expect([color, Math.min(...ratios)]).toEqual([
                color,
                expect.toSatisfy((ratio: number) => ratio >= AA_TEXT),
            ]);
        }
    });

    it.each(PRESETS)('keeps the colour of the Vorlage %s', (_name, theme) => {
        expect(skyCard(theme, theme.palette.text.primary)?.(30).text).toBe(theme.palette.text.primary);
    });

    it('is the reason for having no sky, not for another colour, once it may not give way', () => {
        const asWritten = (theme: Theme, color: string): string | undefined =>
            skyCard(theme, color, () => undefined)?.(30).text;

        expect(asWritten(THEMES[0][1], THEMES[0][1].palette.text.primary)).toBeUndefined();
        expect(PRESETS.filter(([, theme]) => !asWritten(theme, theme.palette.text.primary))).toEqual([]);
    });

    it('keeps one colour all day', () => {
        const surfaceAt = skyCard(THEMES[0][1], '#ff9800');

        expect(new Set(HEIGHTS.map(height => surfaceAt?.(height).text)).size).toBe(1);
    });
});

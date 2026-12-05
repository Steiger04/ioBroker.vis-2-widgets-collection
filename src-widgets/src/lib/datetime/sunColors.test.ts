/**
 * The colours of the Tageskurve, measured with the Kontrastprüfung on every card it may lie on.
 *
 * @module lib/datetime/sunColors.test
 */
import { describe, expect, it } from 'vitest';

import type { Theme } from '@mui/material/styles';

import { readGradient } from '../helper/gradientReading';
import { contrastOrThrow } from '../testing/contrastOracle';
import { createChromeTheme } from '../theme/chromeTheme';
import { GLASS_BACKDROPS, glassMix, solidMix } from '../theme/contrast';
import { THEME_PRESETS } from '../theme/presets';
import { resolveCollectionTheme } from '../theme/resolveCollectionTheme';
import { surfacePaintOf } from '../theme/surfaceGradient';
import { GLASS_INNER_TINT, surfaceMaterialOf } from '../theme/surfaceMaterial';
import type { UserTheme } from '../theme/themeTypes';
import { sunColors } from './sunColors';

/** vis-2 without a theme and every Vorlage, the glass ones also as clear as glass may be. */
const USER_THEMES: [string, UserTheme][] = [
    ['no theme', {}],
    ...THEME_PRESETS.flatMap(({ id, theme }): [string, UserTheme][] => {
        const { surfaceMaterial } = theme;
        return surfaceMaterial?.kind === 'glass'
            ? [
                  [id, theme],
                  [`${id} at 30 %`, { ...theme, surfaceMaterial: { ...surfaceMaterial, opacity: 0.3 } }],
              ]
            : [[id, theme]];
    }),
];

const THEMES = USER_THEMES.flatMap(([id, user]) =>
    (['dark', 'light'] as const).map((mode): [string, Theme] => [
        `${id} (${mode})`,
        resolveCollectionTheme(createChromeTheme(mode), undefined, user),
    ]),
);

/** Every opaque colour the card shows: each stop of a Theme-Verlauf, glass over black and over white. */
function cardsOf(theme: Theme): string[] {
    const paint = surfacePaintOf(theme, 'paper');
    const stops = /gradient/.test(paint)
        ? (readGradient(paint)?.points ?? []).map(({ r, g, b }) => `rgb(${r}, ${g}, ${b})`)
        : [paint];
    const glass = surfaceMaterialOf(theme);
    if (!glass) {
        return stops;
    }
    const { color, alpha } = GLASS_INNER_TINT[theme.palette.mode];
    return stops.flatMap(stop =>
        GLASS_BACKDROPS.map(backdrop => {
            const behind = glass.brightness !== undefined && backdrop === '#ffffff' ? '#999999' : backdrop;
            return solidMix(color, glassMix(stop, glass.opacity, behind) ?? '', alpha) ?? '';
        }),
    );
}

describe('the line of the Tageskurve', () => {
    it.each(THEMES)('holds 3:1 all along in %s', (_name, theme) => {
        const { lit, ahead, night } = sunColors(theme);
        for (const card of cardsOf(theme)) {
            for (const color of [lit, ahead, night]) {
                expect(contrastOrThrow(color, card)).toBeGreaterThanOrEqual(3);
            }
        }
    });

    it('is the yellow of the sun where the card carries it, else golden brown', () => {
        const litOf = (id: string): string =>
            sunColors(THEMES.find(([name]) => name.startsWith(id))?.[1] as Theme).lit;

        expect(contrastOrThrow(litOf('rauchglas'), '#fbbf24')).toBeCloseTo(1, 1);
        expect(contrastOrThrow(litOf('klarglas'), '#7d5f12')).toBeCloseTo(1, 1);
        expect(contrastOrThrow(litOf('klarglas at 30 %'), '#5f480d')).toBeCloseTo(1, 1);
    });
});

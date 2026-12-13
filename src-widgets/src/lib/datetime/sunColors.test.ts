/**
 * The yellow of the sun, measured with the Kontrastprüfung on every card it may lie on.
 *
 * @module lib/datetime/sunColors.test
 */
import { describe, expect, it } from 'vitest';

import type { Theme } from '@mui/material/styles';

import { CARD_THEMES } from '../testing/cardThemes';
import { graphicGrounds, shortOf } from '../testing/contrastGrounds';
import { contrastOrThrow } from '../testing/contrastOracle';
import { createChromeTheme } from '../theme/chromeTheme';
import { resolveCollectionTheme } from '../theme/resolveCollectionTheme';
import { sunColors } from './sunColors';

describe('the path of the sun', () => {
    it.each(CARD_THEMES)('holds 3:1 all along in %s', (_name, theme) => {
        const { lit, night } = sunColors(theme);
        const grounds = graphicGrounds(theme);

        expect([...shortOf('lit', lit, grounds), ...shortOf('night', night, grounds)]).toEqual([]);
    });

    it('holds it on every stop of a steep Theme-Verlauf', () => {
        const theme = resolveCollectionTheme(createChromeTheme('dark'), undefined, {
            palette: { mode: 'dark' },
            surfaceGradient: { paper: 'linear-gradient(160deg, #2a2112 0%, #8f6a2c 100%)' },
        });

        expect(shortOf('lit', sunColors(theme).lit, graphicGrounds(theme))).toEqual([]);
    });

    it('is the yellow of the sun where the card carries it, else golden brown', () => {
        const litOf = (id: string): string =>
            sunColors(CARD_THEMES.find(([name]) => name.startsWith(id))?.[1] as Theme).lit;

        expect(contrastOrThrow(litOf('rauchglas'), '#fbbf24')).toBeCloseTo(1, 1);
        expect(contrastOrThrow(litOf('klarglas'), '#7d5f12')).toBeCloseTo(1, 1);
        expect(contrastOrThrow(litOf('klarglas at 30 %'), '#5f480d')).toBeCloseTo(1, 1);
    });
});

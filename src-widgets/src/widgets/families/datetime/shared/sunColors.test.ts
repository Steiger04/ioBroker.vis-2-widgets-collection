/**
 * The yellow of the sun, measured with the Kontrastprüfung on every card it may lie on.
 *
 * @module widgets/families/datetime/shared/sunColors.test
 */
import { describe, expect, it } from 'vitest';

import type { Theme } from '@mui/material/styles';

import { CARD_THEMES } from './cardThemes';
import { graphicGrounds, groundsUnder, shortOf } from '@/testing/contrastGrounds';
import { contrastOrThrow } from '@/testing/contrastOracle';
import { createChromeTheme } from '@/widgets/collection/ThemeConfigWizard/chromeTheme';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { courseColors } from './courseColors';
import { compassGround, sunColors } from './sunColors';

describe('the path of the sun', () => {
    it.each(CARD_THEMES)('holds 3:1 all along in %s', (_name, theme) => {
        const { lit, night } = sunColors(theme);
        const grounds = graphicGrounds(theme);

        expect([...shortOf('lit', lit, grounds), ...shortOf('night', night, grounds)]).toEqual([]);
    });

    it.each(CARD_THEMES)('holds 3:1 on the ground of the Kompass in %s', (_name, theme) => {
        const { lit, night } = sunColors(theme, 'compass');
        const { lineAt } = courseColors(theme, 'compass');
        const cards = graphicGrounds(theme);
        const grounds = [...cards, ...groundsUnder(cards, compassGround(theme))];
        const line = Array.from({ length: 63 }, (_, height) => lineAt(height));

        expect([lit, night, ...line].flatMap(color => shortOf('sun', color, grounds))).toEqual([]);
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

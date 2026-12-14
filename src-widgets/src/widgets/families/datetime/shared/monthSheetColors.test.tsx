/**
 * The tones of the Monatsblatt hold their contrast where they lie (spec „Monatsblatt“ → Markierungen; ADR-0124,
 * ADR-0126): a foreign or locked day 3:1 on every card as it paints — each stop of a Theme-Verlauf, the glass at its
 * worst, the Stellfläche's paper —, the chosen disc 3:1 on the card and on the band it ends.
 *
 * @module widgets/families/datetime/shared/monthSheetColors.test
 */
import { describe, expect, it } from 'vitest';

import { getOverlayAlpha, type Theme } from '@mui/material/styles';

import { Theme as HostTheme } from '@iobroker/gui-components';

import { THEMES, cardsOf } from '@/testing/contrastGrounds';
import { contrastOrThrow } from '@/testing/contrastOracle';
import { solidMix } from '@/core/theme/contrast';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { monthSheetColors } from './monthSheetColors';

/** vis-2's light theme under a Collection-Theme, as the canvas shows it. */
const themeOf = (user: (typeof THEMES)[number][1]): Theme =>
    resolveCollectionTheme(HostTheme('light'), undefined, user ?? {});

/** Every surface a day of the sheet may lie on: the cards as they paint and the Stellfläche's paper. */
function surfacesOf(theme: Theme): string[] {
    const { opaque, glass } = cardsOf(theme);
    const paper = solidMix(theme.palette.background.paper, '#000', 1) ?? theme.palette.background.paper;
    const dialog = theme.palette.mode === 'dark' ? (solidMix('#ffffff', paper, getOverlayAlpha(24)) ?? paper) : paper;
    return [...opaque, dialog, ...glass];
}

/** Where a colour falls short of 3:1. */
const shortOf = (color: string, surfaces: readonly string[]): string[] =>
    surfaces.flatMap(surface => {
        const ratio = contrastOrThrow(color, surface);
        return ratio < 3 ? [`${color} on ${surface} ${ratio.toFixed(2)}`] : [];
    });

describe('the tones of the Monatsblatt', () => {
    it.each(THEMES)('draw a foreign or locked day at 3:1 on every surface it may lie on, in %s', (_name, user) => {
        const theme = themeOf(user);

        expect(shortOf(monthSheetColors(theme).foreign, surfacesOf(theme))).toEqual([]);
    });

    it.each(THEMES)('draw the chosen disc at 3:1 on the card and on the band, in %s', (_name, user) => {
        const theme = themeOf(user);
        const { chosen, tint } = monthSheetColors(theme);
        const paper = solidMix(theme.palette.background.paper, '#000', 1) ?? theme.palette.background.paper;

        expect(shortOf(chosen.disc, [paper, tint.surface])).toEqual([]);
    });
});

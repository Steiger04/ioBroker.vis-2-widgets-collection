/**
 * The family's Hinweiszeile at its interface (ADR-0123 Nachtrag 2026-11-29 K2, ADR-0124 Nr. 2).
 *
 * @module widgets/families/heating/shared/HintLine.test
 * @remarks
 * Pinned: the quiet line in the Neutralstufe's label colour without a surface or triangle; a Meldung
 * toned — Störung filled, Hinweis tinted — with the outlined triangle; the alignment (centred across
 * the width, or at the start in its own width); and the height a plan counts with. The places that
 * use it (Raumthermostat, entry card, count tile) keep their own render tests as regression guard.
 */
import { act, type ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import { Theme } from '@iobroker/gui-components';
import { ThemeProvider } from '@mui/material';

import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { createTestRoot } from '@/testing/testRoots';
import HintLine, { hintLineHeight, type HintLineProps, type HintLineSizes } from './HintLine';
import { OnRaisedSurface } from '@/widgets/families/shared/neutralSurface';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { toneColors } from '@/widgets/families/shared/tones';

const theme = resolveCollectionTheme(Theme('light'), undefined, {});

/** The Raumthermostat's design sizes of the line. */
const SIZES: HintLineSizes = { font: 13, sign: 16, gapUnits: 0.75, padXUnits: 1.25, padYUnits: 0.5, radius: 10 };

/** A colour as the browser writes it, without spaces. */
const css = (color: string | null | undefined): string => (color ?? '').replace(/\s+/g, '');

/**
 * Mount the line in the collection theme.
 *
 * @param props - The line's props; its sizes default to {@link SIZES}.
 * @returns The line's element.
 */
function mount(props: Omit<HintLineProps, 'sizes'> & { sizes?: HintLineSizes }, raised = false): HTMLElement {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const line = (
        <HintLine
            sizes={SIZES}
            {...props}
        />
    );
    const element: ReactElement = (
        <ThemeProvider theme={theme}>
            {raised ? <OnRaisedSurface level="first">{line}</OnRaisedSurface> : line}
        </ThemeProvider>
    );
    act(() => {
        createTestRoot(container).render(element);
    });
    return container.querySelector<HTMLElement>('[data-heating-hint]')!;
}

describe('HintLine', () => {
    it('draws the quiet line in the Neutralstufe: no tone, no surface, no triangle', () => {
        const line = mount({ hint: { text: 'Manuell · Ventil 35 %' } });

        expect(line.textContent).toBe('Manuell · Ventil 35 %');
        expect(line.hasAttribute('data-tone')).toBe(false);
        expect(line.querySelector('[data-heating-hint-sign]')).toBeNull();
        expect(css(getComputedStyle(line).color)).toBe(css(neutralColors(theme).label));
        expect(getComputedStyle(line).fontWeight).toBe('400');
    });

    it.each(['störung', 'hinweis'] as const)('tones a %s in its colours with the outlined triangle', message => {
        const line = mount({ hint: { text: 'Batterie schwach', message } });
        const colors = toneColors(theme, message);

        expect(line.getAttribute('data-tone')).toBe(message);
        expect(line.querySelector('[data-heating-hint-sign]')).not.toBeNull();
        expect(line.querySelector('[data-testid="WarningAmberRoundedIcon"]')).not.toBeNull();
        expect(css(getComputedStyle(line).color)).toBe(css(colors.text));
        expect(css(getComputedStyle(line).backgroundColor)).toBe(css(colors.surface));
        expect(getComputedStyle(line).fontWeight).toBe('600');
    });

    it.each(['störung', 'hinweis'] as const)(
        'on an entry card (the Erhöhte Fläche) mixes a %s over the card, not over the paper',
        message => {
            const line = mount({ hint: { text: 'Batterie schwach', message } }, true);
            const colors = toneColors(theme, message, 'first');

            expect(css(getComputedStyle(line).color)).toBe(css(colors.text));
            expect(css(getComputedStyle(line).backgroundColor)).toBe(css(colors.surface));
            // A Hinweis is a tint: laid over the card it differs from the paper's; a filled Störung stays.
            expect(css(colors.surface) === css(toneColors(theme, message).surface)).toBe(message === 'störung');
        },
    );

    it('stands centred across the width by default, at the start in its own width', () => {
        const centred = getComputedStyle(mount({ hint: { text: 'Heizt' } }));
        const start = getComputedStyle(mount({ hint: { text: 'Heizt' }, align: 'start' }));

        expect([centred.justifyContent, centred.width]).toEqual(['center', '100%']);
        expect([start.justifyContent, start.width]).toEqual(['flex-start', 'fit-content']);
    });

    it('counts its height as it draws: the text line, a Meldung with triangle and padding, none without a line', () => {
        const measures = { spacing: 8, textLine: 1.5 };

        expect(hintLineHeight(SIZES, 'none', measures)).toBe(0);
        // 13 px × 1.5
        expect(hintLineHeight(SIZES, 'line', measures)).toBe(19.5);
        // max(19.5, 16) + 2 × 0.5 × 8
        expect(hintLineHeight(SIZES, 'message', measures)).toBe(27.5);
        // A triangle taller than the text line: max(12 × 1.2, 16) + 2 × 0.25 × 8
        expect(hintLineHeight({ ...SIZES, font: 12, padYUnits: 0.25 }, 'message', { spacing: 8, textLine: 1.2 })).toBe(
            20,
        );
    });
});

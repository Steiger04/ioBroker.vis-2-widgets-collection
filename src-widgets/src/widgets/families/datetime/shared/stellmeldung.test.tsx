/**
 * The Stellmeldung (ADR-0143 Nr. 4): one message per place, in rank — nicht gespeichert, unlesbar/ungültig, nicht
 * gesetzt, aus, the usual text — in the palette's error colour stepped to 4.5:1, or in the Neutralstufe.
 *
 * @module widgets/families/datetime/shared/stellmeldung.test
 */
import '@/testing/hostWidgetClass';

import { createTheme, getOverlayAlpha, type Theme } from '@mui/material/styles';
import { Theme as HostTheme } from '@iobroker/gui-components';
import { beforeEach, describe, expect, it } from 'vitest';

import { groundOf } from '@/widgets/families/shared/colorStepping';
import { THEMES, cardsOf } from '@/testing/contrastGrounds';
import { contrastOrThrow } from '@/testing/contrastOracle';
import { solidMix } from '@/core/theme/contrast';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { speak } from '@/testing/hostLanguage';
import { renderHook } from '@/testing/testHarness';
import { stellmeldungErrorColour, stellmeldungOf, useStellmeldungColour } from './stellmeldung';

beforeEach(() => speak('en'));

describe('the rank of the Stellmeldung', () => {
    const all = { notSaved: true, unreadable: 'Time unreadable', notSet: true, off: 'Off', usual: 'tomorrow' };

    it('puts „Not saved“ first', () => {
        expect(stellmeldungOf(all)).toEqual({ text: 'Not saved', tone: 'error' });
    });

    it('puts unreadable or invalid next', () => {
        expect(stellmeldungOf({ ...all, notSaved: false })).toEqual({ text: 'Time unreadable', tone: 'error' });
    });

    it('puts nicht gesetzt next, in the family word or the type’s own', () => {
        expect(stellmeldungOf({ ...all, notSaved: false, unreadable: false })).toEqual({
            text: 'Not set',
            tone: 'neutral',
        });
        expect(stellmeldungOf({ notSet: 'Days not set', off: 'Off' })).toEqual({
            text: 'Days not set',
            tone: 'neutral',
        });
    });

    it('puts aus next, then the usual text', () => {
        expect(stellmeldungOf({ off: 'Off', usual: 'tomorrow' })).toEqual({ text: 'Off', tone: 'neutral' });
        expect(stellmeldungOf({ usual: 'tomorrow' })).toEqual({ text: 'tomorrow', tone: 'usual' });
    });

    it('is nothing where nothing is to say', () => {
        expect(stellmeldungOf({ notSaved: false, unreadable: false, notSet: false, off: false })).toBeUndefined();
    });
});

describe('the colour of the Stellmeldung', () => {
    it.each(['light', 'dark'] as const)('steps the palette’s error colour to 4.5:1 on every %s card', mode => {
        const theme = createTheme({ palette: { mode } });
        const colour = stellmeldungErrorColour(theme);
        expect(contrastOrThrow(colour, theme.palette.background.paper)).toBeGreaterThanOrEqual(4.5);
        // Every card the widget may stand on: in dark mode MUI lightens an elevated card by up to 0.16 white.
        for (const card of groundOf(theme).cards) {
            expect(contrastOrThrow(colour, card)).toBeGreaterThanOrEqual(4.5);
        }
    });

    /** Every surface the Stellmeldung may stand on, as it paints: the cards, the Mini-Dialog's paper, the glass. */
    const surfacesOf = (theme: Theme): string[] => {
        const { opaque, glass } = cardsOf(theme);
        const paper = solidMix(theme.palette.background.paper, '#000', 1) ?? theme.palette.background.paper;
        // The Stellfläche's hint line: on the dialog's paper, in dark mode under MUI's overlay of a dialog.
        const dialog =
            theme.palette.mode === 'dark' ? (solidMix('#ffffff', paper, getOverlayAlpha(24)) ?? paper) : paper;
        return [...opaque, dialog, ...glass];
    };

    // Spec „Prüfpunkte“: the error colour of the Stellmeldung holds 4.5:1 on Klarglas — on glass as on every card.
    it.each(THEMES)('holds 4.5:1 on every card as it paints, the glass among them, in %s', (_name, user) => {
        const theme = resolveCollectionTheme(HostTheme('light'), undefined, user ?? {});
        const colour = stellmeldungErrorColour(theme);
        const short = surfacesOf(theme).flatMap(surface => {
            const ratio = contrastOrThrow(colour, surface);
            return ratio < 4.5 ? [`${colour} on ${surface} ${ratio.toFixed(2)}`] : [];
        });

        expect(short).toEqual([]);
    });

    it('holds 4.5:1 on the solid surfaces and at least 3:1 on the thinnest glass a user may set', () => {
        const klarglas = THEMES.find(([name]) => name === 'klarglas')![1]!;
        const theme = resolveCollectionTheme(HostTheme('light'), undefined, {
            ...klarglas,
            surfaceMaterial: { kind: 'glass', opacity: 0.3, blur: 20 },
        });
        const colour = stellmeldungErrorColour(theme);
        const { opaque, glass } = cardsOf(theme);

        expect(Math.min(...opaque.map(surface => contrastOrThrow(colour, surface)))).toBeGreaterThanOrEqual(4.5);
        expect(Math.min(...glass.map(surface => contrastOrThrow(colour, surface)))).toBeGreaterThanOrEqual(3);
    });

    it.each(['light', 'dark'] as const)(
        'holds 4.5:1 on the opaque stops of a Theme-Verlauf with a translucent stop, in vis-2 %s',
        mode => {
            const sunset = THEMES.find(([name]) => name === 'sunset')![1]!;
            const theme = resolveCollectionTheme(HostTheme(mode), undefined, {
                ...sunset,
                surfaceGradient: {
                    paper: 'linear-gradient(160deg, #5a3a34 0%, #29141c 50%, rgba(33, 18, 38, 0.5) 100%)',
                },
            });
            const colour = stellmeldungErrorColour(theme);
            // The opaque stops as written; the translucent one shows what lies beneath the card and drops only itself.
            const stops = ['#5a3a34', '#29141c'];
            const surfaces =
                theme.palette.mode === 'dark'
                    ? stops.flatMap(stop => [stop, solidMix('#ffffff', stop, 0.16) ?? stop])
                    : stops;
            const short = surfaces.flatMap(surface => {
                const ratio = contrastOrThrow(colour, surface);
                return ratio < 4.5 ? [`${colour} on ${surface} ${ratio.toFixed(2)}`] : [];
            });

            expect(short).toEqual([]);
        },
    );

    it('keeps the hue of the palette’s error colour', () => {
        const theme = createTheme({ palette: { mode: 'light', error: { main: '#ff0000' } } });
        expect(stellmeldungErrorColour(theme)).toMatch(/^rgb\(\d+, 0, 0\)$/);
    });

    it('leaves the usual text in the colour it has', () => {
        expect(
            renderHook(() => useStellmeldungColour({ text: 'tomorrow', tone: 'usual' })).result.current,
        ).toBeUndefined();
        expect(renderHook(() => useStellmeldungColour(undefined)).result.current).toBeUndefined();
    });
});

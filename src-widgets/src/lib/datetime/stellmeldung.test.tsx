/**
 * The Stellmeldung (ADR-0143 Nr. 4): one message per place, in rank — nicht gespeichert, unlesbar/ungültig, nicht
 * gesetzt, aus, the usual text — in the palette's error colour stepped to 4.5:1, or in the Neutralstufe.
 *
 * @module lib/datetime/stellmeldung.test
 */
import '../testing/hostWidgetClass';

import { createTheme } from '@mui/material/styles';
import { beforeEach, describe, expect, it } from 'vitest';

import { groundOf } from '../widgetFamily/colorStepping';
import { contrastOrThrow } from '../testing/contrastOracle';
import { speak } from '../testing/hostLanguage';
import { renderHook } from '../testing/testHarness';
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

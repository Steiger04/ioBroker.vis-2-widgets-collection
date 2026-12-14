/**
 * The Kartenanstrich (CONTEXT; ADR-0126 addendum "closing architecture review" no. 2) — pure, without DOM.
 *
 * @module core/widget/cardPaint.test
 * @remarks
 * Expected values are the ones the frame painted before the decision moved here (dev @ 09a0b5ab, the
 * CollectionBase and ViewDialog mount tests): unset is MUI's Paper colour (`undefined`), Klarglas is
 * white at 66 % with the approved rim, the inner tint white at 42 % (light) or black at 20 % (dark), and
 * red to blue at 66 % is the gradient's glass tint.
 */

import { describe, expect, it } from 'vitest';
import { createTheme } from '@mui/material/styles';

import cardPaint, { CARD_MARGIN, type CardPaintInput } from './cardPaint';
import { GLASS_UNSUPPORTED, REDUCED_TRANSPARENCY } from '@/core/theme/surfaceMaterial';

const LIGHT = createTheme({ palette: { mode: 'light', background: { paper: '#ffffff' } } });
const DARK = createTheme({ palette: { mode: 'dark', background: { paper: '#2c2c2e' } } });

/** Klarglas as approved (ADR-0126): 66 %, blur 20 px. */
const KLAR = { opacity: 0.66, blur: 20 };

/** Red to blue, a Theme-Verlauf of the Widget-Fläche. */
const RED_BLUE = 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)';

/** The terminal of an unset frame: the palette paper (useData's `frameBackground`). */
const PAPER = '#ffffff';

/** An inheriting widget in its card under a theme without gradient or glass. */
const BASE: CardPaintInput = {
    theme: LIGHT,
    card: true,
    frame: { inherited: true, background: PAPER, outlined: false },
    content: { active: true, background: '', elevation: undefined, outlined: false },
    gradient: undefined,
    glass: undefined,
    borderColor: undefined,
};

/** The base with overrides; `frame` and `content` merge into the base's. */
const paintOf = (
    overrides: Omit<Partial<CardPaintInput>, 'frame' | 'content'> & {
        frame?: Partial<CardPaintInput['frame']>;
        content?: Partial<CardPaintInput['content']>;
    } = {},
): ReturnType<typeof cardPaint> =>
    cardPaint({
        ...BASE,
        ...overrides,
        frame: { ...BASE.frame, ...overrides.frame },
        content: { ...BASE.content, ...overrides.content },
    });

/** An own frame colour: the frame chain found a value. */
const OWN_FRAME = { inherited: false, background: '#aa0000' };

describe('cardPaint — what the two surfaces paint (no glass)', () => {
    it.each([
        [
            'card, inheriting: the paper on the Rahmenfläche, MUI’s Paper colour on the Inhaltsfläche',
            {},
            PAPER,
            undefined,
        ],
        ['card, own frame colour: it paints, the paper stays under it', { frame: OWN_FRAME }, '#aa0000', undefined],
        ['card, own content colour', { content: { background: '#00aa00' } }, PAPER, '#00aa00'],
        ['no card, inheriting: nothing on either surface', { card: false }, 'transparent', 'transparent'],
        ['no card, own frame colour', { card: false, frame: OWN_FRAME }, '#aa0000', 'transparent'],
        ['no card, own content colour', { card: false, content: { background: '#00aa00' } }, 'transparent', '#00aa00'],
        ['card, Theme-Verlauf: it paints on both surfaces', { gradient: RED_BLUE }, RED_BLUE, RED_BLUE],
        [
            'card, Theme-Verlauf: own frame and content colours win',
            { gradient: RED_BLUE, frame: OWN_FRAME, content: { background: '#00aa00' } },
            '#aa0000',
            '#00aa00',
        ],
        [
            'card, Theme-Verlauf: an inheriting Inhaltsfläche paints it under an own frame colour',
            { gradient: RED_BLUE, frame: OWN_FRAME },
            '#aa0000',
            RED_BLUE,
        ],
        [
            'no card, Theme-Verlauf: nothing on either surface',
            { card: false, gradient: RED_BLUE },
            'transparent',
            'transparent',
        ],
        [
            'bgActive off, card: the content colour does not count, the paper',
            { content: { active: false, background: '#00aa00' } },
            PAPER,
            undefined,
        ],
        [
            'bgActive off, card, Theme-Verlauf: the gradient',
            { gradient: RED_BLUE, content: { active: false, background: '#00aa00' } },
            RED_BLUE,
            RED_BLUE,
        ],
        [
            'bgActive off, no card: nothing',
            { card: false, content: { active: false, background: '#00aa00' } },
            'transparent',
            'transparent',
        ],
    ] as const)('%s', (_name, overrides, frame, content) => {
        const paint = paintOf(overrides);

        expect(paint.frame.paint.background).toBe(frame);
        expect(paint.content.paint.background).toBe(content);
        expect(paint.frame.glass).toBeUndefined();
        expect(paint.contentGlass).toBeUndefined();
    });

    it('the card casts its shadow (1), a frame without the card none', () => {
        expect(paintOf().frame.paint.elevation).toBe(1);
        expect(paintOf({ card: false }).frame.paint.elevation).toBe(0);
    });

    it('the Inhaltsfläche takes its shadow level, none when outlined', () => {
        expect(paintOf().content.paint.elevation).toBe(0);
        expect(paintOf({ content: { elevation: 3 } }).content.paint).toStrictEqual({
            background: undefined,
            elevation: 3,
            outlined: false,
        });
        expect(paintOf({ content: { elevation: 3, outlined: true } }).content.paint).toStrictEqual({
            background: undefined,
            elevation: 0,
            outlined: true,
        });
    });

    it('the Umrandung of the frame reaches its paint', () => {
        expect(paintOf({ frame: { outlined: true } }).frame.paint.outlined).toBe(true);
        expect(paintOf().frame.paint.outlined).toBe(false);
    });
});

describe('cardPaint — colour and border colour of the Rahmenfläche', () => {
    it('in the card the frame colour is its background colour, a gradient none', () => {
        expect(paintOf().frame.backgroundColor).toBe(PAPER);
        expect(paintOf({ gradient: RED_BLUE }).frame.backgroundColor).toBeUndefined();
    });

    it('without the card an own gradient leaves the background colour transparent', () => {
        expect(paintOf({ card: false, frame: { inherited: false, background: RED_BLUE } }).frame.backgroundColor).toBe(
            'transparent',
        );
        expect(paintOf({ card: false, frame: OWN_FRAME }).frame.backgroundColor).toBe('#aa0000');
    });

    it('in the card neither surface sets a border colour', () => {
        const paint = paintOf({ borderColor: '#123456', content: { background: '#00aa00' } });

        expect(paint.frame.borderColor).toBe('');
        expect(paint.content.borderColor).toBe('');
    });

    it('without the card an unset frame leaves the border colour to the vis-2 CSS', () => {
        expect(paintOf({ card: false }).frame.borderColor).toBeUndefined();
        expect(paintOf({ card: false, borderColor: '#123456' }).frame.borderColor).toBe('#123456');
        expect(paintOf({ card: false, borderColor: '#123456' }).content.borderColor).toBe('#123456');
    });

    it('without the card the own colours colour the borders', () => {
        const paint = paintOf({
            card: false,
            borderColor: '#123456',
            frame: OWN_FRAME,
            content: { background: '#00aa00' },
        });

        expect(paint.frame.borderColor).toBe('#aa0000');
        expect(paint.content.borderColor).toBe('#00aa00');
    });
});

describe('cardPaint — Flächenmaterial Glas (ADR-0126 no. 4)', () => {
    it('an inheriting card paints the tint of the Widget-Fläche, blurring, with the rim and the shadow of the card', () => {
        const { frame } = paintOf({ glass: KLAR });

        expect(frame.paint.background).toBe('rgba(255, 255, 255, 0.66)');
        expect(frame.glass).toMatchObject({
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
            boxShadow:
                'inset 0 0 0 1px rgba(255, 255, 255, 0.75), inset 0 1px 0 rgba(255, 255, 255, 1), ' +
                'inset 0 -1px 0 rgba(255, 255, 255, 0.5), inset 0 24px 32px -16px rgba(255, 255, 255, 0.45), ' +
                '0 1px 3px rgba(0, 0, 0, 0.16)',
        });
    });

    it('dark glass darkens what lies behind it and draws the light rim of dark glass, without a sheen', () => {
        // ADR-0126 addendum 2026-12-01 "glass look": Rauchglas at 33 %, brightness 0.6.
        const { frame } = paintOf({ theme: DARK, glass: { opacity: 0.33, blur: 20, brightness: 0.6 } });

        expect(frame.paint.background).toBe('rgba(44, 44, 46, 0.33)');
        expect(frame.glass).toMatchObject({
            backdropFilter: 'blur(20px) saturate(180%) brightness(0.6)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%) brightness(0.6)',
            boxShadow:
                'inset 0 0 0 1px rgba(255, 255, 255, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.38), ' +
                'inset 0 -1px 0 rgba(255, 255, 255, 0.1), 0 1px 3px rgba(0, 0, 0, 0.45)',
        });
    });

    it('the card casts its shadow within the card margin, where the widget does not clip it', () => {
        // Generic.wrapContent clips at the widget's box; the card sits the card margin inside it.
        for (const theme of [LIGHT, DARK]) {
            const shadows = String(paintOf({ theme, glass: KLAR }).frame.glass?.boxShadow)
                .split(/,\s*(?![^()]*\))/)
                .filter(shadow => !shadow.startsWith('inset'));

            expect(shadows).toHaveLength(1);
            for (const shadow of shadows) {
                const [x, y, blur, spread = 0] = (shadow.match(/-?\d+(?:\.\d+)?(?=px|\s|$)/g) ?? []).map(Number);
                expect(Math.abs(x) + blur + spread).toBeLessThanOrEqual(CARD_MARGIN);
                expect(Math.abs(y) + blur + spread).toBeLessThanOrEqual(CARD_MARGIN);
            }
        }
    });

    it('its glass style leaves the tint to the paint', () => {
        expect(paintOf({ glass: KLAR }).frame.glass).not.toHaveProperty('background');
    });

    it('paints the tint opaque without backdrop blur and with reduced transparency', () => {
        const glass = paintOf({ glass: KLAR }).frame.glass!;

        expect(glass[GLASS_UNSUPPORTED]).toEqual({ background: '#ffffff' });
        expect(glass[REDUCED_TRANSPARENCY]).toEqual({
            background: '#ffffff',
            backdropFilter: 'none',
            WebkitBackdropFilter: 'none',
        });
    });

    it('an outlined frame keeps its Umrandung instead of the ring and casts no shadow', () => {
        const { frame } = paintOf({ glass: KLAR, frame: { outlined: true } });

        expect(frame.paint.outlined).toBe(true);
        expect(frame.glass?.boxShadow).toBe(
            'inset 0 1px 0 rgba(255, 255, 255, 1), inset 0 -1px 0 rgba(255, 255, 255, 0.5), ' +
                'inset 0 24px 32px -16px rgba(255, 255, 255, 0.45)',
        );
    });

    it('glass on glass: the inheriting Inhaltsfläche paints the inner tint, the contents lie on the card’s glass', () => {
        const paint = paintOf({ glass: KLAR });

        expect(paint.content.paint.background).toBe('rgba(255, 255, 255, 0.42)');
        expect(paint.contentGlass).toBe(KLAR);
    });

    it('under dark glass the inner tint is darker', () => {
        expect(
            paintOf({ theme: DARK, frame: { background: '#2c2c2e' }, glass: { opacity: 0.78, blur: 20 } }).content.paint
                .background,
        ).toBe('rgba(0, 0, 0, 0.2)');
    });

    it('a Theme-Verlauf tints the glass of the card, opaque in the fallbacks; the content keeps the inner tint', () => {
        const paint = paintOf({ glass: KLAR, gradient: RED_BLUE });

        expect(paint.frame.paint.background).toBe(
            'linear-gradient(90deg, rgba(255, 0, 0, 0.66) 0%, rgba(0, 0, 255, 0.66) 100%)',
        );
        expect(paint.frame.glass?.[GLASS_UNSUPPORTED]).toEqual({ background: RED_BLUE });
        expect(paint.frame.glass?.[REDUCED_TRANSPARENCY]).toMatchObject({ background: RED_BLUE });
        expect(paint.content.paint.background).toBe('rgba(255, 255, 255, 0.42)');
    });

    it('an own content colour paints as set, without the inner tint and without glass for the contents', () => {
        const paint = paintOf({ glass: KLAR, content: { background: '#00aa00' } });

        expect(paint.frame.paint.background).toBe('rgba(255, 255, 255, 0.66)');
        expect(paint.content.paint.background).toBe('#00aa00');
        expect(paint.contentGlass).toBeUndefined();
    });

    it('bgActive off: the content colour does not count, glass on glass', () => {
        const paint = paintOf({ glass: KLAR, content: { active: false, background: '#00aa00' } });

        expect(paint.content.paint.background).toBe('rgba(255, 255, 255, 0.42)');
        expect(paint.contentGlass).toBe(KLAR);
    });

    it('an own frame colour wins over the glass: no glass anywhere, the content on the paper', () => {
        const paint = paintOf({ glass: KLAR, frame: OWN_FRAME });

        expect(paint.frame.paint.background).toBe('#aa0000');
        expect(paint.frame.glass).toBeUndefined();
        expect(paint.content.paint.background).toBeUndefined();
        expect(paint.contentGlass).toBeUndefined();
    });

    it('without the card no glass: nothing on either surface', () => {
        const paint = paintOf({ glass: KLAR, card: false });

        expect(paint.frame.paint.background).toBe('transparent');
        expect(paint.frame.glass).toBeUndefined();
        expect(paint.content.paint.background).toBe('transparent');
        expect(paint.contentGlass).toBeUndefined();
    });
});

describe('cardPaint — a widget that declares its content inherits (the Dialog widget)', () => {
    /** The Dialog's own content colour, unset. */
    const INHERITS = { inherits: { background: '' } };

    it.each([
        ['in the card, unset: like every card’s Inhaltsfläche, MUI’s Paper colour', {}, undefined],
        ['in the card, unset, Theme-Verlauf: the gradient', { gradient: RED_BLUE }, RED_BLUE],
        ['without the card, unset: it keeps MUI’s Paper colour', { card: false }, undefined],
        ['without the card, unset, Theme-Verlauf: the gradient', { card: false, gradient: RED_BLUE }, RED_BLUE],
        ['in the card, own colour: it paints', { own: '#00aa00' }, '#00aa00'],
        ['without the card, own colour: it paints', { card: false, own: '#00aa00' }, '#00aa00'],
        ['under glass, own colour: it paints', { glass: KLAR, own: '#00aa00' }, '#00aa00'],
    ] as const)('%s', (_name, { own, ...overrides }: { own?: string } & Parameters<typeof paintOf>[0], content) => {
        const paint = paintOf({ ...overrides, content: { inherits: { background: own ?? '' } } });

        expect(paint.content.paint.background).toBe(content);
    });

    it('under glass, unset: glass on glass, the contents lie on the card’s glass', () => {
        const paint = paintOf({ glass: KLAR, content: INHERITS });

        expect(paint.frame.paint.background).toBe('rgba(255, 255, 255, 0.66)');
        expect(paint.content.paint.background).toBe('rgba(255, 255, 255, 0.42)');
        expect(paint.contentGlass).toBe(KLAR);
    });

    it('under glass, own colour: no glass for the contents', () => {
        expect(paintOf({ glass: KLAR, content: { inherits: { background: '#00aa00' } } }).contentGlass).toBeUndefined();
    });

    it('without the card under glass, unset: the paper, no glass', () => {
        const paint = paintOf({ glass: KLAR, card: false, content: INHERITS });

        expect(paint.content.paint.background).toBeUndefined();
        expect(paint.contentGlass).toBeUndefined();
    });
});

describe('cardPaint — a widget that gives its card a surface', () => {
    /** Green to teal, opaque in the theme, at least 70 % under glass, black text. */
    const SURFACE = {
        paint: 'linear-gradient(180deg, #00ff00 0%, #00ffff 100%)',
        glassOpacity: 0.7,
        text: '#000000',
    };

    it('lies on the Rahmenfläche alone, the Inhaltsfläche shows it through', () => {
        const paint = paintOf({ surface: SURFACE });

        expect(paint.frame.paint.background).toBe(SURFACE.paint);
        expect(paint.frame.backgroundColor).toBeUndefined();
        expect(paint.content.paint.background).toBe('transparent');
        expect(paint.surface).toBe(SURFACE);
    });

    it('the Inhaltsfläche casts no shadow on it, header and footer lie there; its Umrandung stays', () => {
        expect(paintOf({ surface: SURFACE, content: { elevation: 3 } }).content.paint.elevation).toBe(0);
        expect(paintOf({ surface: SURFACE, content: { outlined: true } }).content.paint.outlined).toBe(true);
    });

    it('takes the place of the Theme-Verlauf', () => {
        const paint = paintOf({ surface: SURFACE, gradient: RED_BLUE });

        expect(paint.frame.paint.background).toBe(SURFACE.paint);
        expect(paint.content.paint.background).toBe('transparent');
    });

    it('tints the glass at its own opacity where the theme’s is lower, opaque in the fallbacks, without the inner tint', () => {
        const paint = paintOf({ surface: SURFACE, glass: { opacity: 0.53, blur: 20 } });

        expect(paint.frame.paint.background).toBe(
            'linear-gradient(180deg, rgba(0, 255, 0, 0.7) 0%, rgba(0, 255, 255, 0.7) 100%)',
        );
        expect(paint.frame.glass?.backdropFilter).toBe('blur(20px) saturate(180%)');
        expect(paint.frame.glass?.[GLASS_UNSUPPORTED]).toEqual({ background: SURFACE.paint });
        expect(paint.content.paint.background).toBe('transparent');
        expect(paint.contentGlass).toEqual({ opacity: 0.7, blur: 20 });
    });

    it('keeps a glass the theme makes denser', () => {
        expect(paintOf({ surface: SURFACE, glass: { opacity: 0.9, blur: 20 } }).frame.paint.background).toBe(
            'linear-gradient(180deg, rgba(0, 255, 0, 0.9) 0%, rgba(0, 255, 255, 0.9) 100%)',
        );
    });

    it.each([
        ['an own frame colour', { frame: OWN_FRAME }],
        ['an own content colour', { content: { background: '#00aa00' } }],
        ['an own colour of a content that inherits while unset', { content: { inherits: { background: '#00aa00' } } }],
        ['no card', { card: false }],
    ] as const)('%s: the card paints as without the surface', (_name, overrides) => {
        for (const glass of [undefined, KLAR]) {
            const paint = paintOf({ ...overrides, glass, surface: SURFACE });

            expect(paint).toEqual(paintOf({ ...overrides, glass }));
            expect(paint.surface).toBeUndefined();
        }
    });

    it('a content colour that does not count leaves the surface', () => {
        expect(paintOf({ surface: SURFACE, content: { active: false, background: '#00aa00' } }).surface).toBe(SURFACE);
    });
});

/**
 * Heating tones — tone → colours at the function's interface (ADR-0124).
 *
 * @module widgets/families/heating/shared/tones.test
 * @remarks
 * Contrast is measured with the Kontrastprüfung (`testing/contrastOracle`, the one WCAG 2.2
 * contrast rule of the collection), calibrated below against published values, never with the
 * module's own arithmetic. The themes are
 * resolved the way the canvas widgets resolve them: host stand-in (vis-2 modern, verbatim
 * palette constants) or MUI's default, each preset and a user palette on top.
 */

import { describe, expect, it } from 'vitest';

import { createTheme, decomposeColor, getOverlayAlpha } from '@mui/material/styles';

import { contrastOrThrow, luminanceOrThrow } from '@/testing/contrastOracle';

import { readGradient } from '@/core/util/gradientReading';

import { createChromeTheme } from '@/widgets/collection/ThemeConfigWizard/chromeTheme';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { THEME_PRESETS } from '@/widgets/collection/ThemeConfigWizard/presets';
import { GLASS_BACKDROPS, glassMix } from '@/core/theme/contrast';
import { surfacePaintOf } from '@/core/theme/surfaceGradient';
import { GLASS_INNER_TINT, surfaceMaterialOf } from '@/core/theme/surfaceMaterial';
import type { Theme } from '@mui/material/styles';
import type { UserTheme } from '@/core/theme/themeTypes';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { werttextOn } from '@/widgets/families/shared/werttext';
import { HEATING_TONES, stackedTint, toneColors } from './tones';
import { accentColors, accentOnRaised } from '@/widgets/families/shared/accentColors';

/** WCAG AA for normal text. */
const AA = 4.5;

/** vis-2 modern host stand-in. */
const modern = (mode: 'dark' | 'light'): Theme => createChromeTheme(mode);

/** Resolves a user theme on top of the host, as the canvas widgets do. */
const resolve = (host: Theme, user: UserTheme = {}): Theme => resolveCollectionTheme(host, undefined, user);

describe('contrast measure (calibration against published values)', () => {
    it('reads black on white as 21:1 and the WCAG reference grey #767676 on white as 4.54:1', () => {
        expect(contrastOrThrow('#000000', '#ffffff')).toBeCloseTo(21, 1);
        expect(contrastOrThrow('#767676', '#ffffff')).toBeCloseTo(4.54, 1);
    });

    it('reads white on the vis-2 modern dark error #E5534B as 3.7:1 (below AA)', () => {
        expect(contrastOrThrow('#ffffff', '#E5534B')).toBeCloseTo(3.7, 1);
    });
});

describe('störung (filled)', () => {
    it('fills with the vis-2 modern dark error and writes black on it, since white reaches only 3.7:1', () => {
        const colors = toneColors(resolve(modern('dark')), 'störung');
        expect(colors.surface).toBe('rgb(229, 83, 75)'); // #E5534B
        expect(colors.text).toBe('#000');
        expect(colors.mark).toBe('triangle');
    });
});

/** The `[r, g, b]` channels of an opaque colour. */
const channels = (color: string): number[] => decomposeColor(color).values.slice(0, 3);

describe('hinweis (tinted)', () => {
    it('tints the vis-2 modern dark paper with error at alpha 0.16 and lightens the text to AA', () => {
        const colors = toneColors(resolve(modern('dark')), 'hinweis');
        // #E5534B at 0.16 over the paper #121A26, per channel round(paper·0.84 + error·0.16)
        expect(colors.surface).toBe('rgb(52, 35, 44)');
        // the raw slot colour on its own tint stays below AA (ADR-0124: about 4.0:1) ...
        expect(contrastOrThrow('#E5534B', colors.surface)).toBeLessThan(AA);
        // ... so the text is the error hue, lightened until AA
        expect(contrastOrThrow(colors.text, colors.surface)).toBeGreaterThanOrEqual(AA);
        expect(luminanceOrThrow(colors.text)).toBeGreaterThan(luminanceOrThrow('#E5534B'));
        const [r, g, b] = channels(colors.text);
        expect(r).toBeGreaterThan(g);
        expect(r).toBeGreaterThan(b);
        expect(colors.mark).toBe('triangle');
    });

    it('tints the vis-2 modern light paper with error at alpha 0.10 and darkens the text to AA', () => {
        const colors = toneColors(resolve(modern('light')), 'hinweis');
        // #D93025 at 0.10 over the paper #FFFFFF
        expect(colors.surface).toBe('rgb(251, 234, 233)');
        expect(contrastOrThrow(colors.text, colors.surface)).toBeGreaterThanOrEqual(AA);
        expect(luminanceOrThrow(colors.text)).toBeLessThanOrEqual(luminanceOrThrow('#D93025'));
        const [r, g, b] = channels(colors.text);
        expect(r).toBeGreaterThan(g);
        expect(r).toBeGreaterThan(b);
        expect(colors.mark).toBe('triangle');
    });
});

/** A red with a pink cast, as a user might set `error` in the Theme Studio (the design's hue). */
const PINK_ERROR = '#EC5A7E';

describe('slots: each tone reads only its own palette slot', () => {
    const host = modern('dark');
    const base = resolve(host);
    const colorsOf = (theme: Theme): Record<string, unknown> =>
        Object.fromEntries(HEATING_TONES.map(tone => [tone, toneColors(theme, tone)]));
    const changedTones = (user: UserTheme): string[] => {
        const before = colorsOf(base);
        const after = colorsOf(resolve(host, user));
        return HEATING_TONES.filter(tone => JSON.stringify(before[tone]) !== JSON.stringify(after[tone]));
    };

    it('a user error (the pink cast) acts on störung and hinweis only', () => {
        expect(changedTones({ palette: { error: { main: PINK_ERROR } } })).toEqual(['störung', 'hinweis']);
        expect(toneColors(resolve(host, { palette: { error: { main: PINK_ERROR } } }), 'störung').surface).toBe(
            'rgb(236, 90, 126)',
        );
    });

    it('a user warning acts on no tone, a user info on kühl only (ADR-0124 Nachtrag 2026-11-29)', () => {
        expect(changedTones({ palette: { warning: { main: '#ff8a00' } } })).toEqual([]);
        expect(changedTones({ palette: { info: { main: '#00bcd4' } } })).toEqual(['kühl']);
    });

    it('a user secondary text colour acts on neutral and heizt: heizt takes the neutral slot', () => {
        expect(changedTones({ palette: { text: { secondary: '#b0b0ff' } } })).toEqual(['neutral', 'heizt']);
    });

    it('primary, secondary and success act on no tone', () => {
        expect(
            changedTones({
                palette: {
                    primary: { main: '#f87171' },
                    secondary: { main: '#22c55e' },
                    success: { main: '#a3e635' },
                },
            }),
        ).toEqual([]);
    });
});

describe('a palette colour outside sRGB: unreadable, as in the Kontrastprüfung', () => {
    it.each([
        ['dark', 'rgba(255, 255, 255, 0.7)'],
        ['light', 'rgba(0, 0, 0, 0.6)'],
    ] as const)(
        'MUI %s: a color(display-p3 …) info makes kühl read as MUI’s secondary text colour of the mode (%s), not as its sRGB channels',
        (mode, muiSecondaryText) => {
            const host = createTheme({ palette: { mode } });
            const kuehl = (info: string): unknown =>
                toneColors(resolve(host, { palette: { info: { main: info } } }), 'kühl');

            expect(kuehl('color(display-p3 0 0.6 1)')).toEqual(kuehl(muiSecondaryText));
            expect(kuehl('color(display-p3 0 0.6 1)')).not.toEqual(kuehl('rgb(0, 153, 255)'));
        },
    );
});

/** The strongest elevation overlay the frame allows (baseElevation 24, MUI getOverlayAlpha). */
const MAX_OVERLAY = 0.16;

/** `color` (any alpha) over the opaque `base`, as opaque `rgb()`. */
const over = (base: string, color: string, extra = 1): string => {
    const [br, bg, bb] = decomposeColor(base).values;
    const parsed = decomposeColor(color);
    const alpha = (parsed.values[3] ?? 1) * extra;
    const mix = (b: number, c: number): number => Math.round(b * (1 - alpha) + c * alpha);
    return `rgb(${mix(br, parsed.values[0])}, ${mix(bg, parsed.values[1])}, ${mix(bb, parsed.values[2])})`;
};
/** The card as drawn: the paper, and in dark mode also with the strongest elevation overlay. */
const cards = (theme: Theme): string[] => {
    const paper = over('rgb(0, 0, 0)', theme.palette.background.paper);
    return theme.palette.mode === 'dark' ? [paper, over(paper, 'rgb(255, 255, 255)', MAX_OVERLAY)] : [paper];
};

/**
 * A tone's surface as drawn on every card: opaque as it is; translucent (the capsule of heizt) over each
 * card — over MUI's default paper where the theme's paper is no colour a calculation reads.
 */
const drawnOnCards = (theme: Theme, surface: string): string[] => {
    if ((decomposeColor(surface).values[3] ?? 1) === 1) {
        return [surface];
    }
    try {
        return cards(theme).map(card => over(card, surface));
    } catch {
        return [over(theme.palette.mode === 'dark' ? '#121212' : '#ffffff', surface)];
    }
};

/** Every surface a tone may lie on, opaque: every card, the first level and the second, at rest and hovered. */
const groundsOf = (theme: Theme): Record<'card' | 'first' | 'second', string[]> => {
    const { raised } = neutralColors(theme);
    const firsts = cards(theme).map(card => [over(card, raised.first.surface), over(card, raised.first.hover)]);
    return {
        card: cards(theme),
        first: firsts.flat(),
        second: firsts.flatMap(([first, firstHover]) => [
            over(first, raised.second.surface),
            over(first, raised.second.hover),
            over(firstHover, raised.second.surface),
        ]),
    };
};

describe('heizt: a neutral capsule, without a hue of its own (ADR-0124 Nachtrag 2026-11-29)', () => {
    /** The Erhöhte Fläche's threshold, which the capsule meets as well. */
    const RAISED = 1.3;
    const hosts: [string, Theme][] = [
        ['vis-2 modern dark', modern('dark')],
        ['vis-2 modern light', modern('light')],
        ['MUI default dark', createTheme({ palette: { mode: 'dark' } })],
        ['MUI default light', createTheme({ palette: { mode: 'light' } })],
    ];
    const users: [string, UserTheme][] = [
        ['no user theme', {}],
        ...THEME_PRESETS.map((preset): [string, UserTheme] => [`preset ${preset.id}`, preset.theme]),
        [
            'a light dark paper with a bright primary, dark',
            {
                palette: {
                    mode: 'dark',
                    primary: { main: '#4aa8ff' },
                    background: { paper: '#2c2c2e' },
                    text: { primary: '#f5f5f7', secondary: '#d1d1d6' },
                },
            },
        ],
    ];
    const cases = hosts.flatMap(([hostName, host]) =>
        users.map(([userName, user]) => ({ name: `${hostName} + ${userName}`, theme: resolve(host, user) })),
    );

    it.each(cases)(
        '$name: the capsule stands off ≥ 1.3:1 from every surface it may lie on, its text ≥ 4.5:1 on it',
        ({ theme }) => {
            const grounds = groundsOf(theme);
            for (const on of ['card', 'first', 'second'] as const) {
                const colors = toneColors(theme, 'heizt', on === 'card' ? undefined : on);
                const capsules = grounds[on].map(ground => [ground, over(ground, colors.surface)]);
                const holds = capsules.every(
                    ([ground, capsule]) =>
                        contrastOrThrow(capsule, ground) >= RAISED && contrastOrThrow(colors.text, capsule) >= AA,
                );
                if (on !== 'card' && !holds) {
                    // Where both cannot hold on a level (a dark theme lays the capsule too light for any text:
                    // on the second level, with a light paper on the first already), the text wins: the tint
                    // every tone takes on a level (ADR-0124 decision 3).
                    expect(colors, on).toEqual(toneColors(theme, 'neutral', on));
                } else {
                    expect(holds, on).toBe(true);
                }
            }
        },
    );

    it('holds the capsule rule on the second level where its text still reads there (vis-2 modern light)', () => {
        const theme = resolve(modern('light'));
        const { surface, text } = toneColors(theme, 'heizt', 'second');
        for (const ground of groundsOf(theme).second) {
            expect(contrastOrThrow(over(ground, surface), ground)).toBeGreaterThanOrEqual(RAISED);
            expect(contrastOrThrow(text, over(ground, surface))).toBeGreaterThanOrEqual(AA);
        }
    });

    it('takes the neutral hue, no warning colour: a user warning changes nothing, neutral keeps its own tint', () => {
        const theme = resolve(modern('dark'));
        const warned = resolve(modern('dark'), { palette: { warning: { main: '#ff8a00' } } });
        expect(toneColors(warned, 'heizt')).toEqual(toneColors(theme, 'heizt'));
        expect(toneColors(theme, 'neutral')).toEqual(toneColors(resolve(modern('dark')), 'neutral'));
        // The vis-2 modern dark capsule lies lighter than the paper with the paper's cool cast (#121A26:
        // red below green below blue), not with the amber's red above blue.
        const [r, g, b] = channels(over(cards(theme)[0], toneColors(theme, 'heizt').surface));
        expect(r).toBeLessThan(g);
        expect(g).toBeLessThan(b);
    });
});

describe('fill and sign', () => {
    const theme = resolve(modern('light'));

    it('fills störung with the opaque error colour and tints hinweis, both with the triangle', () => {
        expect(toneColors(theme, 'störung').surface).toBe('rgb(217, 48, 37)'); // #D93025
        expect(toneColors(theme, 'hinweis').surface).not.toBe('rgb(217, 48, 37)');
        expect(toneColors(theme, 'störung').mark).toBe('triangle');
        expect(toneColors(theme, 'hinweis').mark).toBe('triangle');
    });

    it('gives heizt, kühl and neutral no sign', () => {
        expect(toneColors(theme, 'heizt').mark).toBeNull();
        expect(toneColors(theme, 'kühl').mark).toBeNull();
        expect(toneColors(theme, 'neutral').mark).toBeNull();
    });
});

describe('readability: at least 4.5:1 for every tone', () => {
    const hosts: [string, Theme][] = [
        ['vis-2 modern dark', modern('dark')],
        ['vis-2 modern light', modern('light')],
        ['MUI default dark', createTheme({ palette: { mode: 'dark' } })],
        ['MUI default light', createTheme({ palette: { mode: 'light' } })],
    ];
    const users: [string, UserTheme][] = [
        ['no user theme', {}],
        ...THEME_PRESETS.map((preset): [string, UserTheme] => [`preset ${preset.id}`, preset.theme]),
        ['pink error', { palette: { error: { main: PINK_ERROR } } }],
    ];
    const cases = hosts.flatMap(([hostName, host]) =>
        users.flatMap(([userName, user]) =>
            HEATING_TONES.map(tone => ({ name: `${hostName} + ${userName}: ${tone}`, host, user, tone })),
        ),
    );

    it.each(cases)('$name', ({ host, user, tone }) => {
        const theme = resolve(host, user);
        const { surface, text } = toneColors(theme, tone);
        for (const drawn of drawnOnCards(theme, surface)) {
            expect(contrastOrThrow(text, drawn)).toBeGreaterThanOrEqual(AA);
        }
    });

    const extremes: [string, UserTheme][] = [
        [
            'light mode, pale slots',
            {
                palette: {
                    mode: 'light',
                    error: { main: '#ffff00' },
                    warning: { main: '#ffffff' },
                    info: { main: '#e0f7ff' },
                    text: { secondary: '#f0f0f0' },
                },
            },
        ],
        [
            'dark mode, deep slots',
            {
                palette: {
                    mode: 'dark',
                    error: { main: '#000000' },
                    warning: { main: '#1a0f00' },
                    info: { main: '#00001a' },
                    text: { secondary: '#101010' },
                },
            },
        ],
        [
            'mid-grey everything',
            {
                palette: {
                    error: { main: '#777777' },
                    warning: { main: '#808080' },
                    info: { main: '#7a7a7a' },
                    text: { secondary: '#787878' },
                    background: { paper: '#767676' },
                },
            },
        ],
    ];

    it.each(extremes)('extreme theme colours stay readable: %s', (_name, user) => {
        for (const host of [modern('dark'), modern('light')]) {
            const theme = resolve(host, user);
            for (const tone of HEATING_TONES) {
                const { surface, text } = toneColors(theme, tone);
                for (const drawn of drawnOnCards(theme, surface)) {
                    expect(contrastOrThrow(text, drawn)).toBeGreaterThanOrEqual(AA);
                }
            }
        }
    });
});

describe('glass on glass: the Inhaltsfläche of a glass card tints the card away from the text (ADR-0126 no. 4)', () => {
    const glassPresets = THEME_PRESETS.filter(preset => preset.theme.surfaceMaterial?.kind === 'glass');

    /** The card under the inner tint of a glass card, opaque. */
    const innerCards = (theme: Theme): string[] => {
        const { color, alpha } = GLASS_INNER_TINT[theme.palette.mode === 'dark' ? 'dark' : 'light'];
        return cards(theme).map(card => over(card, color, alpha));
    };

    it.each(glassPresets.map(preset => [preset.id, preset.theme] as const))(
        '%s: the first level keeps its 1.3:1 off the tinted card (ADR-0124 Nachtrag 2026-11-29)',
        (_id, user) => {
            const theme = resolve(modern('dark'), user);
            const { raised } = neutralColors(theme);
            const standoff = (card: string): number => contrastOrThrow(over(card, raised.first.surface), card);
            for (const tinted of innerCards(theme)) {
                expect(standoff(tinted)).toBeGreaterThanOrEqual(1.3);
            }
        },
    );

    it('runs over both glass Vorlagen', () => {
        expect(glassPresets.map(preset => preset.id)).toEqual(['klarglas', 'rauchglas']);
    });

    /** What text on glass holds at its worst: 3:1, WCAG's large-text threshold (ADR-0126 addendum 2026-12-01). */
    const ON_GLASS = 3;

    /**
     * The worst case beneath the inner tint (ADR-0126 no. 3, as the AA gate measures the Widget-Fläche
     * under Glas, `widgets/collection/ThemeConfigWizard/textPairs`): the glass card is its tint at the effective glass opacity over
     * pure black and over pure white — both darkened under dark glass (white × 0.6 = #999999) —, mixed by
     * the Kontrastprüfung; the inner tint lies over each.
     */
    const worstInnerCards = (theme: Theme): string[] => {
        const glass = surfaceMaterialOf(theme);
        expect(glass).toBeDefined();
        const { color, alpha } = GLASS_INNER_TINT[theme.palette.mode === 'dark' ? 'dark' : 'light'];
        return GLASS_BACKDROPS.map(backdrop => {
            const dark = glass!.brightness !== undefined;
            const card = glassMix(
                surfacePaintOf(theme, 'paper'),
                glass!.opacity,
                dark && backdrop === '#ffffff' ? '#999999' : backdrop,
            );
            expect(card).toBeDefined();
            return over(card!, color, alpha);
        });
    };

    /** A surface (opaque, or a translucent tint) as drawn over the opaque `under`. */
    const drawnOn = (under: string, surface: string): string =>
        (decomposeColor(surface).values[3] ?? 1) === 1 ? surface : over(under, surface);

    it.each(
        glassPresets.flatMap(preset =>
            (['dark', 'light'] as const).map(mode => [preset.id, mode, preset.theme] as const),
        ),
    )(
        '%s on the vis-2 modern %s host: over black and over white, every tone text, the Neutralstufe label and the labels of both levels keep 3:1 (text on glass)',
        (_id, mode, user) => {
            const theme = resolve(modern(mode), user);
            const { label, raised } = neutralColors(theme);
            for (const card of worstInnerCards(theme)) {
                expect(contrastOrThrow(label, card)).toBeGreaterThanOrEqual(ON_GLASS);
                const firsts = [over(card, raised.first.surface), over(card, raised.first.hover)];
                // One pointer: the second level at rest and hovered over the resting first, at rest over the hovered first.
                const seconds = [
                    over(firsts[0], raised.second.surface),
                    over(firsts[0], raised.second.hover),
                    over(firsts[1], raised.second.surface),
                ];
                for (const first of firsts) {
                    expect(contrastOrThrow(raised.first.label, first)).toBeGreaterThanOrEqual(ON_GLASS);
                }
                for (const second of seconds) {
                    expect(contrastOrThrow(raised.second.label, second)).toBeGreaterThanOrEqual(ON_GLASS);
                }
                // The Bedienakzent on a level (its tints over the level, one pointer), its bare sign, the Werttext.
                const restingSeconds = [seconds[0]];
                for (const [on, levels, resting] of [
                    ['first', firsts, [firsts[0]]],
                    ['second', seconds, restingSeconds],
                ] as const) {
                    const accent = accentColors(theme, on);
                    for (const beneath of levels) {
                        expect(contrastOrThrow(accent.text, drawnOn(beneath, accent.surface))).toBeGreaterThanOrEqual(
                            ON_GLASS,
                        );
                    }
                    for (const beneath of resting) {
                        expect(contrastOrThrow(accent.text, drawnOn(beneath, accent.hover))).toBeGreaterThanOrEqual(
                            ON_GLASS,
                        );
                    }
                    const sign = accentOnRaised(theme, on);
                    const werttext = werttextOn(theme, undefined, on);
                    for (const beneath of levels) {
                        expect(contrastOrThrow(sign, beneath)).toBeGreaterThanOrEqual(ON_GLASS);
                        expect(contrastOrThrow(werttext, beneath)).toBeGreaterThanOrEqual(ON_GLASS);
                    }
                }
                for (const tone of HEATING_TONES) {
                    const onCard = toneColors(theme, tone);
                    expect(contrastOrThrow(onCard.text, drawnOn(card, onCard.surface))).toBeGreaterThanOrEqual(
                        ON_GLASS,
                    );
                    const onFirst = toneColors(theme, tone, 'first');
                    for (const first of firsts) {
                        expect(contrastOrThrow(onFirst.text, drawnOn(first, onFirst.surface))).toBeGreaterThanOrEqual(
                            ON_GLASS,
                        );
                    }
                    const onSecond = toneColors(theme, tone, 'second');
                    for (const second of seconds) {
                        expect(
                            contrastOrThrow(onSecond.text, drawnOn(second, onSecond.surface)),
                        ).toBeGreaterThanOrEqual(ON_GLASS);
                    }
                }
            }
        },
    );
    it.each(
        glassPresets.flatMap(preset =>
            (['dark', 'light'] as const).flatMap(mode =>
                ['#ff8800', '#333333'].map(source => [preset.id, mode, source, preset.theme] as const),
            ),
        ),
    )(
        '%s on the vis-2 modern %s host: a Werttext in its own colour %s keeps its contrast on the paper, at most 3:1, on both levels over black and over white',
        (_id, mode, source, user) => {
            const theme = resolve(modern(mode), user);
            const paper = cards(theme)[0];
            // The Werttext rule (ADR-0124 Nachtrag 2026-11-29 design review, no. 6): no loss against the paper, never above
            // what the ground asks of a text — on glass at its worst 3:1 (ADR-0126 addendum 2026-12-01).
            const target = Math.min(ON_GLASS, contrastOrThrow(over(paper, source), paper));
            const { raised } = neutralColors(theme);
            const first = werttextOn(theme, source, 'first');
            const second = werttextOn(theme, source, 'second');
            for (const card of worstInnerCards(theme)) {
                const firsts = [over(card, raised.first.surface), over(card, raised.first.hover)];
                // One pointer: the second level at rest and hovered over the resting first, at rest over the hovered first.
                const seconds = [
                    over(firsts[0], raised.second.surface),
                    over(firsts[0], raised.second.hover),
                    over(firsts[1], raised.second.surface),
                ];
                for (const beneath of firsts) {
                    expect(
                        contrastOrThrow(over(beneath, first), beneath),
                        `${first} on ${beneath}`,
                    ).toBeGreaterThanOrEqual(target);
                }
                for (const beneath of seconds) {
                    expect(
                        contrastOrThrow(over(beneath, second), beneath),
                        `${second} on ${beneath}`,
                    ).toBeGreaterThanOrEqual(target);
                }
            }
        },
    );
});

describe('a pure function', () => {
    it('returns the same colours for the same input and leaves the theme untouched', () => {
        const theme = resolve(modern('dark'), THEME_PRESETS.find(preset => preset.id === 'graphit')!.theme);
        const before = JSON.stringify(theme.palette);
        const first = HEATING_TONES.map(tone => toneColors(theme, tone));
        const second = HEATING_TONES.map(tone => toneColors(theme, tone));
        expect(second).toEqual(first);
        expect(JSON.stringify(theme.palette)).toBe(before);
    });

    it('derives each theme once: the same theme object gives the same colours, a rebuilt theme its own', () => {
        const theme = resolve(modern('dark'));
        expect(neutralColors(theme)).toBe(neutralColors(theme));
        expect(accentColors(theme, 'first')).toBe(accentColors(theme, 'first'));
        expect(toneColors(theme, 'hinweis', 'first')).toBe(toneColors(theme, 'hinweis', 'first'));
        // The vis-2 host rebuilds the theme (moving a widget in the editor): a new object is derived anew.
        const rebuilt = resolve(modern('dark'), { palette: { primary: { main: '#ff0000' } } });
        expect(neutralColors(rebuilt)).not.toBe(neutralColors(theme));
        expect(neutralColors(rebuilt).raised.first.surface).not.toBe(neutralColors(theme).raised.first.surface);
        expect(neutralColors(resolve(modern('dark')))).toEqual(neutralColors(theme));
    });

    it('stays readable instead of throwing on theme colours no calculation reads', () => {
        const theme = createTheme({
            palette: { mode: 'dark', background: { paper: 'transparent' }, text: { secondary: 'var(--host-text)' } },
        });
        for (const tone of HEATING_TONES) {
            const { surface, text } = toneColors(theme, tone);
            for (const drawn of drawnOnCards(theme, surface)) {
                expect(contrastOrThrow(text, drawn)).toBeGreaterThanOrEqual(AA);
            }
        }
    });
});

describe('Bedienakzent: the controls take the theme primary in shades (ADR-0124 Nachtrag 2026-11-27)', () => {
    /** WCAG AA for graphical objects — the ring's arc against the card. */
    const GRAPHIC = 3;
    const hosts: [string, Theme][] = [
        ['vis-2 modern dark', modern('dark')],
        ['vis-2 modern light', modern('light')],
        ['MUI default dark', createTheme({ palette: { mode: 'dark' } })],
        ['MUI default light', createTheme({ palette: { mode: 'light' } })],
    ];
    const users: [string, UserTheme][] = [
        ['no user theme', {}],
        ...THEME_PRESETS.map((preset): [string, UserTheme] => [`preset ${preset.id}`, preset.theme]),
        ['pale primary, light', { palette: { mode: 'light', primary: { main: '#e8f4ff' } } }],
        ['deep primary, dark', { palette: { mode: 'dark', primary: { main: '#06061a' } } }],
    ];
    const cases = hosts.flatMap(([hostName, host]) =>
        users.map(([userName, user]) => ({ name: `${hostName} + ${userName}`, theme: resolve(host, user) })),
    );

    it.each(cases)('$name: arc ≥ 3:1 on the paper, sign and text ≥ 4.5:1 on the surface and its hover', ({ theme }) => {
        const accent = accentColors(theme);
        expect(contrastOrThrow(accent.line, theme.palette.background.paper)).toBeGreaterThanOrEqual(GRAPHIC);
        expect(contrastOrThrow(accent.text, accent.surface)).toBeGreaterThanOrEqual(AA);
        expect(contrastOrThrow(accent.text, accent.hover)).toBeGreaterThanOrEqual(AA);
    });

    it('takes the primary itself for the arc where it already reads: Smaragd draws its emerald, not the amber warning', () => {
        const smaragd = THEME_PRESETS.find(preset => preset.id === 'smaragd')!.theme;
        const theme = resolve(modern('dark'), smaragd);
        expect(accentColors(theme).line).toBe('rgb(52, 211, 153)'); // #34d399
        expect(accentColors(theme).line).not.toBe(toneColors(theme, 'heizt').text);
    });

    it('tints its surfaces with the primary like a Tönung: same alpha, the hover a step stronger', () => {
        const theme = resolve(modern('dark'), {
            palette: { primary: { main: '#ff0000' }, background: { paper: '#000000' } },
        });
        const accent = accentColors(theme);
        expect(accent.surface).toBe('rgb(41, 0, 0)'); // 0.16 × 255
        expect(luminanceOrThrow(accent.hover)).toBeGreaterThan(luminanceOrThrow(accent.surface));
    });

    it('stays readable instead of throwing on a primary no calculation reads', () => {
        const theme = createTheme({ palette: { mode: 'dark', primary: { main: '#1976d2' } } });
        (theme.palette.primary as { main: string }).main = 'var(--host-primary)';
        const accent = accentColors(theme);
        expect(contrastOrThrow(accent.text, accent.surface)).toBeGreaterThanOrEqual(AA);
    });
});

describe('Neutralstufe: the quiet parts take a light primary hue (ADR-0124 Nachtrag 2 2026-11-27)', () => {
    /** Lines against the card. */
    const LINE = 2;
    /** Scale ticks against the card (graphical objects). */
    const TICK = 3;

    const hosts: [string, Theme][] = [
        ['vis-2 modern dark', modern('dark')],
        ['vis-2 modern light', modern('light')],
        ['MUI default dark', createTheme({ palette: { mode: 'dark' } })],
        ['MUI default light', createTheme({ palette: { mode: 'light' } })],
    ];
    const users: [string, UserTheme][] = [
        ['no user theme', {}],
        ...THEME_PRESETS.map((preset): [string, UserTheme] => [`preset ${preset.id}`, preset.theme]),
        ['pale primary, light', { palette: { mode: 'light', primary: { main: '#e8f4ff' } } }],
        ['deep primary, dark', { palette: { mode: 'dark', primary: { main: '#06061a' } } }],
        [
            'pale primary on a lifted paper, dark',
            { palette: { mode: 'dark', primary: { main: '#d4d4d8' }, background: { paper: '#232326' } } },
        ],
        [
            'a light dark paper with a bright primary, dark',
            {
                palette: {
                    mode: 'dark',
                    primary: { main: '#4aa8ff' },
                    background: { paper: '#2c2c2e' },
                    text: { primary: '#f5f5f7', secondary: '#d1d1d6' },
                },
            },
        ],
    ];
    const cases = hosts.flatMap(([hostName, host]) =>
        users.map(([userName, user]) => ({ name: `${hostName} + ${userName}`, theme: resolve(host, user) })),
    );

    it.each(cases)('$name: line ≥ 2:1, tick ≥ 3:1, label ≥ 4.5:1 on every card, labels also on a pill', ({ theme }) => {
        const neutral = neutralColors(theme);
        for (const card of cards(theme)) {
            expect(contrastOrThrow(neutral.line, card)).toBeGreaterThanOrEqual(LINE);
            expect(contrastOrThrow(neutral.tick, card)).toBeGreaterThanOrEqual(TICK);
            expect(contrastOrThrow(neutral.label, card)).toBeGreaterThanOrEqual(AA);
            expect(contrastOrThrow(neutral.label, over(card, neutral.surface))).toBeGreaterThanOrEqual(AA);
            expect(contrastOrThrow(neutral.label, over(card, neutral.hover))).toBeGreaterThanOrEqual(AA);
        }
    });

    /** The Erhöhte Fläche against the surface beneath (ADR-0124 Nachtrag 2026-11-29 design review). */
    const RAISED = 1.3;
    /** The Haarlinie against the surface beneath. */
    const HAIRLINE = 1.5;
    /** A hover against its resting surface: one step stronger. */
    const HOVER_STEP = 1.1;
    /**
     * How far above its threshold a translucent level may lie on the card where it stands off most. One
     * tint over cards of different lightness cannot meet the threshold exactly on each: the contrast
     * ratio grows as the card darkens, so on the plain dark paper it lies up to about 1.2 times above
     * the threshold it meets on the lightest card (vis-2 modern dark: surface 1.48:1; with a deep
     * primary: Haarlinie 1.78:1, the second level over the hovered first 1.57:1 — it meets its
     * threshold over four surfaces, two cards with the first at rest and hovered). An opaque level
     * stepped against the lightest card lay 1.67 times above it (2.17:1 on the plain modern dark
     * paper), hence translucent, close to the threshold (ADR-0124 Nachtrag 2026-11-29 design review,
     * no. 1).
     */
    const CEILING = 1.21;
    /**
     * How close above 4.5:1 a level that gave up standoff for its text leaves white (dark) or black
     * (light): it steps back in small steps, so it lands just above.
     */
    const TEXT_ROOM_CEILING = 1.05;
    /** Whether a colour is opaque: no alpha, or alpha 1. */
    const opaque = (color: string): boolean => (decomposeColor(color).values[3] ?? 1) === 1;
    /** Whether a colour is translucent: an alpha below 1. */
    const translucent = (color: string): boolean => (decomposeColor(color).values[3] ?? 1) < 1;
    /** One card and every level as drawn over it, opaque. */
    interface Places {
        card: string;
        first: string;
        firstHover: string;
        second: string;
        secondHover: string;
        /**
         * The second level at rest over the hovered first: a pointer on the Stepper-Leiste's middle hits
         * the entry card's tap surface, and the card takes its hover beneath the bar.
         */
        secondOnHover: string;
        hairline: string;
    }
    const placesOf = (theme: Theme): Places[] => {
        const { raised } = neutralColors(theme);
        return cards(theme).map(card => {
            const first = over(card, raised.first.surface);
            const second = over(first, raised.second.surface);
            return {
                card,
                first,
                firstHover: over(card, raised.first.hover),
                second,
                secondHover: over(first, raised.second.hover),
                secondOnHover: over(over(card, raised.first.hover), raised.second.surface),
                hairline: over(card, neutralColors(theme).hairline),
            };
        });
    };

    it.each(cases)(
        '$name: translucent Erhöhte Fläche ≥ 1.3:1 over every card, its second level ≥ 1.3:1 over the first, Haarlinie ≥ 1.5:1, hovers a step stronger',
        ({ theme }) => {
            const { raised, hairline } = neutralColors(theme);
            const { first, second } = raised;
            for (const color of [first.surface, first.hover, second.surface, second.hover, hairline]) {
                expect(translucent(color), color).toBe(true);
            }
            // Text wins (ADR-0124 decision 3): where not even white (dark) or black (light) would read 4.5:1
            // on the second level at its full standoff — a light paper in dark mode under MUI's strongest
            // card overlay —, the level stands off only as far as that text reads: it leaves it just 4.5:1.
            const extreme = theme.palette.mode === 'dark' ? '#fff' : '#000';
            const textRoom = Math.min(
                ...placesOf(theme).flatMap(place =>
                    [place.second, place.secondHover, place.secondOnHover].map(surface =>
                        contrastOrThrow(extreme, surface),
                    ),
                ),
            );
            const yielded = textRoom < AA * TEXT_ROOM_CEILING;
            if (yielded) {
                expect(textRoom).toBeGreaterThanOrEqual(AA);
            }
            for (const place of placesOf(theme)) {
                expect(contrastOrThrow(place.first, place.card)).toBeGreaterThanOrEqual(RAISED);
                expect(contrastOrThrow(place.firstHover, place.card)).toBeGreaterThanOrEqual(RAISED);
                expect(contrastOrThrow(place.hairline, place.card)).toBeGreaterThanOrEqual(HAIRLINE);
                expect(contrastOrThrow(place.firstHover, place.first)).toBeGreaterThanOrEqual(HOVER_STEP);
                if (!yielded) {
                    expect(contrastOrThrow(place.second, place.first)).toBeGreaterThanOrEqual(RAISED);
                    // The first level beneath at rest or hovered: the second stands off both.
                    expect(contrastOrThrow(place.secondOnHover, place.firstHover)).toBeGreaterThanOrEqual(RAISED);
                    expect(contrastOrThrow(place.secondHover, place.second)).toBeGreaterThanOrEqual(HOVER_STEP);
                }
            }
        },
    );

    it.each(cases)(
        '$name: no level lies far above its threshold on any card, also not on the plain dark paper',
        ({ theme }) => {
            for (const place of placesOf(theme)) {
                expect(contrastOrThrow(place.first, place.card)).toBeLessThanOrEqual(RAISED * CEILING);
                // The second level meets its threshold over the hovered first, the lighter (dark) or darker
                // (light) of the two it may lie on; over the resting first it lies a hover step further off.
                expect(contrastOrThrow(place.secondOnHover, place.firstHover)).toBeLessThanOrEqual(RAISED * CEILING);
                expect(contrastOrThrow(place.hairline, place.card)).toBeLessThanOrEqual(HAIRLINE * CEILING);
            }
        },
    );

    it.each(cases)(
        '$name: every level lies lighter than the one beneath in dark mode, darker in light mode',
        ({ theme }) => {
            const sign = theme.palette.mode === 'dark' ? 1 : -1;
            /** Whether `color` lies on the mode's side of `beneath`. */
            const above = (color: string, beneath: string): boolean =>
                sign * (luminanceOrThrow(color) - luminanceOrThrow(beneath)) > 0;
            for (const place of placesOf(theme)) {
                expect(above(place.first, place.card)).toBe(true);
                expect(above(place.hairline, place.card)).toBe(true);
                expect(above(place.firstHover, place.first)).toBe(true);
                expect(above(place.second, place.first)).toBe(true);
                expect(above(place.secondOnHover, place.firstHover)).toBe(true);
                expect(above(place.secondHover, place.second)).toBe(true);
                // The Haarlinie stands out of the card further than the surface it edges.
                expect(above(place.hairline, place.first)).toBe(true);
            }
        },
    );

    it.each(cases)(
        '$name: each level of the Erhöhte Fläche carries its own label, ≥ 4.5:1 on its surface and its hover over every card',
        ({ theme }) => {
            const { raised } = neutralColors(theme);
            expect(opaque(raised.first.label), raised.first.label).toBe(true);
            expect(opaque(raised.second.label), raised.second.label).toBe(true);
            for (const place of placesOf(theme)) {
                for (const surface of [place.first, place.firstHover]) {
                    expect(contrastOrThrow(raised.first.label, surface)).toBeGreaterThanOrEqual(AA);
                }
                for (const surface of [place.second, place.secondHover, place.secondOnHover]) {
                    expect(contrastOrThrow(raised.second.label, surface)).toBeGreaterThanOrEqual(AA);
                }
            }
        },
    );

    it.each(cases)(
        '$name: each level of the Erhöhte Fläche carries its own line (pill borders, field outlines), ≥ 2:1 on its surface and its hover over every card',
        ({ theme }) => {
            const { raised } = neutralColors(theme);
            expect(opaque(raised.first.line), raised.first.line).toBe(true);
            expect(opaque(raised.second.line), raised.second.line).toBe(true);
            for (const place of placesOf(theme)) {
                for (const surface of [place.first, place.firstHover]) {
                    expect(contrastOrThrow(raised.first.line, surface)).toBeGreaterThanOrEqual(LINE);
                }
                for (const surface of [place.second, place.secondHover, place.secondOnHover]) {
                    expect(contrastOrThrow(raised.second.line, surface)).toBeGreaterThanOrEqual(LINE);
                }
            }
        },
    );

    it.each(cases)(
        '$name: a bare Bedienakzent sign on the second level (the Stepper-Leiste) ≥ 4.5:1 at rest and hovered, also on a hovered card',
        ({ theme }) => {
            const { raised } = neutralColors(theme);
            const sign = accentOnRaised(theme, 'second');
            expect(opaque(sign), sign).toBe(true);
            for (const card of cards(theme)) {
                const first = over(card, raised.first.surface);
                // One pointer: on a sign it hovers the area around it, on the bar's middle the card beneath.
                const bars = [
                    over(first, raised.second.surface),
                    over(first, raised.second.hover),
                    over(over(card, raised.first.hover), raised.second.surface),
                ];
                for (const bar of bars) {
                    expect(contrastOrThrow(sign, bar)).toBeGreaterThanOrEqual(AA);
                }
            }
        },
    );

    it('keeps the Bedienakzent’s hue for the bare sign: blue for the vis-2 modern blue primary, in both modes', () => {
        for (const mode of ['dark', 'light'] as const) {
            const [r, g, b] = channels(accentOnRaised(resolve(modern(mode)), 'second'));
            expect(b, mode).toBeGreaterThan(r);
            expect(b, mode).toBeGreaterThan(g);
        }
    });

    describe('Werttext on the Erhöhte Fläche: stepped until it loses no contrast against the paper, never above 4.5:1', () => {
        /** Werttext sources: the theme text colour, a vis-2 red, a readable dark grey, a pale and a deep colour. */
        const sources = (theme: Theme): string[] => [
            theme.palette.text.primary,
            'rgb(213, 21, 21)',
            'rgb(33, 33, 33)',
            '#e8f4ff',
            '#06061a',
        ];
        /** The Werttext's own contrast on the widget's paper. */
        const onPaper = (theme: Theme, color: string): number =>
            contrastOrThrow(over(cards(theme)[0], color), cards(theme)[0]);

        it.each(cases)('$name: on each level at rest and hovered over every card', ({ theme }) => {
            for (const source of sources(theme)) {
                const target = Math.min(AA, onPaper(theme, source));
                const first = werttextOn(theme, source, 'first');
                const second = werttextOn(theme, source, 'second');
                for (const place of placesOf(theme)) {
                    for (const surface of [place.first, place.firstHover]) {
                        expect(
                            contrastOrThrow(over(surface, first), surface),
                            `${source} on ${surface}`,
                        ).toBeGreaterThanOrEqual(target);
                    }
                    for (const surface of [place.second, place.secondHover, place.secondOnHover]) {
                        expect(
                            contrastOrThrow(over(surface, second), surface),
                            `${source} on ${surface}`,
                        ).toBeGreaterThanOrEqual(target);
                    }
                }
            }
        });

        it('keeps a Werttext that already holds: rgb(33, 33, 33) stays itself on the light levels', () => {
            const theme = resolve(modern('light'));
            expect(werttextOn(theme, 'rgb(33, 33, 33)', 'first')).toBe('rgb(33, 33, 33)');
            expect(werttextOn(theme, 'rgb(33, 33, 33)', 'second')).toBe('rgb(33, 33, 33)');
        });

        it("darkens the vis-2 modern light primary text in light mode and lightens the dark one's in dark mode", () => {
            const light = resolve(modern('light'));
            const dark = resolve(modern('dark'));
            const lightText = light.palette.text.primary;
            const darkText = dark.palette.text.primary;
            expect(luminanceOrThrow(werttextOn(light, lightText, 'first'))).toBeLessThan(luminanceOrThrow(lightText));
            expect(luminanceOrThrow(werttextOn(dark, darkText, 'first'))).toBeGreaterThan(luminanceOrThrow(darkText));
        });

        it('takes the theme text colour without a widget colour and leaves a colour no calculation reads as it is', () => {
            const theme = resolve(modern('dark'));
            expect(werttextOn(theme, undefined, 'first')).toBe(werttextOn(theme, theme.palette.text.primary, 'first'));
            expect(werttextOn(theme, 'var(--host-text)', 'first')).toBe('var(--host-text)');
        });
    });

    describe('a Tönung or the Bedienakzent on the Erhöhte Fläche: laid over the level, not over the paper', () => {
        /** The tones drawn as a tint (a filled Störung is opaque). */
        const TINTED = ['neutral', 'heizt', 'kühl', 'hinweis'] as const;
        /** The first level beneath, at rest and hovered (an entry card under the pointer), over every card. */
        const firstLevels = (theme: Theme): string[] =>
            placesOf(theme).flatMap(place => [place.first, place.firstHover]);
        /** Whether `color` lies on the mode's side of `beneath` or on it: never darker in dark mode, never lighter in light mode. */
        const notBelow = (theme: Theme, color: string, beneath: string): boolean =>
            (theme.palette.mode === 'dark' ? 1 : -1) * (luminanceOrThrow(color) - luminanceOrThrow(beneath)) >= 0;

        it.each(cases)(
            '$name: a tinted chip or Hinweiszeile never lies darker (dark) or lighter (light) than the level, its text ≥ 4.5:1 on it and on the bare level',
            ({ theme }) => {
                for (const tone of TINTED) {
                    const colors = toneColors(theme, tone, 'first');
                    expect(translucent(colors.surface), `${tone}: ${colors.surface}`).toBe(true);
                    expect(opaque(colors.text), colors.text).toBe(true);
                    for (const level of firstLevels(theme)) {
                        const drawn = over(level, colors.surface);
                        expect(notBelow(theme, drawn, level), `${tone} ${drawn} on ${level}`).toBe(true);
                        expect(contrastOrThrow(colors.text, drawn), `${tone} on ${level}`).toBeGreaterThanOrEqual(AA);
                        expect(contrastOrThrow(colors.text, level), `${tone} on ${level}`).toBeGreaterThanOrEqual(AA);
                    }
                }
            },
        );

        it.each(cases)('$name: a filled Störung keeps its opaque slot colour on a level', ({ theme }) => {
            expect(toneColors(theme, 'störung', 'first')).toEqual(toneColors(theme, 'störung'));
        });

        it.each(cases)(
            '$name: an accent surface (selected zone button, round ± on the detail bar) never lies below the level, its hover a step further, text ≥ 4.5:1 on both, line ≥ 3:1 on the level',
            ({ theme }) => {
                const accent = accentColors(theme, 'first');
                expect(translucent(accent.surface), accent.surface).toBe(true);
                expect(translucent(accent.hover), accent.hover).toBe(true);
                for (const level of firstLevels(theme)) {
                    const rest = over(level, accent.surface);
                    expect(notBelow(theme, rest, level), `${rest} on ${level}`).toBe(true);
                    expect(contrastOrThrow(accent.text, rest)).toBeGreaterThanOrEqual(AA);
                    expect(contrastOrThrow(accent.line, level)).toBeGreaterThanOrEqual(3);
                }
                // One pointer: on the accent part it hovers the part, not the level beneath.
                for (const { first } of placesOf(theme)) {
                    const rest = over(first, accent.surface);
                    const hover = over(first, accent.hover);
                    expect(notBelow(theme, hover, rest), `${hover} over ${rest}`).toBe(true);
                    expect(luminanceOrThrow(hover)).not.toBe(luminanceOrThrow(rest));
                    expect(contrastOrThrow(accent.text, hover)).toBeGreaterThanOrEqual(AA);
                }
            },
        );

        it.each(cases)(
            '$name: the accent stacked on the first level (the selected zone button) draws as the two laid one over the other',
            ({ theme }) => {
                const { first } = neutralColors(theme).raised;
                const accent = accentColors(theme, 'first');
                for (const tint of [accent.surface, accent.hover]) {
                    const stacked = stackedTint(first.surface, tint);
                    for (const place of placesOf(theme)) {
                        const once = channels(over(place.card, stacked));
                        const twice = channels(over(place.first, tint));
                        once.forEach((channel, index) =>
                            expect(Math.abs(channel - twice[index])).toBeLessThanOrEqual(1),
                        );
                    }
                }
            },
        );

        it('vis-2 modern dark: the Hinweis tint and the accent surface sank below the entry card as holes; laid over it they lie lighter', () => {
            const theme = resolve(modern('dark'));
            const level = placesOf(theme)[0].first;
            // Mixed against the paper (as on the card): darker than the level they lie on.
            expect(luminanceOrThrow(toneColors(theme, 'hinweis').surface)).toBeLessThan(luminanceOrThrow(level));
            expect(luminanceOrThrow(accentColors(theme).surface)).toBeLessThan(luminanceOrThrow(level));
            // Mixed over the level: lighter, and the Hinweis text keeps 4.5:1 (on the paper's tint it fell to 3.9:1 on the level).
            const hinweis = toneColors(theme, 'hinweis', 'first');
            expect(luminanceOrThrow(over(level, hinweis.surface))).toBeGreaterThan(luminanceOrThrow(level));
            expect(luminanceOrThrow(over(level, accentColors(theme, 'first').surface))).toBeGreaterThan(
                luminanceOrThrow(level),
            );
            expect(contrastOrThrow(toneColors(theme, 'hinweis').text, level)).toBeLessThan(AA);
            expect(contrastOrThrow(hinweis.text, over(level, hinweis.surface))).toBeGreaterThanOrEqual(AA);
        });

        it('leaves the tones and the accent on the card as they were', () => {
            const theme = resolve(modern('dark'));
            expect(toneColors(theme, 'hinweis').surface).toBe('rgb(52, 35, 44)');
            expect(toneColors(theme, 'hinweis', undefined)).toEqual(toneColors(theme, 'hinweis'));
            expect(accentColors(theme, undefined)).toEqual(accentColors(theme));
        });
    });

    it('keeps the label on the card as it was: the vis-2 modern dark label stays rgb(157, 178, 205)', () => {
        // Measured before the Erhöhte Fläche (dev 48ccb678): a label on the card is not stepped against a level it does not lie on.
        expect(neutralColors(resolve(modern('dark'))).label).toBe('rgb(157, 178, 205)');
        expect(neutralColors(resolve(modern('light'))).label).toBe('rgb(77, 108, 146)');
    });

    it("lifts the default theme's line out of the card: modernDark's navy divider lay below it at 1.1:1", () => {
        const theme = resolve(modern('dark'));
        const { line } = neutralColors(theme);
        expect(contrastOrThrow(theme.palette.divider, cards(theme)[0])).toBeLessThan(LINE);
        for (const card of cards(theme)) {
            expect(contrastOrThrow(line, card)).toBeGreaterThanOrEqual(LINE);
        }
    });

    it("carries the primary hue: Smaragd's quiet parts and surfaces lean green, Bernstein's warm", () => {
        const preset = (id: string): UserTheme => THEME_PRESETS.find(entry => entry.id === id)!.theme;
        const green = neutralColors(resolve(modern('dark'), preset('smaragd')));
        for (const color of [green.line, green.tick, green.label, green.raised.first.surface, green.hairline]) {
            const [r, g, b] = channels(color);
            expect(g).toBeGreaterThan(r);
            expect(g).toBeGreaterThan(b);
        }
        const warm = neutralColors(resolve(modern('dark'), preset('bernstein')));
        for (const color of [warm.line, warm.tick, warm.label, warm.raised.first.surface, warm.hairline]) {
            const [r, , b] = channels(color);
            expect(r).toBeGreaterThan(b);
        }
    });

    it('lays a faint translucent primary on an inactive pill, the hover a step stronger', () => {
        const theme = resolve(modern('dark'), { palette: { primary: { main: '#ff0000' } } });
        const neutral = neutralColors(theme);
        const [r, g, b, alpha] = decomposeColor(neutral.surface).values;
        expect([r, g, b]).toEqual([255, 0, 0]);
        expect(alpha).toBeGreaterThan(0);
        expect(alpha).toBeLessThan(0.1);
        expect(decomposeColor(neutral.hover).values[3]).toBeGreaterThan(alpha!);
    });

    it('stays readable instead of throwing on colours no calculation reads', () => {
        const theme = createTheme({ palette: { mode: 'dark' } });
        (theme.palette.primary as { main: string }).main = 'var(--host-primary)';
        (theme.palette.text as { secondary: string }).secondary = 'var(--host-text)';
        const neutral = neutralColors(theme);
        expect(contrastOrThrow(neutral.label, theme.palette.background.paper)).toBeGreaterThanOrEqual(AA);
    });
});

describe('every card as it paints: the Neutralstufe and the Bedienakzent line hold on a Theme-Verlauf, in the Mini-Dialog and on their tint (ADR-0124 Nachtrag 2026-12-08)', () => {
    /** Lines against the card. */
    const LINE = 2;
    /** Ticks and the Bedienakzent's line (graphical objects). */
    const GRAPHIC = 3;
    /** MUI's white overlay on a dark dialog paper (elevation 24): `getOverlayAlpha(24)`. */
    const DIALOG_OVERLAY = 0.165;

    it('measures the dialog overlay MUI draws', () => {
        expect(getOverlayAlpha(24)).toBe(DIALOG_OVERLAY);
    });

    /**
     * Every card beyond the plain paper as it paints, opaque: each stop of a Theme-Verlauf (in dark mode also
     * under the strongest card overlay) and the Mini-Dialog's paper (in dark mode under the dialog overlay).
     */
    const paintedBeyond = (theme: Theme): string[] => {
        const paint = surfacePaintOf(theme, 'paper');
        // A translucent stop shows what lies beneath the card: only the opaque stops count.
        const stops = (readGradient(paint)?.stops ?? []).flatMap(({ channels }) =>
            channels?.alpha === 1 ? [`rgb(${channels.r}, ${channels.g}, ${channels.b})`] : [],
        );
        const dark = theme.palette.mode === 'dark';
        const paper = cards(theme)[0];
        return [
            ...(dark ? stops.flatMap(stop => [stop, over(stop, 'rgb(255, 255, 255)', MAX_OVERLAY)]) : stops),
            dark ? over(paper, 'rgb(255, 255, 255)', DIALOG_OVERLAY) : paper,
        ];
    };

    const hosts: [string, Theme][] = [
        ['vis-2 modern dark', modern('dark')],
        ['vis-2 modern light', modern('light')],
        ['MUI default dark', createTheme({ palette: { mode: 'dark' } })],
        ['MUI default light', createTheme({ palette: { mode: 'light' } })],
    ];
    const users: [string, UserTheme][] = [
        ['no user theme', {}],
        ...THEME_PRESETS.map((preset): [string, UserTheme] => [`preset ${preset.id}`, preset.theme]),
        // vis-2's own light theme without a Collection-Theme: its primary held 3.2:1 on the paper, 2.89:1 on its tint.
        ['the vis-2 light primary #3399CC', { palette: { mode: 'light', primary: { main: '#3399cc' } } }],
        ['pale primary, light', { palette: { mode: 'light', primary: { main: '#e8f4ff' } } }],
        ['deep primary, dark', { palette: { mode: 'dark', primary: { main: '#06061a' } } }],
    ];
    const cases = hosts.flatMap(([hostName, host]) =>
        users.map(([userName, user]) => ({ name: `${hostName} + ${userName}`, theme: resolve(host, user) })),
    );

    it.each(cases)(
        '$name: line ≥ 2:1 and tick ≥ 3:1 on every stop of a Theme-Verlauf and on the Mini-Dialog paper',
        ({ theme }) => {
            const { line, tick } = neutralColors(theme);
            for (const card of [...cards(theme), ...paintedBeyond(theme)]) {
                expect(contrastOrThrow(line, card), `line on ${card}`).toBeGreaterThanOrEqual(LINE);
                expect(contrastOrThrow(tick, card), `tick on ${card}`).toBeGreaterThanOrEqual(GRAPHIC);
            }
        },
    );

    it.each(cases)(
        '$name: the Bedienakzent line ≥ 3:1 on every card as it paints, on the Mini-Dialog paper and on its own tint',
        ({ theme }) => {
            const accent = accentColors(theme);
            for (const card of [...cards(theme), ...paintedBeyond(theme), accent.surface]) {
                expect(contrastOrThrow(accent.line, card), `line on ${card}`).toBeGreaterThanOrEqual(GRAPHIC);
            }
        },
    );

    it('counts the opaque stops of a Theme-Verlauf with a translucent stop: the translucent stop drops only itself', () => {
        const sunset = THEME_PRESETS.find(preset => preset.id === 'sunset')!.theme;
        const theme = resolve(modern('dark'), {
            ...sunset,
            surfaceGradient: { paper: 'linear-gradient(160deg, #5a3a34 0%, #29141c 50%, rgba(33, 18, 38, 0.5) 100%)' },
        });
        // The opaque stops as written, in dark mode also under the strongest card overlay.
        const opaqueStops = ['rgb(90, 58, 52)', 'rgb(41, 20, 28)'].flatMap(stop => [
            stop,
            over(stop, 'rgb(255, 255, 255)', MAX_OVERLAY),
        ]);
        const { line, tick } = neutralColors(theme);
        const accent = accentColors(theme);
        for (const stop of opaqueStops) {
            expect(contrastOrThrow(line, stop), `line on ${stop}`).toBeGreaterThanOrEqual(LINE);
            expect(contrastOrThrow(tick, stop), `tick on ${stop}`).toBeGreaterThanOrEqual(GRAPHIC);
            expect(contrastOrThrow(accent.line, stop), `accent line on ${stop}`).toBeGreaterThanOrEqual(GRAPHIC);
        }
    });

    it('keeps every colour that already held bit for bit: the light themes without a Theme-Verlauf, Perlmutt and the lines of the levels', () => {
        // Measured before the stepping counted the cards as they paint (dev c8bd7efa).
        const light = neutralColors(resolve(modern('light')));
        expect([light.line, light.tick, light.raised.first.line]).toEqual([
            'rgb(170, 184, 203)',
            'rgb(127, 149, 177)',
            'rgb(139, 150, 166)',
        ]);
        expect(accentColors(resolve(modern('light'))).line).toBe('rgb(19, 123, 248)');
        // A level's line that held stays as well, where the line on the card moves (vis-2 modern dark).
        const dark = neutralColors(resolve(modern('dark'))).raised;
        expect([dark.first.line, dark.second.line]).toEqual(['rgb(119, 138, 163)', 'rgb(153, 167, 186)']);
        const perlmutt = resolve(modern('light'), THEME_PRESETS.find(preset => preset.id === 'perlmutt')!.theme);
        expect([neutralColors(perlmutt).line, neutralColors(perlmutt).tick, accentColors(perlmutt).line]).toEqual([
            'rgb(172, 168, 198)',
            'rgb(137, 132, 171)',
            'rgb(79, 70, 229)',
        ]);
    });
});

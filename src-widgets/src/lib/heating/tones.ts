/**
 * Heating tones: the one place that turns a Tönung into colours (ADR-0124).
 *
 * @module lib/heating/tones
 * @remarks
 * Chip, status sign and hint line name only the tone; which palette slot, which mode and which
 * contrast step stay in here. Source is the resolved collection theme's palette only (cascade
 * Theme Studio → vis-2 theme → MUI default, ADR-0004/ADR-0078): Störung and Hinweis take `error`
 * (Meldungsfarbe), kühl `info`, neutral and heizt the secondary text colour, all on the paper —
 * heizt is a neutral capsule, set apart from neutral by its shape (the chip draws neutral without a
 * capsule), and `warning` is read nowhere (ADR-0124 Nachtrag 2026-11-29 „the warm tone leaves the
 * family“). No theme key, no colour field, nothing in widget data.
 *
 * - **Capsule** (heizt): stepped like the Erhöhte Fläche — a translucent tint of the slot colour whose
 *   alpha is raised until, over every surface the chip may lie on, it stands 1.3:1 off it; its text
 *   4.5:1 on it. On a level, where the two cannot both hold in a dark theme (the second level; with a
 *   light paper the first already), the text wins and the capsule takes the tint below.
 *
 * - **Filled** (Störung): the slot colour as surface, black or white text, whichever contrasts more.
 * - **Tinted** (Hinweis, kühl, neutral): the slot colour at alpha 0.16 (dark) / 0.10
 *   (light) on the paper; the text is the slot colour, lightened on a dark surface and darkened
 *   on a light one in small steps until it reaches 4.5:1 — at the end of the steps it is white
 *   or black, so every theme colour stays readable.
 *
 * The **Bedienakzent** (ADR-0124 Nachtrag 2026-11-27) is built the same way from the theme's
 * primary colour: what a user sets or chooses — the set-point ring, the lit pill, the ± keys, the
 * Kartenkopf symbol — takes it, never a tone, so it reads the same in every state. The arc takes
 * the primary itself, stepped until 3:1 on the paper (a graphical object); surfaces take its tint,
 * the hover a step stronger; a sign or text on them is stepped until 4.5:1 on both.
 *
 * The **Neutralstufe** (ADR-0124 Nachtrag 2 2026-11-27) gives the quiet parts — lines, the scale,
 * labels, the resting pills — a light primary hue: the secondary text colour on the paper with a
 * fifth of the primary mixed in. Lines are stepped until 2:1, ticks until 3:1, labels until 4.5:1,
 * each on every card the widget may stand on (in dark mode MUI lightens an elevated card by up to
 * 0.16 white) and the labels on the resting pill surface and its hover as well.
 *
 * The **Erhöhte Fläche** and its **Haarlinie** (ADR-0124 Nachtrag 2026-11-29 design review) are two
 * more shades of the Neutralstufe, built from the same hue as a translucent tint whose alpha is
 * stepped until, drawn over every card, it stands 1.3:1 off it (`raised.first`: entry card, zone
 * button, detail bar, tracks), again 1.3:1 off that level at rest and hovered over every card
 * (`raised.second`: the Stepper-Leiste on an entry card), each hover 1.1:1 off its rest; the
 * Haarlinie (`hairline`) 1.5:1 off every card. Translucent, they keep their distance to the card they
 * lie on nearly constant (ADR-0124 Nachtrag 2026-11-29 design review, no. 1: an opaque level stepped
 * against the lightest card lay at 2.17:1 on the plain dark paper). They lie lighter than what is
 * beneath in dark mode, darker in light mode. Each level carries its own opaque label, 4.5:1 on its
 * surface and hover over every card. Text wins (ADR-0124 decision 3): where not even white (dark) or
 * black (light) would read 4.5:1 on a level at its full standoff — a light paper in dark mode under
 * MUI's strongest card overlay —, the level stands off only as far as that text still reads. A Tönung
 * or the Bedienakzent lying on a level is mixed over that level, not against the paper
 * (`toneColors` / `accentColors` with the level); where its tint leaves no text 4.5:1, the tint
 * colour steps back towards the level.
 *
 * Every other returned colour is opaque, so the contrast holds whatever lies beneath the surface —
 * except the Neutralstufe's pill surface and hover (a faint translucent primary that takes on the
 * card it lies on; the labels on it are checked against every card beneath) and the tints of a tone
 * or the accent on a level (checked against the level over every card).
 * Every contrast is measured with the Kontrastprüfung (`lib/theme/contrast`), the collection's one
 * WCAG 2.2 rule, unrounded; the stepping and its thresholds stay in here. Under the Flächenmaterial
 * Glas every text — labels, tone and accent texts, signs, Werttexte — is stepped over the glass card at
 * its worst as well (the inner tint over the glass drawn over pure black and pure white, both darkened
 * under dark glass, as the AA gate measures text under Glas, ADR-0126 no. 3), there to 3:1 — text on
 * glass (ADR-0126 addendum 2026-12-01) — instead of 4.5:1; levels, lines and the arc keep their
 * contrast to the opaque cards.
 * Pure and component-free, each derivation computed once per theme object; never throws on an
 * unreadable theme colour.
 */

import { darken, lighten } from '@mui/material/styles';
import type { Theme } from '@mui/material/styles';

import { channelsOf, solidOf } from '../helper/colorDerivation';
import { TEXT_ON_GLASS, glassMixes, solidLuminance, solidMix, solidRatio, translucentMix } from '../theme/contrast';
import { surfacePaintOf } from '../theme/surfaceGradient';
import { GLASS_INNER_TINT, surfaceMaterialOf } from '../theme/surfaceMaterial';

/** The five tones of the heating family. */
export type HeatingTone = 'neutral' | 'heizt' | 'kühl' | 'störung' | 'hinweis';

/** Every tone, in display order. */
export const HEATING_TONES: readonly HeatingTone[] = ['neutral', 'heizt', 'kühl', 'störung', 'hinweis'];

/** The colours of one tone. */
export interface ToneColors {
    /**
     * Surface colour (chip, hint line, filled sign): opaque on the widget's card and for a filled
     * Störung, translucent on a level of the Erhöhte Fläche (laid over the level) and for the capsule of
     * heizt everywhere (laid over the card or the level).
     */
    surface: string;
    /** Opaque text colour, at least 4.5:1 on `surface`. */
    text: string;
    /** The sign the tone carries: the warning triangle for a Meldung (Störung, Hinweis). */
    mark: 'triangle' | null;
}

/** WCAG AA for normal text — the chips' 12 px text. */
const MIN_CONTRAST = 4.5;

/** WCAG AA for graphical objects — the ring's arc against the card, a valve fill against its track. */
export const MIN_GRAPHIC_CONTRAST = 3;

/** How much stronger the hover tint of an accent surface is than its rest tint. */
const HOVER_TINT_FACTOR = 1.75;

/** WCAG 2:1 for the quiet lines (pill borders, the readings bar's rule) against the card. */
const MIN_LINE_CONTRAST = 2;

/** Share of the primary colour mixed into the Neutralstufe's secondary text colour. */
const NEUTRAL_HUE_SHARE = 0.2;

/** Alpha of the Neutralstufe's translucent pill surface, per mode. */
const NEUTRAL_SURFACE_ALPHA = { dark: 0.06, light: 0.05 } as const;

/** The Erhöhte Fläche against the surface beneath it, per level (ADR-0124 Nachtrag 2026-11-29 design review). */
const MIN_RAISED_CONTRAST = 1.3;

/** The Haarlinie, the quiet edge of a raised card or button, against the surface beneath it. */
const MIN_HAIRLINE_CONTRAST = 1.5;

/** A raised level's hover against its resting surface: one step stronger. */
const MIN_RAISED_HOVER_CONTRAST = 1.1;

/** Step of the alpha of the Erhöhte Fläche's and the Haarlinie's tint, small to land close to the threshold. */
const RAISED_ALPHA_STEP = 0.005;

/** Start alpha of a quiet line or tick over the paper, raised until it reaches its contrast. */
const NEUTRAL_LINE_START = 0.2;

/** The strongest white overlay MUI lays on a dark elevated card (elevation 24). */
const MAX_CARD_OVERLAY = 0.16;

/** Alpha of the tint on the paper, per mode (start values of the design). */
const TINT_ALPHA = { dark: 0.16, light: 0.1 } as const;

/** Step of the lighten/darken coefficient on the way to AA. */
const CONTRAST_STEP = 0.02;

/** Step by which a level of the Erhöhte Fläche gives up its standoff where its text would not read. */
const STANDOFF_STEP = 0.05;

/** MUI's defaults per mode — only a never-throw guard for a colour no calculation reads. */
const FALLBACK = {
    dark: { paper: '#121212', text: 'rgba(255, 255, 255, 0.7)', primary: '#90caf9' },
    light: { paper: '#ffffff', text: 'rgba(0, 0, 0, 0.6)', primary: '#1976d2' },
} as const;

/** A colour's sRGB channels `[r, g, b]` in 0–255. */
type Rgb = readonly [number, number, number];

/** Where a translucent tint is drawn: over the opaque `under`, compared with the opaque `against`. */
interface Place {
    under: string;
    against: string;
}

/**
 * A colour as the colour helpers read it: its Repräsentative Vollfarbe (`solidOf`), when the
 * Kontrastprüfung reads its channels; none for a value no colour calculation reads.
 */
function readColor(value: unknown): string | undefined {
    const solid = typeof value === 'string' ? solidOf(value) : undefined;
    return solid !== undefined && channelsOf(solid) !== undefined ? solid : undefined;
}

/** A theme colour as {@link readColor} reads it, else `fallback`. */
function colorOf(value: unknown, fallback: string): string {
    return readColor(value) ?? fallback;
}

/** The channels of a colour this module read or built (black for none, never thrown). */
function rgbOf(color: string): Rgb {
    const { r, g, b } = channelsOf(color) ?? { r: 0, g: 0, b: 0 };
    return [r, g, b];
}

/** A colour at alpha 1, as `rgb()` of its unrounded channels: a translucent paper read as opaque ground. */
function opaqueOf(color: string): string {
    const [r, g, b] = rgbOf(color);
    return `rgb(${r}, ${g}, ${b})`;
}

/**
 * `tint` (its own alpha, times `opacity`) over the opaque `under`, as opaque `rgb()` — mixed by the
 * Kontrastprüfung (`solidMix`); both are colours this module read or built.
 */
function drawnOver(under: string, tint: string, opacity = 1): string {
    return solidMix(tint, under, opacity) ?? under;
}

/**
 * Every card a heating widget may stand on, opaque: the paper, and in dark mode also the paper under
 * MUI's strongest elevation overlay.
 */
function cardsOf(mode: 'dark' | 'light', base: string): string[] {
    const paper = drawnOver(base, base);
    return mode === 'dark' ? [paper, drawnOver(base, '#ffffff', MAX_CARD_OVERLAY)] : [paper];
}

/**
 * The Inhaltsfläche of a glass card as it may paint (ADR-0126 no. 3, 4): the inner tint over the
 * Widget-Fläche's glass at its effective opacity drawn over pure black and over pure white, both
 * darkened under dark glass — stop by stop on a Theme-Verlauf, the backdrops the AA gate measures text
 * under Glas on (`glassMixes`). Only the texts step over these as well, to 3:1 (ADR-0126 no. 3 and its
 * addendum 2026-12-01: text on glass holds 3:1 over black and white), so a text that would not read
 * there steps on, and a level gives up standoff for it (ADR-0124 decision 3);
 * levels, lines and the Bedienakzent's arc keep their contrast to the opaque cards. None on opaque
 * surfaces.
 */
function glassCardsOf(theme: Theme, mode: 'dark' | 'light'): string[] {
    const glass = surfaceMaterialOf(theme);
    if (!glass) {
        return [];
    }
    const { color, alpha } = GLASS_INNER_TINT[mode];
    return (glassMixes(surfacePaintOf(theme, 'paper'), glass.opacity, glass.brightness) ?? []).map(card =>
        drawnOver(card, color, alpha),
    );
}

/**
 * Every colour derived from a theme, per theme object and request: the derivations step in small
 * increments over every card, so each runs once per theme instead of on every render (a sign on the
 * Stepper-Leiste read the Neutralstufe twice per render). Keyed weakly by the theme object: the vis-2
 * host rebuilds the theme when a widget moves in the editor, and a rebuilt theme simply derives anew.
 * The results are shared between callers and read-only.
 */
const derived = new WeakMap<Theme, Map<string, unknown>>();

/** The colours `derive` gives for `theme` under `key`, derived on the first request only. */
function memo<T>(theme: Theme, key: string, derive: () => T): T {
    let entries = derived.get(theme);
    if (!entries) {
        entries = new Map();
        derived.set(theme, entries);
    }
    if (!entries.has(key)) {
        entries.set(key, derive());
    }
    return entries.get(key) as T;
}

/** What every derivation of a theme starts from: its mode, the never-throw fallbacks, the paper and every card. */
interface Ground {
    mode: 'dark' | 'light';
    fallback: (typeof FALLBACK)['dark' | 'light'];
    /** The paper at alpha 1, unrounded (`rgb()`). */
    base: string;
    /** Every card a heating widget may stand on ({@link cardsOf}); the first is the plain paper. */
    cards: string[];
    /**
     * What a text stands on and must hold there ({@link TextGround}): every card at 4.5:1, and under Glas
     * also the glass cards at their worst at 3:1 ({@link glassCardsOf}).
     */
    textCards: TextGround[];
}

/** The {@link Ground} of a theme. */
function groundOf(theme: Theme): Ground {
    const mode = theme.palette.mode === 'dark' ? 'dark' : 'light';
    const fallback = FALLBACK[mode];
    const base = opaqueOf(colorOf(theme.palette.background?.paper, fallback.paper));
    const cards = cardsOf(mode, base);
    const textCards = [
        ...cards.map(surface => ({ surface, minimum: MIN_CONTRAST })),
        ...glassCardsOf(theme, mode).map(surface => ({ surface, minimum: TEXT_ON_GLASS })),
    ];
    return { mode, fallback, base, cards, textCards };
}

/**
 * Every opaque surface a level of the Erhöhte Fläche shows over the given cards, under one pointer:
 * the first level at rest and hovered; the second at rest and hovered over the resting first, and at
 * rest over the hovered first — a pointer on the Stepper-Leiste's middle hits the entry card's tap
 * surface (the card takes its hover beneath the bar), on a sign it hovers the area around the sign.
 */
function backdropsOf(
    cards: readonly string[],
    raised: { first: RaisedLevel; second?: RaisedLevel },
    level: RaisedLevelName,
): string[] {
    return cards.flatMap(card => {
        const first = drawnOver(card, raised.first.surface);
        const firstHover = drawnOver(card, raised.first.hover);
        if (level === 'first' || !raised.second) {
            return [first, firstHover];
        }
        const { second } = raised;
        return [
            drawnOver(first, second.surface),
            drawnOver(first, second.hover),
            drawnOver(firstHover, second.surface),
        ];
    });
}

/**
 * Every opaque surface a level of the Erhöhte Fläche shows in the theme, over every card, at rest
 * and hovered ({@link backdropsOf}): what a colour drawn on that level is checked against — a text
 * over every card a text stands on (`textCards`).
 */
function raisedBackdrops(theme: Theme, level: RaisedLevelName): string[] {
    return backdropsOf(groundOf(theme).cards, neutralColors(theme).raised, level);
}

/** {@link raisedBackdrops} over every card a text stands on (`textCards`), each with the contrast a text must hold there. */
function raisedTextBackdrops(theme: Theme, level: RaisedLevelName): TextGround[] {
    const { raised } = neutralColors(theme);
    return groundsOver(groundOf(theme).textCards, card => backdropsOf([card], raised, level));
}

/**
 * The opaque surfaces a level of the Erhöhte Fläche shows at rest over every card a text stands on (`textCards`): beneath a part on
 * it while the pointer hovers that part — one pointer hovers one thing, a part raised above the entry
 * card's tap surface takes the pointer from the card (`lib/heating/EntrySurface`).
 */
function restingBackdrops(theme: Theme, level: RaisedLevelName): TextGround[] {
    const { raised } = neutralColors(theme);
    return groundsOver(groundOf(theme).textCards, card => {
        const first = drawnOver(card, raised.first.surface);
        return [level === 'first' ? first : drawnOver(first, raised.second.surface)];
    });
}

/**
 * The contrast of two opaque colours this module built, by the Kontrastprüfung (`solidRatio`, the one
 * WCAG 2.2 rule); 1 (none) for a colour it does not read — never thrown, unlike the test oracle's
 * `contrastOrThrow`.
 */
function contrastOrNone(a: string, b: string): number {
    return solidRatio(a, b) ?? 1;
}

/** The relative luminance of an opaque colour this module built, by the Kontrastprüfung; 0 for one it does not read, never thrown. */
function luminanceOrZero(color: string): number {
    return solidLuminance(color) ?? 0;
}

/** Black or white, whichever contrasts more with `surface`. */
function blackOrWhite(surface: string): '#000' | '#fff' {
    return contrastOrNone('#000', surface) >= contrastOrNone('#fff', surface) ? '#000' : '#fff';
}

/**
 * The colour lightened (dark surface) or darkened (light surface) in small steps until it
 * reaches `minContrast` on `surface`. The last step is white or black.
 */
function readableOn(surface: string, color: string, minContrast = MIN_CONTRAST): string {
    const towardsWhite = blackOrWhite(surface) === '#fff';
    for (let step = 0; step * CONTRAST_STEP < 1; step++) {
        const coefficient = step * CONTRAST_STEP;
        const candidate = towardsWhite ? lighten(color, coefficient) : darken(color, coefficient);
        if (contrastOrNone(candidate, surface) >= minContrast) {
            return candidate;
        }
    }
    return blackOrWhite(surface);
}

/**
 * A surface a text stands on and the contrast it must hold there: 4.5:1, on a glass card at its worst
 * 3:1 (ADR-0126 addendum 2026-12-01 "glass look") — carried along as the surface is drawn over.
 */
interface TextGround {
    surface: string;
    minimum: number;
}

/** Every surface `over` gives for each ground's surface, each keeping the ground's minimum. */
function groundsOver(grounds: readonly TextGround[], over: (surface: string) => string[]): TextGround[] {
    return grounds.flatMap(({ surface, minimum }) => over(surface).map(drawn => ({ surface: drawn, minimum })));
}

/** Each ground with `tint` drawn over it ({@link drawnOver}), keeping its minimum. */
function drawnGrounds(grounds: readonly TextGround[], tint: string, opacity = 1): TextGround[] {
    return grounds.map(({ surface, minimum }) => ({ surface: drawnOver(surface, tint, opacity), minimum }));
}

/** Whether a text colour holds on every ground its minimum. */
function readsOn(color: string, grounds: readonly TextGround[]): boolean {
    return grounds.every(({ surface, minimum }) => contrastOrNone(color, surface) >= minimum);
}

/**
 * {@link readableOnAll} for text grounds: stepped in the direction the first ground asks for until the
 * colour holds on every ground its minimum. The last step is white or black.
 */
function readableOnGrounds(grounds: readonly TextGround[], color: string): string {
    const towardsWhite = blackOrWhite(grounds[0].surface) === '#fff';
    for (let step = 0; step * CONTRAST_STEP < 1; step++) {
        const coefficient = step * CONTRAST_STEP;
        const candidate = towardsWhite ? lighten(color, coefficient) : darken(color, coefficient);
        if (readsOn(candidate, grounds)) {
            return candidate;
        }
    }
    return towardsWhite ? '#fff' : '#000';
}

/**
 * {@link readableOn} for several surfaces at once: stepped in the direction the first surface asks
 * for until the colour reaches `minContrast` on every one. The last step is white or black.
 */
function readableOnAll(surfaces: readonly string[], color: string, minContrast: number): string {
    const towardsWhite = blackOrWhite(surfaces[0]) === '#fff';
    const reaches = (candidate: string): boolean =>
        surfaces.every(surface => contrastOrNone(candidate, surface) >= minContrast);
    for (let step = 0; step * CONTRAST_STEP < 1; step++) {
        const coefficient = step * CONTRAST_STEP;
        const candidate = towardsWhite ? lighten(color, coefficient) : darken(color, coefficient);
        if (reaches(candidate)) {
            return candidate;
        }
    }
    return towardsWhite ? '#fff' : '#000';
}

/**
 * The faintest tint of `rgb` — over each place's `under`, compared with its `against` — that reaches
 * `minContrast` on the mode's side everywhere (lighter in dark mode, darker in light mode); none when
 * even the full colour does not.
 */
function faintestTint(rgb: Rgb, places: readonly Place[], minContrast: number, lighter: boolean): string | undefined {
    const [r, g, b] = rgb.map(channel => Math.round(channel));
    for (let step = 1; step * RAISED_ALPHA_STEP <= 1; step++) {
        const candidate = `rgba(${r}, ${g}, ${b}, ${Math.round(step * RAISED_ALPHA_STEP * 1000) / 1000})`;
        const reaches = places.every(({ under, against }) => {
            const drawn = drawnOver(under, candidate);
            const side = lighter
                ? luminanceOrZero(drawn) > luminanceOrZero(against)
                : luminanceOrZero(drawn) < luminanceOrZero(against);
            return side && contrastOrNone(drawn, against) >= minContrast;
        });
        if (reaches) {
            return candidate;
        }
    }
    return undefined;
}

/**
 * The stepping of the Erhöhte Fläche: a tint of `rgb` whose alpha is stepped from faint to full until it
 * reaches `minContrast` at every place on the mode's side; past the full colour, white or black as the
 * tint. The levels and the Haarlinie take it ({@link neutralColors}), and the capsule of `heizt`
 * ({@link toneColors}).
 *
 * @param rgb - The opaque hue to tint with.
 * @param places - Where the tint is drawn and what it is compared with.
 * @param minContrast - The contrast to reach at every place.
 * @param lighter - Dark mode: the tint lies lighter; light mode: darker.
 * @returns The translucent tint.
 */
function raisedTint(rgb: Rgb, places: readonly Place[], minContrast: number, lighter: boolean): string {
    return (
        faintestTint(rgb, places, minContrast, lighter) ??
        faintestTint(lighter ? [255, 255, 255] : [0, 0, 0], places, minContrast, lighter) ??
        (lighter ? '#fff' : '#000')
    );
}

/** The palette slot colour a tone derives from. */
function slotOf(theme: Theme, tone: HeatingTone): unknown {
    switch (tone) {
        case 'störung':
        case 'hinweis':
            return theme.palette.error?.main;
        case 'kühl':
            return theme.palette.info?.main;
        // heizt is a neutral capsule: no hue of its own, set apart from neutral by its capsule only
        // (ADR-0124 Nachtrag 2026-11-29 „the warm tone leaves the family“).
        case 'heizt':
        case 'neutral':
            return theme.palette.text?.secondary;
    }
}

/**
 * The tint a part lays over a translucent surface while hovered, so both together give `hover`: a
 * resting part inside the operating-mode segment over the frame's faint surface (`lib/heating/Segment`),
 * on which the Neutralstufe's label keeps 4.5:1 — the hover laid on the surface as it is would stack
 * to a stronger tint (down to 4.0:1 in a dark preset). Both are translucent tints of one colour, so
 * the rest is `1 − (1 − hover) / (1 − surface)`.
 *
 * @param surface - The surface beneath, a translucent tint (or opaque).
 * @param hover - The hover both together should give, a translucent tint of the same colour.
 * @returns The part's hover tint; the hover itself over an opaque surface.
 */
export function hoverOnSurface(surface: string, hover: string): string {
    const under = channelsOf(surface)?.alpha ?? 1;
    const tint = channelsOf(hover);
    if (under >= 1 || !tint) {
        return hover;
    }
    const alpha = Math.max(0, 1 - (1 - tint.alpha) / (1 - under));
    return `rgba(${Math.trunc(tint.r)}, ${Math.trunc(tint.g)}, ${Math.trunc(tint.b)}, ${Math.round(alpha * 10000) / 10000})`;
}

/**
 * Tints of `color` at `alphas` to lay over a level of the Erhöhte Fläche: the colour itself where every
 * tint, drawn over every surface the level shows, lies on the mode's side of it (lighter in dark mode,
 * darker in light mode), else lightened or darkened in small steps until it does — a tint never sinks
 * below the level it lies on. White or black at the end of the steps.
 *
 * @param color - The opaque colour to tint with.
 * @param alphas - One alpha per tint (rest, hover).
 * @param backdrops - Every opaque surface the level shows ({@link raisedBackdrops}).
 * @param lighter - Dark mode: the tints lie lighter; light mode: darker.
 * @returns The translucent tints, one per alpha.
 */
function tintsOver(color: string, alphas: readonly number[], backdrops: readonly string[], lighter: boolean): string[] {
    const tintsOf = (candidate: string): string[] => {
        const [r, g, b] = rgbOf(candidate).map(channel => Math.round(channel));
        return alphas.map(alpha => `rgba(${r}, ${g}, ${b}, ${Math.round(alpha * 1000) / 1000})`);
    };
    const onSide = (tints: readonly string[]): boolean =>
        tints.every(tint =>
            backdrops.every(backdrop => {
                const difference = luminanceOrZero(drawnOver(backdrop, tint)) - luminanceOrZero(backdrop);
                return lighter ? difference > 0 : difference < 0;
            }),
        );
    for (let step = 0; step * CONTRAST_STEP < 1; step++) {
        const coefficient = step * CONTRAST_STEP;
        const tints = tintsOf(lighter ? lighten(color, coefficient) : darken(color, coefficient));
        if (onSide(tints)) {
            return tints;
        }
    }
    return tintsOf(lighter ? '#fff' : '#000');
}

/**
 * Steps a tint colour back towards the level until the colours built from it read (ADR-0124
 * decision 3): darker in dark mode, lighter in light mode — the tints stay on the mode's side of the
 * level ({@link tintsOver}). Where no step reads, the colours of the unstepped colour.
 *
 * @param color - The opaque colour the tints start from.
 * @param lighter - Dark mode (the tints lie lighter than the level).
 * @param build - The colours a candidate builds, and whether they read.
 * @returns The colours of the first candidate that reads.
 */
function stepBackUntilReadable<T extends { reads: boolean }>(
    color: string,
    lighter: boolean,
    build: (candidate: string) => T,
): Omit<T, 'reads'> {
    let unstepped: Omit<T, 'reads'> | undefined;
    for (let step = 0; step * CONTRAST_STEP < 1; step++) {
        const coefficient = step * CONTRAST_STEP;
        const { reads, ...built } = build(lighter ? darken(color, coefficient) : lighten(color, coefficient));
        if (reads) {
            return built;
        }
        unstepped ??= built;
    }
    return unstepped!;
}

/**
 * Two translucent tints laid one over the other, as one translucent colour: drawn over any surface it
 * gives what `upper` over `lower` over that surface gives — mixed by the Kontrastprüfung
 * (`translucentMix`, source-over). For a part that is
 * itself a level of the Erhöhte Fläche and tinted on top of it — the selected zone button: the
 * Bedienakzent laid over the first level (`accentColors(theme, 'first')`).
 *
 * @param lower - The tint beneath (a level's surface).
 * @param upper - The tint on top.
 * @returns One translucent colour.
 */
export function stackedTint(lower: string, upper: string): string {
    return translucentMix(upper, lower) ?? upper;
}

/**
 * The colours of a tone in the given theme.
 *
 * On the widget's card a tinted tone mixes its slot colour against the paper, opaque. On a level of
 * the Erhöhte Fläche (a chip in an entry card's Kartenkopf, its Hinweiszeile) it is mixed over that
 * level instead (ADR-0124 Nachtrag 2026-11-29 design review: a shade stepped on the paper is stepped
 * against the surface it lies on): a translucent tint at the same alpha that never sinks below the
 * level ({@link tintsOver}), its text stepped until 4.5:1 on the tint and on the bare level, at rest
 * and hovered over every card. A filled Störung stays opaque everywhere. The capsule of heizt is
 * stepped like the Erhöhte Fläche ({@link raisedTint}): translucent, 1.3:1 off every surface it may lie
 * on (every card, or the level at rest and hovered over every card), its text 4.5:1 on it.
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @param tone - The tone the chip, dot or hint line names.
 * @param on - The level of the Erhöhte Fläche the tone lies on; none on the widget's card.
 * @returns Surface (opaque on the card or filled, translucent on a level), text with at least 4.5:1 on
 * it, and the sign.
 */
export function toneColors(theme: Theme, tone: HeatingTone, on?: RaisedLevelName): ToneColors {
    return memo(theme, `tone:${tone}:${on ?? 'card'}`, () => {
        const { mode, fallback, base, cards, textCards } = groundOf(theme);
        const slot = colorOf(slotOf(theme, tone), fallback.text);
        const mark = tone === 'störung' || tone === 'hinweis' ? 'triangle' : null;

        if (tone === 'störung') {
            const surface = drawnOver(base, slot);
            return { surface, text: blackOrWhite(surface), mark };
        }
        if (tone === 'heizt') {
            // A neutral capsule stands off as clearly as the Erhöhte Fläche: its tint stepped until 1.3:1
            // against every surface it may lie on (ADR-0124 Nachtrag 2026-11-29 „the warm tone leaves the
            // family“).
            const unders = on ? raisedBackdrops(theme, on) : cards;
            const textUnders = on ? raisedTextBackdrops(theme, on) : textCards;
            const slotOnPaper = drawnOver(base, slot);
            const surface = raisedTint(
                rgbOf(slotOnPaper),
                unders.map(under => ({ under, against: under })),
                MIN_RAISED_CONTRAST,
                mode === 'dark',
            );
            const drawn = unders.map(under => drawnOver(under, surface));
            const textDrawn = drawnGrounds(textUnders, surface);
            const text = readableOnGrounds(textDrawn, slotOnPaper);
            // On a level of a dark theme the stepped capsule can lie so light that no text reaches 4.5:1 on
            // it over every surface beneath, or it reaches its standoff only as a tint no text reads on (the
            // second level; with a light paper the first already); there the text wins and the capsule takes
            // the tint every tone takes on a level (below), ADR-0124 decision 3.
            const holds =
                drawn.every((capsule, index) => contrastOrNone(capsule, unders[index]) >= MIN_RAISED_CONTRAST) &&
                readsOn(text, textDrawn);
            if (!on || holds) {
                return { surface, text, mark };
            }
        }
        if (on) {
            const backdrops = raisedBackdrops(theme, on);
            const textBackdrops = raisedTextBackdrops(theme, on);
            const slotOnPaper = drawnOver(base, slot);
            const lighter = mode === 'dark';
            /** The tint of a colour over the level, and the text stepped until 4.5:1 on it and the bare level. */
            const toneOf = (color: string): ToneColors & { reads: boolean } => {
                const [surface] = tintsOver(color, [TINT_ALPHA[mode]], backdrops, lighter);
                const shown = [...drawnGrounds(textBackdrops, surface), ...textBackdrops];
                const text = readableOnGrounds(shown, slotOnPaper);
                return { surface, text, mark, reads: readsOn(text, shown) };
            };
            // On a level that leaves its text little room (a light paper in dark mode), the tint can lie so far
            // towards the text that not even white (black) reads on it: the tint colour steps back towards
            // the level until the text reads — still on the mode's side of the level (tintsOver), ADR-0124
            // decision 3.
            return stepBackUntilReadable(slotOnPaper, lighter, toneOf);
        }
        const surface = drawnOver(base, slot, TINT_ALPHA[mode]);
        const slotOnSurface = drawnOver(surface, slot);
        return { surface, text: readableOn(surface, slotOnSurface), mark };
    });
}

/** The colours of the Bedienakzent. */
export interface AccentColors {
    /** Opaque line colour for the ring's arc and handle, at least 3:1 on the paper (on a level: on the level). */
    line: string;
    /**
     * Tinted surface: the lit pill, the ± keys, the ring's track, the Kartenkopf symbol. Opaque on the
     * widget's card; on a level of the Erhöhte Fläche translucent, laid over the level.
     */
    surface: string;
    /** Hover surface, a step stronger than {@link AccentColors.surface}; opaque or translucent like it. */
    hover: string;
    /** Opaque sign and text colour on the surface, at least 4.5:1 on the surface and its hover. */
    text: string;
}

/**
 * The colours of the Bedienakzent in the given theme: the theme's primary colour in the shades of a
 * Tönung (ADR-0124 Nachtrag 2026-11-27).
 *
 * On a level of the Erhöhte Fläche (the round ± on the detail bar, the selected zone button through
 * {@link stackedTint}) the surfaces are mixed over that level, not against the paper (ADR-0124
 * Nachtrag 2026-11-29 design review): translucent tints at the same alphas that never sink below the
 * level ({@link tintsOver}); text stepped until 4.5:1 on both, the line until 3:1 on the level, over
 * every card — the resting surface over the level at rest and hovered, the hovered one over the level
 * at rest (one pointer hovers one thing). Where no text reaches 4.5:1 on a tint (a pale primary in
 * dark mode), the tint colour steps back towards the level until one does (ADR-0124 decision 3).
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @param on - The level of the Erhöhte Fläche the accent lies on; none on the widget's card.
 * @returns Line, surface, hover and text colours (surface and hover translucent on a level).
 */
export function accentColors(theme: Theme, on?: RaisedLevelName): AccentColors {
    return memo(theme, `accent:${on ?? 'card'}`, () => {
        const { mode, fallback, base, cards } = groundOf(theme);
        const paper = cards[0];
        const primary = colorOf(theme.palette.primary?.main, fallback.primary);
        const primaryOnPaper = drawnOver(base, primary);

        if (on) {
            const backdrops = raisedBackdrops(theme, on);
            const textBackdrops = raisedTextBackdrops(theme, on);
            const resting = restingBackdrops(theme, on);
            const lighter = mode === 'dark';
            const line = readableOnAll(backdrops, primaryOnPaper, MIN_GRAPHIC_CONTRAST);
            /** The tints of a colour, and the sign stepped until 4.5:1 on every surface they show. */
            const accentOf = (color: string): AccentColors & { reads: boolean } => {
                const [surface, hover] = tintsOver(
                    color,
                    [TINT_ALPHA[mode], TINT_ALPHA[mode] * HOVER_TINT_FACTOR],
                    backdrops,
                    lighter,
                );
                // One pointer: the hovered surface lies over the level at rest, the resting one over it in either state.
                const drawn = [...drawnGrounds(textBackdrops, surface), ...drawnGrounds(resting, hover)];
                const text = readableOnGrounds(drawn, primaryOnPaper);
                const reads = readsOn(text, drawn);
                return { line, surface, hover, text, reads };
            };
            // A pale primary in dark mode (a deep one in light mode) can tint the hover so far towards the
            // sign that not even white (black) reads on it: the tint colour steps back towards the level
            // until the sign reads — still on the mode's side of the level (tintsOver).
            return stepBackUntilReadable(primaryOnPaper, lighter, accentOf);
        }
        const surface = drawnOver(base, primary, TINT_ALPHA[mode]);
        const hover = drawnOver(base, primary, TINT_ALPHA[mode] * HOVER_TINT_FACTOR);
        // A sign readable on the stronger hover tint reads on the rest tint as well; checked by test.
        const onHover = readableOn(hover, primaryOnPaper);
        const text = contrastOrNone(onHover, surface) >= MIN_CONTRAST ? onHover : readableOn(surface, onHover);
        return { line: readableOn(paper, primaryOnPaper, MIN_GRAPHIC_CONTRAST), surface, hover, text };
    });
}

/** One level of the Erhöhte Fläche: its resting surface and its hover. */
export interface RaisedLevel {
    /** Translucent surface colour of the level at rest, laid over what lies beneath. */
    surface: string;
    /**
     * Translucent surface colour of the level under the pointer, a step stronger than
     * {@link RaisedLevel.surface} — it replaces the rest, it is not laid on it (`hoverOnSurface` thins
     * it for a part that lays its hover over the rest).
     */
    hover: string;
    /**
     * Opaque label colour on this level, at least 4.5:1 on its surface and its hover over every card:
     * the Neutralstufe label stepped against the surface it lies on (labels, the quiet Hinweiszeile, a
     * neutral chip).
     */
    label: string;
    /**
     * Opaque line colour on this level (pill borders, field outlines), at least 2:1 on its surface and
     * its hover over every card: the Neutralstufe line stepped against the surface it lies on.
     */
    line: string;
}

/** The colours of the Neutralstufe. */
export interface NeutralColors {
    /** Opaque line colour (pill borders, the readings bar's rule), at least 2:1 on every card. */
    line: string;
    /** Opaque colour of the scale's ticks, at least 3:1 on every card. */
    tick: string;
    /**
     * Opaque label colour, at least 4.5:1 on every card and on the pill surface and its hover. A label
     * on the Erhöhte Fläche takes its level's {@link RaisedLevel.label}.
     */
    label: string;
    /** Translucent primary: the resting pill's faint surface. */
    surface: string;
    /** Translucent primary, a step stronger than {@link NeutralColors.surface}: the resting pill's hover. */
    hover: string;
    /**
     * The Erhöhte Fläche (CONTEXT): how an inner part stands off the surface beneath by tone, not by a
     * line — lighter in dark mode, darker in light mode, a translucent tint of the Neutralstufe's hue.
     */
    raised: {
        /**
         * First level, a part lying on the widget's card: entry card (Voll and compact), zone button,
         * detail bar, circuit bar track, Einfach bar track. Over every card, at rest and under the
         * pointer at least 1.3:1 off it; the hover at least 1.1:1 off the rest.
         */
        first: RaisedLevel;
        /**
         * Second level, a part lying on a first-level part (the Stepper-Leiste on an entry card): laid
         * over the first level at rest and hovered over every card (a pointer on the bar's middle
         * hovers the entry card beneath), at least 1.3:1 off it; the hover (the area around a sign on
         * it, in place of the rest) at least 1.1:1 off the rest.
         */
        second: RaisedLevel;
    };
    /**
     * The Haarlinie (CONTEXT): the quiet edge of a first-level card or a resting button (entry card,
     * resting zone button), a translucent tint, over every card at least 1.5:1 off it — visible,
     * clearly quieter than {@link NeutralColors.line}. Drawn over the card, not over the part's own
     * surface (the part clips its background to its padding box). Not drawn where the surface alone
     * is enough (detail bar, track, Stepper-Leiste).
     */
    hairline: string;
}

/**
 * The colours of the Neutralstufe in the given theme: the quiet parts with a light primary hue
 * (ADR-0124 Nachtrag 2 2026-11-27).
 *
 * The Erhöhte Fläche and the Haarlinie (ADR-0124 Nachtrag 2026-11-29 design review) take the same
 * hue as a translucent tint, its alpha stepped from faint to full until, drawn over every surface
 * beneath, it reaches its contrast and lies on the mode's side of it (lighter in dark mode, darker in
 * light mode); a part asking for more than the full hue takes white or black as the tint. Each level carries its own label,
 * stepped against that level only, so a label on the card keeps its colour. Types name only the role
 * (`raised.first`, `raised.second`, `hairline`), never colour values of their own.
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @returns Opaque line, tick and label colours, translucent raised levels and hairline (each level
 * with its opaque label), and a translucent pill surface and hover.
 */
export function neutralColors(theme: Theme): NeutralColors {
    return memo(theme, 'neutral', () => {
        const { mode, fallback, base, cards, textCards } = groundOf(theme);
        const primary = colorOf(theme.palette.primary?.main, fallback.primary);

        const secondaryOnPaper = drawnOver(base, colorOf(theme.palette.text?.secondary, fallback.text));
        const hue = drawnOver(secondaryOnPaper, primary, NEUTRAL_HUE_SHARE);

        /** The hue over the paper, from faint to full, until it reaches `minContrast` on every card. */
        const quiet = (minContrast: number): string => {
            for (let opacity = NEUTRAL_LINE_START; opacity < 1; opacity += CONTRAST_STEP) {
                const candidate = drawnOver(base, hue, opacity);
                if (cards.every(card => contrastOrNone(candidate, card) >= minContrast)) {
                    return candidate;
                }
            }
            return readableOnAll(cards, drawnOver(base, hue), minContrast);
        };

        const primaryAlpha = Math.min(1, Math.max(0, channelsOf(primary)?.alpha ?? 1));
        const translucent = (opacity: number): string => {
            const alpha = Math.round(opacity * primaryAlpha * 1000) / 1000;
            const [r, g, b] = rgbOf(primary).map(channel => Math.round(channel));
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        };
        const surfaceOpacity = NEUTRAL_SURFACE_ALPHA[mode];
        const surface = translucent(surfaceOpacity);
        const hover = translucent(surfaceOpacity * HOVER_TINT_FACTOR);
        const beneath = groundsOver(textCards, card => [
            card,
            drawnOver(card, primary, surfaceOpacity),
            drawnOver(card, primary, surfaceOpacity * HOVER_TINT_FACTOR),
        ]);

        // The Erhöhte Fläche: a translucent tint, lighter than the surface beneath in dark mode, darker in
        // light mode — it keeps its distance to whatever card it lies on nearly constant.
        const lighter = mode === 'dark';
        const fullHue = drawnOver(base, hue);
        const line = quiet(MIN_LINE_CONTRAST);
        const raise = (places: readonly Place[], minContrast: number): string =>
            raisedTint(rgbOf(hue), places, minContrast, lighter);
        /** The extreme text of the mode: what reads best on a level lying lighter (dark) or darker (light). */
        const extreme = lighter ? '#fff' : '#000';
        /**
         * A level over each of the opaque `unders`: its rest, its hover a step stronger, its line on
         * both; its label on both over each of `textUnders` (the unders, under Glas also over the glass
         * cards at their worst). Text wins (ADR-0124 decision 3): where not even white (dark) or black
         * (light) reads 4.5:1 on the level at its full standoff — a light paper in dark mode under MUI's
         * strongest card overlay —, the level gives up standoff towards what lies beneath until it does.
         */
        const level = (
            unders: readonly string[],
            resting: readonly string[],
            textUnders: readonly TextGround[],
            textResting: readonly TextGround[],
        ): RaisedLevel => {
            const standingOff = (
                share: number,
            ): { rest: string; over: string; drawn: string[]; textDrawn: TextGround[]; shown: TextGround[] } => {
                const rest = raise(
                    unders.map(under => ({ under, against: under })),
                    MIN_RAISED_CONTRAST ** share,
                );
                const over = raise(
                    unders.map(under => ({ under, against: drawnOver(under, rest) })),
                    MIN_RAISED_HOVER_CONTRAST ** share,
                );
                const drawnOn = (beneath: readonly string[]): string[] =>
                    beneath.flatMap(under => [drawnOver(under, rest), drawnOver(under, over)]);
                return {
                    rest,
                    over,
                    drawn: drawnOn(unders),
                    textDrawn: groundsOver(textUnders, under => drawnOn([under])),
                    // One pointer: the level hovered lies over what beneath rests.
                    shown: [...drawnGrounds(textUnders, rest), ...drawnGrounds(textResting, over)],
                };
            };
            const reads = (grounds: readonly TextGround[]): boolean => readsOn(extreme, grounds);
            let built = standingOff(1);
            for (let step = 1; !reads(built.shown) && step * STANDOFF_STEP < 1; step++) {
                built = standingOff(1 - step * STANDOFF_STEP);
            }
            const { rest, over, drawn, textDrawn } = built;
            return {
                surface: rest,
                hover: over,
                label: readableOnGrounds(textDrawn, fullHue),
                line: readableOnAll(drawn, line, MIN_LINE_CONTRAST),
            };
        };
        const first = level(cards, cards, textCards, textCards);
        // The second level over the first at rest and hovered: it stands off the first in either state.
        const second = level(
            backdropsOf(cards, { first }, 'first'),
            cards.map(card => drawnOver(card, first.surface)),
            groundsOver(textCards, card => backdropsOf([card], { first }, 'first')),
            drawnGrounds(textCards, first.surface),
        );

        return {
            line,
            tick: quiet(MIN_GRAPHIC_CONTRAST),
            label: readableOnGrounds(beneath, fullHue),
            surface,
            hover,
            raised: { first, second },
            hairline: raise(
                cards.map(card => ({ under: card, against: card })),
                MIN_HAIRLINE_CONTRAST,
            ),
        };
    });
}

/** A level of the Erhöhte Fläche: the first on the widget's card, the second on a first-level part. */
export type RaisedLevelName = 'first' | 'second';

/**
 * A bare sign in the Bedienakzent — no accent surface of its own — on a level of the Erhöhte Fläche
 * (ADR-0124 Nachtrag 2026-11-29 design review: − and + of the Stepper-Leiste). The accent text is
 * stepped against its own tint only; on a level it lies on that level's surface instead. So the
 * primary on the paper is stepped (lightened in dark mode, darkened in light mode) until it reaches
 * 4.5:1 on the level at rest and hovered (the area around the sign under the pointer), over every
 * card. On the second level the first lies beneath at rest, or hovered while the pointer lies on the
 * bar's middle — then the sign's area rests: one pointer hovers one of them.
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @param level - The level the sign lies on.
 * @returns The opaque sign colour.
 */
export function accentOnRaised(theme: Theme, level: RaisedLevelName): string {
    return memo(theme, `accentOnRaised:${level}`, () => {
        const { fallback, base } = groundOf(theme);
        const primaryOnPaper = drawnOver(base, colorOf(theme.palette.primary?.main, fallback.primary));
        return readableOnGrounds(raisedTextBackdrops(theme, level), primaryOnPaper);
    });
}

/**
 * A Werttext on a level of the Erhöhte Fläche (ADR-0124 Nachtrag 2026-11-29 design review, spec
 * „Werttexte halten ihre Schwellen auch auf jeder neuen Fläche“): its source — the widget's text
 * colour, else the theme's — as it is where it holds; else stepped (lightened in dark mode, darkened
 * in light mode) until, on the level's surface at rest and hovered over every card, it reaches its own
 * contrast on the widget's paper — no loss against the paper, but never more than 4.5:1 asked
 * (ADR-0124 Nachtrag 2026-11-29 design review, no. 6). The Werttext rule (the source) stays; only the readability
 * step is added.
 *
 * A valve fill drawn in the Werttext (ADR-0124 Nachtrag 2026-11-29 „the warm tone leaves the family“)
 * is a graphical object on its track: `minContrast` raises the contrast asked to at least 3:1 there,
 * even where the source reads less on the paper.
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @param color - The widget's text colour (vis-2 „Farbe“); none for the theme's text colour.
 * @param level - The level the Werttext lies on.
 * @param minContrast - The least contrast asked on the level whatever the source reads on the paper;
 * none for a text.
 * @returns The source where it holds, else the stepped opaque colour; a source no colour calculation
 * reads stays as it is.
 */
export function werttextOn(theme: Theme, color: string | undefined, level: RaisedLevelName, minContrast = 0): string {
    return memo(theme, `werttext:${level}:${minContrast}:${color ?? ''}`, () => {
        const { mode, fallback, base, cards } = groundOf(theme);
        const source = color ?? theme.palette.text?.primary;
        const text = readColor(source);
        if (typeof source !== 'string' || text === undefined) {
            return typeof source === 'string' ? source : fallback.text;
        }
        const onPaper = drawnOver(base, text);
        const own = contrastOrNone(onPaper, cards[0]);
        // Its own contrast on the paper, never more than the ground asks of a text (4.5:1, on glass 3:1).
        const targets = raisedTextBackdrops(theme, level).map(({ surface, minimum }) => ({
            surface,
            minimum: Math.max(minContrast, Math.min(minimum, own)),
        }));
        if (targets.every(({ surface, minimum }) => contrastOrNone(drawnOver(surface, text), surface) >= minimum)) {
            return source;
        }
        const lighter = mode === 'dark';
        for (let step = 1; step * CONTRAST_STEP < 1; step++) {
            const candidate = lighter ? lighten(onPaper, step * CONTRAST_STEP) : darken(onPaper, step * CONTRAST_STEP);
            if (readsOn(candidate, targets)) {
                return candidate;
            }
        }
        return lighter ? '#fff' : '#000';
    });
}

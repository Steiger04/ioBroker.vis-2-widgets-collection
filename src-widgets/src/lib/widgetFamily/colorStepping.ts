/**
 * Colour stepping of the widget families: a colour is moved in small steps until it holds its contrast
 * on every surface it may lie on (ADR-0124).
 *
 * @module lib/widgetFamily/colorStepping
 * @remarks
 * The arithmetic beneath the Neutralstufe (`lib/widgetFamily/neutralColors`), the Werttext
 * (`lib/widgetFamily/werttext`) and whatever colours a family builds on them: what a theme's surfaces
 * are ({@link groundOf}), how a translucent colour lies over them ({@link drawnOver}) and how a text, a
 * line or a raised surface is stepped until it stands off them. Which colour is stepped to which
 * contrast, the caller names.
 *
 * Every contrast is measured with the Kontrastprüfung (`lib/theme/contrast`), the collection's one
 * WCAG 2.2 rule, unrounded; the stepping stays in here. Under the Flächenmaterial Glas every text is
 * stepped over the glass card at its worst as well (the inner tint over the glass drawn over pure black
 * and pure white, both darkened under dark glass, as the AA gate measures text under Glas, ADR-0126
 * no. 3), there to 3:1 — text on glass (ADR-0126 addendum 2026-12-01) — instead of 4.5:1.
 * Pure and component-free; never throws on an unreadable theme colour.
 */

import { darken, lighten } from '@mui/material/styles';
import type { Theme } from '@mui/material/styles';

import { channelsOf, solidOf } from '../helper/colorDerivation';
import { TEXT_ON_GLASS, glassMixes, solidLuminance, solidMix, solidRatio } from '../theme/contrast';
import { surfacePaintOf } from '../theme/surfaceGradient';
import { GLASS_INNER_TINT, surfaceMaterialOf } from '../theme/surfaceMaterial';

/** WCAG AA for normal text. */
export const MIN_CONTRAST = 4.5;

/** WCAG AA for graphical objects — an arc against the card, a fill against its track. */
export const MIN_GRAPHIC_CONTRAST = 3;

/** Step of the lighten/darken coefficient on the way to AA. */
export const CONTRAST_STEP = 0.02;

/** The strongest white overlay MUI lays on a dark elevated card (elevation 24). */
const MAX_CARD_OVERLAY = 0.16;

/** Step of the alpha of a raised surface's tint ({@link raisedTint}), small to land close to the threshold. */
const RAISED_ALPHA_STEP = 0.005;

/** MUI's defaults per mode — only a never-throw guard for a colour no calculation reads. */
const FALLBACK = {
    dark: { paper: '#121212', text: 'rgba(255, 255, 255, 0.7)', primary: '#90caf9' },
    light: { paper: '#ffffff', text: 'rgba(0, 0, 0, 0.6)', primary: '#1976d2' },
} as const;

/** A colour's sRGB channels `[r, g, b]` in 0–255. */
export type Rgb = readonly [number, number, number];

/** Where a translucent tint is drawn: over the opaque `under`, compared with the opaque `against`. */
export interface Place {
    under: string;
    against: string;
}

/**
 * A colour as the colour helpers read it: its Repräsentative Vollfarbe (`solidOf`), when the
 * Kontrastprüfung reads its channels; none for a value no colour calculation reads.
 */
export function readColor(value: unknown): string | undefined {
    const solid = typeof value === 'string' ? solidOf(value) : undefined;
    return solid !== undefined && channelsOf(solid) !== undefined ? solid : undefined;
}

/** A theme colour as {@link readColor} reads it, else `fallback`. */
export function colorOf(value: unknown, fallback: string): string {
    return readColor(value) ?? fallback;
}

/** The channels of a colour this module read or built (black for none, never thrown). */
export function rgbOf(color: string): Rgb {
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
export function drawnOver(under: string, tint: string, opacity = 1): string {
    return solidMix(tint, under, opacity) ?? under;
}

/**
 * Every card a widget may stand on, opaque: the paper, and in dark mode also the paper under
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
 * levels, lines and graphical objects keep their contrast to the opaque cards. None on opaque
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
 * increments over every card, so each runs once per theme instead of on every render (one part may
 * read the same colours twice per render). Keyed weakly by the theme object: the vis-2
 * host rebuilds the theme when a widget moves in the editor, and a rebuilt theme simply derives anew.
 * The results are shared between callers and read-only.
 */
const derived = new WeakMap<Theme, Map<string, unknown>>();

/**
 * The colours `derive` gives for `theme` under `key`, derived on the first request only. The entries are
 * shared by every module that derives colours: a key starts with the name of what it holds.
 */
export function memo<T>(theme: Theme, key: string, derive: () => T): T {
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
    /** Every card a widget may stand on ({@link cardsOf}); the first is the plain paper. */
    cards: string[];
    /**
     * What a text stands on and must hold there ({@link TextGround}): every card at 4.5:1, and under Glas
     * also the glass cards at their worst at 3:1 ({@link glassCardsOf}).
     */
    textCards: TextGround[];
}

/** The {@link Ground} of a theme. */
export function groundOf(theme: Theme): Ground {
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
 * The contrast of two opaque colours this module built, by the Kontrastprüfung (`solidRatio`, the one
 * WCAG 2.2 rule); 1 (none) for a colour it does not read — never thrown, unlike the test oracle's
 * `contrastOrThrow`.
 */
export function contrastOrNone(a: string, b: string): number {
    return solidRatio(a, b) ?? 1;
}

/** The relative luminance of an opaque colour this module built, by the Kontrastprüfung; 0 for one it does not read, never thrown. */
export function luminanceOrZero(color: string): number {
    return solidLuminance(color) ?? 0;
}

/** Black or white, whichever contrasts more with `surface`. */
export function blackOrWhite(surface: string): '#000' | '#fff' {
    return contrastOrNone('#000', surface) >= contrastOrNone('#fff', surface) ? '#000' : '#fff';
}

/**
 * A surface a text stands on and the contrast it must hold there: 4.5:1, on a glass card at its worst
 * 3:1 (ADR-0126 addendum 2026-12-01 "glass look") — carried along as the surface is drawn over.
 */
export interface TextGround {
    surface: string;
    minimum: number;
}

/** Every surface `over` gives for each ground's surface, each keeping the ground's minimum. */
export function groundsOver(grounds: readonly TextGround[], over: (surface: string) => string[]): TextGround[] {
    return grounds.flatMap(({ surface, minimum }) => over(surface).map(drawn => ({ surface: drawn, minimum })));
}

/** Each ground with `tint` drawn over it ({@link drawnOver}), keeping its minimum. */
export function drawnGrounds(grounds: readonly TextGround[], tint: string, opacity = 1): TextGround[] {
    return grounds.map(({ surface, minimum }) => ({ surface: drawnOver(surface, tint, opacity), minimum }));
}

/** Whether a text colour holds on every ground its minimum. */
export function readsOn(color: string, grounds: readonly TextGround[]): boolean {
    return grounds.every(({ surface, minimum }) => contrastOrNone(color, surface) >= minimum);
}

/**
 * {@link readableOnAll} for text grounds: stepped in the direction the first ground asks for until the
 * colour holds on every ground its minimum. The last step is white or black.
 */
export function readableOnGrounds(grounds: readonly TextGround[], color: string): string {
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
 * The colour lightened (dark surface) or darkened (light surface) in small steps, in the direction the
 * first surface asks for, until the colour reaches `minContrast` on every one. The last step is white or black.
 */
export function readableOnAll(surfaces: readonly string[], color: string, minContrast: number): string {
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
 * tint.
 *
 * @param rgb - The opaque hue to tint with.
 * @param places - Where the tint is drawn and what it is compared with.
 * @param minContrast - The contrast to reach at every place.
 * @param lighter - Dark mode: the tint lies lighter; light mode: darker.
 * @returns The translucent tint.
 */
export function raisedTint(rgb: Rgb, places: readonly Place[], minContrast: number, lighter: boolean): string {
    return (
        faintestTint(rgb, places, minContrast, lighter) ??
        faintestTint(lighter ? [255, 255, 255] : [0, 0, 0], places, minContrast, lighter) ??
        (lighter ? '#fff' : '#000')
    );
}

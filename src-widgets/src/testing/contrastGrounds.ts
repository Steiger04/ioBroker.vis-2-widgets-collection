/**
 * The grounds of the Kontrast-Orakel: every card a part of the family may lie on, as it paints, counted apart from
 * the code under test — for the oracles of the Zeit-&-Datum types (spec „Theme und Farbe“; ADR-0124, ADR-0126).
 *
 * @module testing/contrastGrounds
 * @remarks
 * A card is measured as it paints: each stop of a Theme-Verlauf, in dark mode also under MUI's strongest elevation
 * overlay, under Glas the inner tint over the glass drawn over black and over white (darkened under dark glass). The
 * Mini-Dialog's paper stays opaque under Glas; it is read from the drawing.
 */
import { act } from 'react';
import { vi } from 'vitest';

import type { Theme } from '@mui/material/styles';

import { readGradient } from '@/core/util/gradientReading';
import { GLASS_BACKDROPS, glassMix, solidMix } from '@/core/theme/contrast';
import { setDraftTheme } from '@/core/theme/draftThemeStore';
import { THEME_PRESETS } from '@/widgets/collection/ThemeConfigWizard/presets';
import { surfacePaintOf } from '@/core/theme/surfaceGradient';
import { GLASS_INNER_TINT, surfaceMaterialOf } from '@/core/theme/surfaceMaterial';
import type { UserTheme } from '@/core/theme/themeTypes';
import { contrastOrThrow } from './contrastOracle';

/** MUI's strongest white overlay on a dark elevated card (elevation 24). */
const STRONGEST_OVERLAY = 0.16;

/** Where a colour stands and what it must hold there. */
export interface Ground {
    readonly surface: string;
    readonly minimum: number;
}

/**
 * Every card of a theme as it paints, opaque; under Glas the worst cases besides.
 *
 * @param theme - The resolved collection theme.
 * @returns The opaque cards and the glass cards.
 */
export function cardsOf(theme: Theme): { opaque: string[]; glass: string[] } {
    const paint = surfacePaintOf(theme, 'paper');
    const stops = /gradient/.test(paint)
        ? // A translucent stop shows what lies beneath the card: it drops only itself, the opaque stops still count.
          (readGradient(paint)?.stops ?? []).flatMap(({ channels }) =>
              channels?.alpha === 1 ? [`rgb(${channels.r}, ${channels.g}, ${channels.b})`] : [],
          )
        : [solidMix(paint, '#000', 1) ?? paint];
    const opaque =
        theme.palette.mode === 'dark'
            ? stops.flatMap(stop => [stop, solidMix('#ffffff', stop, STRONGEST_OVERLAY) ?? stop])
            : stops;
    const material = surfaceMaterialOf(theme);
    if (!material) {
        return { opaque, glass: [] };
    }
    const { color, alpha } = GLASS_INNER_TINT[theme.palette.mode];
    const glass = stops.flatMap(stop =>
        GLASS_BACKDROPS.map(backdrop => {
            const behind = material.brightness !== undefined && backdrop === '#ffffff' ? '#999999' : backdrop;
            return solidMix(color, glassMix(stop, material.opacity, behind) ?? '', alpha) ?? '';
        }),
    );
    return { opaque, glass };
}

/** A graphic: 3:1 on every card. */
export const graphicGrounds = (theme: Theme): Ground[] => {
    const { opaque, glass } = cardsOf(theme);
    return [...opaque, ...glass].map(surface => ({ surface, minimum: 3 }));
};

/** A text: 4.5:1 on every opaque card, 3:1 on a glass card at its worst (ADR-0126 addendum 2026-12-01). */
export const textGrounds = (theme: Theme): Ground[] => {
    const { opaque, glass } = cardsOf(theme);
    return [...opaque.map(surface => ({ surface, minimum: 4.5 })), ...glass.map(surface => ({ surface, minimum: 3 }))];
};

/** `over` drawn over each ground, keeping its minimum. */
export const groundsUnder = (grounds: readonly Ground[], over: string): Ground[] =>
    grounds.map(({ surface, minimum }) => ({ surface: solidMix(over, surface, 1) ?? surface, minimum }));

/** Where a colour falls short of a ground, as a line to read. */
export const shortOf = (part: string, color: string, grounds: readonly Ground[]): string[] =>
    grounds.flatMap(({ surface, minimum }) => {
        const ratio = contrastOrThrow(color, surface);
        return ratio < minimum ? [`${part}: ${color} on ${surface} ${ratio.toFixed(2)} < ${minimum}`] : [];
    });

/**
 * The paper of an open dialog as it paints: its colour, under the white overlay MUI lays on it in dark mode.
 *
 * @param paper - The dialog's paper element.
 * @returns The opaque colour.
 */
export function dialogPaperOf(paper: Element): string {
    const { backgroundColor, backgroundImage } = getComputedStyle(paper);
    const colour = solidMix(backgroundColor, '#000', 1) ?? backgroundColor;
    const overlay = /rgba?\([^)]*\)/.exec(backgroundImage ?? '')?.[0];
    return overlay ? (solidMix(overlay, colour, 1) ?? colour) : colour;
}

/** Lets the Theme Studio's draft reach the canvas. */
export function showOnCanvas(user: UserTheme | null): void {
    setDraftTheme(user);
    act(() => void vi.advanceTimersByTime(20));
}

/** vis-2's light theme alone, and under every Vorlage — as the canvas shows it while the Theme Studio has it open. */
export const THEMES: [string, UserTheme | null][] = [
    ['no Collection-Theme', null],
    ...THEME_PRESETS.map(({ id, theme }): [string, UserTheme] => [id, theme]),
];

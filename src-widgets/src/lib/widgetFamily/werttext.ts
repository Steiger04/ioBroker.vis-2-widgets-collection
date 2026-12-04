/**
 * The Werttext: a text that states something, in the widget's text colour (vis-2 „Farbe“), else the theme's.
 *
 * @module lib/widgetFamily/werttext
 * @remarks
 * On the widget's card the frame gives it its colour; only on a level of the Erhöhte Fläche
 * (`lib/widgetFamily/neutralColors`) is it stepped until it reads there.
 */

import { darken, lighten } from '@mui/material/styles';
import type { Theme } from '@mui/material/styles';

import { CONTRAST_STEP, contrastOrNone, drawnOver, groundOf, memo, readColor, readsOn } from './colorStepping';
import { raisedTextBackdrops, type RaisedLevelName } from './neutralColors';

/**
 * A Werttext on a level of the Erhöhte Fläche (ADR-0124 Nachtrag 2026-11-29 design review, spec
 * „Werttexte halten ihre Schwellen auch auf jeder neuen Fläche“): its source — the widget's text
 * colour, else the theme's — as it is where it holds; else stepped (lightened in dark mode, darkened
 * in light mode) until, on the level's surface at rest and hovered over every card, it reaches its own
 * contrast on the widget's paper — no loss against the paper, but never more than 4.5:1 asked
 * (ADR-0124 Nachtrag 2026-11-29 design review, no. 6). The Werttext rule (the source) stays; only the readability
 * step is added.
 *
 * A fill drawn in the Werttext (ADR-0124 Nachtrag 2026-11-29 „the warm tone leaves the family“) is a
 * graphical object on its track: `minContrast` raises the contrast asked to at least 3:1 there,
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

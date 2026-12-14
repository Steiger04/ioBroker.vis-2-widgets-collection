/**
 * The scene of a Wecker that will ring: its card as the sky at that moment (ADR-0136 Nachtrag 2026-12-13).
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/wakeScene
 * @remarks
 * The surface the card takes as its Kartenanstrich, and the theme its parts are drawn in there: everything that reads
 * the palette — the Neutralstufe, the Bedienakzent, the Stellmeldung — steps itself against the sky as it would against
 * any card, the Bedienakzent being light itself. Pure.
 */
import { createTheme, type Theme } from '@mui/material/styles';

import type { CardSurface } from '@/core/widget/useCardSurface';
import { wakeSkyAt } from '@/widgets/families/datetime/shared/wakeSky';
import { RESOLVED_SURFACES_KEY } from '@/core/theme/resolvedSurfaces';
import { oncePerTheme } from '@/widgets/families/shared/colorStepping';

/** The colour of the texts on the scene. */
const LIGHT = '#ffffff';

/** What one sets there: a warm light, as a lit window in the land at night. */
const WINDOW = '#ffd9a3';

/**
 * The card the parts step their colours against. A dark card counts under the overlay of its elevation as well; so it
 * is as much darker than `WAKE_PAPER`, the brightest sky behind a text, that the overlay ends there.
 */
const PAPER = '#003c85';

const NIGHT = wakeSkyAt(-12);

/**
 * The surface of the card: one for all hours, so a step of the time draws the sky alone. The sky lies over it whole
 * (`WakeSky`), under Glas too.
 */
export const WAKE_SURFACE: CardSurface = {
    paint: `linear-gradient(180deg, ${NIGHT.top} 0%, ${NIGHT.mid} 100%)`,
    glassOpacity: 1,
    text: LIGHT,
};

/** The palette on the sky: a dark card with a warm light as its colour. */
const { palette } = createTheme({
    palette: {
        mode: 'dark',
        primary: { main: WINDOW },
        text: { primary: LIGHT, secondary: '#dbe3f5' },
        background: { paper: PAPER, default: PAPER },
    },
});

/**
 * The theme of the parts on the sky: the widget's own in everything but its colours.
 *
 * @param theme - The resolved collection theme.
 * @returns The theme.
 */
export const wakeTheme = oncePerTheme(
    (theme: Theme): Theme => ({ ...theme, palette, vars: undefined, [RESOLVED_SURFACES_KEY]: undefined }) as Theme,
);

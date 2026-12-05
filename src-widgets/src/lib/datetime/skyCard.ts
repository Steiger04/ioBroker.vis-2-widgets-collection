/**
 * The Himmel im Hintergrund: a card that is sky, and the text on it.
 *
 * @module lib/datetime/skyCard
 * @remarks
 * The Himmelstöne are mixed into the Widget-Fläche, as strongly as the text allows: it holds 4.5:1 at every
 * point of the sky and at every height of the sun, under Glas over black and over white as well (ADR-0124,
 * ADR-0126, Nachträge 2026-12-04). So strength and text are settled once for all day. Pure.
 */
import { darken, lighten, type Theme } from '@mui/material/styles';

import type { CardSurface } from '../../hooks/useCardSurface';
import { AA_TEXT, contrastRatio, glassMixes, solidMix } from '../theme/contrast';
import { surfaceMaterialOf } from '../theme/surfaceMaterial';
import { CONTRAST_STEP, drawnOver, groundOf, readColor, readsOn } from '../widgetFamily/colorStepping';
import { fittingScale } from '../widgetFamily/scaleRule';
import { skyAt } from './sky';

/** What the text holds on the colours measured: the ones between them, and rounding, may take a little off. */
const CONTRAST = AA_TEXT + 0.03;

/** How opaque the card is at least under Glas. */
const GLASS_OPACITY = 0.7;

/** How strongly the sky is mixed into the card at least (0..1): below it the text gives way. */
const WEAKEST = 0.3;

/** Every colour the sky has: its tones from night to day, degree by degree, each from the top to the horizon. */
const SKY = Array.from({ length: 21 }, (_, i) => skyAt(i - 12)).flatMap(({ top, low }) =>
    [0, 0.25, 0.5, 0.75, 1].map(share => solidMix(low, top, share) ?? low),
);

/**
 * The text in its own hue, darker in light themes and lighter in dark ones, until it reads on the sky.
 *
 * The one place where the text gives way to the sky. Without it (`undefined` here) only the sky does: there is
 * none where the text does not carry it.
 *
 * @param text - The text colour, opaque.
 * @param dark - Whether the theme is dark.
 * @param sky - Every colour the text stands on.
 * @returns The colour; nothing where not even black or white reads.
 */
function steppedText(text: string, dark: boolean, sky: readonly string[]): string | undefined {
    const grounds = sky.map(surface => ({ surface, minimum: CONTRAST }));
    const steps = Array.from({ length: Math.round(1 / CONTRAST_STEP) + 1 }, (_, i) => i * CONTRAST_STEP);
    return steps.map(step => (dark ? lighten : darken)(text, step)).find(color => readsOn(color, grounds));
}

/**
 * The card as sky.
 *
 * @param theme - The resolved collection theme.
 * @param color - The text colour of the widget; the theme's stands in for one no calculation reads.
 * @param adapt - What becomes of a text the weakest sky does not carry ({@link steppedText}).
 * @returns The surface of the card at a height of the sun; nothing while the text carries no sky.
 */
export function skyCard(
    theme: Theme,
    color: string | undefined,
    adapt: typeof steppedText = steppedText,
): ((height: number) => CardSurface) | undefined {
    const { mode, base, fallback } = groundOf(theme);
    const glass = surfaceMaterialOf(theme);
    const wanted = readColor(color) ?? readColor(theme.palette.text?.primary) ?? fallback.text;

    /** Every colour the text stands on while the sky has a strength. */
    const groundsAt = (strength: number): string[] =>
        SKY.flatMap(tone => {
            const card = drawnOver(base, tone, strength);
            const seen = glass && glassMixes(card, Math.max(glass.opacity, GLASS_OPACITY), glass.brightness);
            return [card, ...(seen ?? [])];
        });
    const reads = (ground: string): boolean => {
        const seen = contrastRatio(wanted, ground);
        return seen.kind === 'ratio' && seen.ratio >= CONTRAST;
    };

    const carried = fittingScale(strength => groundsAt(strength).every(reads), 1);
    const strength = Math.max(carried, WEAKEST);
    const text =
        carried >= WEAKEST ? wanted : adapt(drawnOver(base, wanted), mode === 'dark', groundsAt(strength));
    if (text === undefined) {
        return undefined;
    }
    return height => {
        const { top, low } = skyAt(height);
        const [above, below] = [top, low].map(tone => drawnOver(base, tone, strength));
        return { paint: `linear-gradient(180deg, ${above} 0%, ${below} 100%)`, glassOpacity: GLASS_OPACITY, text };
    };
}

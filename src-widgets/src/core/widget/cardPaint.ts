/**
 * The Kartenanstrich (CONTEXT; ADR-0126 addendum "closing architecture review" no. 2): what the two
 * surfaces of a widget card paint, decided at one place, pure.
 *
 * @module core/widget/cardPaint
 * @remarks
 * CollectionBase draws two surfaces — the Rahmenfläche (`BASE-PAPER-0`) and the Inhaltsfläche
 * (`BASE-PAPER-1`). From the widget's frame and content colours, whether it shows its card, the
 * Theme-Verlauf of the Widget-Fläche and the glass of the resolved theme (both read by the caller, taken
 * here as given), this module decides:
 * - the Rahmenfläche: its own frame colour; else, in the card, the Widget-Fläche as it paints — under
 *   the Flächenmaterial Glas (ADR-0126 no. 4) the glass tinted by the Theme-Verlauf (no. 5), else the
 *   Theme-Verlauf, else the paper; without the card nothing (the paper names the card, ADR-0004);
 * - the glass style of the Rahmenfläche: blur, rim, the card's shadow unless outlined, and the opaque
 *   fallbacks — only an inheriting card paints glass;
 * - the Inhaltsfläche: its own content colour (under `bgActive`); else the paper or the Theme-Verlauf
 *   in the card, transparent without it; inside a glass card the inner tint without a blur of its own
 *   (glass on glass);
 * - the glass the contents lie on (`core/widget/useCardGlass`): the card's, where the Inhaltsfläche paints
 *   the inner tint.
 *
 * A widget whose Inhaltsfläche paints a colour of its own and inherits while it is unset (the Dialog
 * widget's view frame) declares so (`content.inherits`): its colour wins, and unset its surface
 * inherits like every card's — without the card it keeps the paper, where every other widget's content
 * stays transparent. Nothing is read from a widget's styles.
 *
 * A widget may give its card a surface of its own (`surface`, `core/widget/useCardSurface`): it paints the
 * Rahmenfläche in place of the Widget-Fläche — under Glas as the tint of a glass at least as opaque as it
 * asks — and the Inhaltsfläche stays transparent without a shadow, so it is one surface behind both,
 * spacing, header and footer included. An own frame or content colour wins over it as a whole, and without the card there is
 * none; the card then paints as without it.
 *
 * The Rahmen-Geometrie ({@link module:core/widget/frameGeometry}) takes both paints as given; the two
 * decisions stay apart (ADR-0125 addendum 2026-11-30).
 */

import type { Theme } from '@mui/material/styles';

import { gradientColor } from '@/core/util/gradientColor';
import { glassSurfaceStyle, innerGlassStyle, type Glass } from '@/core/theme/surfaceMaterial';
import type { CardSurface } from './useCardSurface';
import type { SurfacePaint } from './frameGeometry';

/** What the Kartenanstrich decides from. */
export interface CardPaintInput {
    /** The resolved collection theme: its mode picks the rim and the inner tint, its paper tints a glass without Theme-Verlauf. */
    readonly theme: Theme;
    /** Whether the widget shows its card (`wrappedContent`). */
    readonly card: boolean;
    /** The Rahmenfläche. */
    readonly frame: {
        /** The frame chain found no value: the frame inherits the Widget-Fläche (`frameBackgroundInherited`). */
        readonly inherited: boolean;
        /** The frame colour (`frameBackground`): an own one, or the paper the chain ends on. */
        readonly background: string | undefined;
        /** Whether the frame draws its Umrandung (`outlinedFrame`). */
        readonly outlined: boolean;
    };
    /** The Inhaltsfläche. */
    readonly content: {
        /** Whether the content colour counts (`bgActive`). */
        readonly active: boolean;
        /** The content colour (`background`); empty: unset. */
        readonly background: string | undefined;
        /** Its shadow level (`baseElevation`); absent: none. */
        readonly elevation: number | undefined;
        /** Whether it draws its Umrandung (`outlined`). */
        readonly outlined: boolean;
        /**
         * Declared by a widget whose Inhaltsfläche paints a colour of its own and inherits while it is
         * unset (the Dialog widget): set, the colour paints; unset (empty), the surface inherits like
         * every card's, and without the card it keeps the paper. Absent: the content colour above.
         */
        readonly inherits?: { readonly background?: string };
    };
    /** The Theme-Verlauf of the Widget-Fläche (`surfaceGradientOf`); absent: none. */
    readonly gradient: string | undefined;
    /** The glass of the resolved theme (`surfaceMaterialOf`); absent: the surfaces are opaque. */
    readonly glass: Glass | undefined;
    /** The border colour the widget's vis-2 CSS sets; absent: none. */
    readonly borderColor: string | null | undefined;
    /** The surface the widget gives its card; absent: none. */
    readonly surface?: CardSurface;
}

/** What the Kartenanstrich decides. */
export interface CardPaint {
    /** The Rahmenfläche. */
    readonly frame: {
        /** What it paints. */
        readonly paint: SurfacePaint;
        /** Its background colour: the frame colour, unless that is a gradient. */
        readonly backgroundColor: string | undefined;
        /** Its border colour: the frame colour or the vis-2 CSS's without the card, none in it. */
        readonly borderColor: string | null | undefined;
        /** Blur, rim, shadow and the opaque fallbacks of its glass — the tint is the paint; absent: no glass. */
        readonly glass: Record<string, unknown> | undefined;
    };
    /** The Inhaltsfläche. */
    readonly content: {
        /** What it paints. */
        readonly paint: SurfacePaint;
        /** Its border colour: the content colour or the vis-2 CSS's without the card, none in it. */
        readonly borderColor: string | null | undefined;
    };
    /** The glass of the card the contents lie on (`core/widget/useCardGlass`); absent: none. */
    readonly contentGlass: Glass | undefined;
    /** The widget's own surface, while the card paints it. */
    readonly surface: CardSurface | undefined;
}

/**
 * What the two surfaces of a widget card paint (see the module remarks).
 *
 * @param input - The widget's colours, its card, the Theme-Verlauf, the glass and the Umrandung.
 * @returns The paint, glass style and border colour of both surfaces, and the glass of the contents.
 */
/**
 * The margin of a widget's card inside the widget's box (px): `Generic.wrapContent` insets the card by
 * it on every side and clips at the box, so what the card casts beyond its edge must stay within it.
 */
export const CARD_MARGIN = 4;

export default function cardPaint(input: CardPaintInput): CardPaint {
    const { theme, card, frame, content, borderColor } = input;

    // A content colour of the widget's own: a declared one, or the content colour while it counts.
    const own = content.inherits?.background;
    const ownPaints = !!own;
    const ownContent = ownPaints || !!(content.active && content.background);

    // The widget's own surface lies behind a card that inherits on both surfaces; any own colour wins.
    const surface = card && frame.inherited && !ownContent ? input.surface : undefined;
    const gradient = surface?.paint ?? input.gradient;

    // Only an inheriting card paints glass: the tint of the Widget-Fläche (its Theme-Verlauf where it has
    // one) or of the widget's own surface, blur, rim and, unless outlined, the card's shadow.
    const themeGlass = frame.inherited && card ? input.glass : undefined;
    const glass =
        themeGlass && surface
            ? { ...themeGlass, opacity: Math.max(themeGlass.opacity, surface.glassOpacity) }
            : themeGlass;
    const glassStyle =
        glass &&
        glassSurfaceStyle(
            theme,
            glass,
            { outlined: frame.outlined, shadow: frame.outlined ? 'none' : 'card' },
            gradient,
        );
    const { background: glassTint, ...frameGlass } = glassStyle ?? {};

    // Without the card an unset frame paints nothing: its terminal, the paper, names the card (ADR-0004).
    const frameBackground = frame.inherited
        ? card
            ? ((typeof glassTint === 'string' ? glassTint : undefined) ?? gradient ?? frame.background)
            : ''
        : frame.background;
    const frameIsGradient = !!gradientColor(frameBackground);

    // In the card an unset content colour is the paper: MUI's Paper colour, or the Theme-Verlauf.
    const shownBackground =
        content.active && card
            ? content.background || gradient
            : content.active
              ? content.background || 'transparent'
              : card
                ? gradient
                : 'transparent';
    // A declared own colour paints; unset, the surface inherits — without the card the paper.
    const inheritsUnset = !!content.inherits && !ownPaints;
    // Glass on glass (ADR-0126 no. 4): in a glass card an inheriting Inhaltsfläche paints the inner tint
    // and the contents lie on the card's glass; an own content colour paints as set, without either.
    const contentGlass = glassStyle && !ownContent ? glass : undefined;
    const innerTint = contentGlass ? innerGlassStyle(theme, contentGlass).background : undefined;
    const contentBackground = ownPaints ? own : (innerTint ?? (inheritsUnset && !card ? gradient : shownBackground));

    return {
        frame: {
            paint: {
                background: card ? frameBackground : frameBackground || 'transparent',
                // Without the card the transparent frame surface casts no shadow; with the card it keeps
                // MUI's default 1 (ADR-0117 addendum, decision 5).
                elevation: card ? 1 : 0,
                outlined: frame.outlined,
            },
            backgroundColor: card
                ? frameIsGradient
                    ? undefined
                    : frameBackground
                : frameIsGradient
                  ? 'transparent'
                  : frameBackground,
            borderColor: card ? '' : frameBackground || borderColor,
            glass: glassStyle ? frameGlass : undefined,
        },
        content: {
            paint: {
                // The widget's own surface shows through: one surface behind frame and content.
                background: surface ? 'transparent' : contentBackground,
                elevation: surface || content.outlined ? 0 : (content.elevation ?? 0),
                outlined: content.outlined,
            },
            borderColor: card ? '' : content.background || borderColor,
        },
        contentGlass,
        surface,
    };
}

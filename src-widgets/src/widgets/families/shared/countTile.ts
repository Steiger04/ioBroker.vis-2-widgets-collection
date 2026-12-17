/**
 * The count tile (ADR-0122 Nr. 5, Nachtrag „Maßstab und Anordnungswahl“ Nr. 9, Nachtrag 2026-11-28): a
 * count or a word as the main value — „k of n“ heating zones, „k of b“ open circuits, what is still open in
 * the house — and a footer line below it.
 *
 * @module widgets/families/shared/countTile
 * @remarks
 * The tile's plan: in the area the size-stage module's hull leaves the tile (`TileArea`), the footer
 * line shows as soon as it fits at its least Maßstab (its text 11 px), then the tile draws at the
 * largest Maßstab its area holds — the count, the footer line and the hull's head row (damped, never
 * below the hull's design) grow with it. A house type's plan hands it what the tile says — the count's
 * text and the footer line as one object ({@link CountTileText}), which the plan carries on to the
 * drawing (`widgets/families/shared/CountTileContent`); its sizes come from nowhere else. The count's width is reckoned from its characters
 * (0.6 em each, a reserve over the digits' ≈ 0.48 em measured on the Raumthermostat's set-point).
 * Pure; no component.
 */
import { HINT_LINE_DESIGN, hintLineHeight, type Hint, type HintLineSizes } from './HintLine';
import { fittingScale, headScale, leastScale, scaled } from './scaleRule';
import type { TileArea } from './TileStages';
import { STANDARD_THEME_MEASURES, type ThemeMeasures } from './SizeStages';

/** The count tile's design measures: the count's font and line, the footer line's sizes. */
export const COUNT_TILE_DESIGN = {
    /** The count's font in px: the Raumthermostat tile's set-point. */
    main: 32,
    /** The count's line height, a factor of its font. */
    mainLine: 1.2,
    /** The footer line: the Hinweiszeile's in a tile's footer. */
    footer: HINT_LINE_DESIGN.tile,
} as const satisfies { main: number; mainLine: number; footer: HintLineSizes };

/** The width of one character of the count, in em of its font. */
const COUNT_EM = 0.6;

/** The font in px down to which a long word in place of the count gives way to the footer line. */
const LEAST_WORD = 18;

/** What the count tile says, from the house type's plan to the drawing. */
export interface CountTileText {
    /** The count's text, e.g. „2 of 6“. */
    readonly main: string;
    /** The footer line: quiet, or a Meldung (on its toned, padded surface). */
    readonly line: Hint;
}

/** What the count tile shows. */
export interface CountTileInput {
    /** What it says. */
    readonly text: CountTileText;
    /**
     * Whether the main value is a word of any length (the house family): rather than the footer line goes, it is
     * drawn smaller than the Maßstab gives it, and the line no larger than its design then. Left out: a count, which keeps its size.
     */
    readonly word?: boolean;
    /** The theme's measures; the standard theme's where left out. */
    readonly measures?: ThemeMeasures;
}

/** The count tile's plan. */
export interface CountTilePlan {
    /** The Maßstab. */
    readonly scale: number;
    /** The count's font in px. */
    readonly mainFont: number;
    /** The footer line's sizes; none where it does not fit. */
    readonly footer: HintLineSizes | undefined;
    /** The factor the hull draws its head row at (damped, never below 1). */
    readonly headScale: number;
    /** What the tile says, as the plan was handed it. */
    readonly text: CountTileText;
}

/**
 * The factor of the hull's head row at the tile's Maßstab: damped, and never below the hull's design —
 * the tile is the smallest step, its name and open symbol do not shrink.
 *
 * @param scale - The tile's Maßstab.
 * @returns The head row's factor.
 */
const tileHeadScale = (scale: number): number => headScale(Math.max(1, scale));

/**
 * The font of the main value at a Maßstab; a word gives way as far as the width of the area asks for it.
 *
 * @param scale - The Maßstab.
 * @param area - The area the hull leaves the tile.
 * @param input - What the tile shows.
 * @param input.text - What it says.
 * @param input.word - Whether the main value is a word.
 * @returns The font in px.
 */
function mainFontAt(scale: number, area: TileArea, { text, word }: CountTileInput): number {
    const font = COUNT_TILE_DESIGN.main * scale;
    return word ? Math.min(font, Math.max(LEAST_WORD, area.width / (text.main.length * COUNT_EM))) : font;
}

/**
 * Whether the count — and the footer line where it shows — fit the area at a Maßstab.
 *
 * @param scale - The Maßstab.
 * @param area - The area the hull leaves the tile.
 * @param footer - Whether the footer line shows.
 * @param input - What the tile shows.
 * @param measures - The theme's measures.
 * @returns `true` when they fit.
 */
function countFits(
    scale: number,
    area: TileArea,
    footer: boolean,
    input: CountTileInput,
    measures: ThemeMeasures,
): boolean {
    const design = COUNT_TILE_DESIGN;
    const font = mainFontAt(scale, area, input);
    const { main, line } = input.text;
    const footerHeight = footer
        ? area.rowGap + hintLineHeight(scaled(design.footer, scale), line.message ? 'message' : 'line', measures)
        : 0;
    const height = area.height - area.head * (tileHeadScale(scale) - 1) - footerHeight;
    // A word that has given way holds the Maßstab back too: the line below it would outgrow it.
    const keepsStep = scale <= 1 || font === design.main * scale;
    return keepsStep && main.length * COUNT_EM * font <= area.width && design.mainLine * font <= height;
}

/**
 * The count tile's plan for its area.
 *
 * @param area - The area the size-stage module's hull leaves the tile.
 * @param input - What the tile says and the theme's measures.
 * @returns The Maßstab, the count's font, the footer line's sizes where it shows, the head row's factor
 *   and what the tile says.
 */
export function countTilePlan(area: TileArea, input: CountTileInput): CountTilePlan {
    const design = COUNT_TILE_DESIGN;
    const measures = input.measures ?? STANDARD_THEME_MEASURES;
    // Whether the footer holds is asked at its exact least Maßstab; the found Maßstab is rounded down.
    const footerLeast = leastScale({ controls: [], texts: [design.footer.font] });
    const footer = countFits(footerLeast, area, true, input, measures);
    const least = footer ? footerLeast : leastScale({ controls: [], texts: [design.main] });
    const found = fittingScale(scale => countFits(scale, area, footer, input, measures));
    // A tile too small even for the least Maßstab draws at the largest that fits, never below 11 px.
    const scale = footer ? Math.max(least, found) : found;
    return {
        scale,
        mainFont: mainFontAt(Math.max(least, scale), area, input),
        footer: footer ? scaled(design.footer, scale) : undefined,
        headScale: tileHeadScale(scale),
        text: input.text,
    };
}

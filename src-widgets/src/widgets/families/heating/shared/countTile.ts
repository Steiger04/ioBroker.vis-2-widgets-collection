/**
 * The count tile of the heating family's house types (ADR-0122 Nr. 5, Nachtrag „Maßstab und
 * Anordnungswahl“ Nr. 9, Nachtrag 2026-11-28): a count as the main value — „k of n“ heating zones,
 * „k of b“ open circuits — and a footer line below it.
 *
 * @module widgets/families/heating/shared/countTile
 * @remarks
 * The tile's plan: in the area the size-stage module's hull leaves the tile (`TileArea`), the footer
 * line shows as soon as it fits at its least Maßstab (its text 11 px), then the tile draws at the
 * largest Maßstab its area holds — the count, the footer line and the hull's head row (damped, never
 * below the hull's design) grow with it. A house type's plan hands it what the tile says — the count's
 * text and the footer line as one object ({@link CountTileText}), which the plan carries on to the
 * drawing (`widgets/families/heating/shared/CountTileContent`); its sizes come from nowhere else. The count's width is reckoned from its characters
 * (0.6 em each, a reserve over the digits' ≈ 0.48 em measured on the Raumthermostat's set-point).
 * Pure; no component.
 */
import { HINT_LINE_DESIGN, hintLineHeight, type HintLineSizes } from './HintLine';
import { fittingScale, headScale, leastScale, scaled } from '@/widgets/families/shared/scaleRule';
import type { TileArea } from './HeatingSizeStages';
import { STANDARD_THEME_MEASURES, type ThemeMeasures } from '@/widgets/families/shared/SizeStages';
import type { ZoneHint } from './zoneStatus';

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

/** What the count tile says, from the house type's plan to the drawing. */
export interface CountTileText {
    /** The count's text, e.g. „2 of 6“. */
    readonly main: string;
    /** The footer line: quiet, or a Meldung (on its toned, padded surface). */
    readonly line: ZoneHint;
}

/** What the count tile shows. */
export interface CountTileInput {
    /** What it says. */
    readonly text: CountTileText;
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
    const font = design.main * scale;
    const { main, line } = input.text;
    const footerHeight = footer
        ? area.rowGap + hintLineHeight(scaled(design.footer, scale), line.message ? 'message' : 'line', measures)
        : 0;
    const height = area.height - area.head * (tileHeadScale(scale) - 1) - footerHeight;
    return main.length * COUNT_EM * font <= area.width && design.mainLine * font <= height;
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
        mainFont: Math.max(design.main * least, design.main * scale),
        footer: footer ? scaled(design.footer, scale) : undefined,
        headScale: tileHeadScale(scale),
        text: input.text,
    };
}

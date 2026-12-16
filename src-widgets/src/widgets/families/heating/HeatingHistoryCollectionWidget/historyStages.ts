/**
 * The sizes of the Verlauf: its size rule, its stages and the plan of a box (ADR-0122 Nr. 1,
 * Nachtrag „Maßstab und Anordnungswahl“, Nachtrag 2026-11-29 grilling of stage 3).
 *
 * @module widgets/families/heating/HeatingHistoryCollectionWidget/historyStages
 * @remarks
 * The one place the type's sizes come from; no part sets a size of its own. The thresholds follow
 * from the content's need at the least Maßstab (Nr. 6), not from the canvas's outer sizes; the rule
 * reads the box inside the Inhaltsabstand.
 *
 * - **Voll:** the head row (the Kartenkopf as a row with symbol and second line, beside it the range
 *   segment Heute / 7 Tage), the legend in one line and the chart. The chart's design is the canvas's
 *   at its design size, 698 × 200 px with its time labels, and scales with the Maßstab like every
 *   other part; above it the chart fills the height the other parts leave. It holds while all of
 *   them fit at the least Maßstab and draws at the largest Maßstab its box holds (at most 2.0). The
 *   canvas's condition „chart at least 518 px wide“ shrinks the chart alone at fixed texts — it is
 *   inventory, compared in the plan's test.
 * - **Einfach:** the head row (the Kartenkopf's name, beside it „Ist jetzt“ with the reported Ist, as
 *   the canvas sets them) above today's curve of Ist without axes, which fills the rest. It holds
 *   while the head row and the least curve fit at the least Maßstab.
 * - **Mini:** the family's value tile (`widgets/families/heating/shared/countTile`): the reported Ist, the footer line
 *   „Ist jetzt“ where it keeps 11 px.
 *
 * The bounds are the family's (`SCALE_BOUNDS`: no font below 11 px, at most 2.0); the axis labels stay
 * at 11 px where the Maßstab would take them below, as the ring numbers do (ADR-0122 Nachtrag
 * 2026-11-29 design review), so they do not bound it. Text widths are estimated by the family's
 * estimate per character (`textWidth`), the Kartenkopf by its need (`kartenkopfNeed`); texts that do
 * not fit end with an ellipsis. Measures named `…Units` are in the theme's spacing units, the others
 * in px; the plan counts the units with the theme's spacing (`ThemeMeasures`). Pure; no component.
 */
import { countTilePlan, type CountTilePlan, type CountTileText } from '@/widgets/families/heating/shared/countTile';
import { kartenkopfNeed, type KartenkopfLines } from '@/widgets/families/heating/shared/Kartenkopf';
import {
    KARTENKOPF_DAMPED_TEXTS,
    KARTENKOPF_DESIGN,
    kartenkopfSizes,
    textWidth,
    type KartenkopfSizes,
} from '@/widgets/families/heating/shared/kartenkopfSizes';
import {
    SEGMENT_DESIGN,
    segmentSizes,
    segmentWidth,
    type SegmentSizes,
} from '@/widgets/families/heating/shared/partSizes';
import { headScale, leastScale, SCALE_BOUNDS, scaled } from '@/widgets/families/shared/scaleRule';
import type { TileArea } from '@/widgets/families/heating/shared/HeatingSizeStages';
import { STANDARD_THEME_MEASURES, type ThemeMeasures } from '@/widgets/families/shared/SizeStages';
import {
    arrangementLeastBox,
    boxStage,
    chooseArrangement,
    type Arrangement,
} from '@/widgets/families/shared/stageChoice';
import { showsVoll, startArrangementOf, type StartArrangement } from '@/widgets/families/shared/startArrangement';
import type { DrawnStage, MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';

/** What the Start-Anordnung shows: the legend's three entries Ist, Soll and Ventil. */
export const HISTORY_START_SHAPE = { legend: 3 } as const;

/** The design measures of the parts; the plan scales every one by the Maßstab. */
export const HISTORY_DESIGN = {
    /** Between the head row, the legend and the chart (Voll), between head row and curve (Einfach). */
    gapUnits: 1.5,
    /** The legend: its font, a swatch's width and the bar swatch's edge. */
    legendFont: 12.5,
    legendSwatch: 16,
    legendBar: 10,
    /** Between swatch, name and value of an entry, and between two entries. */
    legendGapUnits: 0.75,
    legendColumnGapUnits: 2,
    /** The chart at the design: plot and time labels, the canvas's at 780 × 380. */
    chartWidth: 698,
    chartHeight: 200,
    /** The axis labels' font (never below 11 px, see the module). */
    axisFont: 11.5,
    /** Einfach: the reported Ist's font, the label „Ist jetzt“, between the two. */
    nowValue: 20,
    nowLabel: 12.5,
    nowGapUnits: 0.875,
    /** Einfach: the least curve. */
    curveWidth: 120,
    curveHeight: 48,
} as const;

/** The line height of Einfach's reported Ist, a factor of its font. */
export const NOW_VALUE_LINE = 1.2;

/**
 * The texts the plan counts, in characters: a legend entry's name („Set point“) and value
 * („21.5 °C“), Einfach's label („Actual now“; then an ellipsis) and its value.
 */
const TEXT_CHARS = { legendName: 9, legendValue: 7, nowLabel: 10, nowValue: 7 } as const;

/** What the plan reads beyond the box. */
export interface HistoryShapeInput {
    /** The legend's entries (Ist, and Soll and Ventil where bound); 3 when left out. */
    readonly legend?: number;
    /** What the tile says: the Ist and its footer line; „–“ and a quiet line when left out. */
    readonly tile?: CountTileText;
    /** The Kartenkopf's lines that stand unshortened in Voll (a Start-Anordnung); none when left out. */
    readonly headLines?: KartenkopfLines;
    /** The theme's measures; the standard where left out. */
    readonly measures?: ThemeMeasures;
}

/** The shape with every value set. */
interface HistoryShape {
    readonly legend: number;
    readonly tile: CountTileText;
    readonly headLines: KartenkopfLines | undefined;
    readonly measures: ThemeMeasures;
}

const shapeOf = (input: HistoryShapeInput = {}): HistoryShape => ({
    legend: Math.max(1, input.legend ?? HISTORY_START_SHAPE.legend),
    tile: input.tile ?? { main: '–', line: { text: '' } },
    headLines: input.headLines,
    measures: input.measures ?? STANDARD_THEME_MEASURES,
});

/** The scaled design measures. */
export type HistoryDesign = { readonly [Key in keyof typeof HISTORY_DESIGN]: number };

/** The sizes the parts of the Verlauf draw at: the Maßstab and every measure at it. */
export interface HistorySizes {
    readonly scale: number;
    /** The Kartenkopf at the damped factor. */
    readonly head: KartenkopfSizes;
    /** The range segment. */
    readonly segment: SegmentSizes;
    /** The segment's width in px. */
    readonly segmentWidth: number;
    readonly design: HistoryDesign;
    /** The legend's font in px. */
    readonly legendFont: number;
    /** The axis labels' font in px: never below 11. */
    readonly axisFont: number;
    /** The chart's least box in px (Voll); the curve's (Einfach). */
    readonly chart: MeasuredBox;
}

/** Voll's least Maßstab: the legend and the segment keep 11 px, the Kartenkopf damped. */
const VOLL_LEAST = leastScale({
    controls: [],
    texts: [HISTORY_DESIGN.legendFont, SEGMENT_DESIGN.font],
    damped: KARTENKOPF_DAMPED_TEXTS,
});

/** Einfach's least Maßstab: the label and the value keep 11 px, the Kartenkopf's name damped. */
const EINFACH_LEAST = leastScale({
    controls: [],
    texts: [HISTORY_DESIGN.nowLabel, HISTORY_DESIGN.nowValue],
    damped: [KARTENKOPF_DESIGN.name],
});

/**
 * The sizes of a stage at a Maßstab.
 *
 * @param stage - Voll or Einfach.
 * @param scale - The Maßstab.
 * @param measures - The theme's measures.
 * @returns The sizes.
 */
function sizesAt(stage: DrawnStage, scale: number, measures: ThemeMeasures): HistorySizes {
    const design = scaled(HISTORY_DESIGN, scale);
    const segment = segmentSizes(scale);
    return {
        scale,
        head: kartenkopfSizes(headScale(scale)),
        segment,
        segmentWidth: segmentWidth(segment, 2, measures.spacing),
        design,
        legendFont: design.legendFont,
        axisFont: Math.max(SCALE_BOUNDS.minText, design.axisFont),
        chart:
            stage === 'voll'
                ? { width: design.chartWidth, height: design.chartHeight }
                : { width: design.curveWidth, height: design.curveHeight },
    };
}

/**
 * Voll's need at a Maßstab: the head row (Kartenkopf with symbol and second line, the segment), the
 * legend in one line and the chart, a gap between each.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns Its width and height in px.
 */
function vollNeed(sizes: HistorySizes, shape: HistoryShape): MeasuredBox {
    const { design: d, head } = sizes;
    const { spacing } = shape.measures;
    const kopf = kartenkopfNeed(
        head,
        { form: 'zeile', symbol: true, secondLine: true, chips: [], lines: shape.headLines },
        shape.measures,
    );
    const headRow = {
        width: kopf.width + head.rowGapUnits * spacing + sizes.segmentWidth,
        height: Math.max(kopf.height, sizes.segment.height),
    };
    const entry =
        d.legendSwatch +
        textWidth(TEXT_CHARS.legendName, d.legendFont) +
        textWidth(TEXT_CHARS.legendValue, d.legendFont) +
        2 * d.legendGapUnits * spacing;
    const legend = {
        width: shape.legend * entry + (shape.legend - 1) * d.legendColumnGapUnits * spacing,
        height: d.legendFont * shape.measures.textLine,
    };
    return {
        width: Math.max(headRow.width, legend.width, sizes.chart.width),
        height: headRow.height + legend.height + sizes.chart.height + 2 * d.gapUnits * spacing,
    };
}

/**
 * Einfach's need at a Maßstab: the head row (the Kartenkopf's name, the label and the reported Ist)
 * above the least curve, a gap between them.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns Its width and height in px.
 */
function einfachNeed(sizes: HistorySizes, shape: HistoryShape): MeasuredBox {
    const { design: d, head } = sizes;
    const { spacing } = shape.measures;
    const name = kartenkopfNeed(head, { form: 'zeile', chips: [] }, shape.measures);
    const now = {
        width:
            textWidth(TEXT_CHARS.nowLabel, d.nowLabel) +
            d.nowGapUnits * spacing +
            textWidth(TEXT_CHARS.nowValue, d.nowValue),
        height: d.nowValue * NOW_VALUE_LINE,
    };
    return {
        width: Math.max(name.width + head.rowGapUnits * spacing + now.width, sizes.chart.width),
        height: Math.max(name.height, now.height) + d.gapUnits * spacing + sizes.chart.height,
    };
}

/** A drawn stage's need at a Maßstab. */
const needAt = (stage: DrawnStage, scale: number, shape: HistoryShape): MeasuredBox => {
    const sizes = sizesAt(stage, scale, shape.measures);
    return stage === 'voll' ? vollNeed(sizes, shape) : einfachNeed(sizes, shape);
};

/** A drawn stage as the stage-choice scaffold reads it: its need and its least Maßstab. */
const arrangementOf = (stage: DrawnStage, shape: HistoryShape): Arrangement => ({
    least: stage === 'voll' ? VOLL_LEAST : EINFACH_LEAST,
    need: scale => needAt(stage, scale, shape),
});

/**
 * The Verlauf's size rule (ADR-0122 Nr. 5): Voll while head row, legend and chart fit at the least
 * Maßstab, else Einfach while its head row and the least curve fit, else the tile.
 *
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the content shows.
 * @returns The stage the box allows.
 */
export function historyStage(box: MeasuredBox, input: HistoryShapeInput = {}): SizeStage {
    const shape = shapeOf(input);
    return boxStage({ voll: [arrangementOf('voll', shape)], einfach: [arrangementOf('einfach', shape)] }, box);
}

/**
 * The least box a drawn stage holds in: its whole content at the least Maßstab.
 *
 * @param stage - The drawn stage.
 * @param input - What the content shows.
 * @returns The least box in px.
 */
export function historyLeastBox(stage: DrawnStage, input: HistoryShapeInput = {}): MeasuredBox {
    return arrangementLeastBox(arrangementOf(stage, shapeOf(input)));
}

/** The plan of a drawn stage. */
export interface HistoryStagePlan {
    readonly stage: DrawnStage;
    readonly sizes: HistorySizes;
}

/** The plan of the Mini stage: the family's value tile. */
export interface HistoryMiniPlan {
    readonly stage: 'mini';
    readonly tile: CountTilePlan;
}

/** The whole plan of the Verlauf for a box. */
export type HistoryPlan = HistoryStagePlan | HistoryMiniPlan;

/**
 * The Verlauf's arrangement plan: from the effective stage, the box and what the content shows to
 * the Maßstab and the sizes of every part.
 *
 * @param stage - The effective stage (Mini for the tile).
 * @param box - The measured box inside the Inhaltsabstand; for the tile the area the hull leaves it.
 * @param input - What the content shows.
 * @returns The plan.
 */
export function historyPlan(stage: 'mini', box: TileArea, input?: HistoryShapeInput): HistoryMiniPlan;
export function historyPlan(stage: DrawnStage, box: MeasuredBox, input?: HistoryShapeInput): HistoryStagePlan;
export function historyPlan(stage: SizeStage, box: MeasuredBox | TileArea, input: HistoryShapeInput = {}): HistoryPlan {
    const shape = shapeOf(input);
    if (stage === 'mini') {
        return { stage, tile: countTilePlan(box as TileArea, { text: shape.tile, measures: shape.measures }) };
    }
    const arrangement = arrangementOf(stage, shape);
    const { scale } = chooseArrangement([[arrangement]], box, arrangement);
    return { stage, sizes: sizesAt(stage, scale, shape.measures) };
}

/**
 * The Kartenkopf of the standard content, unshortened: the type name and „Ist jetzt 20.9 °C“, each in
 * the longest interface language (pinned by `widgets/families/heating/shared/startKartenkopf.test`).
 */
export const HISTORY_START_HEAD: KartenkopfLines = { name: 12, second: 27 };

/** The Start-Anordnung's content: its shape ({@link HISTORY_START_SHAPE}) with the Kartenkopf unshortened. */
const START_CONTENT: HistoryShapeInput = { ...HISTORY_START_SHAPE, headLines: HISTORY_START_HEAD };

/**
 * The Start-Anordnung of the Verlauf (ADR-0122 Nachtrag 2026-11-30, K2): Voll with its standard
 * content; its start size and its Mini-Dialog's size follow from it.
 */
export const HISTORY_START: StartArrangement = startArrangementOf({
    least: historyLeastBox('voll', START_CONTENT),
    stage: box => historyStage(box, START_CONTENT),
    shows: box =>
        showsVoll(
            box,
            { stage: historyStage, plan: (inBox, content) => historyPlan('voll', inBox, content) },
            { counted: START_CONTENT, drawn: HISTORY_START_SHAPE },
        ),
});

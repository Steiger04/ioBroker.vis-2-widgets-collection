/**
 * The sizes of the Fußbodenheizung: its size rule, its arrangements and the arrangement plan of a
 * box (ADR-0122 Nr. 1, Nachtrag K7, Nachtrag „Maßstab und Anordnungswahl“, Nachtrag 2026-11-28).
 *
 * @module widgets/families/heating/HeatingFloorCollectionWidget/floorHeatingStages
 * @remarks
 * The one place the type's sizes come from; no part sets a size of its own. The thresholds follow
 * from the content's need at the least Maßstab (Nr. 6), not from the design's outer sizes; the rule
 * reads the box inside the Inhaltsabstand.
 *
 * - **Voll:** the Kartenkopf (row, with symbol and second line), the circuit bars in circuit order,
 *   the zone buttons (one width from the plan, wrapping) and the selected zone's detail bar. It
 *   holds while all of them fit at the least Maßstab — a bar as wide as its longest default label
 *   („Kreis 12“) needs at its font, the zone buttons in as many rows as they wrap to, the detail bar
 *   in one row. It draws at the largest Maßstab its box holds (at most 2.0); the bars' track fills
 *   the height the other parts leave.
 * - **Einfach:** the Kartenkopf as a row (name and chips) and one row per zone (name, a horizontal
 *   bar of the valve mean, the mean in %) in a scroll area. It holds while the Kartenkopf row and
 *   one zone row fit at the least Maßstab; it draws at the largest Maßstab at which every row fits,
 *   and at the least one where they scroll.
 * - **Mini:** the house types' count tile (`widgets/families/heating/shared/countTile`) with what the content says in it
 *   („k von b“, the footer „Heizkreise geöffnet“ where it keeps 11 px).
 *
 * The bounds are the family's (`SCALE_BOUNDS`: ± not below 40 px, no font below 11 px, at most
 * 2.0). Text widths are estimated by the family's estimate per character (`textWidth`), the
 * Kartenkopf by its need (`kartenkopfNeed`: the family's name reserve, the chips from their texts);
 * texts that do not fit end with an ellipsis. Measures named `…Units` are
 * in the theme's spacing units, the others in px; the plan counts the units with the theme's spacing
 * (`ThemeMeasures`). Pure; no component.
 */
import { kartenkopfNeed, type KartenkopfLines } from '@/widgets/families/heating/shared/Kartenkopf';
import {
    KARTENKOPF_DAMPED_TEXTS,
    KARTENKOPF_DESIGN,
    kartenkopfSizes,
    textWidth,
    type KartenkopfSizes,
} from '@/widgets/families/heating/shared/kartenkopfSizes';
import { PILL_DESIGN } from '@/widgets/families/shared/pillSizes';
import { headScale, leastScale, scaled } from '@/widgets/families/shared/scaleRule';
import { countTilePlan, type CountTilePlan, type CountTileText } from '@/widgets/families/heating/shared/countTile';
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

/**
 * What the Start-Anordnung shows at its fullest: twelve circuits and four zones, each bar as wide as
 * the longest default label of all interface languages („Circuito 12“, eleven characters), the
 * Kartenkopf's chips at their longest („12 de 12 circuitos abiertos“, 27, and „4 Meldungen“ in
 * Ukrainian, 14; pinned by test) — so the start size reaches Voll in every language. The plan counts
 * only the chips' length.
 */
export const FLOOR_HEATING_START_SHAPE = {
    circuits: 12,
    zones: 4,
    labelChars: 11,
    chips: ['0'.repeat(27), '0'.repeat(14)],
} as const satisfies FloorHeatingShapeInput;

/** The design measures of the parts; the plan scales every one by the Maßstab. */
export const FLOOR_HEATING_DESIGN = {
    /** Between the Kartenkopf, the circuit bars, the zone buttons and the detail bar. */
    gapUnits: 1.5,
    /** Between two circuit bars. */
    barGapUnits: 1,
    /** The least height of a bar's track; it grows with the box. */
    barTrack: 96,
    /** A bar's track: its widest, its corner radius. */
    barWidth: 72,
    barRadius: 8,
    /** A bar's value above and its label below, with their lines. */
    barValue: 13,
    barValueLine: 18,
    barLabel: 12,
    barLabelLine: 16,
    /** Between value, track and label. */
    barTextGapUnits: 0.5,
    /** The Störungsmarke on a track: the triangle's width and height, its inset from the track's top. */
    barSign: 9,
    barSignHeight: 9 * 0.9,
    barSignInset: 6,
    /**
     * A zone button: height, name font, actual font, inner padding, corner radius (the pills' rule),
     * the triangle's width and height.
     */
    zoneHeight: PILL_DESIGN.height,
    zoneName: 13.5,
    zoneActual: 13,
    zonePadUnits: 1.5,
    zoneRadius: PILL_DESIGN.radius,
    zoneSign: 9,
    zoneSignHeight: 9 * 0.9,
    /** Between two zone buttons, and between name, actual and triangle in a button. */
    zoneGapUnits: 1,
    zoneInnerGapUnits: 0.75,
    /** The detail bar: inner padding, corner radius, its name and circuits, labels and values. */
    detailPadUnits: 1.5,
    detailRadius: PILL_DESIGN.radius,
    detailName: 15,
    detailNameLine: 20,
    detailLabel: 12,
    detailLabelLine: 16,
    detailValue: 15,
    /** Between the parts of the detail bar, and between a label and its value. */
    detailGapUnits: 2,
    detailLabelGapUnits: 0.75,
    /** The set-point, the ± keys and the open symbol (one edge), their symbol, between ± and the set-point. */
    setpointValue: 16,
    step: 44,
    stepIcon: 22,
    stepGapUnits: 1,
    /** Einfach: a zone row's height, its name and value fonts, the bar's height, the triangle's width and height. */
    rowHeight: 36,
    rowName: 14,
    rowValue: 14.5,
    rowTrack: 8,
    rowSign: 9,
    rowSignHeight: 9 * 0.9,
    /** Einfach: between the row's parts, its inner padding at the sides, its corners. */
    rowGapUnits: 1.5,
    rowPadUnits: 1,
    rowRadius: 8,
} as const;

/** The opacity of a circuit outside the selected zone (no size: never scaled). */
export const FLOOR_HEATING_DIMMED_OPACITY = 0.35;

/**
 * The texts the plan counts, in characters: what a part needs before its text ends with an
 * ellipsis (names), or what its longest value takes (readings, „100 %“).
 */
const TEXT_CHARS = {
    /** A bar's value „100 %“. */
    barValue: 5,
    /** A zone button's name (then an ellipsis) and its actual temperature „20.5 °C“. */
    zoneName: 10,
    zoneActual: 7,
    /** The detail bar: the zone's name (then an ellipsis), „Actual“, „Valve mean“, „Set point“ and their values. */
    detailName: 8,
    actualLabel: 6,
    actualValue: 7,
    meanLabel: 10,
    meanValue: 5,
    setpointLabel: 9,
    setpointValue: 7,
    /** An Einfach row: the name column and the mean „100 %“. */
    rowName: 10,
    rowValue: 5,
} as const;

/** The least width of an Einfach row's bar in px at the design. */
const ROW_TRACK_LEAST = 48;

/** The default circuit label „Kreis 12“ in characters. */
const LABEL_CHARS = 8;

/** What the plan reads beyond the box. */
export interface FloorHeatingShapeInput {
    /** The number of circuits (the circuit bars' derivation, `circuitBarsShown`). */
    readonly circuits?: number;
    /** The number of zones (`eintragAnzahl`). */
    readonly zones?: number;
    /**
     * The characters of the longest default circuit label („Kreis 12“; the circuit bars' derivation);
     * 8 when left out.
     */
    readonly labelChars?: number;
    /** The texts of the Kartenkopf's chips, in order. */
    readonly chips?: readonly string[];
    /** What the tile says: „k von b“ and its footer line; „0 / 0“ and a quiet line when left out. */
    readonly tile?: CountTileText;
    /** The Kartenkopf's lines that stand unshortened in Voll (a Start-Anordnung); none when left out. */
    readonly headLines?: KartenkopfLines;
    /** The theme's measures; the standard where left out. */
    readonly measures?: ThemeMeasures;
}

/** The shape with every value set. */
interface FloorHeatingShape {
    readonly circuits: number;
    readonly zones: number;
    readonly labelChars: number;
    readonly chips: readonly string[];
    readonly tile: CountTileText;
    readonly headLines: KartenkopfLines | undefined;
    readonly measures: ThemeMeasures;
}

const shapeOf = (input: FloorHeatingShapeInput = {}): FloorHeatingShape => ({
    circuits: Math.max(0, input.circuits ?? 0),
    zones: Math.max(0, input.zones ?? 0),
    labelChars: input.labelChars ?? LABEL_CHARS,
    chips: input.chips ?? [],
    tile: input.tile ?? { main: '0 / 0', line: { text: '' } },
    headLines: input.headLines,
    measures: input.measures ?? STANDARD_THEME_MEASURES,
});

/** The scaled design measures. */
export type FloorHeatingDesign = { readonly [Key in keyof typeof FLOOR_HEATING_DESIGN]: number };

/** The sizes the parts of the Fußbodenheizung draw at: the Maßstab and every measure at it. */
export interface FloorHeatingSizes {
    readonly scale: number;
    /** The Kartenkopf at the damped factor. */
    readonly head: KartenkopfSizes;
    readonly design: FloorHeatingDesign;
    /** A zone button's width in px: name, actual temperature and triangle with its padding. */
    readonly zoneWidth: number;
    /** An Einfach row's name column in px. */
    readonly rowNameWidth: number;
    /** An Einfach row's value column in px. */
    readonly rowValueWidth: number;
}

/** Voll's least Maßstab: ± keep 40 px, every text 11 px, the Kartenkopf damped. */
const VOLL_LEAST = leastScale({
    controls: [FLOOR_HEATING_DESIGN.step],
    texts: [
        FLOOR_HEATING_DESIGN.barValue,
        FLOOR_HEATING_DESIGN.barLabel,
        FLOOR_HEATING_DESIGN.zoneName,
        FLOOR_HEATING_DESIGN.zoneActual,
        FLOOR_HEATING_DESIGN.detailName,
        FLOOR_HEATING_DESIGN.detailLabel,
        FLOOR_HEATING_DESIGN.detailValue,
        FLOOR_HEATING_DESIGN.setpointValue,
    ],
    damped: KARTENKOPF_DAMPED_TEXTS,
});

/** Einfach's least Maßstab: the row's texts 11 px, the Kartenkopf row damped. */
const EINFACH_LEAST = leastScale({
    controls: [],
    texts: [FLOOR_HEATING_DESIGN.rowName, FLOOR_HEATING_DESIGN.rowValue],
    damped: [KARTENKOPF_DESIGN.name, KARTENKOPF_DESIGN.chipFont],
});

/**
 * The sizes at a Maßstab.
 *
 * @param scale - The Maßstab.
 * @param measures - The theme's measures.
 * @returns The sizes.
 */
function sizesAt(scale: number, measures: ThemeMeasures): FloorHeatingSizes {
    const design = scaled(FLOOR_HEATING_DESIGN, scale);
    const { spacing } = measures;
    return {
        scale,
        head: kartenkopfSizes(headScale(scale)),
        design,
        zoneWidth:
            2 * design.zonePadUnits * spacing +
            2 * design.zoneInnerGapUnits * spacing +
            textWidth(TEXT_CHARS.zoneName, design.zoneName) +
            textWidth(TEXT_CHARS.zoneActual, design.zoneActual) +
            design.zoneSign,
        rowNameWidth: textWidth(TEXT_CHARS.rowName, design.rowName),
        rowValueWidth: textWidth(TEXT_CHARS.rowValue, design.rowValue),
    };
}

/**
 * The Kartenkopf's need (`kartenkopfNeed`): in Voll the row with symbol and second line, in Einfach
 * the row of name and chips.
 *
 * @param head - The Kartenkopf's sizes.
 * @param stage - Voll or Einfach.
 * @param shape - What the plan reads beyond the box.
 * @returns Its width and height in px.
 */
const headNeed = (head: KartenkopfSizes, stage: DrawnStage, shape: FloorHeatingShape): MeasuredBox =>
    kartenkopfNeed(
        head,
        {
            form: 'zeile',
            symbol: stage === 'voll',
            secondLine: stage === 'voll',
            chips: shape.chips,
            lines: stage === 'voll' ? shape.headLines : undefined,
        },
        shape.measures,
    );

/**
 * The width Voll needs at a Maßstab: the widest of the bar row, the detail bar, a zone button and
 * the Kartenkopf row — the zone buttons wrap, so their rows count in the height.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The width in px.
 */
function vollWidth(sizes: FloorHeatingSizes, shape: FloorHeatingShape): number {
    const { design: d, head } = sizes;
    const { spacing } = shape.measures;
    const bar = Math.max(textWidth(shape.labelChars, d.barLabel), textWidth(TEXT_CHARS.barValue, d.barValue));
    const bars = shape.circuits * bar + Math.max(0, shape.circuits - 1) * d.barGapUnits * spacing;
    const labelled = (label: number, value: number, font: number): number =>
        textWidth(label, d.detailLabel) + d.detailLabelGapUnits * spacing + textWidth(value, font);
    const detail =
        2 * d.detailPadUnits * spacing +
        textWidth(TEXT_CHARS.detailName, d.detailName) +
        labelled(TEXT_CHARS.actualLabel, TEXT_CHARS.actualValue, d.detailValue) +
        labelled(TEXT_CHARS.meanLabel, TEXT_CHARS.meanValue, d.detailValue) +
        // − set-point +, and the open symbol.
        2 * (d.step + d.stepGapUnits * spacing) +
        labelled(TEXT_CHARS.setpointLabel, TEXT_CHARS.setpointValue, d.setpointValue) +
        d.step +
        4 * d.detailGapUnits * spacing;
    const headRow = headNeed(head, 'voll', shape).width;
    return Math.max(bars, headRow, shape.zones ? Math.max(detail, sizes.zoneWidth) : 0);
}

/**
 * The rows the zone buttons wrap to in a width.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param width - The box's width.
 * @param shape - What the plan reads beyond the box.
 * @returns The rows; 0 without a zone.
 */
function zoneRows(sizes: FloorHeatingSizes, width: number, shape: FloorHeatingShape): number {
    if (!shape.zones) {
        return 0;
    }
    const gap = sizes.design.zoneGapUnits * shape.measures.spacing;
    const perRow = Math.max(1, Math.floor((width + gap) / (sizes.zoneWidth + gap)));
    return Math.ceil(shape.zones / perRow);
}

/**
 * The height Voll needs at a Maßstab in a width: the Kartenkopf, the bars at their least track with
 * value and label, the zone buttons' rows and the detail bar, a gap between each.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param width - The box's width (the zone buttons wrap in it).
 * @param shape - What the plan reads beyond the box.
 * @returns The height in px.
 */
function vollHeight(sizes: FloorHeatingSizes, width: number, shape: FloorHeatingShape): number {
    const { design: d, head } = sizes;
    const { spacing } = shape.measures;
    const headHeight = headNeed(head, 'voll', shape).height;
    const bars = d.barValueLine + d.barTrack + d.barLabelLine + 2 * d.barTextGapUnits * spacing;
    const rows = zoneRows(sizes, width, shape);
    const parts = [headHeight, bars];
    if (rows) {
        parts.push(rows * d.zoneHeight + (rows - 1) * d.zoneGapUnits * spacing);
        parts.push(Math.max(d.step, d.detailNameLine + d.detailLabelLine) + 2 * d.detailPadUnits * spacing);
    }
    return parts.reduce((sum, part) => sum + part, 0) + (parts.length - 1) * d.gapUnits * spacing;
}

/** Voll as the stage-choice scaffold reads it: its whole content, the zone buttons wrapped in the box's width. */
const vollArrangement = (shape: FloorHeatingShape): Arrangement => ({
    least: VOLL_LEAST,
    need: (scale, box) => {
        const sizes = sizesAt(scale, shape.measures);
        return { width: vollWidth(sizes, shape), height: vollHeight(sizes, box.width, shape) };
    },
});

/**
 * The width Einfach needs at a Maßstab: a zone row (name column, the least bar, the value) and the
 * Kartenkopf row (name before its ellipsis and the chips).
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The width in px.
 */
function einfachWidth(sizes: FloorHeatingSizes, shape: FloorHeatingShape): number {
    const { design: d, head } = sizes;
    const { spacing } = shape.measures;
    const row =
        2 * d.rowPadUnits * spacing +
        sizes.rowNameWidth +
        ROW_TRACK_LEAST * sizes.scale +
        sizes.rowValueWidth +
        2 * d.rowGapUnits * spacing;
    return Math.max(row, headNeed(head, 'einfach', shape).width);
}

/**
 * The height Einfach needs at a Maßstab for a number of rows: the Kartenkopf row, a gap and the rows.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param rows - The zone rows that count.
 * @param shape - What the plan reads beyond the box.
 * @returns The height in px.
 */
function einfachHeight(sizes: FloorHeatingSizes, rows: number, shape: FloorHeatingShape): number {
    const { design: d, head } = sizes;
    const headRow = headNeed(head, 'einfach', shape).height;
    return headRow + (rows ? d.gapUnits * shape.measures.spacing + rows * d.rowHeight : 0);
}

/** Einfach as the stage-choice scaffold reads it, with a number of zone rows. */
const einfachArrangement = (rows: number, shape: FloorHeatingShape): Arrangement => ({
    least: EINFACH_LEAST,
    need: scale => {
        const sizes = sizesAt(scale, shape.measures);
        return { width: einfachWidth(sizes, shape), height: einfachHeight(sizes, rows, shape) };
    },
});

/**
 * The Fußbodenheizung's size rule (ADR-0122 Nr. 5): Voll while its whole content fits at the least
 * Maßstab, else Einfach while the Kartenkopf row and one zone row fit, else the tile.
 *
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the content shows.
 * @returns The stage the box allows.
 */
export function floorHeatingStage(box: MeasuredBox, input: FloorHeatingShapeInput = {}): SizeStage {
    const shape = shapeOf(input);
    return boxStage(
        { voll: [vollArrangement(shape)], einfach: [einfachArrangement(Math.min(1, shape.zones), shape)] },
        box,
    );
}

/**
 * The least box a drawn stage holds in: its whole content at the least Maßstab — the zone buttons
 * wrapped in the width the other parts need.
 *
 * @param stage - The drawn stage.
 * @param input - What the content shows.
 * @returns The least box in px.
 */
export function floorHeatingLeastBox(stage: DrawnStage, input: FloorHeatingShapeInput = {}): MeasuredBox {
    const shape = shapeOf(input);
    return arrangementLeastBox(
        stage === 'voll' ? vollArrangement(shape) : einfachArrangement(Math.min(1, shape.zones), shape),
    );
}

/** The plan of a drawn stage. */
export interface FloorHeatingStagePlan {
    readonly stage: DrawnStage;
    readonly sizes: FloorHeatingSizes;
}

/** The plan of the Mini stage: the count tile of the house types. */
export interface FloorHeatingMiniPlan {
    readonly stage: 'mini';
    readonly tile: CountTilePlan;
}

/** The whole plan of the Fußbodenheizung for a box. */
export type FloorHeatingPlan = FloorHeatingStagePlan | FloorHeatingMiniPlan;

/**
 * The Fußbodenheizung's arrangement plan (ADR-0122 Nachtrag K7): from the effective stage, the box
 * and what the content shows to the Maßstab and the sizes of every part.
 *
 * @param stage - The effective stage (Mini for the tile).
 * @param box - The measured box inside the Inhaltsabstand; for the tile the area the hull leaves it.
 * @param input - What the content shows.
 * @returns The plan.
 */
export function floorHeatingPlan(stage: 'mini', box: TileArea, input?: FloorHeatingShapeInput): FloorHeatingMiniPlan;
export function floorHeatingPlan(
    stage: DrawnStage,
    box: MeasuredBox,
    input?: FloorHeatingShapeInput,
): FloorHeatingStagePlan;
export function floorHeatingPlan(
    stage: SizeStage,
    box: MeasuredBox | TileArea,
    input: FloorHeatingShapeInput = {},
): FloorHeatingPlan {
    const shape = shapeOf(input);
    if (stage === 'mini') {
        return { stage, tile: countTilePlan(box as TileArea, { text: shape.tile, measures: shape.measures }) };
    }
    // Einfach draws at the Maßstab at which all of its zone rows fit.
    const arrangement = stage === 'voll' ? vollArrangement(shape) : einfachArrangement(shape.zones, shape);
    const { scale } = chooseArrangement([[arrangement]], box, arrangement);
    return { stage, sizes: sizesAt(scale, shape.measures) };
}

/**
 * The Kartenkopf of the standard content, unshortened: the type name and the summary of twelve
 * circuits all belegt, each in the longest interface language (pinned by
 * `widgets/families/heating/shared/startKartenkopf.test`).
 */
export const FLOOR_HEATING_START_HEAD: KartenkopfLines = { name: 25, second: 43 };

/** The Start-Anordnung's content: its shape ({@link FLOOR_HEATING_START_SHAPE}) with the Kartenkopf unshortened. */
const START_CONTENT: FloorHeatingShapeInput = { ...FLOOR_HEATING_START_SHAPE, headLines: FLOOR_HEATING_START_HEAD };

/**
 * The Start-Anordnung of the Fußbodenheizung (ADR-0122 Nachtrag 2026-11-30, K2): Voll with twelve
 * circuits and four zones ({@link FLOOR_HEATING_START_SHAPE}); its start size and its Mini-Dialog's
 * size follow from it.
 */
export const FLOOR_HEATING_START: StartArrangement = startArrangementOf({
    least: floorHeatingLeastBox('voll', START_CONTENT),
    stage: box => floorHeatingStage(box, START_CONTENT),
    shows: box =>
        showsVoll(
            box,
            { stage: floorHeatingStage, plan: (inBox, content) => floorHeatingPlan('voll', inBox, content) },
            { counted: START_CONTENT, drawn: FLOOR_HEATING_START_SHAPE },
        ),
});

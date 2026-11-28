/**
 * The Raumübersicht's size-stage rule, its arrangements and the arrangement plan of a box (ADR-0122
 * Nachtrag „Maßstab und Anordnungswahl“, Nachtrag 2026-11-28 „Haus-Typen“, K7).
 *
 * @module HeatingRoomOverviewCollectionWidget/roomOverviewStages
 * @remarks
 * The one place the type's sizes come from; no part sets a size of its own. The thresholds follow
 * from the content's need at the least Maßstab (Nr. 6), computed from the parts' design measures
 * (`lib/heating/partSizes`, the short line, the cards below), not from the design canvas's 190 / 92 px
 * cards. Widths of texts whose content varies (names, chips, temperatures) count as reserves in em
 * of their font ({@link TEXT_EM}). The rule reads the box inside the Inhaltsabstand.
 *
 * - **Voll:** the Kartenkopf (symbol, name, second line, Meldungs-Chip) above a raster of entry cards
 *   in 1–3 columns (never more than entries). A column count holds while all entries fit without
 *   scrolling at the least Maßstab (± 40 px — the design's —, no text below 11 px); of those the one
 *   with the largest Maßstab draws (at most 2.0), the larger count on a tie. Kartenkopf, the card's head
 *   row and the short line follow damped.
 * - **Einfach:** the Kartenkopf as a row (name and chip) above compact cards in a scroll area. It holds
 *   while the Kartenkopf and one row of compact cards fit at the least Maßstab. It chooses like Voll —
 *   first by content, then by Maßstab (ADR-0122 Nachtrag Nr. 5, amended 2026-11-28): the most columns
 *   that hold at the least Maßstab, at the largest Maßstab they hold. A box too small for it (floored in
 *   the dialog) draws one column at the least Maßstab.
 * - **Mini:** the count tile (`lib/heating/countTile`): „k of n“ heating and its footer line.
 *
 * Measures named `…Units` are in the theme's spacing units, the others in px. Pure; no component.
 */
import { CONTENT_INSET } from '../lib/heating/contentInset';
import { countTilePlan, type CountTilePlan } from '../lib/heating/countTile';
import { KARTENKOPF_DESIGN, kartenkopfSizes, PILL_DESIGN, type KartenkopfSizes } from '../lib/heating/partSizes';
import { fittingScale, headScale, leastScale, scaled } from '../lib/heating/scaleRule';
import { STANDARD_THEME_MEASURES, type ThemeMeasures, type TileArea } from '../lib/heating/SizeStages';
import { zoneLineHeight, type ZoneLineSizes } from '../lib/heating/ZoneLine';
import type { DrawnStage, MeasuredBox, SizeStage } from '../lib/heating/stageRule';

/** The Voll design size of the content (920 × 520: six entries in three columns); the dialog's size. */
export const ROOM_OVERVIEW_FULL_SIZE: MeasuredBox = { width: 920, height: 520 };

/**
 * The start size of a placed Raumübersicht: the Voll design size with the standard Inhaltsabstand
 * on both sides, at the standard spacing of 8 px. Inside the standard frame it leaves 896 × 456 px,
 * where six entries draw in three columns (pinned by test).
 */
export const ROOM_OVERVIEW_START_SIZE: MeasuredBox = {
    width: ROOM_OVERVIEW_FULL_SIZE.width + 2 * CONTENT_INSET.standard * 8,
    height: ROOM_OVERVIEW_FULL_SIZE.height + 2 * CONTENT_INSET.standard * 8,
};

/**
 * The widths of texts whose content varies, in em of their font: reserves at the design.
 * Temperatures as the Raumthermostat's set-point („21,0 °C“ measured at 3.35 em, 3.6 with a reserve
 * for wider digits and °F), the humidity („48 %“), the label „Soll“ (room for „Set point“), what a
 * name keeps before its ellipsis, and the longest status chip („Nicht erreichbar“).
 */
const TEXT_EM = { temperature: 3.6, percent: 2.6, label: 4.5, name: 4, chip: 8 } as const;

/** The gap between the Kartenkopf and the raster, and between two cards, in spacing units. */
const RASTER_GAP_UNITS = 1.5;

/** The factor of an entry card's head row (name and chip) on the Kartenkopf's design. */
const CARD_HEAD_FACTOR = 0.9;

/** The actual temperature's line height, a factor of its font. */
export const ACTUAL_LINE = 1.2;

/** The entry card's design measures (Voll). */
const CARD_DESIGN = {
    /** Its inner padding and the gap between its rows. */
    padUnits: 1.5,
    gapUnits: 0.75,
    /** Its corner radius: the rule of the pills (no Collection surface). */
    radius: PILL_DESIGN.radius,
    /** The actual temperature, the humidity, its symbol and the gap between them. */
    actual: 28,
    humidity: 13.5,
    humidityIcon: 16,
    humidityGapUnits: 0.5,
    /** The set-point bar: its label, its value and the gap between them, the ± keys and their symbol. */
    setpointLabel: 12,
    setpointValue: 16,
    setpointGapUnits: 0.75,
    step: 40,
    stepIcon: 20,
    /** Between ± and the set-point, and between actual temperature and humidity. */
    stepGapUnits: 1,
} as const;

/** The compact card's design measures (Einfach): no ±. */
const COMPACT_DESIGN = {
    padUnits: 1.5,
    gapUnits: 0.75,
    radius: PILL_DESIGN.radius,
    /** The actual temperature, the set-point's label and value, the gaps beside them. */
    actual: 24,
    setpointLabel: 12,
    setpointValue: 13.5,
    setpointGapUnits: 0.5,
    valueGapUnits: 1,
    /** The Meldung's triangle beside the name. */
    markWidth: 11,
    markHeight: 10,
} as const;

/** The short line's design measures. */
const ZONE_LINE_DESIGN = {
    font: 12.5,
    sign: 14,
    gapUnits: 0.5,
    radius: 8,
    padXUnits: 0.75,
    padYUnits: 0.25,
} as const satisfies ZoneLineSizes;

/** The entry card's sizes. */
export type CardSizes = { readonly [Key in keyof typeof CARD_DESIGN]: number };

/** The compact card's sizes. */
export type CompactSizes = { readonly [Key in keyof typeof COMPACT_DESIGN]: number };

/** The sizes of all parts the Raumübersicht draws with, at one Maßstab. */
export interface RoomOverviewSizes {
    /** The Maßstab. */
    readonly scale: number;
    /** The Kartenkopf, damped. */
    readonly head: KartenkopfSizes;
    /** An entry card's head row (name and chip), damped. */
    readonly cardHead: KartenkopfSizes;
    /** The short line, damped. */
    readonly line: ZoneLineSizes;
    readonly card: CardSizes;
    readonly compact: CompactSizes;
    /** Between the Kartenkopf and the raster, and between two cards, in spacing units. */
    readonly gapUnits: number;
}

/**
 * The sizes of all parts at a Maßstab: cards at it, Kartenkopf, card head row and short line damped.
 *
 * @param scale - The Maßstab.
 * @returns The sizes.
 */
export function roomOverviewSizes(scale: number): RoomOverviewSizes {
    const head = headScale(scale);
    return {
        scale,
        head: kartenkopfSizes(head),
        cardHead: kartenkopfSizes(head * CARD_HEAD_FACTOR),
        line: scaled(ZONE_LINE_DESIGN, head),
        card: scaled(CARD_DESIGN, scale),
        compact: scaled(COMPACT_DESIGN, scale),
        gapUnits: RASTER_GAP_UNITS * scale,
    };
}

/**
 * The parts the content shows (the need counts the content, no fixed reserves): the entries, the
 * Kartenkopf's second line and Meldungs-Chip, and over all entries whether one shows a status chip
 * (or the compact card's triangle), its short line (quiet or a Meldung), its actual temperature and
 * its humidity; the tile's count and footer.
 */
export interface RoomOverviewShown {
    readonly entries: number;
    readonly secondLine: boolean;
    readonly headChip: boolean;
    readonly cardChip: boolean;
    readonly line: 'none' | 'line' | 'message';
    readonly actual: boolean;
    readonly humidity: boolean;
    readonly tileMain: string;
    readonly tileFooter: 'line' | 'message';
}

/** The standard content: six entries with chip, quiet short line, actual temperature and humidity. */
const STANDARD_SHOWN: RoomOverviewShown = {
    entries: 6,
    secondLine: true,
    headChip: false,
    cardChip: true,
    line: 'line',
    actual: true,
    humidity: true,
    tileMain: '0 / 6',
    tileFooter: 'line',
};

/** What the plan reads beyond the box: the theme's measures and the parts the content shows. */
export interface RoomOverviewShape {
    readonly measures: ThemeMeasures;
    readonly shown: RoomOverviewShown;
}

/** The shape as a caller hands it: anything left out reads the standard. */
export interface RoomOverviewShapeInput {
    readonly measures?: ThemeMeasures;
    readonly shown?: Partial<RoomOverviewShown>;
}

/**
 * The whole shape.
 *
 * @param input - The caller's shape.
 * @returns The shape, the standard where left out.
 */
const shapeOf = (input: RoomOverviewShapeInput = {}): RoomOverviewShape => ({
    measures: input.measures ?? STANDARD_THEME_MEASURES,
    shown: { ...STANDARD_SHOWN, ...input.shown },
});

/** A box in px. */
interface Need {
    readonly width: number;
    readonly height: number;
}

/**
 * A Kartenkopf's height as it draws: the symbol, the name over the second line, the chip.
 *
 * @param k - Its sizes.
 * @param parts - Which of symbol, second line and chip show.
 * @param parts.symbol - The type symbol.
 * @param parts.second - The second line.
 * @param parts.chip - A chip.
 * @param measures - The theme's measures.
 * @returns The height in px.
 */
function kopfHeight(
    k: KartenkopfSizes,
    parts: { symbol: boolean; second: boolean; chip: boolean },
    measures: ThemeMeasures,
): number {
    const lines = k.nameLine + (parts.second ? k.textGapUnits * measures.spacing + k.second * measures.textLine : 0);
    return Math.max(parts.symbol ? k.symbol : 0, lines, parts.chip ? k.chipHeight : 0);
}

/**
 * A Kartenkopf's least width in its row form: the symbol, what the name keeps before its ellipsis and
 * the chip, which keeps its width.
 *
 * @param k - Its sizes.
 * @param parts - Which of symbol and chip show.
 * @param parts.symbol - The type symbol.
 * @param parts.chip - A chip.
 * @param measures - The theme's measures.
 * @returns The width in px.
 */
function kopfWidth(k: KartenkopfSizes, parts: { symbol: boolean; chip: boolean }, measures: ThemeMeasures): number {
    const gap = k.rowGapUnits * measures.spacing;
    const chip = TEXT_EM.chip * k.chipFont + 2 * k.chipPadUnits * measures.spacing + k.chipMarkWidth + k.chipGap;
    return (parts.symbol ? k.symbol + gap : 0) + TEXT_EM.name * k.name + (parts.chip ? gap + chip : 0);
}

/**
 * The entry card (Voll) at a Maßstab: its head row, the short line where one shows, the readings row
 * where one shows, the set-point bar with ± — a gap between each, the padding around.
 *
 * @param scale - The Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The box it needs in px.
 */
function cardNeed(scale: number, shape: RoomOverviewShape): Need {
    const { measures, shown } = shape;
    const { spacing, textLine } = measures;
    const sizes = roomOverviewSizes(scale);
    const card = sizes.card;
    const rows = [
        kopfHeight(sizes.cardHead, { symbol: false, second: false, chip: shown.cardChip }, measures),
        shown.line === 'none' ? undefined : zoneLineHeight(sizes.line, shown.line, measures),
        shown.actual
            ? card.actual * ACTUAL_LINE
            : shown.humidity
              ? Math.max(card.humidity * textLine, card.humidityIcon)
              : undefined,
        Math.max(card.step, card.setpointValue * textLine),
    ].filter((height): height is number => height !== undefined);
    const humidity = card.humidityIcon + card.humidityGapUnits * spacing + TEXT_EM.percent * card.humidity;
    const readings =
        (shown.actual ? TEXT_EM.temperature * card.actual : 0) +
        (shown.humidity ? (shown.actual ? card.stepGapUnits * spacing : 0) + humidity : 0);
    const bar =
        2 * card.step +
        2 * card.stepGapUnits * spacing +
        TEXT_EM.label * card.setpointLabel +
        card.setpointGapUnits * spacing +
        TEXT_EM.temperature * card.setpointValue;
    const pad = 2 * card.padUnits * spacing;
    return {
        width:
            pad + Math.max(kopfWidth(sizes.cardHead, { symbol: false, chip: shown.cardChip }, measures), readings, bar),
        height: pad + rows.reduce((sum, height) => sum + height, 0) + (rows.length - 1) * card.gapUnits * spacing,
    };
}

/**
 * The compact card (Einfach) at a Maßstab: the head row (name with chip or triangle), the actual
 * temperature and the set-point beside it — a gap between, the padding around.
 *
 * @param scale - The Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The box it needs in px.
 */
function compactNeed(scale: number, shape: RoomOverviewShape): Need {
    const { measures, shown } = shape;
    const { spacing, textLine } = measures;
    const sizes = roomOverviewSizes(scale);
    const compact = sizes.compact;
    const head = kopfHeight(sizes.cardHead, { symbol: false, second: false, chip: shown.cardChip }, measures);
    const values = Math.max(shown.actual ? compact.actual * ACTUAL_LINE : 0, compact.setpointValue * textLine);
    const valuesWidth =
        (shown.actual ? TEXT_EM.temperature * compact.actual + compact.valueGapUnits * spacing : 0) +
        TEXT_EM.label * compact.setpointLabel +
        compact.setpointGapUnits * spacing +
        TEXT_EM.temperature * compact.setpointValue;
    const pad = 2 * compact.padUnits * spacing;
    return {
        width:
            pad + Math.max(kopfWidth(sizes.cardHead, { symbol: false, chip: shown.cardChip }, measures), valuesWidth),
        height: pad + head + compact.gapUnits * spacing + values,
    };
}

/**
 * What an arrangement needs with a column count at a Maßstab: the Kartenkopf — in Voll with symbol
 * and second line, in Einfach as a row — and below it, a gap apart, the rows of cards: all of them in
 * Voll, one in Einfach (the rest scrolls).
 *
 * @param stage - Voll or Einfach.
 * @param columns - The column count.
 * @param scale - The Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The box it needs in px.
 */
function arrangementNeed(stage: DrawnStage, columns: number, scale: number, shape: RoomOverviewShape): Need {
    const { measures, shown } = shape;
    const sizes = roomOverviewSizes(scale);
    const voll = stage === 'voll';
    const card = voll ? cardNeed(scale, shape) : compactNeed(scale, shape);
    const gap = sizes.gapUnits * measures.spacing;
    const rows = voll ? Math.ceil(shown.entries / columns) : Math.min(1, shown.entries);
    const head = {
        height: kopfHeight(
            sizes.head,
            { symbol: voll, second: voll && shown.secondLine, chip: shown.headChip },
            measures,
        ),
        width: kopfWidth(sizes.head, { symbol: voll, chip: shown.headChip }, measures),
    };
    return {
        width: Math.max(head.width, columns * card.width + (columns - 1) * gap),
        height: head.height + (rows ? gap + rows * card.height + (rows - 1) * gap : 0),
    };
}

/** The damped texts of the Kartenkopf at the design: its name, and its second line and chip where shown. */
const headTexts = (shown: RoomOverviewShown, voll: boolean): number[] => [
    KARTENKOPF_DESIGN.name,
    ...(voll && shown.secondLine ? [KARTENKOPF_DESIGN.second] : []),
    ...(shown.headChip ? [KARTENKOPF_DESIGN.chipFont] : []),
    KARTENKOPF_DESIGN.name * CARD_HEAD_FACTOR,
    ...(shown.cardChip ? [KARTENKOPF_DESIGN.chipFont * CARD_HEAD_FACTOR] : []),
];

/**
 * The least Maßstab of an arrangement (ADR-0122 Nachtrag Nr. 2): ± keep 40 px (Voll only) and none
 * of the texts it shows falls below 11 px — the card's in full, the Kartenkopf, the card head row and
 * the short line damped.
 *
 * @param stage - Voll or Einfach.
 * @param shape - What the plan reads beyond the box.
 * @returns The least Maßstab.
 */
function leastOf(stage: DrawnStage, shape: RoomOverviewShape): number {
    const { shown } = shape;
    if (stage === 'voll') {
        const card = CARD_DESIGN;
        return leastScale({
            controls: [card.step],
            texts: [
                card.setpointLabel,
                card.setpointValue,
                ...(shown.actual ? [card.actual] : []),
                ...(shown.humidity ? [card.humidity] : []),
            ],
            damped: [...headTexts(shown, true), ...(shown.line === 'none' ? [] : [ZONE_LINE_DESIGN.font])],
        });
    }
    const compact = COMPACT_DESIGN;
    return leastScale({
        controls: [],
        texts: [compact.setpointLabel, compact.setpointValue, ...(shown.actual ? [compact.actual] : [])],
        damped: headTexts(shown, false),
    });
}

/** The column counts an arrangement may take: 1–3, never more than entries. */
const columnCounts = (shown: RoomOverviewShown): number[] =>
    Array.from({ length: Math.max(1, Math.min(3, shown.entries)) }, (_, index) => index + 1);

/** An arrangement's column count and the Maßstab it draws at. */
interface Choice {
    readonly columns: number;
    readonly scale: number;
}

/**
 * Whether a box holds a need.
 *
 * @param box - The box.
 * @returns The test of a need against the box.
 */
const holds =
    (box: MeasuredBox) =>
    (need: Need): boolean =>
        need.width <= box.width && need.height <= box.height;

/**
 * The column counts of an arrangement that hold their content at the least Maßstab, each with the
 * largest Maßstab its box holds.
 *
 * @param stage - Voll or Einfach.
 * @param box - The measured box.
 * @param shape - What the plan reads beyond the box.
 * @returns The holding choices, by column count.
 */
function holdingChoices(stage: DrawnStage, box: MeasuredBox, shape: RoomOverviewShape): Choice[] {
    const fits = holds(box);
    const least = leastOf(stage, shape);
    return columnCounts(shape.shown)
        .filter(columns => fits(arrangementNeed(stage, columns, least, shape)))
        .map(columns => ({
            columns,
            scale: Math.max(
                least,
                fittingScale(scale => fits(arrangementNeed(stage, columns, scale, shape))),
            ),
        }));
}

/**
 * The arrangement of a stage in a box: in Voll the column count with the largest Maßstab (the larger
 * count on a tie), in Einfach the most columns; none when no count holds.
 *
 * @param stage - Voll or Einfach.
 * @param box - The measured box.
 * @param shape - What the plan reads beyond the box.
 * @returns The choice, if any holds.
 */
function choiceOf(stage: DrawnStage, box: MeasuredBox, shape: RoomOverviewShape): Choice | undefined {
    const choices = holdingChoices(stage, box, shape);
    if (stage === 'einfach') {
        return choices.at(-1);
    }
    return choices.reduce<Choice | undefined>(
        (best, choice) => (best && best.scale > choice.scale ? best : choice),
        undefined,
    );
}

/**
 * The Raumübersicht's size-stage rule: Voll while all entries fit without scrolling in one of its
 * column counts at the least Maßstab, Einfach while the Kartenkopf and one row of compact cards fit,
 * else Mini. Its data is the shape the plan reads.
 *
 * @param box - The measured Content-Box.
 * @param data - What the plan reads beyond the box; the standard where left out.
 * @returns The stage the box allows.
 */
export function roomOverviewStage(box: MeasuredBox, data: RoomOverviewShapeInput = {}): SizeStage {
    const shape = shapeOf(data);
    if (choiceOf('voll', box, shape)) {
        return 'voll';
    }
    return choiceOf('einfach', box, shape) ? 'einfach' : 'mini';
}

/**
 * The least box of an arrangement with a column count: its need at the least Maßstab, to the px above.
 *
 * @param stage - Voll or Einfach.
 * @param columns - The column count.
 * @param input - What the plan reads beyond the box; the standard where left out.
 * @returns The least box.
 */
export function roomOverviewLeastBox(stage: DrawnStage, columns: number, input: RoomOverviewShapeInput = {}): Need {
    const shape = shapeOf(input);
    const need = arrangementNeed(stage, columns, leastOf(stage, shape), shape);
    return { width: Math.ceil(need.width), height: Math.ceil(need.height) };
}

/** The plan of a drawn stage: its column count, the sizes it draws with and the card rows' height. */
export interface RoomOverviewStagePlan {
    readonly arrangement: DrawnStage;
    readonly columns: number;
    readonly sizes: RoomOverviewSizes;
    /** The least height of a row of cards in px: the card's need at the Maßstab. */
    readonly cardHeight: number;
}

/** The plan of the Mini stage: the count tile. */
export interface RoomOverviewMiniPlan {
    readonly arrangement: 'mini';
    readonly tile: CountTilePlan;
}

/** The whole plan of the Raumübersicht for a box. */
export type RoomOverviewPlan = RoomOverviewStagePlan | RoomOverviewMiniPlan;

/**
 * The Raumübersicht's arrangement plan (ADR-0122 Nachtrag K7): from the effective stage and the box to
 * the column count, the Maßstab and the sizes of all parts, or the count tile's plan.
 *
 * @param stage - The effective stage (Mini for the tile).
 * @param box - The measured Content-Box; for the tile the area the hull leaves it.
 * @param input - What the plan reads beyond the box; the standard where left out.
 * @returns The plan.
 */
export function roomOverviewPlan(stage: 'mini', box: TileArea, input?: RoomOverviewShapeInput): RoomOverviewMiniPlan;
export function roomOverviewPlan(
    stage: DrawnStage,
    box: MeasuredBox,
    input?: RoomOverviewShapeInput,
): RoomOverviewStagePlan;
export function roomOverviewPlan(
    stage: SizeStage,
    box: MeasuredBox | TileArea,
    input: RoomOverviewShapeInput = {},
): RoomOverviewPlan {
    const shape = shapeOf(input);
    if (stage === 'mini') {
        return {
            arrangement: 'mini',
            tile: countTilePlan(box as TileArea, {
                main: shape.shown.tileMain,
                footer: shape.shown.tileFooter,
                measures: shape.measures,
            }),
        };
    }
    // A box too small for its stage — floored in the dialog — draws one column at the least Maßstab.
    const choice = choiceOf(stage, box, shape) ?? { columns: 1, scale: leastOf(stage, shape) };
    const need = stage === 'voll' ? cardNeed(choice.scale, shape) : compactNeed(choice.scale, shape);
    return {
        arrangement: stage,
        columns: choice.columns,
        sizes: roomOverviewSizes(choice.scale),
        cardHeight: need.height,
    };
}

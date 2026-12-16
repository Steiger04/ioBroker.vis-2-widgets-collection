/**
 * The Raumübersicht's size-stage rule, its arrangements and the arrangement plan of a box (ADR-0122
 * Nachtrag „Maßstab und Anordnungswahl“, Nachtrag 2026-11-28 „Haus-Typen“, K7).
 *
 * @module widgets/families/heating/HeatingRoomOverviewCollectionWidget/roomOverviewStages
 * @remarks
 * The one place the type's sizes come from; no part sets a size of its own. The thresholds follow
 * from the content's need at the least Maßstab (Nr. 6), computed from the parts' design measures
 * (`widgets/families/heating/shared/kartenkopfSizes`, `widgets/families/heating/shared/partSizes`, the short line,
 * the cards below), not from the design canvas's 190 / 92 px cards. The Kartenkopf and the cards' head rows count by the Kartenkopf's need (`kartenkopfNeed`:
 * the family's name reserve, the chips from their texts); widths of the cards' other texts whose
 * content varies (temperatures, the humidity, the label „Soll“) count as reserves in em of their font
 * ({@link TEXT_EM}). What the cards show comes from the cards' own derivations (`EntryCard`,
 * `CompactEntryCard`; Nachtrag 2026-11-29 K7: data, no sizes), what the count tile says as one object
 * it carries on to the drawing. The rule reads the box inside the Inhaltsabstand.
 *
 * - **Voll:** the Kartenkopf (symbol, name, second line, Meldungs-Chip) above a raster of entry cards
 *   in 1–3 columns (never more than entries). A column count holds while all entries fit without
 *   scrolling at the least Maßstab (± 40 px — the design's —, their Stepper-Leiste keys floored at a
 *   44 px hit area; no text below 11 px); of those the one
 *   with the largest Maßstab draws (at most 2.0), the larger count on a tie. Kartenkopf, the card's head
 *   row and the short line follow damped.
 * - **Einfach:** the Kartenkopf as a row (name and chip) above compact cards in a scroll area. It holds
 *   while the Kartenkopf and one row of compact cards fit at the least Maßstab. It chooses like Voll —
 *   first by content, then by Maßstab (ADR-0122 Nachtrag Nr. 5, amended 2026-11-28): the most columns
 *   that hold at the least Maßstab, at the largest Maßstab they hold. A box too small for it (floored in
 *   the dialog) draws one column at the least Maßstab.
 * - **Mini:** the count tile (`widgets/families/heating/shared/countTile`): „k of n“ heating and its footer line.
 *
 * Measures named `…Units` are in the theme's spacing units, the others in px. Pure; no component.
 */
import { countTilePlan, type CountTilePlan, type CountTileText } from '@/widgets/families/heating/shared/countTile';
import { hintLineHeight, type HintKind, type HintLineSizes } from '@/widgets/families/heating/shared/HintLine';
import {
    kartenkopfNeed,
    type KartenkopfChipText,
    type KartenkopfLines,
} from '@/widgets/families/heating/shared/Kartenkopf';
import {
    KARTENKOPF_DESIGN,
    kartenkopfSizes,
    type KartenkopfSizes,
} from '@/widgets/families/heating/shared/kartenkopfSizes';
import { STEPPER_KEY_MIN } from '@/widgets/families/heating/shared/partSizes';
import { PILL_DESIGN } from '@/widgets/families/shared/pillSizes';
import { headScale, leastScale, scaled } from '@/widgets/families/shared/scaleRule';
import type { TileArea } from '@/widgets/families/heating/shared/HeatingSizeStages';
import { STANDARD_THEME_MEASURES, type ThemeMeasures } from '@/widgets/families/shared/SizeStages';
import {
    arrangementLeastBox,
    boxStage,
    chooseArrangement,
    type Arrangement,
    type StageRanks,
} from '@/widgets/families/shared/stageChoice';
import { showsVoll, startArrangementOf, type StartArrangement } from '@/widgets/families/shared/startArrangement';
import type { DrawnStage, MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';

/**
 * The widths of the cards' texts whose content varies, in em of their font: reserves at the design.
 * Temperatures as the Raumthermostat's set-point („21,0 °C“ measured at 3.35 em, 3.6 with a reserve
 * for wider digits and °F), the humidity („48 %“) and the label „Soll“ (room for „Set point“).
 */
const TEXT_EM = { temperature: 3.6, percent: 2.6, label: 4.5 } as const;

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
    /**
     * The Stepper-Leiste: the set-point's label, its value and the gap between them, the ± keys (edge
     * and height of the bar, floored at {@link STEPPER_KEY_MIN}) and their symbol.
     */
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
} as const satisfies HintLineSizes;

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
    readonly line: HintLineSizes;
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
        card: { ...scaled(CARD_DESIGN, scale), step: Math.max(STEPPER_KEY_MIN, CARD_DESIGN.step * scale) },
        compact: scaled(COMPACT_DESIGN, scale),
        gapUnits: RASTER_GAP_UNITS * scale,
    };
}

/**
 * What the entry cards (Voll) show for the entries, as the card derives it (`entryCardsShown`): the
 * texts of their status chips (each card one; the widest counts), over all of them the strongest short
 * line (none, quiet or a Meldung) and whether one shows its actual temperature and its humidity. A
 * chip text `null` is not known while planning.
 */
export interface EntryCardShown {
    readonly chips: readonly KartenkopfChipText[];
    readonly line: HintKind;
    readonly actual: boolean;
    readonly humidity: boolean;
}

/**
 * What the compact cards (Einfach) show for the entries, as the card derives it
 * (`compactCardsShown`): the texts of their status chips — a Meldung's triangle stands in place of
 * the chip — and whether one shows its actual temperature.
 */
export interface CompactCardShown {
    readonly chips: readonly KartenkopfChipText[];
    readonly actual: boolean;
}

/**
 * The parts the content shows (the need counts the content, no fixed reserves): the entries, the
 * Kartenkopf's second line and the texts of its chips (the Meldungs-Chip), what the entry cards and
 * the compact cards show, and what the count tile says.
 */
export interface RoomOverviewShown {
    readonly entries: number;
    readonly secondLine: boolean;
    readonly headChips: readonly KartenkopfChipText[];
    /** The Kartenkopf's lines that stand unshortened in Voll (a Start-Anordnung); none when left out. */
    readonly headLines?: KartenkopfLines;
    readonly card: EntryCardShown;
    readonly compact: CompactCardShown;
    readonly tile: CountTileText;
}

/**
 * The standard content: six entries with a status chip (its text not known), quiet short line, actual
 * temperature and humidity.
 */
const STANDARD_SHOWN: RoomOverviewShown = {
    entries: 6,
    secondLine: true,
    headChips: [],
    card: { chips: [null], line: 'line', actual: true, humidity: true },
    compact: { chips: [null], actual: true },
    tile: { main: '0 / 6', line: { text: '' } },
};

/** What the plan reads beyond the box: the theme's measures and the parts the content shows. */
export interface RoomOverviewShape {
    readonly measures: ThemeMeasures;
    readonly shown: RoomOverviewShown;
}

/** The shape as a caller hands it: anything left out reads the standard. */
export interface RoomOverviewShapeInput {
    readonly measures?: ThemeMeasures;
    readonly shown?: Partial<Omit<RoomOverviewShown, 'card' | 'compact'>> & {
        readonly card?: Partial<EntryCardShown>;
        readonly compact?: Partial<CompactCardShown>;
    };
}

/**
 * The whole shape.
 *
 * @param input - The caller's shape.
 * @returns The shape, the standard where left out.
 */
const shapeOf = (input: RoomOverviewShapeInput = {}): RoomOverviewShape => ({
    measures: input.measures ?? STANDARD_THEME_MEASURES,
    shown: {
        ...STANDARD_SHOWN,
        ...input.shown,
        card: { ...STANDARD_SHOWN.card, ...input.shown?.card },
        compact: { ...STANDARD_SHOWN.compact, ...input.shown?.compact },
    },
});

/**
 * An entry card's head row (the Kartenkopf's row form) as it draws: name and status chip — as wide as
 * it needs with the widest of the entries' chips.
 *
 * @param k - Its sizes.
 * @param chips - The texts of the status chips the entries show.
 * @param measures - The theme's measures.
 * @returns Its width and height in px.
 */
function cardHeadNeed(k: KartenkopfSizes, chips: readonly KartenkopfChipText[], measures: ThemeMeasures): MeasuredBox {
    const needs = (chips.length ? chips.map(text => [text]) : [[]]).map(shown =>
        kartenkopfNeed(k, { form: 'zeile', chips: shown }, measures),
    );
    return {
        width: Math.max(...needs.map(need => need.width)),
        height: Math.max(...needs.map(need => need.height)),
    };
}

/**
 * The entry card (Voll) at a Maßstab: its head row, the short line where one shows, the readings row
 * where one shows, the Stepper-Leiste (its keys at least 44 px) — a gap between each, the padding
 * around.
 *
 * @param scale - The Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The box it needs in px.
 */
function cardNeed(scale: number, shape: RoomOverviewShape): MeasuredBox {
    const { measures, shown } = shape;
    const { spacing, textLine } = measures;
    const sizes = roomOverviewSizes(scale);
    const card = sizes.card;
    const cardParts = shown.card;
    const head = cardHeadNeed(sizes.cardHead, cardParts.chips, measures);
    const rows = [
        head.height,
        cardParts.line === 'none' ? undefined : hintLineHeight(sizes.line, cardParts.line, measures),
        cardParts.actual
            ? card.actual * ACTUAL_LINE
            : cardParts.humidity
              ? Math.max(card.humidity * textLine, card.humidityIcon)
              : undefined,
        Math.max(card.step, card.setpointValue * textLine),
    ].filter((height): height is number => height !== undefined);
    const humidity = card.humidityIcon + card.humidityGapUnits * spacing + TEXT_EM.percent * card.humidity;
    const readings =
        (cardParts.actual ? TEXT_EM.temperature * card.actual : 0) +
        (cardParts.humidity ? (cardParts.actual ? card.stepGapUnits * spacing : 0) + humidity : 0);
    const bar =
        2 * card.step +
        2 * card.stepGapUnits * spacing +
        TEXT_EM.label * card.setpointLabel +
        card.setpointGapUnits * spacing +
        TEXT_EM.temperature * card.setpointValue;
    const pad = 2 * card.padUnits * spacing;
    return {
        width: pad + Math.max(head.width, readings, bar),
        height: pad + rows.reduce((sum, height) => sum + height, 0) + (rows.length - 1) * card.gapUnits * spacing,
    };
}

/**
 * The compact card (Einfach) at a Maßstab: the head row (name with chip or triangle), the actual
 * temperature and the set-point beside it — a gap between, the padding around. The head row counts
 * the chips the compact cards show; a Meldung's triangle in place of the chip is narrower and lower
 * than any chip and stays within the values' width.
 *
 * @param scale - The Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The box it needs in px.
 */
function compactNeed(scale: number, shape: RoomOverviewShape): MeasuredBox {
    const { measures, shown } = shape;
    const { spacing, textLine } = measures;
    const sizes = roomOverviewSizes(scale);
    const compact = sizes.compact;
    const compactParts = shown.compact;
    const head = cardHeadNeed(sizes.cardHead, compactParts.chips, measures);
    const values = Math.max(compactParts.actual ? compact.actual * ACTUAL_LINE : 0, compact.setpointValue * textLine);
    const valuesWidth =
        (compactParts.actual ? TEXT_EM.temperature * compact.actual + compact.valueGapUnits * spacing : 0) +
        TEXT_EM.label * compact.setpointLabel +
        compact.setpointGapUnits * spacing +
        TEXT_EM.temperature * compact.setpointValue;
    const pad = 2 * compact.padUnits * spacing;
    return {
        width: pad + Math.max(head.width, valuesWidth),
        height: pad + head.height + compact.gapUnits * spacing + values,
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
function arrangementNeed(stage: DrawnStage, columns: number, scale: number, shape: RoomOverviewShape): MeasuredBox {
    const { measures, shown } = shape;
    const sizes = roomOverviewSizes(scale);
    const voll = stage === 'voll';
    const card = voll ? cardNeed(scale, shape) : compactNeed(scale, shape);
    const gap = sizes.gapUnits * measures.spacing;
    const rows = voll ? Math.ceil(shown.entries / columns) : Math.min(1, shown.entries);
    const head = kartenkopfNeed(
        sizes.head,
        {
            form: 'zeile',
            symbol: voll,
            secondLine: voll && shown.secondLine,
            chips: shown.headChips,
            lines: voll ? shown.headLines : undefined,
        },
        measures,
    );
    return {
        width: Math.max(head.width, columns * card.width + (columns - 1) * gap),
        height: head.height + (rows ? gap + rows * card.height + (rows - 1) * gap : 0),
    };
}

/** The damped texts of the Kartenkopf at the design: its name, and its second line and chip where shown. */
const headTexts = (shown: RoomOverviewShown, voll: boolean): number[] => [
    KARTENKOPF_DESIGN.name,
    ...(voll && shown.secondLine ? [KARTENKOPF_DESIGN.second] : []),
    ...(shown.headChips.length ? [KARTENKOPF_DESIGN.chipFont] : []),
    KARTENKOPF_DESIGN.name * CARD_HEAD_FACTOR,
    ...((voll ? shown.card : shown.compact).chips.length ? [KARTENKOPF_DESIGN.chipFont * CARD_HEAD_FACTOR] : []),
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
                ...(shown.card.actual ? [card.actual] : []),
                ...(shown.card.humidity ? [card.humidity] : []),
            ],
            damped: [...headTexts(shown, true), ...(shown.card.line === 'none' ? [] : [ZONE_LINE_DESIGN.font])],
        });
    }
    const compact = COMPACT_DESIGN;
    return leastScale({
        controls: [],
        texts: [compact.setpointLabel, compact.setpointValue, ...(shown.compact.actual ? [compact.actual] : [])],
        damped: headTexts(shown, false),
    });
}

/** An arrangement of a stage with a column count, as the stage-choice scaffold reads it. */
interface ColumnArrangement extends Arrangement {
    readonly columns: number;
}

/**
 * An arrangement of a stage with a column count: its need and the stage's least Maßstab.
 *
 * @param stage - Voll or Einfach.
 * @param columns - The column count.
 * @param shape - What the plan reads beyond the box.
 * @returns The arrangement.
 */
const columnArrangement = (stage: DrawnStage, columns: number, shape: RoomOverviewShape): ColumnArrangement => ({
    columns,
    least: leastOf(stage, shape),
    need: scale => arrangementNeed(stage, columns, scale, shape),
});

/** The column counts an arrangement may take, most first: 3–1, never more than entries. */
const columnCounts = (shown: RoomOverviewShown): number[] =>
    Array.from({ length: Math.max(1, Math.min(3, shown.entries)) }, (_, index) => index + 1).reverse();

/**
 * The arrangements of a stage in ranks: in Voll one rank — the column count with the largest Maßstab
 * wins, the larger count on a tie —, in Einfach a rank per count — the most columns that hold win.
 *
 * @param stage - Voll or Einfach.
 * @param shape - What the plan reads beyond the box.
 * @returns The ranks.
 */
function stageRanks(stage: DrawnStage, shape: RoomOverviewShape): StageRanks<ColumnArrangement> {
    const arrangements = columnCounts(shape.shown).map(columns => columnArrangement(stage, columns, shape));
    return stage === 'voll' ? [arrangements] : arrangements.map(arrangement => [arrangement]);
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
    return boxStage({ voll: stageRanks('voll', shape).flat(), einfach: stageRanks('einfach', shape).flat() }, box);
}

/**
 * The least box of an arrangement with a column count: its need at the least Maßstab, not rounded.
 *
 * @param stage - Voll or Einfach.
 * @param columns - The column count.
 * @param input - What the plan reads beyond the box; the standard where left out.
 * @returns The least box.
 */
export function roomOverviewLeastBox(
    stage: DrawnStage,
    columns: number,
    input: RoomOverviewShapeInput = {},
): MeasuredBox {
    return arrangementLeastBox(columnArrangement(stage, columns, shapeOf(input)));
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
            tile: countTilePlan(box as TileArea, { text: shape.shown.tile, measures: shape.measures }),
        };
    }
    // A box too small for its stage — floored in the dialog — draws one column at the least Maßstab.
    const choice = chooseArrangement(stageRanks(stage, shape), box, columnArrangement(stage, 1, shape));
    const need = stage === 'voll' ? cardNeed(choice.scale, shape) : compactNeed(choice.scale, shape);
    return {
        arrangement: stage,
        columns: choice.arrangement.columns,
        sizes: roomOverviewSizes(choice.scale),
        cardHeight: need.height,
    };
}

/**
 * The longest chip texts of all interface languages, in characters (pinned by test): an entry's status
 * („Non raggiungibile“; a Boost's remaining time at „10:00:00“) and the Kartenkopf's „6 Meldungen“.
 */
export const LONGEST_CHIP_CHARS = { status: 17, messages: 14 } as const;

/** A chip text of a number of characters: the plan counts only its length. */
const chipOf = (chars: number): string => '0'.repeat(chars);

/**
 * The Kartenkopf of the standard content, unshortened: the type name and the summary of six zones,
 * each in the longest interface language (pinned by `widgets/families/heating/shared/startKartenkopf.test`).
 */
export const ROOM_OVERVIEW_START_HEAD: KartenkopfLines = { name: 24, second: 38 };

/**
 * The Start-Anordnung's content at its fullest: six entries, each with the longest status chip, and
 * the Kartenkopf unshortened with the chip of their Meldungen.
 */
const START_CONTENT: RoomOverviewShapeInput = {
    shown: {
        entries: 6,
        headChips: [chipOf(LONGEST_CHIP_CHARS.messages)],
        headLines: ROOM_OVERVIEW_START_HEAD,
        card: { chips: [chipOf(LONGEST_CHIP_CHARS.status)] },
    },
};

/** That content as the widget draws it: its plan knows no Kartenkopf texts. */
const START_DRAWN: RoomOverviewShapeInput = { shown: { ...START_CONTENT.shown, headLines: undefined } };

/**
 * Whether a box shows the Start-Anordnung: Voll in three columns, as the widget draws it too, its
 * Kartenkopf unshortened there.
 *
 * @param box - The box the rule reads.
 * @returns Whether it shows.
 */
function showsStart(box: MeasuredBox): boolean {
    return showsVoll(
        box,
        { stage: roomOverviewStage, plan: (inBox, content) => roomOverviewPlan('voll', inBox, content) },
        { counted: START_CONTENT, drawn: START_DRAWN },
        plan => plan.columns === 3,
    );
}

/**
 * The Start-Anordnung of the Raumübersicht (ADR-0122 Nachtrag 2026-11-30, K2): Voll with six entries
 * in three columns, in every interface language; its start size and its Mini-Dialog's size follow
 * from it.
 */
export const ROOM_OVERVIEW_START: StartArrangement = startArrangementOf({
    least: roomOverviewLeastBox('voll', 3, START_CONTENT),
    stage: box => roomOverviewStage(box, START_CONTENT),
    shows: showsStart,
});

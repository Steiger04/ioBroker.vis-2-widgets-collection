/**
 * The sizes of the Servicemeldungen: its size rule, its stages and the plan of a box (ADR-0122 Nr. 1,
 * Nachtrag „Maßstab und Anordnungswahl“, Nachtrag 2026-11-29 grilling of stage 3).
 *
 * @module widgets/families/heating/HeatingServiceMessagesCollectionWidget/serviceMessagesStages
 * @remarks
 * The one place the type's sizes come from; no part sets a size of its own. The thresholds follow
 * from the content's need at the least Maßstab (Nr. 6), not from the canvas's outer sizes (voll from
 * 420 × 330, einfach from 340 × 190 — inventory, compared in the plan's test); the rule reads the box
 * inside the Inhaltsabstand.
 *
 * The list counts a reserve of rows, never the live Meldungen: a Meldung that comes or goes changes
 * neither the stage nor the Maßstab — fewer rows leave room below, more rows scroll.
 *
 * - **Voll:** the Kartenkopf as a row (symbol, name, second line, the Meldungs-Chip), the list and the
 *   footer (the central unit's duty cycle, „Alle quittieren“). Voll holds while the Kartenkopf,
 *   {@link VOLL_LEAST_ROWS} rows and the footer fit at the least Maßstab; it draws at the largest
 *   Maßstab at which the Kartenkopf, {@link VOLL_DESIGN_ROWS} rows (the design's list) and the footer
 *   fit (at most 2.0), never below the least.
 * - **Einfach:** the Kartenkopf as a row (name and chip), the first row and „und n weitere“. It holds
 *   while all three fit at the least Maßstab.
 * - **Mini:** the family's count tile (`widgets/families/heating/shared/countTile`): the number of the open Meldungen,
 *   its footer line in the tone of the worst where it keeps 11 px.
 *
 * With the Homematic-Zusatz on, every row reserves its „Quittieren“ and the footer shows (its
 * „Alle quittieren“). The bounds are the family's (`SCALE_BOUNDS`: no font below 11 px, at most 2.0;
 * the type has no ±). Text widths are estimated by the family's estimate per character (`textWidth`),
 * the Kartenkopf by its need (`kartenkopfNeed`); texts that do not fit end with an ellipsis. Measures
 * named `…Units` are in the theme's spacing units, the others in px; the plan counts the units with
 * the theme's spacing (`ThemeMeasures`). Pure; no component.
 */
import { countTilePlan, type CountTilePlan, type CountTileText } from '@/widgets/families/heating/shared/countTile';
import { kartenkopfNeed, type KartenkopfLines } from '@/widgets/families/heating/shared/Kartenkopf';
import {
    KARTENKOPF_DAMPED_TEXTS,
    kartenkopfSizes,
    textWidth,
    type KartenkopfSizes,
} from '@/widgets/families/heating/shared/kartenkopfSizes';
import { headScale, leastScale, scaled } from '@/widgets/families/shared/scaleRule';
import type { TileArea } from '@/widgets/families/heating/shared/HeatingSizeStages';
import { STANDARD_THEME_MEASURES, type ThemeMeasures } from '@/widgets/families/shared/SizeStages';
import {
    arrangementHolds,
    arrangementLeastBox,
    boxStage,
    chooseArrangement,
    type Arrangement,
} from '@/widgets/families/shared/stageChoice';
import { showsVoll, startArrangementOf, type StartArrangement } from '@/widgets/families/shared/startArrangement';
import type { DrawnStage, MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';

/** What the Start-Anordnung shows: the second line and the duty-cycle footer, without the Zusatz. */
export const SERVICE_MESSAGES_START_SHAPE = {
    secondLine: true,
    footer: true,
} as const satisfies ServiceMessagesShapeInput;

/** The rows Voll keeps in view at the least; the rest scrolls. */
export const VOLL_LEAST_ROWS = 2;

/** The rows the Maßstab draws: the design's list. */
export const VOLL_DESIGN_ROWS = 4;

/** The design measures of the list's parts, in px (spacing in units); the plan scales every one. */
export const SERVICE_MESSAGES_DESIGN = {
    /** A row's height. */
    row: 72,
    /** The round symbol and the triangle in it. */
    symbol: 40,
    sign: 20,
    /** The row's text and its „Gerät · seit“ line. */
    text: 14.5,
    detail: 12.5,
    /** „Quittieren“ / „Alle quittieren“: the button's height, its font and its side padding (units). */
    action: 32,
    actionFont: 12.5,
    actionPadUnits: 1.5,
    /** The footer's height and font; the empty list's font. */
    footer: 44,
    footerFont: 12.5,
    empty: 15,
    /** Einfach's „und n weitere“. */
    more: 12.5,
    /** Between symbol and text, between head, list and footer. */
    gapUnits: 1.5,
    /** Einfach: between Kartenkopf, row and „und n weitere“. */
    einfachGapUnits: 1,
    /**
     * The devices without a Meldung (switched on, none standing): their heading and the gap below it,
     * their Erhöhte Fläche's padding across and radius, a device's least height, its name, its
     * Unterzeile and the open symbol at its end — as the Gerätestatus draws a condition group.
     */
    quietHeading: 11.5,
    quietGapUnits: 1,
    quietPadXUnits: 1.75,
    quietRadius: 16,
    quietRow: 52,
    quietName: 14,
    quietDetail: 12,
    quietOpen: 18,
} as const;

/**
 * The texts the plan counts, in characters: a row's text, a button's label, the footer's duty cycle
 * — each its reserve, then an ellipsis.
 */
const TEXT_CHARS = {
    text: 16,
    action: 12,
    footer: 16,
} as const;

/** What the plan reads beyond the box. */
export interface ServiceMessagesShapeInput {
    /** Whether the Kartenkopf shows its second line (Voll). */
    readonly secondLine?: boolean;
    /** Whether the footer shows: the duty cycle is bound or the Zusatz is on. */
    readonly footer?: boolean;
    /** Whether the rows end in „Quittieren“: the Zusatz is on. */
    readonly actions?: boolean;
    /** The Kartenkopf's lines that stand unshortened in Voll (a Start-Anordnung); none when left out. */
    readonly headLines?: KartenkopfLines;
    /** What the tile says: the count and its footer line; „0“ and a quiet line when left out. */
    readonly tile?: CountTileText;
    /** The theme's measures; the standard where left out. */
    readonly measures?: ThemeMeasures;
}

/** The shape with every value set. */
interface ServiceMessagesShape {
    readonly secondLine: boolean;
    readonly footer: boolean;
    readonly actions: boolean;
    readonly headLines: KartenkopfLines | undefined;
    readonly tile: CountTileText;
    readonly measures: ThemeMeasures;
}

const shapeOf = (input: ServiceMessagesShapeInput = {}): ServiceMessagesShape => ({
    secondLine: input.secondLine ?? false,
    footer: input.footer ?? false,
    actions: input.actions ?? false,
    headLines: input.headLines,
    tile: input.tile ?? { main: '0', line: { text: '' } },
    measures: input.measures ?? STANDARD_THEME_MEASURES,
});

/** The measures of the list's parts as drawn. */
export type ServiceMessagesPartSizes = { readonly [Key in keyof typeof SERVICE_MESSAGES_DESIGN]: number };

/** The sizes the parts of the Servicemeldungen draw at: the Maßstab and every measure at it. */
export interface ServiceMessagesSizes {
    readonly scale: number;
    /** The Kartenkopf at the damped factor. */
    readonly head: KartenkopfSizes;
    /** The rows, the footer and Einfach's line at the Maßstab. */
    readonly list: ServiceMessagesPartSizes;
}

/** The least Maßstab of both stages: every text of the rows, buttons and footer keeps 11 px, the Kartenkopf damped. */
const LEAST = leastScale({
    controls: [],
    texts: [
        SERVICE_MESSAGES_DESIGN.text,
        SERVICE_MESSAGES_DESIGN.detail,
        SERVICE_MESSAGES_DESIGN.actionFont,
        SERVICE_MESSAGES_DESIGN.footerFont,
        SERVICE_MESSAGES_DESIGN.more,
    ],
    damped: KARTENKOPF_DAMPED_TEXTS,
});

/**
 * The sizes at a Maßstab.
 *
 * @param scale - The Maßstab.
 * @returns The sizes.
 */
function sizesAt(scale: number): ServiceMessagesSizes {
    return { scale, head: kartenkopfSizes(headScale(scale)), list: scaled(SERVICE_MESSAGES_DESIGN, scale) };
}

/** A button's width: its padding on both sides and its label's reserve. */
const actionWidth = (p: ServiceMessagesPartSizes, spacing: number): number =>
    2 * p.actionPadUnits * spacing + textWidth(TEXT_CHARS.action, p.actionFont);

/** A row's width: symbol, gap, the text's reserve and, with the Zusatz, a gap and „Quittieren“. */
const rowWidth = (p: ServiceMessagesPartSizes, shape: ServiceMessagesShape): number => {
    const { spacing } = shape.measures;
    return (
        p.symbol +
        p.gapUnits * spacing +
        textWidth(TEXT_CHARS.text, p.text) +
        (shape.actions ? p.gapUnits * spacing + actionWidth(p, spacing) : 0)
    );
};

/**
 * Voll's need at a Maßstab: the Kartenkopf, some rows and the footer, a gap between each.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @param rows - The rows counted.
 * @returns Its width and height in px.
 */
function vollNeed(sizes: ServiceMessagesSizes, shape: ServiceMessagesShape, rows: number): MeasuredBox {
    const { list: p } = sizes;
    const { spacing, textLine } = shape.measures;
    const gap = p.gapUnits * spacing;
    const head = kartenkopfNeed(
        sizes.head,
        { form: 'zeile', symbol: true, secondLine: shape.secondLine, chips: [null], lines: shape.headLines },
        shape.measures,
    );
    const footerWidth =
        textWidth(TEXT_CHARS.footer, p.footerFont) + (shape.actions ? gap + actionWidth(p, spacing) : 0);
    return {
        width: Math.max(head.width, rowWidth(p, shape), shape.footer ? footerWidth : 0),
        height:
            head.height +
            gap +
            Math.max(rows * p.row, p.empty * textLine) +
            (shape.footer ? gap + Math.max(p.footer, p.action) : 0),
    };
}

/**
 * Einfach's need at a Maßstab: the Kartenkopf's row (name and chip), one row and „und n weitere“.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns Its width and height in px.
 */
function einfachNeed(sizes: ServiceMessagesSizes, shape: ServiceMessagesShape): MeasuredBox {
    const { list: p } = sizes;
    const { spacing, textLine } = shape.measures;
    const gap = p.einfachGapUnits * spacing;
    const head = kartenkopfNeed(sizes.head, { form: 'zeile', chips: [null] }, shape.measures);
    return {
        width: Math.max(head.width, rowWidth(p, shape)),
        height: head.height + gap + p.row + gap + p.more * textLine,
    };
}

/**
 * A drawn stage as the stage-choice scaffold reads it: the least Maßstab and its need — Voll with the
 * rows it keeps in view or with the design's.
 */
const arrangementOf = (stage: DrawnStage, shape: ServiceMessagesShape, rows: number): Arrangement => ({
    least: LEAST,
    need: scale => (stage === 'voll' ? vollNeed(sizesAt(scale), shape, rows) : einfachNeed(sizesAt(scale), shape)),
});

/**
 * The Servicemeldungen' size rule (ADR-0122 Nr. 5): Voll while Kartenkopf, two rows and the footer fit
 * at the least Maßstab, else Einfach while its row, one row and „und n weitere“ fit, else the tile.
 *
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the content shows.
 * @returns The stage the box allows.
 */
export function serviceMessagesStage(box: MeasuredBox, input: ServiceMessagesShapeInput = {}): SizeStage {
    const shape = shapeOf(input);
    return boxStage(
        { voll: [arrangementOf('voll', shape, VOLL_LEAST_ROWS)], einfach: [arrangementOf('einfach', shape, 1)] },
        box,
    );
}

/**
 * The least box a drawn stage holds in, at the least Maßstab.
 *
 * @param stage - The drawn stage.
 * @param input - What the content shows.
 * @returns The least box in px.
 */
export function serviceMessagesLeastBox(stage: DrawnStage, input: ServiceMessagesShapeInput = {}): MeasuredBox {
    return arrangementLeastBox(arrangementOf(stage, shapeOf(input), VOLL_LEAST_ROWS));
}

/** The plan of a drawn stage. */
export interface ServiceMessagesStagePlan {
    readonly stage: DrawnStage;
    readonly sizes: ServiceMessagesSizes;
}

/** The plan of the Mini stage: the family's count tile. */
export interface ServiceMessagesMiniPlan {
    readonly stage: 'mini';
    readonly tile: CountTilePlan;
}

/** The whole plan of the Servicemeldungen for a box. */
export type ServiceMessagesPlan = ServiceMessagesStagePlan | ServiceMessagesMiniPlan;

/**
 * The Servicemeldungen' plan: from the effective stage, the box and what the content shows to the
 * Maßstab and the sizes of every part — the largest Maßstab at which the stage's design content fits,
 * never below the least.
 *
 * @param stage - The effective stage (Mini for the tile).
 * @param box - The measured box inside the Inhaltsabstand; for the tile the area the hull leaves it.
 * @param input - What the content shows.
 * @returns The plan.
 */
export function serviceMessagesPlan(
    stage: 'mini',
    box: TileArea,
    input?: ServiceMessagesShapeInput,
): ServiceMessagesMiniPlan;
export function serviceMessagesPlan(
    stage: DrawnStage,
    box: MeasuredBox,
    input?: ServiceMessagesShapeInput,
): ServiceMessagesStagePlan;
export function serviceMessagesPlan(
    stage: SizeStage,
    box: MeasuredBox | TileArea,
    input: ServiceMessagesShapeInput = {},
): ServiceMessagesPlan {
    const shape = shapeOf(input);
    if (stage === 'mini') {
        return { stage, tile: countTilePlan(box as TileArea, { text: shape.tile, measures: shape.measures }) };
    }
    const arrangement = arrangementOf(stage, shape, VOLL_DESIGN_ROWS);
    const { scale } = chooseArrangement([[arrangement]], box, arrangement);
    return { stage, sizes: sizesAt(scale) };
}

/**
 * The Kartenkopf of the standard content, unshortened: the type name and the summary at one-digit
 * counts, each in the longest interface language (pinned by `widgets/families/heating/shared/startKartenkopf.test`).
 */
export const SERVICE_MESSAGES_START_HEAD: KartenkopfLines = { name: 21, second: 32 };

/**
 * The Start-Anordnung's content at its fullest: the standard content with „Quittieren“ in the rows (the
 * Zusatz) and its Kartenkopf unshortened.
 */
const START_CONTENT: ServiceMessagesShapeInput = {
    ...SERVICE_MESSAGES_START_SHAPE,
    actions: true,
    headLines: SERVICE_MESSAGES_START_HEAD,
};

/** That content as the widget draws it: its plan knows no Kartenkopf texts. */
const START_DRAWN: ServiceMessagesShapeInput = { ...SERVICE_MESSAGES_START_SHAPE, actions: true };

/** Voll with the design's rows of that content in view, as its plan draws it. */
const startRows = arrangementOf('voll', shapeOf(START_CONTENT), VOLL_DESIGN_ROWS);

/**
 * The Start-Anordnung of the Servicemeldungen (ADR-0122 Nachtrag 2026-11-30, K2): Voll with the
 * design's rows in view ({@link VOLL_DESIGN_ROWS}) of its standard content
 * ({@link SERVICE_MESSAGES_START_SHAPE}), with the Zusatz on as well; its start size and its
 * Mini-Dialog's size follow from it.
 */
export const SERVICE_MESSAGES_START: StartArrangement = startArrangementOf({
    least: arrangementLeastBox(startRows),
    stage: box => serviceMessagesStage(box, START_CONTENT),
    shows: box =>
        arrangementHolds(startRows, box) &&
        showsVoll(
            box,
            { stage: serviceMessagesStage, plan: (inBox, content) => serviceMessagesPlan('voll', inBox, content) },
            { counted: START_CONTENT, drawn: START_DRAWN },
        ),
});

/**
 * The plan of the widget „Noch offen“: from its box to its size stage, the Maßstab and the sizes of every part — the
 * Kartenkopf, the rows and the button that names the rows left out (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“).
 *
 * @module widgets/families/house/HouseOpenItemsCollectionWidget/openItemsPlan
 * @remarks
 * The list counts a number of rows of its own, never the live ones: something that opens or closes changes neither the
 * stage nor the Maßstab. Voll holds while a few rows fit and draws at the Maßstab at which the list of the design does;
 * more rows scroll. Einfach holds while one row and the button fit. Both give up the symbols of the rows before they
 * give up the stage. Measures named `…Units` are in the theme's spacing units, the others in px. Pure; no component.
 */
import { kartenkopfNeed, type KartenkopfLines } from '@/widgets/families/shared/Kartenkopf';
import {
    KARTENKOPF_DAMPED_TEXTS,
    kartenkopfSizes,
    textWidth,
    type KartenkopfSizes,
} from '@/widgets/families/shared/kartenkopfSizes';
import { headScale, leastScale, scaled } from '@/widgets/families/shared/scaleRule';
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

/** The design measures of the parts below the Kartenkopf. */
export const HOUSE_OPEN_ITEMS_DESIGN = {
    /** Between the Kartenkopf and the list. */
    gapUnits: 1.5,
    /** A row: its height, the gap between its parts, its symbol, its two texts, the corners of one that is filled. */
    row: 60,
    rowGapUnits: 1.75,
    symbol: 40,
    icon: 20,
    text: 14.5,
    detail: 12.5,
    rowRadius: 16,
    /** The button of a row. */
    action: 44,
    actionRadius: 14,
    actionPadUnits: 2,
    actionText: 13,
    /** The button that names the rows left out, and what stands below the rows. */
    more: 44,
    moreText: 12.5,
    /** The word that stands in an empty list and what is said to it. */
    calm: 34,
    calmText: 13.5,
    calmGapUnits: 0.75,
    /** A message in place of the list. */
    title: 18,
} as const;

/** The sizes of the parts below the Kartenkopf. */
export type HouseOpenItemsPartSizes = { readonly [Key in keyof typeof HOUSE_OPEN_ITEMS_DESIGN]: number };

/** The sizes the widget draws at: the Maßstab and every measure at it. */
export interface HouseOpenItemsSizes {
    readonly scale: number;
    readonly head: KartenkopfSizes;
    readonly parts: HouseOpenItemsPartSizes;
}

/** The rows a stage holds at the least, and those its Maßstab is found by. */
const ROWS: Readonly<Record<DrawnStage, { readonly least: number; readonly design: number }>> = {
    voll: { least: 3, design: 6 },
    einfach: { least: 1, design: 2 },
};

/**
 * The characters the plan counts of a row's text, of its button and, beside a symbol, of the line below the text: the
 * symbol never costs the front door its „seit“. More end with an ellipsis.
 */
const TEXT_CHARS = 16;
const ACTION_CHARS = 12;
const DETAIL_CHARS = 23;

/** What the plan reads beyond the box. */
export interface HouseOpenItemsInput {
    /** The Kartenkopf's lines that stand unshortened (the Start-Anordnung). */
    readonly headLines?: KartenkopfLines;
    /** The theme's measures; the standard where left out. */
    readonly measures?: ThemeMeasures;
}

/** The least Maßstab: every button keeps the size of a finger, every text 11 px, the Kartenkopf damped. */
const LEAST = leastScale({
    controls: [HOUSE_OPEN_ITEMS_DESIGN.action, HOUSE_OPEN_ITEMS_DESIGN.more],
    texts: [
        HOUSE_OPEN_ITEMS_DESIGN.text,
        HOUSE_OPEN_ITEMS_DESIGN.detail,
        HOUSE_OPEN_ITEMS_DESIGN.actionText,
        HOUSE_OPEN_ITEMS_DESIGN.moreText,
        HOUSE_OPEN_ITEMS_DESIGN.calmText,
    ],
    damped: KARTENKOPF_DAMPED_TEXTS,
});

/** The sizes at a Maßstab. */
const sizesAt = (scale: number): HouseOpenItemsSizes => ({
    scale,
    head: kartenkopfSizes(headScale(scale)),
    parts: scaled(HOUSE_OPEN_ITEMS_DESIGN, scale),
});

/** A stage with so many rows. */
interface ListArrangement extends Arrangement {
    /** Whether the rows and the Kartenkopf of Voll have their symbol. */
    readonly symbol: boolean;
}

/** The Kartenkopf's need with the gap below it. */
const headNeed = (
    stage: DrawnStage,
    { head, parts }: HouseOpenItemsSizes,
    symbol: boolean,
    { headLines, measures = STANDARD_THEME_MEASURES }: HouseOpenItemsInput,
): MeasuredBox => {
    const need = kartenkopfNeed(
        head,
        {
            form: 'zeile',
            chips: [null],
            ...(stage === 'voll' ? { symbol, secondLine: true, lines: headLines } : {}),
        },
        measures,
    );
    return { width: need.width, height: need.height + parts.gapUnits * measures.spacing };
};

/** A stage in an arrangement. */
const listArrangement = (
    stage: DrawnStage,
    rows: number,
    symbol: boolean,
    input: HouseOpenItemsInput,
): ListArrangement => ({
    symbol,
    least: LEAST,
    need: scale => {
        const sizes = sizesAt(scale);
        const { parts } = sizes;
        const { spacing } = input.measures ?? STANDARD_THEME_MEASURES;
        const gap = parts.rowGapUnits * spacing;
        const head = headNeed(stage, sizes, symbol, input);
        const button = 2 * parts.actionPadUnits * spacing + textWidth(ACTION_CHARS, parts.actionText);
        const text = textWidth(TEXT_CHARS, parts.text);
        const beside = symbol ? parts.symbol + gap + Math.max(text, textWidth(DETAIL_CHARS, parts.detail)) : text;
        return {
            width: Math.max(head.width, beside + gap + button),
            height: head.height + rows * parts.row + (stage === 'einfach' ? parts.more : 0),
        };
    },
});

/** The arrangements of a stage, first the one that gives up nothing, with the rows it holds at the least. */
const arrangementsOf = (stage: DrawnStage, input: HouseOpenItemsInput): ListArrangement[] =>
    [true, false].map(symbol => listArrangement(stage, ROWS[stage].least, symbol, input));

/**
 * The stage of a box: Voll while its least rows fit, else Einfach while one row and the button fit, else the tile.
 *
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the plan reads beyond the box.
 * @returns The stage.
 */
export const houseOpenItemsStage = (box: MeasuredBox, input: HouseOpenItemsInput = {}): SizeStage =>
    boxStage({ voll: arrangementsOf('voll', input), einfach: arrangementsOf('einfach', input) }, box);

/** The plan of a drawn stage. */
export interface HouseOpenItemsPlan {
    readonly sizes: HouseOpenItemsSizes;
    /** Whether the rows have their symbol. */
    readonly symbol: boolean;
}

/**
 * The widget's plan in a stage: with symbols where the width holds them, at the largest Maßstab at which the list of
 * the design fits the box, never below the least.
 *
 * @param stage - The drawn stage.
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the plan reads beyond the box.
 * @returns The plan.
 */
export function houseOpenItemsPlan(
    stage: DrawnStage,
    box: MeasuredBox,
    input: HouseOpenItemsInput = {},
): HouseOpenItemsPlan {
    const [whole] = arrangementsOf(stage, input);
    const symbol = arrangementHolds(whole, { ...box, height: Infinity });
    const design = listArrangement(stage, ROWS[stage].design, symbol, input);
    return { sizes: sizesAt(chooseArrangement([[design]], box, design).scale), symbol };
}

/**
 * The height the Kartenkopf leaves the list.
 *
 * @param stage - The drawn stage.
 * @param plan - Its plan.
 * @param plan.sizes - The sizes it draws at.
 * @param plan.symbol - Whether the rows have their symbol.
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the plan reads beyond the box.
 * @returns The height in px.
 */
export const houseOpenItemsRoom = (
    stage: DrawnStage,
    { sizes, symbol }: HouseOpenItemsPlan,
    box: MeasuredBox,
    input: HouseOpenItemsInput = {},
): number => box.height - headNeed(stage, sizes, symbol, input).height;

/**
 * How many rows Einfach shows: all of them where they fit, else as many as leave room for the button, at least one.
 *
 * @param parts - The sizes it draws at.
 * @param parts.row - The height of a row.
 * @param parts.more - The height of the button.
 * @param room - The height of the list.
 * @param count - The rows there are.
 * @param remark - Whether the button stands there even so: it says something of the list.
 * @returns The number of rows.
 */
export const rowsInEinfach = (
    { row, more }: HouseOpenItemsPartSizes,
    room: number,
    count: number,
    remark: boolean,
): number => (!remark && count * row <= room ? count : Math.min(count, Math.max(1, Math.floor((room - more) / row))));

/**
 * The height Voll needs in the Mini-Dialog.
 *
 * @param _area - The dialog's area.
 * @param input - What the plan reads beyond the box.
 * @returns The height in px.
 */
export const houseOpenItemsDialogHeight = (_area: MeasuredBox, input: HouseOpenItemsInput = {}): number =>
    Math.ceil(Math.min(...arrangementsOf('voll', input).map(voll => arrangementLeastBox(voll).height)));

/**
 * The Start-Anordnung's Kartenkopf, unshortened: the type name and the line of a window, the front door and two
 * lights, each in the longest interface language.
 */
export const HOUSE_OPEN_ITEMS_START_HEAD: KartenkopfLines = { name: 12, second: 31 };

/** Voll with the list of the design, the Kartenkopf unshortened. */
const START = listArrangement('voll', ROWS.voll.design, true, { headLines: HOUSE_OPEN_ITEMS_START_HEAD });

/** The Start-Anordnung of the widget „Noch offen“ (ADR-0122 Nachtrag 2026-11-30, K2). */
export const HOUSE_OPEN_ITEMS_START: StartArrangement = startArrangementOf({
    least: arrangementLeastBox(START),
    stage: houseOpenItemsStage,
    shows: box =>
        arrangementHolds(START, box) &&
        showsVoll(
            box,
            { stage: houseOpenItemsStage, plan: (inBox, input) => houseOpenItemsPlan('voll', inBox, input) },
            { counted: { headLines: HOUSE_OPEN_ITEMS_START_HEAD }, drawn: {} },
            ({ symbol }) => symbol,
        ),
});

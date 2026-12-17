/**
 * The plan of the widget „Garten“: from its box to its size stage, the layout, the Maßstab and the sizes of every part —
 * the Kartenkopf, the picture, the counters below it and the button (ADR-0122).
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/houseGardenPlan
 * @remarks
 * Voll gives up the long words of the counters first, then their symbols beside the texts and the one of the Kartenkopf.
 * The button has its place in Voll whatever the list has, so it can come and go without another stage. Einfach is the
 * name with the chip over the picture. The picture takes the height the others leave; the plan counts the
 * least one it keeps. Pure; no component.
 */
import {
    columnsWidth,
    COUNTER_DESIGN,
    counterWidth,
    type CounterLayout,
} from '@/widgets/families/house/shared/counterPlan';
import { pictureAt, type PictureNeed } from '@/widgets/families/house/shared/pictureNeed';
import { kartenkopfNeed, type KartenkopfLines } from '@/widgets/families/shared/Kartenkopf';
import {
    KARTENKOPF_DAMPED_TEXTS,
    kartenkopfSizes,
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
export const HOUSE_GARDEN_DESIGN = {
    /** Between Kartenkopf, picture, counters and button, and between two counters. */
    gapUnits: 1.5,
    /** The picture's corners, the symbol that stands in for it, its message and the notes below. */
    pictureRadius: 22,
    pictureSymbol: 72,
    title: 20,
    text: 14.5,
    note: 12.5,
    ...COUNTER_DESIGN,
    /** The button, its padding across and its text. */
    action: 48,
    actionPadUnits: 2.5,
    actionText: 15.5,
} as const;

/** The sizes of the parts below the Kartenkopf. */
export type HouseGardenPartSizes = { readonly [Key in keyof typeof HOUSE_GARDEN_DESIGN]: number };

/** The sizes the widget draws at: the Maßstab and every measure at it. */
export interface HouseGardenSizes {
    readonly scale: number;
    readonly head: KartenkopfSizes;
    readonly parts: HouseGardenPartSizes;
}

/** The picture beside long words, and the small one: the plates of three beds stand beside each other in 11 px. */
const LARGE_PICTURE: PictureNeed = { least: { width: 0, height: 240 }, design: { width: 0, height: 328 } };
const SMALL_PICTURE: PictureNeed = { least: { width: 260, height: 180 }, design: { width: 340, height: 240 } };

/** The counters the plan makes room for, whatever the list has: a start size holds each garden. */
const COUNTERS = 3;

/** The characters of a counter's value the plan counts: „feucht genug“, „feucht“. */
const COUNTER_CHARS = { long: 14, short: 8 } as const;

/** How the parts of Voll stand. */
export interface HouseGardenLayout extends CounterLayout {
    /** Whether the Kartenkopf has its symbol. */
    readonly symbol: boolean;
}

/** The Start-Anordnung's Kartenkopf, unshortened: the type name, and a line with two beds in the longest language. */
export const HOUSE_GARDEN_START_HEAD: KartenkopfLines = { name: 10, second: 40 };

/** What the plan reads beyond the box. */
export interface HouseGardenInput {
    /** The Kartenkopf's lines that stand unshortened (the Start-Anordnung). */
    readonly headLines?: KartenkopfLines;
    /** The theme's measures; the standard where left out. */
    readonly measures?: ThemeMeasures;
}

/** The least Maßstab: every text keeps 11 px, the Kartenkopf damped. */
const LEAST = leastScale({
    controls: [],
    texts: [
        HOUSE_GARDEN_DESIGN.note,
        HOUSE_GARDEN_DESIGN.text,
        HOUSE_GARDEN_DESIGN.counterLabel,
        HOUSE_GARDEN_DESIGN.counterValue,
        HOUSE_GARDEN_DESIGN.actionText,
    ],
    damped: KARTENKOPF_DAMPED_TEXTS,
});

/** The sizes at a Maßstab. */
const sizesAt = (scale: number): HouseGardenSizes => ({
    scale,
    head: kartenkopfSizes(headScale(scale)),
    parts: scaled(HOUSE_GARDEN_DESIGN, scale),
});

/** An arrangement of Voll. */
interface VollArrangement extends Arrangement {
    readonly layout: HouseGardenLayout;
}

/** Voll in a layout. */
const vollArrangement = (
    layout: HouseGardenLayout,
    { headLines, measures = STANDARD_THEME_MEASURES }: HouseGardenInput,
): VollArrangement => ({
    layout,
    least: LEAST,
    need: scale => {
        const { head, parts } = sizesAt(scale);
        const { spacing } = measures;
        const gap = parts.gapUnits * spacing;
        const picture = pictureAt(layout.words === 'long' ? LARGE_PICTURE : SMALL_PICTURE, scale, LEAST);
        const kartenkopf = kartenkopfNeed(
            head,
            { form: 'zeile', symbol: layout.symbol, secondLine: true, chips: [null], lines: headLines },
            measures,
        );
        const counter = counterWidth(layout, parts, spacing, COUNTER_CHARS);
        return {
            width: Math.max(kartenkopf.width, picture.width, columnsWidth(COUNTERS, counter, gap)),
            height:
                kartenkopf.height +
                gap +
                picture.height +
                gap +
                (layout.counters === 'stacked' ? parts.stackedCounter : parts.counter) +
                gap +
                parts.action,
        };
    },
});

/** The layout a placed widget starts with, and that of the narrowest box. */
const START_LAYOUT: HouseGardenLayout = { counters: 'row', words: 'long', symbol: true };
const NARROWEST_LAYOUT: HouseGardenLayout = { counters: 'stacked', words: 'short', symbol: false };

/** The layouts of Voll in ranks: an earlier one gives up less. */
const LAYOUTS: readonly (readonly HouseGardenLayout[])[] = [
    [START_LAYOUT],
    [
        { counters: 'row', words: 'short', symbol: true },
        { ...NARROWEST_LAYOUT, symbol: true },
    ],
    [NARROWEST_LAYOUT],
];

const vollArrangements = (input: HouseGardenInput): VollArrangement[][] =>
    LAYOUTS.map(rank => rank.map(layout => vollArrangement(layout, input)));

/** Einfach: the name with the chip over the picture. */
const einfachArrangement = ({ measures = STANDARD_THEME_MEASURES }: HouseGardenInput): Arrangement => ({
    least: LEAST,
    need: scale => {
        const { head, parts } = sizesAt(scale);
        const picture = pictureAt(SMALL_PICTURE, scale, LEAST);
        const kartenkopf = kartenkopfNeed(head, { form: 'zeile', chips: [null] }, measures);
        return {
            width: Math.max(kartenkopf.width, picture.width),
            height: kartenkopf.height + parts.gapUnits * measures.spacing + picture.height,
        };
    },
});

/**
 * The stage of a box: Voll while one of its layouts holds, else Einfach while the picture has its least size, else the
 * tile.
 *
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the plan reads beyond the box.
 * @returns The stage.
 */
export const houseGardenStage = (box: MeasuredBox, input: HouseGardenInput = {}): SizeStage =>
    boxStage({ voll: vollArrangements(input).flat(), einfach: [einfachArrangement(input)] }, box);

/** The plan of a drawn stage. */
export interface HouseGardenPlan {
    readonly sizes: HouseGardenSizes;
    /** How the parts of Voll stand; none in Einfach. */
    readonly layout?: HouseGardenLayout;
}

/**
 * The widget's plan in a stage: the arrangement and the largest Maßstab at which its design fits the box, never below
 * the least.
 *
 * @param stage - The drawn stage.
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the plan reads beyond the box.
 * @returns The plan.
 */
export function houseGardenPlan(stage: DrawnStage, box: MeasuredBox, input: HouseGardenInput = {}): HouseGardenPlan {
    if (stage === 'einfach') {
        const einfach = einfachArrangement(input);
        return { sizes: sizesAt(chooseArrangement([[einfach]], box, einfach).scale) };
    }
    const floor = vollArrangement(NARROWEST_LAYOUT, input);
    const { arrangement, scale } = chooseArrangement(vollArrangements(input), box, floor);
    return { sizes: sizesAt(scale), layout: arrangement.layout };
}

/**
 * Whether the Kartenkopf of Voll has room for its second line beside the chip. Where it has none, the line stands below
 * the picture, as in Einfach: the names of the beds are the user's, and may be long.
 *
 * @param plan - The plan of Voll.
 * @param box - The measured box inside the Inhaltsabstand.
 * @param says - What the Kartenkopf says.
 * @param says.line - The line.
 * @param says.chip - The text of the chip, where there is one.
 * @param input - What the plan reads beyond the box.
 * @param input.measures - The measures of the theme.
 * @returns Whether it fits.
 */
export function holdsLine(
    plan: HouseGardenPlan,
    box: MeasuredBox,
    { line, chip }: { readonly line: string; readonly chip: string | undefined },
    { measures = STANDARD_THEME_MEASURES }: HouseGardenInput = {},
): boolean {
    const { sizes, layout } = plan;
    const content = {
        form: 'zeile',
        symbol: layout?.symbol,
        secondLine: true,
        chips: chip === undefined ? [] : [chip],
        lines: { second: line.length },
    } as const;
    return !!layout && kartenkopfNeed(sizes.head, content, measures).width <= box.width;
}

/**
 * The height Voll needs in the Mini-Dialog: that of the lowest layout its width holds.
 *
 * @param area - The dialog's area.
 * @param input - What the plan reads beyond the box.
 * @returns The height in px.
 */
export function houseGardenDialogHeight(area: MeasuredBox, input: HouseGardenInput = {}): number {
    const needs = vollArrangements(input)
        .flat()
        .map(arrangement => arrangementLeastBox(arrangement));
    const held = needs.filter(({ width }) => width <= area.width);
    return Math.ceil(Math.min(...(held.length ? held : needs.slice(-1)).map(({ height }) => height)));
}

/** Voll with the long words and the Kartenkopf unshortened. */
const START = vollArrangement(START_LAYOUT, { headLines: HOUSE_GARDEN_START_HEAD });

/** The Start-Anordnung of the widget „Garten“ (ADR-0122 Nachtrag 2026-11-30, K2). */
export const HOUSE_GARDEN_START: StartArrangement = startArrangementOf({
    least: arrangementLeastBox(START),
    stage: houseGardenStage,
    shows: box =>
        arrangementHolds(START, box) &&
        showsVoll(
            box,
            { stage: houseGardenStage, plan: (inBox, input) => houseGardenPlan('voll', inBox, input) },
            { counted: { headLines: HOUSE_GARDEN_START_HEAD }, drawn: {} },
            ({ layout }) => layout?.words === START_LAYOUT.words,
        ),
});

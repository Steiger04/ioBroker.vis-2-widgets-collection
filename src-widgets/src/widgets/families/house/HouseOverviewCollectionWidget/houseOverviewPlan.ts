/**
 * The plan of the widget „Haus“: from its box to its size stage, the arrangement, the Maßstab and the sizes of every
 * part — the Kartenkopf, the picture, the three counters and the button „Alles aus“ (ADR-0122 Nachtrag „Maßstab und
 * Anordnungswahl“).
 *
 * @module widgets/families/house/HouseOverviewCollectionWidget/houseOverviewPlan
 * @remarks
 * Voll gives up in this order what its box has no room for: the long words of the counters and the large picture, the
 * counters' symbols beside their texts, and last the symbol of the Kartenkopf. Einfach is the name with the chip over
 * the picture. „Alles aus“ stands beside the counters or in a row of its own below; of the layouts of a rank the one
 * that draws larger is taken. Whatever was given up for the picture's sake, the whole words and the whole second line
 * stand wherever the drawn sizes leave them the width. The picture takes the height the others leave; the plan counts the least one it keeps.
 * Measures named `…Units` are in the theme's spacing units, the others in px. Pure; no component.
 */
import { pictureAt, type PictureNeed } from '@/widgets/families/house/shared/pictureNeed';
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
export const HOUSE_OVERVIEW_DESIGN = {
    /** Between Kartenkopf, picture and counters, and between two counters. */
    gapUnits: 1.5,
    /** The picture's corners, the symbol that stands in for it, its message and the notes below. */
    pictureRadius: 22,
    pictureSymbol: 72,
    title: 20,
    text: 14.5,
    note: 12.5,
    /** A counter: height, corners, padding across, symbol, the gap behind it, its label and its value. */
    counter: 64,
    counterRadius: 18,
    counterPadUnits: 1.75,
    counterIcon: 22,
    counterGapUnits: 1.25,
    counterLabel: 12,
    counterValue: 14.5,
    /** A counter with its symbol above its texts: height, padding across and the gap below the symbol. */
    stackedCounter: 84,
    stackedPadUnits: 1.25,
    stackedGapUnits: 0.5,
    /** „Alles aus“: as high as a counter beside them, its height in a row of its own, padding across and text. */
    action: 48,
    actionPadUnits: 2.5,
    actionText: 15.5,
} as const;

/** The sizes of the parts below the Kartenkopf. */
export type HouseOverviewPartSizes = { readonly [Key in keyof typeof HOUSE_OVERVIEW_DESIGN]: number };

/** The sizes the widget draws at: the Maßstab and every measure at it. */
export interface HouseOverviewSizes {
    readonly scale: number;
    readonly head: KartenkopfSizes;
    readonly parts: HouseOverviewPartSizes;
}

/**
 * The large picture: the names of the rooms stand in it in 11 px, with seven characters in the narrowest slot and ten
 * in most (`shared/drawing/places`).
 */
const LARGE_PICTURE: PictureNeed = { least: { width: 0, height: 275 }, design: { width: 0, height: 376 } };

/** The small one: at the least a window is still a target for a finger. */
const SMALL_PICTURE: PictureNeed = { least: { width: 240, height: 200 }, design: { width: 320, height: 266 } };

/** The characters of a counter's value the plan counts: the longest of one counter, „aufgeschlossen“ and the like. */
const COUNTER_CHARS = 16;

/** The same of its short words: „2 offen“, „alle aus“. */
const SHORT_COUNTER_CHARS = 8;

/** The characters of „Alles aus“ the plan counts: „Licht bleibt an“ and the like. */
const ACTION_CHARS = 16;

/** How the parts of Voll stand. */
export interface HouseOverviewLayout {
    /** Where „Alles aus“ stands: in the row of the counters, or in one of its own. */
    readonly action: 'beside' | 'below';
    /** A counter: its symbol beside its texts, or above them. */
    readonly counters: 'row' | 'stacked';
    /** The words of the counters. */
    readonly words: 'long' | 'short';
    /** The Kartenkopf's second line: all of it, or what comes first. */
    readonly line: 'long' | 'short';
    /** Whether the Kartenkopf has its symbol. */
    readonly symbol: boolean;
}

/**
 * The Start-Anordnung's Kartenkopf, unshortened: the type name and the line of two windows, the front door and three
 * lights, each in the longest interface language.
 */
export const HOUSE_OVERVIEW_START_HEAD: KartenkopfLines = { name: 10, second: 40 };

/** What the plan reads beyond the box. */
export interface HouseOverviewInput {
    /** The Kartenkopf's lines that stand unshortened (the Start-Anordnung). */
    readonly headLines?: KartenkopfLines;
    /** The theme's measures; the standard where left out. */
    readonly measures?: ThemeMeasures;
}

/** The least Maßstab: every text keeps 11 px, the Kartenkopf damped. */
const LEAST = leastScale({
    controls: [],
    texts: [
        HOUSE_OVERVIEW_DESIGN.note,
        HOUSE_OVERVIEW_DESIGN.text,
        HOUSE_OVERVIEW_DESIGN.counterLabel,
        HOUSE_OVERVIEW_DESIGN.counterValue,
        HOUSE_OVERVIEW_DESIGN.actionText,
    ],
    damped: KARTENKOPF_DAMPED_TEXTS,
});

/** The sizes at a Maßstab. */
const sizesAt = (scale: number): HouseOverviewSizes => ({
    scale,
    head: kartenkopfSizes(headScale(scale)),
    parts: scaled(HOUSE_OVERVIEW_DESIGN, scale),
});

/** A layout as it is chosen: with the long words comes the large picture. */
type ChosenLayout = Omit<HouseOverviewLayout, 'line'>;

/** An arrangement of Voll. */
interface VollArrangement extends Arrangement {
    readonly layout: ChosenLayout;
}

/** The width a counter keeps for its words. */
function counterWidth(
    { counters, words }: Pick<ChosenLayout, 'counters' | 'words'>,
    parts: HouseOverviewPartSizes,
    spacing: number,
): number {
    const value = textWidth(words === 'long' ? COUNTER_CHARS : SHORT_COUNTER_CHARS, parts.counterValue);
    return counters === 'stacked'
        ? 2 * parts.stackedPadUnits * spacing + value
        : 2 * parts.counterPadUnits * spacing + parts.counterIcon + parts.counterGapUnits * spacing + value;
}

/** The width of some columns a gap apart. */
const columnsWidth = (columns: number, column: number, gap: number): number => columns * column + (columns - 1) * gap;

/** Voll in a layout. */
const vollArrangement = (
    layout: ChosenLayout,
    { headLines, measures = STANDARD_THEME_MEASURES }: HouseOverviewInput,
): VollArrangement => ({
    layout,
    least: LEAST,
    need: scale => {
        const { head, parts } = sizesAt(scale);
        const { spacing } = measures;
        const { action, counters, words, symbol } = layout;
        const gap = parts.gapUnits * spacing;
        const picture = pictureAt(words === 'long' ? LARGE_PICTURE : SMALL_PICTURE, scale, LEAST);
        const kartenkopf = kartenkopfNeed(
            head,
            { form: 'zeile', symbol, secondLine: true, chips: [null], lines: headLines },
            measures,
        );
        const counter = counterWidth(layout, parts, spacing);
        const button = 2 * parts.actionPadUnits * spacing + textWidth(ACTION_CHARS, parts.actionText);
        return {
            width: Math.max(
                kartenkopf.width,
                picture.width,
                action === 'beside'
                    ? columnsWidth(4, Math.max(counter, button), gap)
                    : Math.max(columnsWidth(3, counter, gap), button),
            ),
            height:
                kartenkopf.height +
                gap +
                picture.height +
                gap +
                (counters === 'stacked' ? parts.stackedCounter : parts.counter) +
                (action === 'below' ? gap + parts.action : 0),
        };
    },
});

/** The layout a placed widget starts with. */
const START_LAYOUT: ChosenLayout = { action: 'below', counters: 'row', words: 'long', symbol: true };

/** The layout of the narrowest box: a column of a page for a telephone holds it. */
const NARROWEST_LAYOUT: ChosenLayout = { action: 'below', counters: 'stacked', words: 'short', symbol: false };

/** The layouts of Voll in ranks: an earlier one gives up less. */
const LAYOUTS: readonly (readonly ChosenLayout[])[] = [
    [{ ...START_LAYOUT, action: 'beside' }, START_LAYOUT],
    [
        { action: 'beside', counters: 'row', words: 'short', symbol: true },
        { action: 'below', counters: 'row', words: 'short', symbol: true },
        { ...NARROWEST_LAYOUT, symbol: true },
    ],
    [NARROWEST_LAYOUT],
];

const vollArrangements = (input: HouseOverviewInput): VollArrangement[][] =>
    LAYOUTS.map(rank => rank.map(layout => vollArrangement(layout, input)));

/** Einfach: the name with the chip over the picture. */
const einfachArrangement = ({ measures = STANDARD_THEME_MEASURES }: HouseOverviewInput): Arrangement => ({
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
export const houseOverviewStage = (box: MeasuredBox, input: HouseOverviewInput = {}): SizeStage =>
    boxStage({ voll: vollArrangements(input).flat(), einfach: [einfachArrangement(input)] }, box);

/** A chosen layout with the words the drawn sizes have room for. */
function withWordsThatFit(
    layout: ChosenLayout,
    { head, parts }: HouseOverviewSizes,
    { width }: MeasuredBox,
    { measures = STANDARD_THEME_MEASURES }: HouseOverviewInput,
): HouseOverviewLayout {
    if (layout.words === 'long') {
        return { ...layout, line: 'long' };
    }
    const { spacing } = measures;
    const columns = layout.action === 'beside' ? 4 : 3;
    const counter = counterWidth({ ...layout, words: 'long' }, parts, spacing);
    const kartenkopf = kartenkopfNeed(
        head,
        { form: 'zeile', symbol: layout.symbol, secondLine: true, chips: [null], lines: HOUSE_OVERVIEW_START_HEAD },
        measures,
    );
    return {
        ...layout,
        words: columnsWidth(columns, counter, parts.gapUnits * spacing) <= width ? 'long' : 'short',
        line: kartenkopf.width <= width ? 'long' : 'short',
    };
}

/** The plan of a drawn stage. */
export interface HouseOverviewPlan {
    readonly sizes: HouseOverviewSizes;
    /** How the parts of Voll stand; none in Einfach. */
    readonly layout?: HouseOverviewLayout;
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
export function houseOverviewPlan(
    stage: DrawnStage,
    box: MeasuredBox,
    input: HouseOverviewInput = {},
): HouseOverviewPlan {
    if (stage === 'einfach') {
        const einfach = einfachArrangement(input);
        return { sizes: sizesAt(chooseArrangement([[einfach]], box, einfach).scale) };
    }
    const floor = vollArrangement(NARROWEST_LAYOUT, input);
    const { arrangement, scale } = chooseArrangement(vollArrangements(input), box, floor);
    const sizes = sizesAt(scale);
    return { sizes, layout: withWordsThatFit(arrangement.layout, sizes, box, input) };
}

/**
 * The height Voll needs in the Mini-Dialog: that of the lowest layout its width holds.
 *
 * @param area - The dialog's area.
 * @param input - What the plan reads beyond the box.
 * @returns The height in px.
 */
export function houseOverviewDialogHeight(area: MeasuredBox, input: HouseOverviewInput = {}): number {
    const needs = vollArrangements(input)
        .flat()
        .map(arrangement => arrangementLeastBox(arrangement));
    const held = needs.filter(({ width }) => width <= area.width);
    return Math.ceil(Math.min(...(held.length ? held : needs.slice(-1)).map(({ height }) => height)));
}

/** Voll with „Alles aus“ in its own row, which needs the smaller box, and the Kartenkopf unshortened. */
const START = vollArrangement(START_LAYOUT, { headLines: HOUSE_OVERVIEW_START_HEAD });

/** The Start-Anordnung of the widget „Haus“ (ADR-0122 Nachtrag 2026-11-30, K2). */
export const HOUSE_OVERVIEW_START: StartArrangement = startArrangementOf({
    least: arrangementLeastBox(START),
    stage: houseOverviewStage,
    shows: box =>
        arrangementHolds(START, box) &&
        showsVoll(
            box,
            { stage: houseOverviewStage, plan: (inBox, input) => houseOverviewPlan('voll', inBox, input) },
            { counted: { headLines: HOUSE_OVERVIEW_START_HEAD }, drawn: {} },
            ({ layout }) => layout?.words === START_LAYOUT.words && layout.action === START_LAYOUT.action,
        ),
});

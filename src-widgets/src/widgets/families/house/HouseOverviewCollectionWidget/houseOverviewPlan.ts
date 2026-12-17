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
import {
    COUNTER_DESIGN,
    counterWidth,
    columnsWidth,
    type CounterLayout,
} from '@/widgets/families/house/shared/counterPlan';
import { pictureAt, type PictureNeed } from '@/widgets/families/house/shared/pictureNeed';
import {
    designSizes,
    layoutPlan,
    startOf,
    type DrawnPlan,
    type DrawnSizes,
    type PlanInput,
} from '@/widgets/families/house/shared/sizePlan';
import { kartenkopfNeed, type KartenkopfLines } from '@/widgets/families/shared/Kartenkopf';
import { textWidth } from '@/widgets/families/shared/kartenkopfSizes';
import { STANDARD_THEME_MEASURES } from '@/widgets/families/shared/SizeStages';
import type { StartArrangement } from '@/widgets/families/shared/startArrangement';
import type { DrawnStage, MeasuredBox } from '@/widgets/families/shared/stageRule';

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
    ...COUNTER_DESIGN,
    /** „Alles aus“: as high as a counter beside them, its height in a row of its own, padding across and text. */
    action: 48,
    actionPadUnits: 2.5,
    actionText: 15.5,
} as const;

/** The sizes of the parts below the Kartenkopf. */
export type HouseOverviewPartSizes = { readonly [Key in keyof typeof HOUSE_OVERVIEW_DESIGN]: number };

/**
 * The large picture: the names of the rooms stand in it in 11 px, with seven characters in the narrowest slot and ten
 * in most (`shared/drawing/places`).
 */
const LARGE_PICTURE: PictureNeed = { least: { width: 0, height: 275 }, design: { width: 0, height: 376 } };

/** The small one: at the least a window is still a target for a finger. */
const SMALL_PICTURE: PictureNeed = { least: { width: 240, height: 200 }, design: { width: 320, height: 266 } };

/**
 * The characters of a counter's value the plan counts: the longest of one counter, „aufgeschlossen“ and the like, and of
 * its short words, „2 offen“, „alle aus“.
 */
const COUNTER_CHARS = { long: 16, short: 8 } as const;

/** The characters of „Alles aus“ the plan counts: „Licht bleibt an“ and the like. */
const ACTION_CHARS = 16;

/** How the parts of Voll stand. */
export interface HouseOverviewLayout extends CounterLayout {
    /** Where „Alles aus“ stands: in the row of the counters, or in one of its own. */
    readonly action: 'beside' | 'below';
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

const SIZES = designSizes(HOUSE_OVERVIEW_DESIGN, {
    texts: ['note', 'text', 'counterLabel', 'counterValue', 'actionText'],
});

/** A layout as it is chosen: with the long words comes the large picture. */
type ChosenLayout = Omit<HouseOverviewLayout, 'line'>;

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

const PLAN = layoutPlan<ChosenLayout, typeof HOUSE_OVERVIEW_DESIGN>({
    sizes: SIZES,
    ranks: LAYOUTS,
    voll(layout, { scale, head, parts, headLines, measures }) {
        const { spacing } = measures;
        const { action, counters, words, symbol } = layout;
        const gap = parts.gapUnits * spacing;
        const picture = pictureAt(words === 'long' ? LARGE_PICTURE : SMALL_PICTURE, scale, SIZES.least);
        const kartenkopf = kartenkopfNeed(
            head,
            { form: 'zeile', symbol, secondLine: true, chips: [null], lines: headLines },
            measures,
        );
        const counter = counterWidth(layout, parts, spacing, COUNTER_CHARS);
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
    // The name with the chip over the picture.
    einfach({ scale, head, parts, measures }) {
        const picture = pictureAt(SMALL_PICTURE, scale, SIZES.least);
        const kartenkopf = kartenkopfNeed(head, { form: 'zeile', chips: [null] }, measures);
        return {
            width: Math.max(kartenkopf.width, picture.width),
            height: kartenkopf.height + parts.gapUnits * measures.spacing + picture.height,
        };
    },
});

/** The stage of a box. */
export const houseOverviewStage = PLAN.stage;

/** The height Voll needs in the Mini-Dialog. */
export const houseOverviewDialogHeight = PLAN.dialogHeight;

/** A chosen layout with the words the drawn sizes have room for. */
function withWordsThatFit(
    layout: ChosenLayout,
    { head, parts }: DrawnSizes<typeof HOUSE_OVERVIEW_DESIGN>,
    { width }: MeasuredBox,
    { measures = STANDARD_THEME_MEASURES }: PlanInput,
): HouseOverviewLayout {
    if (layout.words === 'long') {
        return { ...layout, line: 'long' };
    }
    const { spacing } = measures;
    const columns = layout.action === 'beside' ? 4 : 3;
    const counter = counterWidth({ ...layout, words: 'long' }, parts, spacing, COUNTER_CHARS);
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

/**
 * The widget's plan in a stage.
 *
 * @param stage - The drawn stage.
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the plan reads beyond the box.
 * @returns The plan, its words as long as the drawn sizes have room for.
 */
export function houseOverviewPlan(
    stage: DrawnStage,
    box: MeasuredBox,
    input: PlanInput = {},
): DrawnPlan<HouseOverviewLayout, typeof HOUSE_OVERVIEW_DESIGN> {
    const { sizes, layout } = PLAN.plan(stage, box, input);
    return { sizes, layout: layout && withWordsThatFit(layout, sizes, box, input) };
}

/**
 * The Start-Anordnung of the widget „Haus“: „Alles aus“ in its own row, which needs the smaller box.
 */
export const HOUSE_OVERVIEW_START: StartArrangement = startOf({
    arrangement: PLAN.voll(START_LAYOUT, { headLines: HOUSE_OVERVIEW_START_HEAD }),
    headLines: HOUSE_OVERVIEW_START_HEAD,
    stage: houseOverviewStage,
    plan: houseOverviewPlan,
    draws: ({ layout }) => layout?.words === START_LAYOUT.words && layout.action === START_LAYOUT.action,
});

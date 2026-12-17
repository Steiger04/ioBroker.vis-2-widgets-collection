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
import {
    designSizes,
    layoutPlan,
    startOf,
    type DrawnPlan,
    type PlanInput,
} from '@/widgets/families/house/shared/sizePlan';
import { kartenkopfNeed, type KartenkopfLines } from '@/widgets/families/shared/Kartenkopf';
import { STANDARD_THEME_MEASURES } from '@/widgets/families/shared/SizeStages';
import type { StartArrangement } from '@/widgets/families/shared/startArrangement';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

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

const SIZES = designSizes(HOUSE_GARDEN_DESIGN, {
    texts: ['note', 'text', 'counterLabel', 'counterValue', 'actionText'],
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

const PLAN = layoutPlan<HouseGardenLayout, typeof HOUSE_GARDEN_DESIGN>({
    sizes: SIZES,
    ranks: LAYOUTS,
    voll(layout, { scale, head, parts, headLines, measures }) {
        const { spacing } = measures;
        const gap = parts.gapUnits * spacing;
        const picture = pictureAt(layout.words === 'long' ? LARGE_PICTURE : SMALL_PICTURE, scale, SIZES.least);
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
export const houseGardenStage = PLAN.stage;

/** The plan of a drawn stage. */
export const houseGardenPlan = PLAN.plan;

/** The height Voll needs in the Mini-Dialog. */
export const houseGardenDialogHeight = PLAN.dialogHeight;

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
    plan: DrawnPlan<HouseGardenLayout, typeof HOUSE_GARDEN_DESIGN>,
    box: MeasuredBox,
    { line, chip }: { readonly line: string; readonly chip: string | undefined },
    { measures = STANDARD_THEME_MEASURES }: PlanInput = {},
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

/** The Start-Anordnung of the widget „Garten“: with the long words. */
export const HOUSE_GARDEN_START: StartArrangement = startOf({
    arrangement: PLAN.voll(START_LAYOUT, { headLines: HOUSE_GARDEN_START_HEAD }),
    headLines: HOUSE_GARDEN_START_HEAD,
    stage: houseGardenStage,
    plan: houseGardenPlan,
    draws: ({ layout }) => layout?.words === START_LAYOUT.words,
});

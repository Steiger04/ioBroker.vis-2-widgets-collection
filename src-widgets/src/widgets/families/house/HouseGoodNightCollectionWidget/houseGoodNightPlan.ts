/**
 * The plan of the widget „Gute Nacht“: from its box to its size stage, the arrangement, the Maßstab and the sizes of
 * every part — the Kartenkopf, the picture with the moon, the word with its line and the button (ADR-0122 Nachtrag
 * „Maßstab und Anordnungswahl“).
 *
 * @module widgets/families/house/HouseGoodNightCollectionWidget/houseGoodNightPlan
 * @remarks
 * Voll stands in one column and gives up the symbol of its Kartenkopf where that would cost it the stage. Einfach is
 * the word beside the moon, which is then the only control. The picture takes the height the others leave; the plan
 * counts the least one it keeps, at which the moon is still a target for a finger. Measures named `…Units` are in the
 * theme's spacing units, the others in px. Pure; no component.
 */
import { pictureAt } from '@/widgets/families/house/shared/pictureNeed';
import { designSizes, layoutPlan, startOf } from '@/widgets/families/house/shared/sizePlan';
import { kartenkopfNeed, type KartenkopfLines } from '@/widgets/families/shared/Kartenkopf';
import { textWidth } from '@/widgets/families/shared/kartenkopfSizes';
import type { StartArrangement } from '@/widgets/families/shared/startArrangement';

/** The design measures of the parts below and beside the Kartenkopf. */
export const GOOD_NIGHT_DESIGN = {
    /** Between Kartenkopf, picture, words and button. */
    gapUnits: 1.75,
    /** The picture's corners, the symbol that stands in for it, its message and the notes below. */
    pictureRadius: 22,
    pictureSymbol: 72,
    title: 20,
    text: 14.5,
    note: 12.5,
    /** The word and its line. */
    word: 46,
    line: 14,
    /** The button. */
    action: 48,
    actionRadius: 18,
    actionPadUnits: 2.5,
    actionText: 15.5,
    /** Einfach: the moon's corners, the gap beside it, the name, the word and its line. */
    simpleRadius: 18,
    simpleGapUnits: 2,
    simpleName: 15,
    simpleWord: 30,
    simpleLine: 12.5,
} as const;

/** The line height of the word, in its font. */
export const WORD_LINE = 1.1;

/** How wide the words stand in Einfach, where the moon is 1. */
export const SIMPLE_WORDS_SHARE = 1.3;

/** The sizes of the parts below and beside the Kartenkopf. */
export type GoodNightPartSizes = { readonly [Key in keyof typeof GOOD_NIGHT_DESIGN]: number };

/** What the picture keeps at the least Maßstab and at the design, in px. */
const PICTURE = {
    voll: { least: { width: 220, height: 170 }, design: { width: 300, height: 290 } },
    einfach: { least: { width: 96, height: 96 }, design: { width: 136, height: 136 } },
} as const;

/**
 * The characters the plan counts of the word, of its longest part where it may take two rows, and of the button. The
 * word is light and set close: 13 of its letters are as wide as the plan counts 10.
 */
const CHARS = { word: 10, wordPart: 5, action: 16 } as const;

/** The chip of the Start-Anordnung: how many are left. */
const UNSHORTENED_CHIP = 'x'.repeat(8);

const SIZES = designSizes(GOOD_NIGHT_DESIGN, { texts: ['note', 'text', 'line', 'actionText', 'simpleLine'] });

/** How the parts of Voll stand. */
export interface GoodNightLayout {
    /** Whether the Kartenkopf has its symbol. */
    readonly symbol: boolean;
}

/** The layout a placed widget starts with, and the one of the narrowest box. */
const START_LAYOUT: GoodNightLayout = { symbol: true };
const NARROWEST_LAYOUT: GoodNightLayout = { symbol: false };

const PLAN = layoutPlan<GoodNightLayout, typeof GOOD_NIGHT_DESIGN>({
    sizes: SIZES,
    ranks: [[START_LAYOUT], [NARROWEST_LAYOUT]],
    voll({ symbol }, { scale, head, parts, headLines, measures }) {
        const { spacing, textLine } = measures;
        const picture = pictureAt(PICTURE.voll, scale, SIZES.least);
        const kartenkopf = kartenkopfNeed(
            head,
            { form: 'zeile', symbol, secondLine: true, chips: [headLines ? UNSHORTENED_CHIP : null], lines: headLines },
            measures,
        );
        return {
            width: Math.max(
                kartenkopf.width,
                picture.width,
                textWidth(CHARS.word, parts.word),
                2 * parts.actionPadUnits * spacing + textWidth(CHARS.action, parts.actionText),
            ),
            height:
                kartenkopf.height +
                picture.height +
                parts.word * WORD_LINE +
                parts.line * textLine +
                parts.action +
                3 * parts.gapUnits * spacing,
        };
    },
    // The name and the word with its line beside the moon.
    einfach({ scale, parts, measures: { spacing, textLine } }) {
        const picture = pictureAt(PICTURE.einfach, scale, SIZES.least);
        const words = Math.max(textWidth(CHARS.wordPart, parts.simpleWord), picture.width * SIMPLE_WORDS_SHARE);
        return {
            width: words * (1 + 1 / SIMPLE_WORDS_SHARE) + parts.simpleGapUnits * spacing,
            height: Math.max(
                picture.height,
                (parts.simpleName + 2 * parts.simpleLine) * textLine + 2 * parts.simpleWord * WORD_LINE,
            ),
        };
    },
});

/** The stage of a box. */
export const houseGoodNightStage = PLAN.stage;

/** The plan of a drawn stage. */
export const houseGoodNightPlan = PLAN.plan;

/** The height Voll needs in the Mini-Dialog. */
export const houseGoodNightDialogHeight = PLAN.dialogHeight;

/**
 * The Start-Anordnung's Kartenkopf, unshortened: the type name and the line of two windows, the front door and three
 * lights, whose letters are narrower than the plan counts them.
 */
export const HOUSE_GOOD_NIGHT_START_HEAD: KartenkopfLines = { name: 10, second: 25 };

/** How much higher the picture of a placed widget is than the least one, in px: the house is to be seen. */
const START_PICTURE = 100;

/** The Start-Anordnung of the widget „Gute Nacht“: a picture to look at. */
export const HOUSE_GOOD_NIGHT_START: StartArrangement = startOf({
    arrangement: PLAN.voll(START_LAYOUT, { headLines: HOUSE_GOOD_NIGHT_START_HEAD }),
    headLines: HOUSE_GOOD_NIGHT_START_HEAD,
    more: START_PICTURE,
    stage: houseGoodNightStage,
    plan: houseGoodNightPlan,
    draws: ({ layout }) => layout?.symbol === true,
});

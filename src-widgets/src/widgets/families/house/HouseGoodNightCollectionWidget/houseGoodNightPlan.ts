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

/** The sizes the widget draws at: the Maßstab and every measure at it. */
export interface GoodNightSizes {
    readonly scale: number;
    readonly head: KartenkopfSizes;
    readonly parts: GoodNightPartSizes;
}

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

/** What the plan reads beyond the box. */
export interface GoodNightInput {
    /** The Kartenkopf's lines that stand unshortened (the Start-Anordnung). */
    readonly headLines?: KartenkopfLines;
    /** The theme's measures; the standard where left out. */
    readonly measures?: ThemeMeasures;
}

/** The least Maßstab: every text keeps 11 px, the Kartenkopf damped. */
const LEAST = leastScale({
    controls: [],
    texts: [
        GOOD_NIGHT_DESIGN.note,
        GOOD_NIGHT_DESIGN.text,
        GOOD_NIGHT_DESIGN.line,
        GOOD_NIGHT_DESIGN.actionText,
        GOOD_NIGHT_DESIGN.simpleLine,
    ],
    damped: KARTENKOPF_DAMPED_TEXTS,
});

/** The sizes at a Maßstab. */
const sizesAt = (scale: number): GoodNightSizes => ({
    scale,
    head: kartenkopfSizes(headScale(scale)),
    parts: scaled(GOOD_NIGHT_DESIGN, scale),
});

/** The size the picture keeps at a Maßstab: from its least to its design, then growing with the Maßstab. */
const pictureAt = (stage: keyof typeof PICTURE, scale: number): MeasuredBox => {
    const { least, design } = PICTURE[stage];
    const share = (scale - LEAST) / (1 - LEAST);
    const at = (key: keyof MeasuredBox): number =>
        scale < 1 ? least[key] + (design[key] - least[key]) * share : design[key] * scale;
    return { width: at('width'), height: at('height') };
};

/** How the parts of Voll stand. */
export interface GoodNightLayout {
    /** Whether the Kartenkopf has its symbol. */
    readonly symbol: boolean;
}

/** An arrangement of Voll. */
interface VollArrangement extends Arrangement {
    readonly layout: GoodNightLayout;
}

/** The layout a placed widget starts with, and the one of the narrowest box. */
const START_LAYOUT: GoodNightLayout = { symbol: true };
const NARROWEST_LAYOUT: GoodNightLayout = { symbol: false };

/** Voll in a layout. */
const vollArrangement = (
    { symbol }: GoodNightLayout,
    { headLines, measures = STANDARD_THEME_MEASURES }: GoodNightInput,
): VollArrangement => ({
    layout: { symbol },
    least: LEAST,
    need: scale => {
        const { head, parts } = sizesAt(scale);
        const { spacing, textLine } = measures;
        const picture = pictureAt('voll', scale);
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
});

const vollArrangements = (input: GoodNightInput): VollArrangement[][] =>
    [START_LAYOUT, NARROWEST_LAYOUT].map(layout => [vollArrangement(layout, input)]);

/** Einfach: the name and the word with its line beside the moon. */
const einfachArrangement = ({ measures = STANDARD_THEME_MEASURES }: GoodNightInput): Arrangement => ({
    least: LEAST,
    need: scale => {
        const { parts } = sizesAt(scale);
        const { spacing, textLine } = measures;
        const picture = pictureAt('einfach', scale);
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

/**
 * The stage of a box: Voll while it holds, else Einfach while the moon has its least size, else the tile.
 *
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the plan reads beyond the box.
 * @returns The stage.
 */
export const houseGoodNightStage = (box: MeasuredBox, input: GoodNightInput = {}): SizeStage =>
    boxStage({ voll: vollArrangements(input).flat(), einfach: [einfachArrangement(input)] }, box);

/** The plan of a drawn stage. */
export interface GoodNightPlan {
    readonly sizes: GoodNightSizes;
    /** How the parts of Voll stand; none in Einfach. */
    readonly layout?: GoodNightLayout;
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
export function houseGoodNightPlan(stage: DrawnStage, box: MeasuredBox, input: GoodNightInput = {}): GoodNightPlan {
    if (stage === 'einfach') {
        const einfach = einfachArrangement(input);
        return { sizes: sizesAt(chooseArrangement([[einfach]], box, einfach).scale) };
    }
    const floor = vollArrangement(NARROWEST_LAYOUT, input);
    const { arrangement, scale } = chooseArrangement(vollArrangements(input), box, floor);
    return { sizes: sizesAt(scale), layout: arrangement.layout };
}

/**
 * The height Voll needs in the Mini-Dialog.
 *
 * @param input - What the plan reads beyond the box.
 * @returns The height in px.
 */
export const houseGoodNightDialogHeight = (input: GoodNightInput = {}): number =>
    Math.ceil(arrangementLeastBox(vollArrangement(NARROWEST_LAYOUT, input)).height);

/**
 * The Start-Anordnung's Kartenkopf, unshortened: the type name and the line of two windows, the front door and three
 * lights, whose letters are narrower than the plan counts them.
 */
export const HOUSE_GOOD_NIGHT_START_HEAD: KartenkopfLines = { name: 10, second: 25 };

/** How much higher the picture of a placed widget is than the least one, in px: the house is to be seen. */
const START_PICTURE = 100;

const HEAD_UNSHORTENED = vollArrangement(START_LAYOUT, { headLines: HOUSE_GOOD_NIGHT_START_HEAD });

/** Voll with the Kartenkopf unshortened and a picture to look at. */
const START: Arrangement = {
    ...HEAD_UNSHORTENED,
    need: (...at) => {
        const { width, height } = HEAD_UNSHORTENED.need(...at);
        return { width, height: height + START_PICTURE };
    },
};

/** The Start-Anordnung of the widget „Gute Nacht“ (ADR-0122 Nachtrag 2026-11-30, K2). */
export const HOUSE_GOOD_NIGHT_START: StartArrangement = startArrangementOf({
    least: arrangementLeastBox(START),
    stage: houseGoodNightStage,
    shows: box =>
        arrangementHolds(START, box) &&
        showsVoll(
            box,
            { stage: houseGoodNightStage, plan: (inBox, input) => houseGoodNightPlan('voll', inBox, input) },
            { counted: { headLines: HOUSE_GOOD_NIGHT_START_HEAD }, drawn: {} },
            ({ layout }) => layout?.symbol === true,
        ),
});

/**
 * The plan of the widget „Haustür“: from its box to its size stage, the Maßstab and the sizes of every part — the
 * Kartenkopf, the picture, the word with its text, and the buttons (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“).
 *
 * @module widgets/families/house/HouseFrontDoorCollectionWidget/frontDoorPlan
 * @remarks
 * Voll stands below one another and holds while the picture still shows the door with its window and its lamp; it draws
 * at the Maßstab at which the picture of the design fits, and gives the picture what is left. Einfach has the words
 * beside the picture and no button. Nothing that is open changes the stage or the Maßstab. Measures named `…Units` are
 * in the theme's spacing units, the others in px. Pure; no component.
 */
import { designSizes, startOf, type DrawnSizes, type PlanInput } from '@/widgets/families/house/shared/sizePlan';
import { kartenkopfNeed, type KartenkopfLines } from '@/widgets/families/shared/Kartenkopf';
import { textWidth } from '@/widgets/families/shared/kartenkopfSizes';
import { STANDARD_THEME_MEASURES } from '@/widgets/families/shared/SizeStages';
import {
    arrangementHolds,
    arrangementLeastBox,
    boxStage,
    chooseArrangement,
    type Arrangement,
} from '@/widgets/families/shared/stageChoice';
import type { StartArrangement } from '@/widgets/families/shared/startArrangement';
import type { DrawnStage, MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';

/** The design measures of the parts below the Kartenkopf. */
export const HOUSE_FRONT_DOOR_DESIGN = {
    /** Between the parts. */
    gapUnits: 1.5,
    pictureRadius: 22,
    /** The word and its text in Voll. */
    word: 46,
    text: 14,
    textGapUnits: 0.5,
    /** A message in place of the word. */
    title: 20,
    /** The buttons. */
    action: 48,
    actionRadius: 16,
    actionPadUnits: 2.5,
    actionText: 14,
    actionIcon: 22,
    /** Einfach: its word and its line. */
    smallWord: 32,
    smallText: 12.5,
} as const;

/** The line heights of the word and of the text to it. */
export const LINE_HEIGHTS = { word: 1.1, text: 1.5 } as const;

/** How many lines the text to the word has at the most, and how many of them keep their place while it is shorter. */
export const TEXT_LINES = { most: 3, kept: 2 } as const;

/** The sizes of the parts below the Kartenkopf. */
export type HouseFrontDoorPartSizes = { readonly [Key in keyof typeof HOUSE_FRONT_DOOR_DESIGN]: number };

/** What the picture needs in Voll: at the least, and in the design. */
const VOLL_PICTURE = { least: { width: 200, height: 150 }, design: { width: 320, height: 300 } } as const;

/** The same in Einfach, beside the words. */
const EINFACH_PICTURE = { width: 100, height: 100 } as const;

/** The characters the plan counts of the button, of „Rückgängig“ and of the longest word in a row of Einfach. */
const ACTION_CHARS = 22;
const UNDO_CHARS = 12;
const SMALL_WORD_CHARS = 8;

const SIZES = designSizes(HOUSE_FRONT_DOOR_DESIGN, {
    texts: ['text', 'actionText', 'smallText'],
    controls: ['action'],
});

/** Voll with a picture that has a size, by the Maßstab. */
const vollArrangement = (
    symbol: boolean,
    picture: 'least' | 'design',
    { headLines, measures = STANDARD_THEME_MEASURES }: PlanInput,
): Arrangement => ({
    least: SIZES.least,
    need: scale => {
        const { head, parts } = SIZES.at(scale);
        const { spacing } = measures;
        const gap = parts.gapUnits * spacing;
        const kartenkopf = kartenkopfNeed(
            head,
            { form: 'zeile', symbol, secondLine: true, chips: [null], lines: headLines },
            measures,
        );
        const { width, height } = VOLL_PICTURE[picture];
        const button = 2 * parts.actionPadUnits * spacing + textWidth(ACTION_CHARS, parts.actionText);
        return {
            width: Math.max(kartenkopf.width, width * scale, button),
            height:
                kartenkopf.height +
                height * scale +
                parts.word * LINE_HEIGHTS.word +
                parts.textGapUnits * spacing +
                TEXT_LINES.kept * parts.text * LINE_HEIGHTS.text +
                parts.action +
                3 * gap,
        };
    },
});

/** Einfach: the name, the word in two rows and a line, beside the picture. */
const einfachArrangement = ({ measures = STANDARD_THEME_MEASURES }: PlanInput): Arrangement => ({
    least: SIZES.least,
    need: scale => {
        const { head, parts } = SIZES.at(scale);
        const { spacing } = measures;
        const gap = parts.gapUnits * spacing;
        return {
            width: textWidth(SMALL_WORD_CHARS, parts.smallWord) + gap + EINFACH_PICTURE.width * scale,
            height: Math.max(
                EINFACH_PICTURE.height * scale,
                head.nameLine +
                    2 * parts.smallWord * LINE_HEIGHTS.word +
                    2 * parts.textGapUnits * spacing +
                    parts.smallText * LINE_HEIGHTS.text,
            ),
        };
    },
});

const vollArrangements = (input: PlanInput): Arrangement[] =>
    [true, false].map(symbol => vollArrangement(symbol, 'least', input));

/**
 * The stage of a box: Voll while its least picture fits, else Einfach while the words fit beside the picture, else the
 * tile.
 *
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the plan reads beyond the box.
 * @returns The stage.
 */
export const houseFrontDoorStage = (box: MeasuredBox, input: PlanInput = {}): SizeStage =>
    boxStage({ voll: vollArrangements(input), einfach: [einfachArrangement(input)] }, box);

/** The plan of a drawn stage. */
export interface HouseFrontDoorPlan {
    readonly sizes: DrawnSizes<typeof HOUSE_FRONT_DOOR_DESIGN>;
    /** Whether the Kartenkopf of Voll has its symbol. */
    readonly symbol: boolean;
    /** Whether „Rückgängig“ has room for its word beside the button of the next step. */
    readonly undo: 'text' | 'icon';
}

/**
 * The widget's plan in a stage: the largest Maßstab at which the design fits the box, never below the least.
 *
 * @param stage - The drawn stage.
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the plan reads beyond the box.
 * @returns The plan.
 */
export function houseFrontDoorPlan(stage: DrawnStage, box: MeasuredBox, input: PlanInput = {}): HouseFrontDoorPlan {
    if (stage === 'einfach') {
        const einfach = einfachArrangement(input);
        return { sizes: SIZES.at(chooseArrangement([[einfach]], box, einfach).scale), symbol: false, undo: 'icon' };
    }
    const symbol = arrangementHolds(vollArrangement(true, 'least', input), { ...box, height: Infinity });
    const design = vollArrangement(symbol, 'design', input);
    const sizes = SIZES.at(chooseArrangement([[design]], box, design).scale);
    const { spacing } = input.measures ?? STANDARD_THEME_MEASURES;
    const { gapUnits, actionPadUnits, actionText } = sizes.parts;
    const buttons = (4 * actionPadUnits + gapUnits) * spacing + textWidth(ACTION_CHARS + UNDO_CHARS, actionText);
    return { sizes, symbol, undo: buttons <= box.width ? 'text' : 'icon' };
}

/**
 * The height Voll needs in the Mini-Dialog.
 *
 * @param _area - The dialog's area.
 * @param input - What the plan reads beyond the box.
 * @returns The height in px.
 */
export const houseFrontDoorDialogHeight = (_area: MeasuredBox, input: PlanInput = {}): number =>
    Math.ceil(arrangementLeastBox(vollArrangement(false, 'least', input)).height);

/** The least font of a word that would not fit otherwise (px). */
const LEAST_WORD = 16;

/**
 * The font of a word: that of the plan while the word fits its row, else as large as it fits.
 *
 * @param word - The word.
 * @param font - The font of the plan.
 * @param width - The width of its row.
 * @returns The font in px.
 */
export const wordFont = (word: string, font: number, width: number): number =>
    Math.min(font, Math.max(LEAST_WORD, width / textWidth(word.length, 1)));

/** The Start-Anordnung's Kartenkopf, unshortened: the type name and „Nicht abgeschlossen“ in the longest language. */
export const HOUSE_FRONT_DOOR_START_HEAD: KartenkopfLines = { name: 16, second: 22 };

/** The Start-Anordnung of the widget „Haustür“: Voll with the picture of the design. */
export const HOUSE_FRONT_DOOR_START: StartArrangement = startOf({
    arrangement: vollArrangement(true, 'design', { headLines: HOUSE_FRONT_DOOR_START_HEAD }),
    headLines: HOUSE_FRONT_DOOR_START_HEAD,
    stage: houseFrontDoorStage,
    plan: houseFrontDoorPlan,
    draws: ({ symbol }) => symbol,
});

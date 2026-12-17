/**
 * The plan of the widget „Raum“: from its box to its size stage, the arrangement, the Maßstab and the sizes of every
 * part — the Kartenkopf, the window, the temperature and the switch (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“).
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/roomPlan
 * @remarks
 * Voll gives up the symbol of the Kartenkopf, then its chip and the label of the switch: the line says what the chip
 * does, and the switch is named all the same. Einfach is the window beside the name, the temperature and
 * the switch. The window takes what the others leave; the plan counts the least one it keeps. The switch has the size
 * of a finger at every Maßstab. Measures named `…Units` are in the theme's spacing units, the others in px. Pure; no
 * component.
 */
import { CONTROL_EDGE } from '@/widgets/families/shared/controlEdge';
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

/** The design measures of the parts below and beside the window. */
export const ROOM_DESIGN = {
    /** Between Kartenkopf, window and the row below, and between temperature and switch. */
    gapUnits: 1.5,
    /** The window's corners, and the symbol that stands in for it. */
    pictureRadius: 22,
    pictureSymbol: 56,
    /** A message in place of the window or above it, and the notes below. */
    title: 18,
    text: 14.5,
    note: 12.5,
    /** The temperature: its number, its unit and how far that is raised, and the label of the switch. */
    temperature: 46,
    unit: 15,
    unitLift: 6,
    light: 12.5,
    /** Einfach: the window's corners, the gap beside it, the name, the line and the temperature. */
    simpleRadius: 18,
    simpleGapUnits: 1.75,
    simpleName: 15,
    simpleLine: 12,
    simpleTemperature: 26,
} as const;

/** The sizes of the parts below and beside the window. */
export type RoomPartSizes = { readonly [Key in keyof typeof ROOM_DESIGN]: number };

/** The sizes the widget draws at: the Maßstab and every measure at it. */
export interface RoomSizes {
    readonly scale: number;
    readonly head: KartenkopfSizes;
    readonly parts: RoomPartSizes;
}

/** What the window keeps at the least Maßstab and at the design, in px. */
const PICTURE = {
    voll: { least: { width: 180, height: 120 }, design: { width: 240, height: 220 } },
    einfach: { least: { width: 110, height: 84 }, design: { width: 150, height: 108 } },
} as const;

/** The width of the switch, in px; it is {@link CONTROL_EDGE} high. */
const SWITCH_WIDTH = 52;

/**
 * The characters the plan counts of the temperature, whose digits are narrow, of the switch's label („Licht“; a longer
 * one wraps) and of a short name.
 */
const CHARS = { temperature: 4, light: 7, simpleName: 9 } as const;

/** What the plan reads beyond the box. */
export interface RoomInput {
    /** The Kartenkopf's lines that stand unshortened (the Start-Anordnung). */
    readonly headLines?: KartenkopfLines;
    /** The theme's measures; the standard where left out. */
    readonly measures?: ThemeMeasures;
}

/**
 * The Start-Anordnung's Kartenkopf, unshortened: the name of a room, and the light with a tilted
 * window, whose letters are narrower than the plan counts them.
 */
export const ROOM_START_HEAD: KartenkopfLines = { name: 12, second: 22 };

/** The least Maßstab: every text keeps 11 px, the Kartenkopf damped. */
const LEAST = leastScale({
    controls: [],
    texts: [ROOM_DESIGN.text, ROOM_DESIGN.note, ROOM_DESIGN.light, ROOM_DESIGN.unit, ROOM_DESIGN.simpleLine],
    damped: KARTENKOPF_DAMPED_TEXTS,
});

/** The sizes at a Maßstab. */
const sizesAt = (scale: number): RoomSizes => ({
    scale,
    head: kartenkopfSizes(headScale(scale)),
    parts: scaled(ROOM_DESIGN, scale),
});

/** The size the window keeps at a Maßstab: from its least to its design, then growing with the Maßstab. */
const pictureAt = (stage: keyof typeof PICTURE, scale: number): MeasuredBox => {
    const { least, design } = PICTURE[stage];
    const share = (scale - LEAST) / (1 - LEAST);
    const at = (key: keyof MeasuredBox): number =>
        scale < 1 ? least[key] + (design[key] - least[key]) * share : design[key] * scale;
    return { width: at('width'), height: at('height') };
};

/** How the parts of Voll stand. */
export interface RoomLayout {
    /** Whether the Kartenkopf has its symbol. */
    readonly symbol: boolean;
    /** Whether the Kartenkopf has its chip and the switch its label. */
    readonly labels: boolean;
}

/** An arrangement of Voll. */
interface VollArrangement extends Arrangement {
    readonly layout: RoomLayout;
}

/** The layout a placed widget starts with. */
const START_LAYOUT: RoomLayout = { symbol: false, labels: true };

/** The layout of the narrowest box. */
const NARROWEST_LAYOUT: RoomLayout = { symbol: false, labels: false };

/** The layouts of Voll in ranks: an earlier one gives up less. */
const LAYOUTS: readonly RoomLayout[] = [{ symbol: true, labels: true }, START_LAYOUT, NARROWEST_LAYOUT];

/** The Kartenkopf of a window that is tilted, unshortened: its name and line ({@link ROOM_START_HEAD}) and its chip. */
const UNSHORTENED_CHIP = 'x'.repeat(9);

/** Voll in a layout. The symbol stands only where it takes nothing from the lines beside it. */
const vollArrangement = (
    { symbol, labels }: RoomLayout,
    { headLines = symbol ? ROOM_START_HEAD : undefined, measures = STANDARD_THEME_MEASURES }: RoomInput,
): VollArrangement => ({
    layout: { symbol, labels },
    least: LEAST,
    need: scale => {
        const { head, parts } = sizesAt(scale);
        const gap = parts.gapUnits * measures.spacing;
        const picture = pictureAt('voll', scale);
        const kartenkopf = kartenkopfNeed(
            head,
            {
                form: 'zeile',
                symbol,
                secondLine: true,
                chips: labels ? [headLines ? UNSHORTENED_CHIP : null] : [],
                lines: headLines,
            },
            measures,
        );
        return {
            width: Math.max(
                kartenkopf.width,
                picture.width,
                textWidth(CHARS.temperature, parts.temperature) +
                    2 * parts.unit +
                    gap +
                    (labels ? textWidth(CHARS.light, parts.light) : 0) +
                    SWITCH_WIDTH,
            ),
            height: kartenkopf.height + gap + picture.height + gap + Math.max(parts.temperature, CONTROL_EDGE),
        };
    },
});

const vollArrangements = (input: RoomInput): VollArrangement[][] =>
    LAYOUTS.map(layout => [vollArrangement(layout, input)]);

/**
 * The width the column beside the window keeps in Einfach: a short name, the temperature with the switch.
 *
 * @param parts - The sizes.
 * @param spacing - One spacing unit of the theme in px.
 * @returns The width in px.
 */
export const simpleColumn = (parts: RoomPartSizes, spacing: number): number =>
    Math.max(
        textWidth(CHARS.simpleName, parts.simpleName),
        textWidth(CHARS.temperature, parts.simpleTemperature) + spacing + SWITCH_WIDTH,
    );

/** Einfach: the window beside the name, the temperature and the switch. */
const einfachArrangement = ({ measures = STANDARD_THEME_MEASURES }: RoomInput): Arrangement => ({
    least: LEAST,
    need: scale => {
        const { parts } = sizesAt(scale);
        const { spacing, textLine } = measures;
        const picture = pictureAt('einfach', scale);
        return {
            width: picture.width + parts.simpleGapUnits * spacing + simpleColumn(parts, spacing),
            height: Math.max(
                picture.height,
                (parts.simpleName + 2 * parts.simpleLine) * textLine + Math.max(parts.simpleTemperature, CONTROL_EDGE),
            ),
        };
    },
});

/**
 * The stage of a box: Voll while it holds, else Einfach while the window has its least size, else the tile.
 *
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the plan reads beyond the box.
 * @returns The stage.
 */
export const roomStage = (box: MeasuredBox, input: RoomInput = {}): SizeStage =>
    boxStage({ voll: vollArrangements(input).flat(), einfach: [einfachArrangement(input)] }, box);

/** The plan of a drawn stage. */
export interface RoomPlan {
    readonly sizes: RoomSizes;
    /** How the parts of Voll stand; none in Einfach. */
    readonly layout?: RoomLayout;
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
export function roomPlan(stage: DrawnStage, box: MeasuredBox, input: RoomInput = {}): RoomPlan {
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
export const roomDialogHeight = (input: RoomInput = {}): number =>
    Math.ceil(arrangementLeastBox(vollArrangement(NARROWEST_LAYOUT, input)).height);

/** How much higher the window of a placed widget is than the least one, in px. */
const START_WINDOW = 28;

const HEAD_UNSHORTENED = vollArrangement(START_LAYOUT, { headLines: ROOM_START_HEAD });

/** Voll with the Kartenkopf unshortened and a window to look at. */
const START: Arrangement = {
    ...HEAD_UNSHORTENED,
    need: (...at) => {
        const { width, height } = HEAD_UNSHORTENED.need(...at);
        return { width, height: height + START_WINDOW };
    },
};

/** The Start-Anordnung of the widget „Raum“ (ADR-0122 Nachtrag 2026-11-30, K2). */
export const ROOM_START: StartArrangement = startArrangementOf({
    least: arrangementLeastBox(START),
    stage: roomStage,
    shows: box =>
        arrangementHolds(START, box) &&
        showsVoll(
            box,
            { stage: roomStage, plan: (inBox, input) => roomPlan('voll', inBox, input) },
            { counted: { headLines: ROOM_START_HEAD }, drawn: {} },
            ({ layout }) => layout?.labels === true,
        ),
});

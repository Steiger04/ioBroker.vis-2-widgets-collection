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
import { pictureAt } from '@/widgets/families/house/shared/pictureNeed';
import { designSizes, layoutPlan, startOf } from '@/widgets/families/house/shared/sizePlan';
import { CONTROL_EDGE } from '@/widgets/families/shared/controlEdge';
import { kartenkopfNeed, type KartenkopfLines } from '@/widgets/families/shared/Kartenkopf';
import { textWidth } from '@/widgets/families/shared/kartenkopfSizes';
import type { StartArrangement } from '@/widgets/families/shared/startArrangement';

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

/**
 * The Start-Anordnung's Kartenkopf, unshortened: the name of a room, and the light with a tilted
 * window, whose letters are narrower than the plan counts them.
 */
export const ROOM_START_HEAD: KartenkopfLines = { name: 12, second: 22 };

const SIZES = designSizes(ROOM_DESIGN, { texts: ['text', 'note', 'light', 'unit', 'simpleLine'] });

/** How the parts of Voll stand. */
export interface RoomLayout {
    /** Whether the Kartenkopf has its symbol. */
    readonly symbol: boolean;
    /** Whether the Kartenkopf has its chip and the switch its label. */
    readonly labels: boolean;
}

/** The layout a placed widget starts with. */
const START_LAYOUT: RoomLayout = { symbol: false, labels: true };

/** The layout of the narrowest box. */
const NARROWEST_LAYOUT: RoomLayout = { symbol: false, labels: false };

/** The layouts of Voll in ranks: an earlier one gives up less. */
const LAYOUTS: readonly (readonly RoomLayout[])[] = [
    [{ symbol: true, labels: true }],
    [START_LAYOUT],
    [NARROWEST_LAYOUT],
];

/** The Kartenkopf of a window that is tilted, unshortened: its name and line ({@link ROOM_START_HEAD}) and its chip. */
const UNSHORTENED_CHIP = 'x'.repeat(9);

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

const PLAN = layoutPlan<RoomLayout, typeof ROOM_DESIGN>({
    sizes: SIZES,
    ranks: LAYOUTS,
    voll({ symbol, labels }, { scale, head, parts, headLines, measures }) {
        const gap = parts.gapUnits * measures.spacing;
        const picture = pictureAt(PICTURE.voll, scale, SIZES.least);
        // The symbol stands only where it takes nothing from the lines beside it.
        const lines = headLines ?? (symbol ? ROOM_START_HEAD : undefined);
        const kartenkopf = kartenkopfNeed(
            head,
            {
                form: 'zeile',
                symbol,
                secondLine: true,
                chips: labels ? [lines ? UNSHORTENED_CHIP : null] : [],
                lines,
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
    // The window beside the name, the temperature and the switch.
    einfach({ scale, parts, measures: { spacing, textLine } }) {
        const picture = pictureAt(PICTURE.einfach, scale, SIZES.least);
        return {
            width: picture.width + parts.simpleGapUnits * spacing + simpleColumn(parts, spacing),
            height: Math.max(
                picture.height,
                (parts.simpleName + 2 * parts.simpleLine) * textLine + Math.max(parts.simpleTemperature, CONTROL_EDGE),
            ),
        };
    },
});

/** The stage of a box. */
export const roomStage = PLAN.stage;

/** The plan of a drawn stage. */
export const roomPlan = PLAN.plan;

/** The height Voll needs in the Mini-Dialog. */
export const roomDialogHeight = PLAN.dialogHeight;

/** How much higher the window of a placed widget is than the least one, in px. */
const START_WINDOW = 28;

/** The Start-Anordnung of the widget „Raum“: a window to look at. */
export const ROOM_START: StartArrangement = startOf({
    arrangement: PLAN.voll(START_LAYOUT, { headLines: ROOM_START_HEAD }),
    headLines: ROOM_START_HEAD,
    more: START_WINDOW,
    stage: roomStage,
    plan: roomPlan,
    draws: ({ layout }) => layout?.labels === true,
});

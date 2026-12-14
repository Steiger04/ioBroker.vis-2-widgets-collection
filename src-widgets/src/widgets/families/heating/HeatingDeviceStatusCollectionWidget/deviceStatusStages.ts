/**
 * The sizes of the Gerätestatus: its size rule, its stages and the plan of a box (ADR-0122 Nr. 1,
 * Nachtrag „Maßstab und Anordnungswahl“, Nachtrag 2026-11-29 grilling of stage 3).
 *
 * @module widgets/families/heating/HeatingDeviceStatusCollectionWidget/deviceStatusStages
 * @remarks
 * The one place the type's sizes come from; no part sets a size of its own. The thresholds follow
 * from the content's need at the least Maßstab (Nr. 6), not from the canvas's outer sizes (voll from
 * 360 × 460, einfach from 320 × 190 — inventory, compared in the plan's test); the rule reads the box
 * inside the Inhaltsabstand.
 *
 * - **Voll:** the Kartenkopf as a row (symbol, name, second line, the worst Meldung's chip), the
 *   Meldungsbox with every active Meldung (or the quiet „Alles in Ordnung“) and the condition groups.
 *   The groups scroll where they do not fit (as the design shows them at 440 × 780), so Voll holds
 *   while the Kartenkopf, the Meldungsbox and the first group's heading with
 *   {@link VOLL_LEAST_ROWS} rows fit at the least Maßstab; it draws at the largest Maßstab at which
 *   the whole content fits (at most 2.0), never below the least — below that the groups scroll.
 * - **Einfach:** the Kartenkopf as a row (name and chip), one line (the first Meldung toned, else the
 *   quiet „Alles in Ordnung“) and up to three values Batterie, Funk, Ventil. It holds while all of
 *   them fit at the least Maßstab.
 * - **Mini:** the family's value tile (`widgets/families/heating/shared/countTile`): the worst Meldung's short text, else
 *   „OK“, with its footer line where it keeps 11 px.
 *
 * The bounds are the family's (`SCALE_BOUNDS`: no font below 11 px, at most 2.0; the type has no ±).
 * Text widths are estimated by the family's estimate per character (`textWidth`), the Kartenkopf by
 * its need (`kartenkopfNeed`); texts that do not fit end with an ellipsis. Measures named `…Units`
 * are in the theme's spacing units, the others in px; the plan counts the units with the theme's
 * spacing (`ThemeMeasures`). Pure; no component.
 */
import { countTilePlan, type CountTilePlan, type CountTileText } from '@/widgets/families/heating/shared/countTile';
import { HINT_LINE_DESIGN, hintLineHeight, type HintLineSizes } from '@/widgets/families/heating/shared/HintLine';
import {
    kartenkopfNeed,
    type KartenkopfChipText,
    type KartenkopfLines,
} from '@/widgets/families/heating/shared/Kartenkopf';
import {
    KARTENKOPF_DAMPED_TEXTS,
    KARTENKOPF_DESIGN,
    kartenkopfSizes,
    textWidth,
    type KartenkopfSizes,
} from '@/widgets/families/heating/shared/partSizes';
import { headScale, leastScale, scaled } from '@/widgets/families/shared/scaleRule';
import type { TileArea } from '@/widgets/families/heating/shared/HeatingSizeStages';
import { STANDARD_THEME_MEASURES, type ThemeMeasures } from '@/widgets/families/shared/SizeStages';
import {
    arrangementHolds,
    arrangementLeastBox,
    boxStage,
    chooseArrangement,
    type Arrangement,
} from '@/widgets/families/shared/stageChoice';
import { MESSAGE_CAUSES } from '@/widgets/families/heating/shared/deviceMessages';
import {
    largestBox,
    showsVoll,
    startArrangementOf,
    type StartArrangement,
} from '@/widgets/families/shared/startArrangement';
import type { DrawnStage, MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';

/**
 * What the Start-Anordnung shows: a chip whose text the plan does not know, the second line, one Meldung,
 * the groups „Funk und Energie“ with six rows and „Ventil und Gerät“ with five, the three values of
 * Einfach.
 */
export const DEVICE_STATUS_START_SHAPE = {
    chip: null,
    secondLine: true,
    messages: 1,
    groups: [6, 5],
    values: 3,
} as const satisfies DeviceStatusShapeInput;

/** The rows of the first group Voll keeps in view at the least; the rest scrolls. */
export const VOLL_LEAST_ROWS = 4;

/**
 * The design measures of the parts (the design canvas, artboard Status: rows of 40 px on an Erhöhte
 * Fläche, group headings in small capitals, a Meldung with its triangle and its „seit“ line); the plan
 * scales every one by the Maßstab.
 */
const DEVICE_STATUS_DESIGN = {
    /** Between the regions (head, Meldungsbox, groups) and between the groups, in spacing units. */
    regionGapUnits: 1.75,
    /** A Meldung of the box: its inner padding across and along, its radius, its texts, its triangle. */
    messagePadXUnits: 1.75,
    messagePadYUnits: 1,
    messageRadius: 16,
    messageTitle: 14.5,
    messageSince: 12.5,
    messageSign: 22,
    /** Between two Meldungen, and between the triangle and the texts, in spacing units. */
    messageGapUnits: 1,
    /** „Quittieren“ at the end of a Meldung (Zusatz): its height, its font and its side padding (units). */
    action: 32,
    actionFont: 12.5,
    actionPadUnits: 1.5,
    /** A group heading and the gap below it. */
    groupHeading: 11.5,
    groupGapUnits: 1,
    /** A group's surface: its inner padding across, its radius. */
    groupPadXUnits: 1.75,
    groupRadius: 16,
    /** A row: its height, its label and value fonts, the gap between its parts. */
    row: 40,
    rowLabel: 14,
    rowValue: 14.5,
    rowGapUnits: 1,
    /** A toned value's capsule: its inner padding across, its font. */
    markPadXUnits: 1.25,
    markValue: 13,
    /** Einfach: between Kartenkopf, line and values, in spacing units. */
    einfachGapUnits: 1,
    /** Einfach: a value's font, its label's, the gap between them and between two values. */
    valueFont: 15,
    valueLabel: 12,
    valueGapUnits: 0.25,
    valueColumnGapUnits: 2,
} as const;

/**
 * The texts the plan counts, in characters: a Meldung's text („Device unreachable“ reserve, then an
 * ellipsis), „Quittieren“ / „Acknowledge“ at its end, a row's label, value and capsule, an Einfach value and its label.
 */
const TEXT_CHARS = {
    message: 16,
    action: 11,
    rowLabel: 12,
    rowValue: 6,
    rowMark: 9,
    value: 7,
    valueLabel: 8,
} as const;

/** What the plan reads beyond the box. */
export interface DeviceStatusShapeInput {
    /** The worst Meldung's chip: its text, `null` while not known; none without a Meldung. */
    readonly chip?: KartenkopfChipText;
    /** Whether the Kartenkopf shows its second line (Voll). */
    readonly secondLine?: boolean;
    /** The active Meldungen; 0 for the quiet box. */
    readonly messages?: number;
    /** Whether a Meldung ends in „Quittieren“ or „Quittiert“ (Homematic-Zusatz). */
    readonly acknowledge?: boolean;
    /** Whether the Zusatz says the central unit is not reachable: a line below the Meldungen. */
    readonly centralUnreachable?: boolean;
    /** The rows of each condition group shown, in order. */
    readonly groups?: readonly number[];
    /** The values Einfach shows (Batterie, Funk, Ventil where bound). */
    readonly values?: number;
    /** What the tile says: the worst Meldung or „OK“ and its footer line; „OK“ and a quiet line when left out. */
    readonly tile?: CountTileText;
    /** The Kartenkopf's lines that stand unshortened in Voll (a Start-Anordnung); none when left out. */
    readonly headLines?: KartenkopfLines;
    /** The theme's measures; the standard where left out. */
    readonly measures?: ThemeMeasures;
}

/** The shape with every value set. */
interface DeviceStatusShape {
    readonly chip: KartenkopfChipText | undefined;
    readonly secondLine: boolean;
    readonly messages: number;
    readonly acknowledge: boolean;
    readonly centralUnreachable: boolean;
    readonly groups: readonly number[];
    readonly values: number;
    readonly tile: CountTileText;
    readonly headLines: KartenkopfLines | undefined;
    readonly measures: ThemeMeasures;
}

const shapeOf = (input: DeviceStatusShapeInput = {}): DeviceStatusShape => ({
    chip: input.chip,
    secondLine: input.secondLine ?? false,
    messages: Math.max(0, input.messages ?? 0),
    acknowledge: input.acknowledge ?? false,
    centralUnreachable: input.centralUnreachable ?? false,
    groups: (input.groups ?? []).filter(rows => rows > 0),
    values: Math.max(0, input.values ?? 0),
    tile: input.tile ?? { main: 'OK', line: { text: '' } },
    headLines: input.headLines,
    measures: input.measures ?? STANDARD_THEME_MEASURES,
});

/** The scaled design measures of the Meldungsbox, the groups and Einfach's values. */
export type DeviceStatusPartSizes = { readonly [Key in keyof typeof DEVICE_STATUS_DESIGN]: number };

/** The sizes the parts of the Gerätestatus draw at: the Maßstab and every measure at it. */
export interface DeviceStatusSizes {
    readonly scale: number;
    /** The Kartenkopf at the damped factor. */
    readonly head: KartenkopfSizes;
    /** Einfach's line at the damped factor. */
    readonly hint: HintLineSizes;
    /** The Meldungsbox, the groups and Einfach's values at the Maßstab. */
    readonly parts: DeviceStatusPartSizes;
}

/** Voll's least Maßstab: every text of the box and the groups keeps 11 px, the Kartenkopf damped. */
const VOLL_LEAST = leastScale({
    controls: [],
    texts: [
        DEVICE_STATUS_DESIGN.messageTitle,
        DEVICE_STATUS_DESIGN.messageSince,
        DEVICE_STATUS_DESIGN.groupHeading,
        DEVICE_STATUS_DESIGN.rowLabel,
        DEVICE_STATUS_DESIGN.rowValue,
        DEVICE_STATUS_DESIGN.markValue,
    ],
    damped: KARTENKOPF_DAMPED_TEXTS,
});

/** Einfach's least Maßstab: the values and their labels keep 11 px, Kartenkopf and line damped. */
const EINFACH_LEAST = leastScale({
    controls: [],
    texts: [DEVICE_STATUS_DESIGN.valueFont, DEVICE_STATUS_DESIGN.valueLabel],
    damped: [KARTENKOPF_DESIGN.name, KARTENKOPF_DESIGN.chipFont, HINT_LINE_DESIGN.line.font],
});

/**
 * The sizes at a Maßstab.
 *
 * @param scale - The Maßstab.
 * @returns The sizes.
 */
function sizesAt(scale: number): DeviceStatusSizes {
    const head = headScale(scale);
    return {
        scale,
        head: kartenkopfSizes(head),
        hint: scaled(HINT_LINE_DESIGN.line, head),
        parts: scaled(DEVICE_STATUS_DESIGN, scale),
    };
}

/**
 * The Meldungsbox's need: every Meldung with its „seit“ line — and, with the Zusatz, „Quittieren“ at
 * its end and the line for an unreachable central unit below —, or the quiet box.
 */
function messageBoxNeed(
    p: DeviceStatusPartSizes,
    {
        messages,
        acknowledge,
        centralUnreachable,
    }: Pick<DeviceStatusShape, 'messages' | 'acknowledge' | 'centralUnreachable'>,
    measures: ThemeMeasures,
): MeasuredBox {
    const { spacing, textLine } = measures;
    const action = acknowledge && messages > 0;
    const text = p.messageTitle * textLine + (messages ? p.messageSince * textLine : 0);
    const item = Math.max(p.messageSign, text, action ? p.action : 0) + 2 * p.messagePadYUnits * spacing;
    const count = Math.max(1, messages);
    return {
        width:
            2 * p.messagePadXUnits * spacing +
            p.messageSign +
            p.messageGapUnits * spacing +
            textWidth(TEXT_CHARS.message, p.messageTitle) +
            (action
                ? p.messageGapUnits * spacing +
                  2 * p.actionPadUnits * spacing +
                  textWidth(TEXT_CHARS.action, p.actionFont)
                : 0),
        height:
            count * item +
            (count - 1) * p.messageGapUnits * spacing +
            (centralUnreachable && messages ? p.messageGapUnits * spacing + p.messageSince * textLine : 0),
    };
}

/** A condition row's width: its label's reserve, its value and a toned capsule beside it. */
function rowWidth(p: DeviceStatusPartSizes, spacing: number): number {
    return (
        2 * p.groupPadXUnits * spacing +
        textWidth(TEXT_CHARS.rowLabel, p.rowLabel) +
        p.rowGapUnits * spacing +
        textWidth(TEXT_CHARS.rowValue, p.rowValue) +
        p.rowGapUnits * spacing +
        textWidth(TEXT_CHARS.rowMark, p.markValue) +
        2 * p.markPadXUnits * spacing
    );
}

/** A group's height with some of its rows: its heading, the gap below it and the rows. */
const groupHeight = (p: DeviceStatusPartSizes, rows: number, measures: ThemeMeasures): number =>
    p.groupHeading * measures.textLine + p.groupGapUnits * measures.spacing + rows * p.row;

/**
 * Voll's need at a Maßstab: the Kartenkopf, the Meldungsbox and the groups — all of them (`whole`),
 * or the first group's heading with {@link VOLL_LEAST_ROWS} rows (the rest scrolls) — a gap between
 * each region and between the groups.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @param whole - Whether all groups count, else what Voll keeps in view at the least.
 * @returns Its width and height in px.
 */
function vollNeed(sizes: DeviceStatusSizes, shape: DeviceStatusShape, whole: boolean): MeasuredBox {
    const { parts: p } = sizes;
    const { spacing } = shape.measures;
    const gap = p.regionGapUnits * spacing;
    const head = kartenkopfNeed(
        sizes.head,
        {
            form: 'zeile',
            symbol: true,
            secondLine: shape.secondLine,
            chips: shape.chip === undefined ? [] : [shape.chip],
            lines: shape.headLines,
        },
        shape.measures,
    );
    const box = messageBoxNeed(p, shape, shape.measures);
    const { groups } = shape;
    let groupsHeight = 0;
    if (groups.length) {
        groupsHeight = whole
            ? groups.reduce((sum, rows) => sum + groupHeight(p, rows, shape.measures), 0) + (groups.length - 1) * gap
            : groupHeight(p, Math.min(VOLL_LEAST_ROWS, groups[0]), shape.measures);
    }
    return {
        width: Math.max(head.width, box.width, groups.length ? rowWidth(p, spacing) : 0),
        height: head.height + gap + box.height + (groups.length ? gap + groupsHeight : 0),
    };
}

/**
 * Einfach's need at a Maßstab: the Kartenkopf's row (name and chip), the line and the values in one
 * row, each value above its label, a gap between them.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns Its width and height in px.
 */
function einfachNeed(sizes: DeviceStatusSizes, shape: DeviceStatusShape): MeasuredBox {
    const { parts: p } = sizes;
    const { spacing, textLine } = shape.measures;
    const gap = p.einfachGapUnits * spacing;
    const head = kartenkopfNeed(
        sizes.head,
        { form: 'zeile', chips: shape.chip === undefined ? [] : [shape.chip] },
        shape.measures,
    );
    const line = hintLineHeight(sizes.hint, shape.messages ? 'message' : 'line', shape.measures);
    const cell = Math.max(textWidth(TEXT_CHARS.value, p.valueFont), textWidth(TEXT_CHARS.valueLabel, p.valueLabel));
    const values = shape.values
        ? {
              width: shape.values * cell + (shape.values - 1) * p.valueColumnGapUnits * spacing,
              height: p.valueFont * textLine + p.valueGapUnits * spacing + p.valueLabel * textLine,
          }
        : { width: 0, height: 0 };
    return {
        width: Math.max(head.width, values.width),
        height: head.height + gap + line + (shape.values ? gap + values.height : 0),
    };
}

/**
 * A drawn stage as the stage-choice scaffold reads it: its least Maßstab and its need — Voll with
 * what it keeps in view or with everything.
 */
const arrangementOf = (stage: DrawnStage, shape: DeviceStatusShape, whole: boolean): Arrangement => ({
    least: stage === 'voll' ? VOLL_LEAST : EINFACH_LEAST,
    need: scale => (stage === 'voll' ? vollNeed(sizesAt(scale), shape, whole) : einfachNeed(sizesAt(scale), shape)),
});

/**
 * The Gerätestatus' size rule (ADR-0122 Nr. 5): Voll while Kartenkopf, Meldungsbox and the first rows
 * fit at the least Maßstab, else Einfach while its row, line and values fit, else the tile.
 *
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the content shows.
 * @returns The stage the box allows.
 */
export function deviceStatusStage(box: MeasuredBox, input: DeviceStatusShapeInput = {}): SizeStage {
    const shape = shapeOf(input);
    return boxStage(
        { voll: [arrangementOf('voll', shape, false)], einfach: [arrangementOf('einfach', shape, true)] },
        box,
    );
}

/**
 * The least box a drawn stage holds in: at the least Maßstab, Voll with what it keeps in view,
 * Einfach with all of it.
 *
 * @param stage - The drawn stage.
 * @param input - What the content shows.
 * @returns The least box in px.
 */
export function deviceStatusLeastBox(stage: DrawnStage, input: DeviceStatusShapeInput = {}): MeasuredBox {
    return arrangementLeastBox(arrangementOf(stage, shapeOf(input), stage === 'einfach'));
}

/** The plan of a drawn stage. */
export interface DeviceStatusStagePlan {
    readonly stage: DrawnStage;
    readonly sizes: DeviceStatusSizes;
}

/** The plan of the Mini stage: the family's value tile. */
export interface DeviceStatusMiniPlan {
    readonly stage: 'mini';
    readonly tile: CountTilePlan;
}

/** The whole plan of the Gerätestatus for a box. */
export type DeviceStatusPlan = DeviceStatusStagePlan | DeviceStatusMiniPlan;

/**
 * The Gerätestatus' plan: from the effective stage, the box and what the content shows to the
 * Maßstab and the sizes of every part — the largest Maßstab at which the whole content fits, never
 * below the stage's least.
 *
 * @param stage - The effective stage (Mini for the tile).
 * @param box - The measured box inside the Inhaltsabstand; for the tile the area the hull leaves it.
 * @param input - What the content shows.
 * @returns The plan.
 */
export function deviceStatusPlan(stage: 'mini', box: TileArea, input?: DeviceStatusShapeInput): DeviceStatusMiniPlan;
export function deviceStatusPlan(
    stage: DrawnStage,
    box: MeasuredBox,
    input?: DeviceStatusShapeInput,
): DeviceStatusStagePlan;
export function deviceStatusPlan(
    stage: SizeStage,
    box: MeasuredBox | TileArea,
    input: DeviceStatusShapeInput = {},
): DeviceStatusPlan {
    const shape = shapeOf(input);
    if (stage === 'mini') {
        return { stage, tile: countTilePlan(box as TileArea, { text: shape.tile, measures: shape.measures }) };
    }
    const arrangement = arrangementOf(stage, shape, true);
    const { scale } = chooseArrangement([[arrangement]], box, arrangement);
    return { stage, sizes: sizesAt(scale) };
}

/**
 * The Kartenkopf of the standard content, unshortened: the name of a device without Bezeichnung and
 * object name — the type name — in the longest interface language (pinned by
 * `widgets/families/heating/shared/startKartenkopf.test`); no second line without an Unterzeile.
 */
export const DEVICE_STATUS_START_HEAD: KartenkopfLines = { name: 22 };

/** The standard content with its Kartenkopf unshortened. */
const START_STANDARD: DeviceStatusShapeInput = { ...DEVICE_STATUS_START_SHAPE, headLines: DEVICE_STATUS_START_HEAD };

/**
 * The Start-Anordnung's content at its fullest: the standard content with every Meldung of the
 * Meldungs-Regel active, each with „Quittieren“ (the Zusatz), the central unit unreachable — Voll
 * holds it, its groups scroll below the Meldungsbox.
 */
const START_CONTENT: DeviceStatusShapeInput = {
    ...START_STANDARD,
    messages: MESSAGE_CAUSES.length,
    acknowledge: true,
    centralUnreachable: true,
};

/** Voll with the whole standard content in view, as its plan draws it: both groups, nothing scrolls. */
const startWhole = arrangementOf('voll', shapeOf(START_STANDARD), true);

/**
 * The Start-Anordnung of the Gerätestatus (ADR-0122 Nachtrag 2026-11-30, K2): Voll with its whole
 * standard content in view ({@link DEVICE_STATUS_START_SHAPE}: both groups, nothing scrolls), and Voll
 * with every Meldung active as well; its start size and its Mini-Dialog's size follow from it.
 */
export const DEVICE_STATUS_START: StartArrangement = startArrangementOf({
    least: largestBox(arrangementLeastBox(startWhole), deviceStatusLeastBox('voll', START_CONTENT)),
    stage: box => deviceStatusStage(box, START_STANDARD),
    shows: box =>
        arrangementHolds(startWhole, box) &&
        [START_CONTENT, START_STANDARD].every(content =>
            showsVoll(
                box,
                { stage: deviceStatusStage, plan: (inBox, input) => deviceStatusPlan('voll', inBox, input) },
                // As the widget draws each: its plan knows no Kartenkopf texts.
                { counted: content, drawn: { ...content, headLines: undefined } },
            ),
        ),
});

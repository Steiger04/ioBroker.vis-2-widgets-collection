/**
 * The sizes of Boost und Urlaub: its Voll design size, its start size, its size-stage rule, its
 * arrangements and the arrangement plan of a box (ADR-0122 Nachträge „Maßstab und Anordnungswahl“ and
 * 2026-11-29, ADR-0125).
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/boostHolidayStages
 * @remarks
 * The one place the type's sizes come from; no part sets a size of its own. The thresholds follow
 * from the content's need at the least Maßstab (Nr. 6), computed from the parts' design measures (the
 * design canvas, artboard Modi: 800 × 400, Boost card 300 px, ring 136 px — its „gestapelt ab
 * 440 / 750“ is inventory, not a threshold). The Kartenkopf counts by its need (`kartenkopfNeed`);
 * texts whose content is translated or varies count as reserves in em of their font
 * ({@link TEXT_EM}); the MUI parts that keep the theme's size whatever the Maßstab — the switch and
 * the date-time fields — count at their own measures ({@link MUI_PARTS}). The rule reads the box
 * inside the Inhaltsabstand and the Eckeneinzug.
 *
 * - **Voll:** the Kartenkopf (symbol, name, second line, chip), the Hinweiszeile, and the Boost and
 *   Urlaub surfaces — **nebeneinander** (Boost at its design width times the Maßstab, wider where its
 *   duration pills need it, Urlaub taking the rest) or **gestapelt** (both across the width, Boost above). An arrangement holds while its
 *   content fits at the least Maßstab (± of the Urlaub's Stepper-Leiste 40 px — the design's —, its
 *   keys floored at the 44 px hit area; no text below 11 px); of those the one with the largest
 *   Maßstab draws (at most 2.0), nebeneinander on a tie (Nr. 5). Kartenkopf and Hinweiszeile follow
 *   damped.
 * - **Einfach:** the Kartenkopf as a row (name and chip) above two rows „Boost · …“ and „Urlaub · …“,
 *   each with its button; it holds while all of it fits at the least Maßstab and draws at the largest
 *   Maßstab its box holds. A box too small for it (floored in the dialog) draws at the least Maßstab.
 * - **Mini:** the count tile (`widgets/families/heating/shared/countTile`): the running Übersteuerung, or that there is
 *   none, and its footer line.
 *
 * What the content shows comes from what it draws (Nachtrag 2026-11-29 K7: data, no sizes). Measures
 * named `…Units` are in the theme's spacing units, the others in px. Pure; no component.
 */
import { countTilePlan, type CountTilePlan, type CountTileText } from '@/widgets/families/heating/shared/countTile';
import {
    HINT_LINE_DESIGN,
    hintLineHeight,
    type HintKind,
    type HintLineSizes,
} from '@/widgets/families/heating/shared/HintLine';
import {
    kartenkopfNeed,
    type KartenkopfChipText,
    type KartenkopfLines,
} from '@/widgets/families/heating/shared/Kartenkopf';
import {
    KARTENKOPF_DESIGN,
    kartenkopfSizes,
    textWidth,
    type KartenkopfSizes,
} from '@/widgets/families/heating/shared/kartenkopfSizes';
import { STEPPER_KEY_MIN } from '@/widgets/families/heating/shared/partSizes';
import { PILL_DESIGN, pillSizes, type PillSizes } from '@/widgets/families/shared/pillSizes';
import { headScale, leastScale, scaled } from '@/widgets/families/shared/scaleRule';
import type { TileArea } from '@/widgets/families/heating/shared/HeatingSizeStages';
import { STANDARD_THEME_MEASURES, type ThemeMeasures } from '@/widgets/families/shared/SizeStages';
import {
    arrangementLeastBox,
    boxStage,
    chooseArrangement,
    type Arrangement,
} from '@/widgets/families/shared/stageChoice';
import {
    largestBox,
    showsVoll,
    startArrangementOf,
    type StartArrangement,
} from '@/widgets/families/shared/startArrangement';
import type { DrawnStage, MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import { BOOST_PILL_MINUTES } from './boostSurfaceModel';

/**
 * The Boost surface's design measures (the design canvas, artboard Modi: Boost card 300 px wide, ring
 * 136 px). The rows stand 1.25 units apart — not the canvas's 1.5 — so the standard content with its
 * Hinweiszeile holds the 400 px of the design height.
 */
const BOOST_DESIGN = {
    /**
     * The surface: its width beside the Urlaub surface (the plan widens it where its duration pills
     * need more), its padding, its corner radius.
     */
    width: 300,
    padUnits: 2,
    radius: 16,
    /** Between the surface's rows (title, ring, pills or note, button). */
    gapUnits: 1.25,
    /** The title „Boost“ and the note „Dauer wie am Gerät eingestellt“. */
    title: 13.5,
    note: 12.5,
    /** The ring: its box, its stroke, the remaining time inside it. */
    ring: 136,
    ringStroke: 10,
    countdown: 28,
    /** The button „Boost starten“ / „Boost beenden“: height, font, radius. */
    button: 44,
    buttonFont: 14,
    buttonRadius: 14,
} as const;

/** The Boost surface's sizes. */
export type BoostSizes = { readonly [Key in keyof typeof BOOST_DESIGN]: number };

/** The Urlaub surface's design measures (the design canvas, artboard Modi: the surface beside the Boost card). */
const HOLIDAY_DESIGN = {
    /** The surface: its padding, its corner radius. */
    padUnits: 2,
    radius: 16,
    /** Between the surface's rows (switch, status, fields, pills, temperature), as the Boost surface's. */
    gapUnits: BOOST_DESIGN.gapUnits,
    /** The title „Urlaub“, the status line and the labels beside the values. */
    title: 13.5,
    status: 12.5,
    /**
     * The Stepper-Leiste: its height (a key's edge, floored at the 44 px hit area `STEPPER_KEY_MIN`),
     * its radius, the sign, the temperature.
     */
    stepper: 40,
    stepperRadius: 12,
    stepIcon: 20,
    value: 18,
} as const;

/** The Urlaub surface's sizes. */
export type HolidaySizes = { readonly [Key in keyof typeof HOLIDAY_DESIGN]: number };

/** The design measures of a row of Einfach: an Erhöhte Fläche with its text and its button. */
const ROW_DESIGN = {
    /** The row's inner padding across and along, its corner radius: a pill's. */
    padXUnits: 1.5,
    padYUnits: 0.5,
    radius: PILL_DESIGN.radius,
    /** The text „Boost · …“ / „Urlaub · …“. */
    text: 13.5,
    /** The button: height, font, inner padding, radius. */
    button: 40,
    buttonFont: 13.5,
    buttonPadXUnits: 1.5,
    buttonRadius: 12,
    /** Between text and button. */
    gapUnits: 1,
    /** Between the two rows. */
    rowGapUnits: 1,
} as const;

/** A row's sizes. */
export type RowSizes = { readonly [Key in keyof typeof ROW_DESIGN]: number };

/** Between the regions (head, Hinweiszeile, surfaces or rows) and between the two surfaces, in spacing units. */
const REGION_GAP_UNITS = 1.5;

/**
 * The widths of the texts whose content is translated or varies, in em of their font: reserves at the
 * design. The title „Urlaub“ beside the switch, the Urlaub's pills („Wochenende“), the Stepper-Leiste's
 * label („Temperatur im Urlaub“) and temperature („21,0 °C“, as the Raumübersicht's), a row's text up to
 * its ellipsis („Urlaub · bis 30.11., 18:00“) and its button („Urlaub beenden“).
 */
const TEXT_EM = {
    holidayTitle: 6,
    holidayPill: 6,
    stepperLabel: 12,
    temperature: 3.6,
    rowText: 14,
    rowButton: 8.4,
} as const;

/**
 * The longest duration pill of all interface languages („30 Min.“), in characters: the pills stand
 * unshortened in every language, counted by the family's estimate per character (`textWidth`).
 */
const BOOST_PILL_CHARS = 7;

/**
 * The MUI parts that keep the theme's size whatever the Maßstab: the switch (58 × 38 px) and a small
 * date-time field — its width in em of the theme's text (room for „11/29/2026 06:00 PM“, its padding
 * and the open button), its height that of a small outlined field (2.5 em).
 */
const MUI_PARTS = { switchWidth: 58, switchHeight: 38, fieldEm: 12, fieldHeightEm: 2.5 } as const;

/** The gaps of the Urlaub surface the MUI layout sets in spacing units: beside the switch, inside the Stepper-Leiste. */
const HOLIDAY_FIXED_GAP_UNITS = { switch: 1, stepper: 1, label: 1 } as const;

/** The arrangements of the drawn stages. */
export type BoostHolidayArrangement = 'nebeneinander' | 'gestapelt' | 'einfach';

/** The sizes of all parts Boost und Urlaub draws with, at one Maßstab. */
export interface BoostHolidaySizes {
    /** The Maßstab. */
    readonly scale: number;
    /** The Kartenkopf, damped. */
    readonly head: KartenkopfSizes;
    /** The Hinweiszeile, damped. */
    readonly hint: HintLineSizes;
    readonly pills: PillSizes;
    readonly boost: BoostSizes;
    readonly holiday: HolidaySizes;
    readonly row: RowSizes;
    /** Between the regions and between the two surfaces, in spacing units. */
    readonly gapUnits: number;
}

/**
 * The sizes of all parts at a Maßstab: the surfaces, pills and rows at it, Kartenkopf and Hinweiszeile
 * damped, the Stepper-Leiste's keys never below their hit area.
 *
 * @param scale - The Maßstab.
 * @returns The sizes.
 */
export function boostHolidaySizes(scale: number): BoostHolidaySizes {
    const head = headScale(scale);
    return {
        scale,
        head: kartenkopfSizes(head),
        hint: scaled(HINT_LINE_DESIGN.line, head),
        pills: pillSizes(scale),
        boost: scaled(BOOST_DESIGN, scale),
        holiday: {
            ...scaled(HOLIDAY_DESIGN, scale),
            stepper: Math.max(STEPPER_KEY_MIN, HOLIDAY_DESIGN.stepper * scale),
        },
        row: scaled(ROW_DESIGN, scale),
        gapUnits: REGION_GAP_UNITS * scale,
    };
}

/** What the Boost surface shows (as the content hands it to the surface). */
export interface BoostShown {
    /** The duration pills. */
    readonly pills: boolean;
    /** The note „Dauer wie am Gerät eingestellt“. */
    readonly note: boolean;
    /** The button „Boost starten“ / „Boost beenden“. */
    readonly button: boolean;
}

/** What the Urlaub surface shows (as the content hands it to the surface). */
export interface HolidayShown {
    /** The status line. */
    readonly status: boolean;
    /** Why the switch stays locked. */
    readonly problem: boolean;
    /** The fields to fill: date-time fields, pills, Stepper-Leiste. */
    readonly draft: boolean;
    /** VON beside BIS (with the fields only). */
    readonly begin: boolean;
}

/**
 * The parts the content shows (the need counts the content, no fixed reserves): the Kartenkopf's
 * second line and the texts of its chips, the Hinweiszeile, what each surface shows and what the
 * count tile says. Einfach's two rows always show, each with room for its button.
 */
export interface BoostHolidayShown {
    readonly secondLine: boolean;
    readonly chips: readonly KartenkopfChipText[];
    /** The Kartenkopf's lines that stand unshortened in Voll (a Start-Anordnung); none when left out. */
    readonly headLines?: KartenkopfLines;
    readonly hint: HintKind;
    readonly boost: BoostShown;
    readonly holiday: HolidayShown;
    readonly tile: CountTileText;
}

/**
 * The standard content: a writable zone with every Bedeutung of the type bound — a status chip (its text
 * not known), a quiet Hinweiszeile, Boost with pills and its button, Urlaub with VON, BIS and the
 * reason the switch waits for an Ende —, no Übersteuerung running.
 */
const STANDARD_SHOWN: BoostHolidayShown = {
    secondLine: true,
    chips: [null],
    hint: 'line',
    boost: { pills: true, note: false, button: true },
    holiday: { status: false, problem: true, draft: true, begin: true },
    tile: { main: 'No boost, no holiday', line: { text: '' } },
};

/** What the plan reads beyond the box: the theme's measures and the parts the content shows. */
export interface BoostHolidayShape {
    readonly measures: ThemeMeasures;
    readonly shown: BoostHolidayShown;
}

/** The shape as a caller hands it: anything left out reads the standard. */
export interface BoostHolidayShapeInput {
    readonly measures?: ThemeMeasures;
    readonly shown?: Partial<Omit<BoostHolidayShown, 'boost' | 'holiday'>> & {
        readonly boost?: Partial<BoostShown>;
        readonly holiday?: Partial<HolidayShown>;
    };
}

/**
 * The whole shape.
 *
 * @param input - The caller's shape.
 * @returns The shape, the standard where left out.
 */
const shapeOf = (input: BoostHolidayShapeInput = {}): BoostHolidayShape => ({
    measures: input.measures ?? STANDARD_THEME_MEASURES,
    shown: {
        ...STANDARD_SHOWN,
        ...input.shown,
        boost: { ...STANDARD_SHOWN.boost, ...input.shown?.boost },
        holiday: { ...STANDARD_SHOWN.holiday, ...input.shown?.holiday },
    },
});

/** Rows a gap apart: their heights summed with the gaps between them. */
const stacked = (heights: readonly (number | undefined)[], gap: number): number => {
    const shown = heights.filter((height): height is number => height !== undefined);
    return shown.reduce((sum, height) => sum + height, 0) + Math.max(0, shown.length - 1) * gap;
};

/**
 * The Boost surface at a Maßstab: its design width, wider where its duration pills need more — each
 * the longest label of all languages ({@link BOOST_PILL_CHARS}) with its padding, the gaps between
 * them —, and its rows — title, ring, pills or note, button —, the padding around.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The box it needs in px.
 */
function boostNeed(sizes: BoostHolidaySizes, shape: BoostHolidayShape): MeasuredBox {
    const { spacing, textLine } = shape.measures;
    const { boost } = sizes;
    const { pills } = sizes;
    const shown = shape.shown.boost;
    const pad = 2 * boost.padUnits * spacing;
    const count = BOOST_PILL_MINUTES.length;
    const pillRow = shown.pills
        ? count * (textWidth(BOOST_PILL_CHARS, pills.font) + 2 * pills.padUnits * spacing) +
          (count - 1) * pills.rowGapUnits * spacing
        : 0;
    return {
        width: Math.max(boost.width, pad + pillRow),
        height:
            pad +
            stacked(
                [
                    boost.title * textLine,
                    boost.ring,
                    shown.pills ? sizes.pills.height : undefined,
                    shown.note ? boost.note * textLine : undefined,
                    shown.button ? boost.button : undefined,
                ],
                boost.gapUnits * spacing,
            ),
    };
}

/**
 * The Urlaub surface at a Maßstab: the switch row, the status line, the date-time fields, the pills,
 * the Stepper-Leiste and the reason — those it shows —, the padding around. The switch and the fields
 * keep the theme's size.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The box it needs in px.
 */
function holidayNeed(sizes: BoostHolidaySizes, shape: BoostHolidayShape): MeasuredBox {
    const { spacing, text, textLine } = shape.measures;
    const { holiday, pills } = sizes;
    const shown = shape.shown.holiday;
    const gap = holiday.gapUnits * spacing;
    const field = MUI_PARTS.fieldEm * text;
    const switchRow =
        TEXT_EM.holidayTitle * holiday.title + HOLIDAY_FIXED_GAP_UNITS.switch * spacing + MUI_PARTS.switchWidth;
    const draftWidths = shown.draft
        ? [
              shown.begin ? 2 * field + gap : field,
              3 * (TEXT_EM.holidayPill * pills.font + 2 * pills.padUnits * spacing) + 2 * pills.rowGapUnits * spacing,
              2 * holiday.stepper +
                  2 * HOLIDAY_FIXED_GAP_UNITS.stepper * spacing +
                  TEXT_EM.stepperLabel * holiday.status +
                  HOLIDAY_FIXED_GAP_UNITS.label * spacing +
                  TEXT_EM.temperature * holiday.value,
          ]
        : [];
    const line = holiday.status * textLine;
    const pad = 2 * holiday.padUnits * spacing;
    return {
        width: pad + Math.max(switchRow, ...draftWidths),
        height:
            pad +
            stacked(
                [
                    Math.max(holiday.title * textLine, MUI_PARTS.switchHeight),
                    shown.status ? line : undefined,
                    shown.draft ? MUI_PARTS.fieldHeightEm * text : undefined,
                    shown.draft ? pills.height : undefined,
                    shown.draft ? holiday.stepper : undefined,
                    shown.problem ? line : undefined,
                ],
                gap,
            ),
    };
}

/**
 * The head of an arrangement: the Kartenkopf — in Voll with symbol and second line, in Einfach as a
 * row of name and chip — and in Voll the Hinweiszeile below it.
 *
 * @param voll - Whether the arrangement is one of Voll.
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns Its width and its height up to the next region, the gaps included.
 */
function headNeed(voll: boolean, sizes: BoostHolidaySizes, shape: BoostHolidayShape): MeasuredBox {
    const { measures, shown } = shape;
    const gap = sizes.gapUnits * measures.spacing;
    const head = kartenkopfNeed(
        sizes.head,
        {
            form: 'zeile',
            symbol: voll,
            secondLine: voll && shown.secondLine,
            chips: shown.chips,
            lines: voll ? shown.headLines : undefined,
        },
        measures,
    );
    const hint = voll ? hintLineHeight(sizes.hint, shown.hint, measures) : 0;
    return { width: head.width, height: head.height + gap + (hint ? hint + gap : 0) };
}

/**
 * Einfach's two rows at a Maßstab: each its text up to its ellipsis and room for its button, the
 * padding around; a gap between them.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The box they need in px.
 */
function rowsNeed(sizes: BoostHolidaySizes, shape: BoostHolidayShape): MeasuredBox {
    const { spacing, textLine } = shape.measures;
    const { row } = sizes;
    const button = TEXT_EM.rowButton * row.buttonFont + 2 * row.buttonPadXUnits * spacing;
    const height = 2 * row.padYUnits * spacing + Math.max(row.text * textLine, row.button);
    return {
        width: 2 * row.padXUnits * spacing + TEXT_EM.rowText * row.text + row.gapUnits * spacing + button,
        height: 2 * height + row.rowGapUnits * spacing,
    };
}

/**
 * What an arrangement needs at a Maßstab.
 *
 * @param arrangement - The arrangement.
 * @param scale - The Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The box it needs in px.
 */
function arrangementNeed(arrangement: BoostHolidayArrangement, scale: number, shape: BoostHolidayShape): MeasuredBox {
    const sizes = boostHolidaySizes(scale);
    const head = headNeed(arrangement !== 'einfach', sizes, shape);
    if (arrangement === 'einfach') {
        const rows = rowsNeed(sizes, shape);
        return { width: Math.max(head.width, rows.width), height: head.height + rows.height };
    }
    const boost = boostNeed(sizes, shape);
    const holiday = holidayNeed(sizes, shape);
    const gap = sizes.gapUnits * shape.measures.spacing;
    if (arrangement === 'nebeneinander') {
        return {
            width: Math.max(head.width, boost.width + gap + holiday.width),
            height: head.height + Math.max(boost.height, holiday.height),
        };
    }
    return {
        width: Math.max(head.width, boost.width, holiday.width),
        height: head.height + boost.height + gap + holiday.height,
    };
}

/** The damped texts of the head at the design: the name, the second line, chip and Hinweiszeile where shown. */
const headTexts = (shown: BoostHolidayShown, voll: boolean): number[] => [
    KARTENKOPF_DESIGN.name,
    ...(voll && shown.secondLine ? [KARTENKOPF_DESIGN.second] : []),
    ...(shown.chips.length ? [KARTENKOPF_DESIGN.chipFont] : []),
    ...(voll && shown.hint !== 'none' ? [HINT_LINE_DESIGN.line.font] : []),
];

/**
 * The least Maßstab of a stage (ADR-0122 Nachtrag Nr. 2): ± of the Urlaub's Stepper-Leiste keep 40 px
 * (Voll with the fields only) and none of the texts it shows falls below 11 px — the surfaces' and the
 * rows' in full, the Kartenkopf and the Hinweiszeile damped.
 *
 * @param voll - Whether the stage is Voll.
 * @param shape - What the plan reads beyond the box.
 * @returns The least Maßstab.
 */
function leastOf(voll: boolean, shape: BoostHolidayShape): number {
    const { shown } = shape;
    if (!voll) {
        return leastScale({
            controls: [],
            texts: [ROW_DESIGN.text, ROW_DESIGN.buttonFont],
            damped: headTexts(shown, false),
        });
    }
    const { boost, holiday } = shown;
    return leastScale({
        controls: holiday.draft ? [HOLIDAY_DESIGN.stepper] : [],
        texts: [
            BOOST_DESIGN.title,
            BOOST_DESIGN.countdown,
            HOLIDAY_DESIGN.title,
            ...(boost.note ? [BOOST_DESIGN.note] : []),
            ...(boost.button ? [BOOST_DESIGN.buttonFont] : []),
            ...(boost.pills || holiday.draft ? [PILL_DESIGN.font] : []),
            ...(holiday.status || holiday.problem || holiday.draft ? [HOLIDAY_DESIGN.status] : []),
            ...(holiday.draft ? [HOLIDAY_DESIGN.value] : []),
        ],
        damped: headTexts(shown, true),
    });
}

/** An arrangement as the stage-choice scaffold reads it. */
interface NamedArrangement extends Arrangement {
    readonly name: BoostHolidayArrangement;
}

/**
 * An arrangement with its need and its stage's least Maßstab.
 *
 * @param name - The arrangement.
 * @param shape - What the plan reads beyond the box.
 * @returns The arrangement.
 */
const arrangementOf = (name: BoostHolidayArrangement, shape: BoostHolidayShape): NamedArrangement => ({
    name,
    least: leastOf(name !== 'einfach', shape),
    need: scale => arrangementNeed(name, scale, shape),
});

/**
 * The arrangements of Voll in one rank, nebeneinander first: of those that hold the one with the
 * largest Maßstab wins, nebeneinander on a tie.
 *
 * @param shape - What the plan reads beyond the box.
 * @returns The arrangements.
 */
const vollArrangements = (shape: BoostHolidayShape): NamedArrangement[] => [
    arrangementOf('nebeneinander', shape),
    arrangementOf('gestapelt', shape),
];

/**
 * The size-stage rule of Boost und Urlaub: Voll while one of its arrangements holds its content at the
 * least Maßstab, Einfach while the Kartenkopf row and the two rows do, else Mini. Its data is the shape
 * the plan reads.
 *
 * @param box - The measured Content-Box.
 * @param data - What the plan reads beyond the box; the standard where left out.
 * @returns The stage the box allows.
 */
export function boostHolidayStage(box: MeasuredBox, data: BoostHolidayShapeInput = {}): SizeStage {
    const shape = shapeOf(data);
    return boxStage({ voll: vollArrangements(shape), einfach: [arrangementOf('einfach', shape)] }, box);
}

/**
 * The least box of an arrangement: its need at the least Maßstab, not rounded.
 *
 * @param arrangement - The arrangement.
 * @param input - What the plan reads beyond the box; the standard where left out.
 * @returns The least box.
 */
export function boostHolidayLeastBox(
    arrangement: BoostHolidayArrangement,
    input: BoostHolidayShapeInput = {},
): MeasuredBox {
    return arrangementLeastBox(arrangementOf(arrangement, shapeOf(input)));
}

/** The plan of a drawn stage: its arrangement and the sizes it draws with. */
export interface BoostHolidayStagePlan {
    readonly arrangement: BoostHolidayArrangement;
    readonly sizes: BoostHolidaySizes;
}

/** The plan of the Mini stage: the count tile. */
export interface BoostHolidayMiniPlan {
    readonly arrangement: 'mini';
    readonly tile: CountTilePlan;
}

/** The whole plan of Boost und Urlaub for a box. */
export type BoostHolidayPlan = BoostHolidayStagePlan | BoostHolidayMiniPlan;

/**
 * The arrangement plan of Boost und Urlaub (ADR-0122 Nachtrag K7): from the effective stage and the box
 * to the arrangement, the Maßstab and the sizes of all parts, or the count tile's plan.
 *
 * @param stage - The effective stage (Mini for the tile).
 * @param box - The measured Content-Box; for the tile the area the hull leaves it.
 * @param input - What the plan reads beyond the box; the standard where left out.
 * @returns The plan.
 */
export function boostHolidayPlan(stage: 'mini', box: TileArea, input?: BoostHolidayShapeInput): BoostHolidayMiniPlan;
export function boostHolidayPlan(
    stage: DrawnStage,
    box: MeasuredBox,
    input?: BoostHolidayShapeInput,
): BoostHolidayStagePlan;
export function boostHolidayPlan(
    stage: SizeStage,
    box: MeasuredBox | TileArea,
    input: BoostHolidayShapeInput = {},
): BoostHolidayPlan {
    const shape = shapeOf(input);
    if (stage === 'mini') {
        return {
            arrangement: 'mini',
            tile: countTilePlan(box as TileArea, { text: shape.shown.tile, measures: shape.measures }),
        };
    }
    // A box too small for its stage — floored in the dialog — draws at the least Maßstab, side by side in Voll.
    const [first, ...others] = stage === 'voll' ? vollArrangements(shape) : [arrangementOf('einfach', shape)];
    const choice = chooseArrangement([[first, ...others]], box, first);
    const sizes = boostHolidaySizes(choice.scale);
    // The Boost surface beside the Urlaub surface takes the width its need counts (its pills unshortened).
    return {
        arrangement: choice.arrangement.name,
        sizes: { ...sizes, boost: { ...sizes.boost, width: boostNeed(sizes, shape).width } },
    };
}

/**
 * The Kartenkopf of the standard content, unshortened: the type name in the longest interface
 * language (pinned by `widgets/families/heating/shared/startKartenkopf.test`); no second line without an Unterzeile.
 */
export const BOOST_HOLIDAY_START_HEAD: KartenkopfLines = { name: 18 };

/**
 * The Start-Anordnung's content at its fullest, in the two forms that do not show together: the
 * standard content (the Urlaub's reason) and a geplant Urlaub (its status line in place of the reason),
 * each with its Kartenkopf unshortened.
 */
const START_CONTENTS: readonly BoostHolidayShapeInput[] = [
    { shown: { headLines: BOOST_HOLIDAY_START_HEAD } },
    { shown: { headLines: BOOST_HOLIDAY_START_HEAD, holiday: { status: true, problem: false } } },
];

/**
 * The Start-Anordnung of Boost und Urlaub (ADR-0122 Nachtrag 2026-11-30, K2): Voll with both
 * surfaces nebeneinander, with the standard content and with a geplant Urlaub; its start size and its
 * Mini-Dialog's size follow from it (`startArrangementOf`). Unlike most types its least Maßstab is
 * the design (± keep 40 px), so the start size holds it at about that. Gestapelt holds from about
 * 480 × 752 px in the standard frame (`boostHolidayLeastBox('gestapelt')`; the canvas's 440 × 750 is
 * inventory).
 */
export const BOOST_HOLIDAY_START: StartArrangement = startArrangementOf({
    least: largestBox(...START_CONTENTS.map(content => boostHolidayLeastBox('nebeneinander', content))),
    stage: box => boostHolidayStage(box, START_CONTENTS[0]),
    shows: box =>
        START_CONTENTS.every(content =>
            showsVoll(
                box,
                { stage: boostHolidayStage, plan: (inBox, input) => boostHolidayPlan('voll', inBox, input) },
                // As the widget draws it: its plan knows no Kartenkopf texts.
                { counted: content, drawn: { shown: { ...content.shown, headLines: undefined } } },
                plan => plan.arrangement === 'nebeneinander',
            ),
        ),
});

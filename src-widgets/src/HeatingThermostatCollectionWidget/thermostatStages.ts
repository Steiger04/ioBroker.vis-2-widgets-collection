/**
 * The Raumthermostat's size-stage rule, its arrangements and the arrangement plan of a box
 * (ADR-0122 Nr. 1, 9, Nachtrag K7).
 *
 * @module HeatingThermostatCollectionWidget/thermostatStages
 * @remarks
 * The thresholds follow from the content's need at the least Maßstab (ADR-0122 Nachtrag „Maßstab
 * und Anordnungswahl“ Nr. 6), not from the design's outer sizes. The rule reads the box inside the
 * Inhaltsabstand (ADR-0122 Nachtrag 2026-11-27, standard 2 × 12 px), so a widget dropped at the start
 * size 440 × 700 px (≈ 416 × 636 px of Content-Box in the standard frame, 392 × 612 px inside the
 * inset) starts in Voll/Groß. Voll holds while one of its arrangements holds the content it shows at
 * the least Maßstab (`vollHolds`): with the standard content Mittel from 252 × 297 px, Groß from
 * 360 × 505 px, Breit from 622 × 252 px (the ring's scale labels at 11 px included) — the narrowest grid section (296 px, 272 px inside the
 * standard Inhaltsabstand) stays Voll. The box after the frame
 * counts without correction (Nr. 4): a large padding, Rahmenvorgabe or Inhaltsabstand may move the
 * widget one stage down.
 *
 * The content draws by one plan (`thermostatPlan`): the helpers below are its pieces, each size
 * computed once there. The plan names the arrangement's Maßstab (ADR-0122 Nachtrag „Maßstab und
 * Anordnungswahl“, `lib/heating/scaleRule`) and the sizes of every part from it
 * (`thermostatSizes`): ±, set-point, actual temperature, Kartenkopf and hint line (damped), pills,
 * readings and gaps; the parts set no size of their own.
 *
 * Voll (see „Voll“ below): Groß, Breit and Mittel each draw at the largest Maßstab their whole
 * content fits; Voll holds while one of them fits at its least Maßstab, of Groß and Breit the one
 * with the larger Maßstab draws, Mittel only when neither holds. The dial fills the room the other
 * parts leave at that Maßstab.
 *
 * Einfach (`thermostatEinfachPlan`): Quer and Kompakt each take the largest Maßstab at which their
 * parts fit the box (`querNeed`, `kompaktNeed`); Einfach holds while one of them fits at its least
 * Maßstab (± 40 px). Quer with the operating-mode segment draws wherever it fits at its least
 * Maßstab (the segment's text 11 px, its width with the symbols counted); elsewhere of Quer without it and Kompakt the one with the larger
 * Maßstab.
 *
 * The tile (`thermostatTile`) follows the same rule in the area the hull leaves it: ± as soon as they
 * fit at 40 px, the footer line as soon as what it shows fits at its least Maßstab, then the largest
 * Maßstab the area holds; the set-point fills its row, the hull's head row grows damped
 * (`tileHeadScale`).
 */

import {
    KARTENKOPF_DAMPED_TEXTS,
    kartenkopfSizes,
    PILL_DESIGN,
    pillSizes,
    SEGMENT_DESIGN,
    segmentSizes,
    segmentWidth,
    type KartenkopfSizes,
    type PillSizes,
    type SegmentSizes,
} from '../lib/heating/partSizes';
import { hintLineHeight, type HintKind, type HintLineSizes } from '../lib/heating/HintLine';
import { kartenkopfNeed, type KartenkopfShown } from '../lib/heating/Kartenkopf';
import { fittingScale, headScale, leastScale, SCALE_BOUNDS, scaled } from '../lib/heating/scaleRule';
import { STANDARD_THEME_MEASURES, type ThemeMeasures, type TileArea } from '../lib/heating/SizeStages';
import { boxHolds, type DrawnStage, type MeasuredBox, type SizeStage } from '../lib/heating/stageRule';

/**
 * The start size of a placed Raumthermostat (ADR-0122 Nr. 9 and its Nachtrag 2026-11-27): in the
 * standard frame and inside the standard Inhaltsabstand it starts in Voll/Groß. Its style and its
 * KI-Leitfaden name it (Nachtrag 2026-11-29, pinned by test).
 */
export const THERMOSTAT_START_SIZE: MeasuredBox = { width: 440, height: 700 };

/**
 * The drawn sizes the set-point's fit counts with (measured in the browser at the design's 48 px):
 * „21,0 °C“ is 161 px wide (≈ 3.35 px per px of font; 3.6 keeps a reserve for wider digits, °F and
 * other theme fonts), its line 1.2 × the font. The tile's set-point is 32 px — the hull's head row
 * and gaps come with its area (`TileArea`). Sizes in px are the design's; the fits (`querNeed`,
 * `kompaktNeed`, the tile's) take them times the Maßstab.
 */
export const SETPOINT_FIT = {
    glyphsPerFontPx: 3.6,
    lineHeight: 1.2,
    /** The design size of the set-point. */
    maxFont: 48,
    /** Below this the set-point no longer shrinks. */
    minFont: 12,
    /** The tile's set-point at the design: two thirds of the big one. */
    tileFont: 32,
    /** The dial (320-unit box): the ring's inner edge (radius 118 − half the stroke of 14). */
    dialInner: 111,
    /** The dial: the bottom padding of its centred column, and the gap and actual line below the set-point. */
    dialPadding: 26,
    dialBelow: 4 + 28,
    /** The dial: ± from the ring's bottom edge and the gap between them. */
    dialStepsBottom: 2,
    dialStepsGap: 20,
} as const;

/** The Raumthermostat's own parts' design measures (`…Units` in the theme's spacing units, else px). */
const THERMOSTAT_DESIGN = {
    /** The ± edge: beside the big set-point and below the dial, and in the tile. */
    step: { stage: 52, tile: 44 },
    /** The ± symbol: the theme's icon size (24 px of the standard theme, in rem). */
    stepIcon: 24,
    /** The hint line: its own and the tile footer's smaller one. */
    hint: {
        line: { font: 13, sign: 16, gapUnits: 0.75, padXUnits: 1.25, padYUnits: 0.5, radius: 10 },
        tile: { font: 12, sign: 14, gapUnits: 0.75, padXUnits: 0.75, padYUnits: 0.25, radius: 10 },
    } satisfies Record<'line' | 'tile', HintLineSizes>,
    /**
     * The readings bar: value, icon and label fonts, its gaps, the top padding above the line. The
     * label is 12 px (the design canvas: 11.5): with it Groß holds its texts at 11 px down to the
     * start size's Maßstab (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“ Nr. 2, 11).
     */
    readings: {
        value: 16,
        icon: 16,
        label: 12,
        gapUnits: 1,
        topUnits: 1.75,
        itemGapUnits: 0.375,
        valueGapUnits: 0.75,
        markPadUnits: 1,
    },
    /**
     * The gaps: between the regions, ± beside the set-point (12 px in the standard theme), in Quer between the head column and the set-point and below the head, between the
     * operating-mode segment and the Urlaub row, between the dial's set-point and actual line, between
     * the word „Ist“ and the actual temperature.
     */
    gaps: { region: 1.5, step: 1.5, querHead: 2, querText: 1, modes: 1, dial: 0.5, actual: 1 },
} as const;

/**
 * The actual temperature's value in em of its line, whose word „Ist“ stands in the theme's text at
 * the Maßstab (`ThermostatSizes.actual`).
 */
export const ACTUAL_VALUE_EM = 1.15;

/** The readings bar's sizes. */
export type ReadingSizes = { readonly [Key in keyof typeof THERMOSTAT_DESIGN.readings]: number };

/** The gaps between the parts, in the theme's spacing units. */
export type ThermostatGaps = { readonly [Key in keyof typeof THERMOSTAT_DESIGN.gaps]: number };

/** Where the parts stand: an arrangement of Voll or Einfach, or the tile. */
type SizePlace = 'stage' | 'tile';

/** The sizes of all parts the Raumthermostat draws with, at one Maßstab. */
export interface ThermostatSizes {
    /** The Maßstab: the factor relative to the design. */
    readonly scale: number;
    /** The ± edge in px. */
    readonly step: number;
    /** The ± symbol in px (drawn in the theme's rem). */
    readonly stepIcon: number;
    /** The actual temperature's line in px: the theme's text at the Maßstab. */
    readonly actual: number;
    /** The Kartenkopf, damped. */
    readonly head: KartenkopfSizes;
    /** The hint line: damped beside the arrangement, at the Maßstab in the tile's footer. */
    readonly hint: HintLineSizes;
    readonly pills: PillSizes;
    /** The operating-mode segment. */
    readonly segment: SegmentSizes;
    readonly readings: ReadingSizes;
    readonly gaps: ThermostatGaps;
}

/**
 * The sizes of all parts at a Maßstab: the instrument (±, set-point, actual temperature), pills,
 * readings and gaps at the Maßstab, the Kartenkopf and the hint line damped (`headScale`) — the
 * tile's footer line grows with the Maßstab (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“ Nr. 1,
 * 9).
 *
 * @param scale - The Maßstab.
 * @param place - An arrangement of Voll or Einfach, or the tile.
 * @param measures - The theme's measures: the actual temperature stands in its text.
 * @returns The sizes.
 */
export function thermostatSizes(
    scale: number,
    place: SizePlace,
    measures: ThemeMeasures = STANDARD_THEME_MEASURES,
): ThermostatSizes {
    const design = THERMOSTAT_DESIGN;
    const head = headScale(scale);
    return {
        scale,
        step: design.step[place] * scale,
        stepIcon: design.stepIcon * scale,
        actual: measures.text * scale,
        head: kartenkopfSizes(head),
        hint: place === 'tile' ? scaled(design.hint.tile, scale) : scaled(design.hint.line, head),
        pills: pillSizes(scale),
        segment: segmentSizes(scale),
        readings: scaled(design.readings, scale),
        gaps: scaled(design.gaps, scale),
    };
}

/**
 * The parts the content shows (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“ Nr. 3, 6: the need
 * counts the content, no fixed reserves): the hint line (none, a quiet line, or a Meldung with its
 * padding), the actual temperature, the pills, the operating-mode segment's parts (its width counts
 * them), the running Urlaub's row and the readings bar.
 */
export interface ThermostatShown {
    readonly hint: HintKind;
    readonly actual: boolean;
    readonly pills: boolean;
    /** The operating-mode segment's parts (Auto, Manuell, Boost); 0 without the segment. */
    readonly modes: number;
    readonly holiday: boolean;
    readonly readings: boolean;
}

/** The standard content: every part bound, the hint line without a Meldung, no Urlaub running. */
const STANDARD_SHOWN: ThermostatShown = {
    hint: 'line',
    actual: true,
    pills: true,
    modes: 3,
    holiday: false,
    readings: true,
};

/**
 * What the plan reads beyond the box: the theme's measures (`themeMeasures` of the theme the content
 * draws in) — the fits count gaps, text lines and the big set-point with them, as the parts draw —
 * and the parts the content shows.
 */
export interface ThermostatShape {
    readonly measures: ThemeMeasures;
    readonly shown: ThermostatShown;
}

/** The shape as a caller hands it: anything left out reads the standard. */
export interface ThermostatShapeInput {
    readonly measures?: ThemeMeasures;
    readonly shown?: Partial<ThermostatShown>;
}

/**
 * The whole shape: the standard theme's measures and the standard content where none are given.
 *
 * @param input - The caller's shape.
 * @returns The shape.
 */
const shapeOf = (input: ThermostatShapeInput = {}): ThermostatShape => ({
    measures: input.measures ?? STANDARD_THEME_MEASURES,
    shown: { ...STANDARD_SHOWN, ...input.shown },
});

/**
 * The actual temperature's line height in px: its value ({@link ACTUAL_VALUE_EM}) in the theme's
 * text line.
 *
 * @param size - Its size in px.
 * @param measures - The theme's measures.
 * @returns The height.
 */
const actualHeight = (size: number, measures: ThemeMeasures): number => size * ACTUAL_VALUE_EM * measures.textLine;

/**
 * The line below the head (Quer) or the set-point (Kompakt) as it draws: a Meldung's hint line, else
 * the actual temperature.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns Its height in px; 0 when it shows neither.
 */
function lineBelow(sizes: ThermostatSizes, shape: ThermostatShape): number {
    const { measures, shown } = shape;
    if (shown.hint === 'message') {
        return hintLineHeight(sizes.hint, 'message', measures);
    }
    return shown.actual ? actualHeight(sizes.actual, measures) : 0;
}

/**
 * The operating-mode segment's rows: Auto / Manuell / Boost and the running Urlaub, each where it
 * shows.
 *
 * @param shown - The parts the content shows.
 * @returns 0, 1 or 2.
 */
const segmentRows = (shown: ThermostatShown): number => Number(shown.modes > 0) + Number(shown.holiday);

/**
 * What the Kartenkopf shows in each form, as the plan counts it (`kartenkopfNeed`): always the status
 * chip, whose text the plan does not know; the full row (Groß, Breit) with the type symbol and the
 * Unterzeile. Only Quer's stacked head counts its width — beside the set-point; elsewhere the name
 * ends with an ellipsis in the width the arrangement gives it.
 */
const HEAD_SHOWN = {
    row: { form: 'zeile', chips: [null] },
    full: { form: 'zeile', symbol: true, secondLine: true, chips: [null] },
    stacked: { form: 'gestapelt', chips: [null] },
} as const satisfies Record<string, KartenkopfShown>;

/**
 * The least Maßstab of Einfach (ADR-0122 Nachtrag Nr. 2): ± keep 40 px and the texts it shows 11 px —
 * the actual temperature (the theme's text at the Maßstab), the Kartenkopf and a Meldung's hint line
 * at their damped factor; the set-point is far larger. With the operating-mode segment its parts'
 * 13.5 px as well.
 *
 * @param shape - What the plan reads beyond the box.
 * @param segment - Whether the segment counts.
 * @returns The least Maßstab.
 */
function einfachLeast(shape: ThermostatShape, segment = false): number {
    const { measures, shown } = shape;
    const message = shown.hint === 'message';
    return leastScale({
        controls: [THERMOSTAT_DESIGN.step.stage],
        texts: [...(shown.actual && !message ? [measures.text] : []), ...(segment ? [SEGMENT_DESIGN.font] : [])],
        damped: [...KARTENKOPF_DAMPED_TEXTS, ...(message ? [THERMOSTAT_DESIGN.hint.line.font] : [])],
    });
}

/**
 * The big set-point's row at a Maßstab: the set-point at the theme's h3, ± with their gap beside it
 * where it is writable — all at the Maßstab.
 *
 * @param scale - The Maßstab.
 * @param writable - Whether ± stand beside the set-point.
 * @param measures - The theme's measures.
 * @returns Its width and height in px.
 */
function setpointRow(scale: number, writable: boolean, measures: ThemeMeasures): MeasuredBox {
    const fit = SETPOINT_FIT;
    const font = measures.h3 * scale;
    const step = writable ? THERMOSTAT_DESIGN.step.stage * scale : 0;
    const gap = writable ? THERMOSTAT_DESIGN.gaps.step * measures.spacing * scale : 0;
    return {
        width: 2 * (step + gap) + fit.glyphsPerFontPx * font,
        height: Math.max(step, fit.lineHeight * font),
    };
}

/**
 * What Quer needs at a Maßstab: the head block — the stacked Kartenkopf and the line below it in a
 * column beside the set-point row — and, with the segment, its rows below it (the running Urlaub's
 * as well) and its width with the symbols (ADR-0124 Nachtrag 2026-11-29 design review).
 *
 * @param scale - The Maßstab.
 * @param writable - Whether ± stand beside the set-point.
 * @param segment - Whether the operating-mode segment stands below.
 * @param shape - What the plan reads beyond the box.
 * @returns The box Quer needs in px.
 */
function querNeed(scale: number, writable: boolean, segment: boolean, shape: ThermostatShape): MeasuredBox {
    const { measures } = shape;
    const sizes = thermostatSizes(scale, 'stage', measures);
    const gaps = scaled(sizes.gaps, measures.spacing);
    const head = kartenkopfNeed(sizes.head, HEAD_SHOWN.stacked, measures);
    const column = head.height + gaps.querText + lineBelow(sizes, shape);
    const row = setpointRow(scale, writable, measures);
    const rows = segment ? segmentRows(shape.shown) : 0;
    return {
        // The segment with its symbols below the head block and the set-point row needs its width.
        width: Math.max(
            head.width + gaps.querHead + row.width,
            segment ? segmentWidth(sizes.segment, shape.shown.modes, measures.spacing) : 0,
        ),
        height:
            Math.max(column, row.height) +
            (rows ? gaps.region + rows * sizes.pills.height + (rows - 1) * gaps.modes : 0),
    };
}

/**
 * What Kompakt needs at a Maßstab: the Kartenkopf as a row, the set-point row and the line below,
 * one region gap between each.
 *
 * @param scale - The Maßstab.
 * @param writable - Whether ± stand beside the set-point.
 * @param shape - What the plan reads beyond the box.
 * @returns The box Kompakt needs in px.
 */
function kompaktNeed(scale: number, writable: boolean, shape: ThermostatShape): MeasuredBox {
    const { measures } = shape;
    const sizes = thermostatSizes(scale, 'stage', measures);
    const head = kartenkopfNeed(sizes.head, HEAD_SHOWN.row, measures).height;
    const row = setpointRow(scale, writable, measures);
    const region = sizes.gaps.region * measures.spacing;
    return { width: row.width, height: head + region + row.height + region + lineBelow(sizes, shape) };
}

/** Einfach's arrangement in a box and the Maßstab it draws at. */
type EinfachChoice =
    | { readonly arrangement: 'quer'; readonly modes: boolean; readonly scale: number }
    | { readonly arrangement: 'kompakt'; readonly scale: number };

/**
 * Einfach's arrangement (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“ Nr. 5, 7; Stories 79, 80):
 * Quer with the operating-mode segment wherever it holds at its least Maßstab — it shows more of the
 * step's content, as Groß and Breit do against Mittel, so growing the box never drops the segment —
 * at the largest Maßstab its box holds. Elsewhere Quer without the segment or Kompakt, the one whose
 * parts fit at the larger Maßstab — Quer only while it holds at the least Maßstab, Quer on a tie. A
 * box too small for Einfach — floored in the dialog — draws at the least Maßstab.
 *
 * @param box - The measured Content-Box.
 * @param writable - Whether the set-point is writable: only then ± stand beside it.
 * @param shape - What the plan reads beyond the box.
 * @returns The arrangement, the segment in Quer and the Maßstab.
 */
function thermostatEinfachChoice(box: MeasuredBox, writable: boolean, shape: ThermostatShape): EinfachChoice {
    const fits = boxHolds(box);
    // Whether a part holds is asked at its exact least Maßstab; the found Maßstab is rounded down.
    const modesLeast = einfachLeast(shape, true);
    if (segmentRows(shape.shown) > 0 && fits(querNeed(modesLeast, writable, true, shape))) {
        const scale = fittingScale(at => fits(querNeed(at, writable, true, shape)));
        return { arrangement: 'quer', modes: true, scale: Math.max(modesLeast, scale) };
    }
    const least = einfachLeast(shape);
    const quer = fittingScale(scale => fits(querNeed(scale, writable, false, shape)));
    const kompakt = fittingScale(scale => fits(kompaktNeed(scale, writable, shape)));
    if (fits(querNeed(least, writable, false, shape)) && quer >= kompakt) {
        return { arrangement: 'quer', modes: false, scale: Math.max(least, quer) };
    }
    return { arrangement: 'kompakt', scale: Math.max(least, kompakt) };
}

/**
 * Whether a box holds Einfach: Quer or Kompakt fits at the least Maßstab with ± — the rule reads no
 * writability.
 *
 * @param box - The measured Content-Box.
 * @param shape - What the plan reads beyond the box.
 * @returns `true` while one of them fits.
 */
function thermostatEinfachHolds(box: MeasuredBox, shape: ThermostatShape): boolean {
    const fits = boxHolds(box);
    const least = einfachLeast(shape);
    return fits(querNeed(least, true, false, shape)) || fits(kompaktNeed(least, true, shape));
}

/** An arrangement of Voll. */
export type VollArrangement = 'gross' | 'breit' | 'mittel';

/** An arrangement of the Raumthermostat within its stage. */
export type ThermostatArrangement = VollArrangement | 'quer' | 'kompakt';

/**
 * The Raumthermostat's size-stage rule: Voll while one of its arrangements holds its whole content at
 * the least Maßstab (`vollHolds`), Einfach from Quer or Kompakt on, else Mini. Its data is the shape
 * the plan reads: the theme's measures.
 *
 * @param box - The measured Content-Box.
 * @param data - What the plan reads beyond the box; the standard where left out.
 * @returns The stage the box allows.
 */
export function thermostatStage(box: MeasuredBox, data: ThermostatShapeInput = {}): SizeStage {
    const shape = shapeOf(data);
    if (vollHolds(box, shape)) {
        return 'voll';
    }
    if (thermostatEinfachHolds(box, shape)) {
        return 'einfach';
    }
    return 'mini';
}

/**
 * The arrangement of a drawn stage: in Voll by `vollArrangement`, Quer or Kompakt in Einfach. A box too
 * small for its stage — capped by `ansicht` it never is, floored in the dialog it may be — takes the
 * smaller arrangement.
 *
 * @param stage - The effective stage.
 * @param box - The measured Content-Box.
 * @param writable - Whether the set-point is writable (Einfach compares with or without ±).
 * @param input - What the plan reads beyond the box; the standard where left out.
 * @returns The arrangement to draw.
 */
export function thermostatArrangement(
    stage: DrawnStage,
    box: MeasuredBox,
    writable = true,
    input: ThermostatShapeInput = {},
): ThermostatArrangement {
    const shape = shapeOf(input);
    if (stage === 'voll') {
        return vollArrangement(box, shape).arrangement;
    }
    return thermostatEinfachChoice(box, writable, shape).arrangement;
}

/*
 * Voll (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“ Nr. 1–6, 8): each arrangement needs a box for
 * the content it shows at a Maßstab — the dial at least at the design's lower bound of its ring times
 * the Maßstab (`DIAL_LEAST`) and never below the size its instrument holds (`dialLeast`), the other
 * parts at their sizes from `thermostatSizes`, the column of Groß (below the dial) and of Breit
 * (beside it, with the Kartenkopf and the hint line) at its design width × Maßstab. An arrangement
 * draws at the largest Maßstab its box holds (at most 2.0); it holds while its content fits at its
 * least Maßstab (`vollLeast`: ± 40 px and no text below 11 px). The dial then takes the room the
 * arrangement leaves it at that Maßstab — at most twice the design — and its instrument (set-point,
 * ±, actual temperature) follows the dial.
 */

/** The design's dial edge in px (the ring's 320-unit box at Maßstab 1). */
const DIAL_DESIGN = 320;

/**
 * The least dial edge of each arrangement of Voll in px at Maßstab 1: the design's lower bound of
 * its ring (Groß and Breit 240…380, Mittel 200…320) — the room its instrument needs, below which
 * the arrangement changes (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“ Nr. 3, 6; Story 78).
 */
const DIAL_LEAST: Readonly<Record<VollArrangement, number>> = { gross: 240, breit: 240, mittel: 200 };

/**
 * The least factor of the dial's instrument: its ± keep 40 px and its actual temperature — the
 * theme's text at the dial's factor — 11 px where it shows (its set-point stays at 12 px or more).
 *
 * @param shape - What the plan reads beyond the box.
 * @returns The least factor of the dial over the design.
 */
const dialLeast = (shape: ThermostatShape): number =>
    leastScale({
        controls: [THERMOSTAT_DESIGN.step.stage],
        texts: shape.shown.actual ? [shape.measures.text] : [],
    });

/**
 * The design width of Groß's column of pills, operating modes and readings in px: the content width
 * of the start size 440 px inside the frame and the standard Inhaltsabstand (440 − 24 − 24), where
 * „Absenk 17,0 °C“ and „Komfort 21,0 °C“ hold their pill without being cut.
 */
const VOLL_COLUMN = 392;

/**
 * The width of the column of Groß and Breit at a Maßstab: the design's column times the Maßstab,
 * wider where the operating-mode segment with its symbols needs more (ADR-0124 Nachtrag 2026-11-29
 * design review: its width enters the plan like every part).
 *
 * @param scale - The Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The width in px.
 */
const vollColumn = (scale: number, shape: ThermostatShape): number =>
    Math.max(VOLL_COLUMN * scale, segmentWidth(segmentSizes(scale), shape.shown.modes, shape.measures.spacing));

/**
 * The ring's scale labels (ADR-0122 Nachtrag 2026-11-29 „ring numbers always“): their size at the
 * design (px at the ring's factor 1; the design canvas: 11.5), and the band they stand in, in the
 * ring's 320 units at that size — beyond the long ticks' outer end (`ticksOuter`) up to the box's
 * edge (160), their centre `centre` units beyond the ticks (153: the design canvas's 152 left the
 * „30“ on the diagonal touching the long tick's round cap). The band grows with the labels' size, so
 * labels kept at 11 px on a smaller ring stand off the ticks and inside the box as at the design.
 */
export const DIAL_LABELS = { font: 12, ticksOuter: 143, centre: 10, band: 160 - 143 } as const;

/** The least size of the scale labels in px (ADR-0122 Nachtrag Nr. 2: no text below 11 px). */
const DIAL_LABELS_MIN = SCALE_BOUNDS.minText;

/**
 * The scale labels' size at a ring's factor: the design's 12 px at the factor, never below 11 px.
 *
 * @param k - The ring's factor (its edge over the design's 320 px).
 * @returns The size in px.
 */
const dialLabelFont = (k: number): number => Math.max(DIAL_LABELS_MIN, DIAL_LABELS.font * k);

/**
 * The dial's box for a ring's factor: the ring with its ticks and, beyond, the labels' band at their
 * size — at the design's box while the labels follow the factor, wider where they keep 11 px (the
 * plan reserves that room, the ring yields it).
 *
 * @param k - The ring's factor.
 * @returns The box's edge in px.
 */
const dialBox = (k: number): number =>
    2 * (DIAL_LABELS.ticksOuter * k + (DIAL_LABELS.band / DIAL_LABELS.font) * dialLabelFont(k));

/**
 * The ring's factor in a dial box: the inverse of {@link dialBox} — the design's while the labels
 * follow the factor, else the ring less the band of labels at 11 px.
 *
 * @param size - The box's edge in px.
 * @returns The ring's factor.
 */
const ringFactor = (size: number): number =>
    Math.min(
        size / DIAL_DESIGN,
        (size - 2 * (DIAL_LABELS.band / DIAL_LABELS.font) * DIAL_LABELS_MIN) / (2 * DIAL_LABELS.ticksOuter),
    );

/**
 * The least Maßstab of an arrangement of Voll (ADR-0122 Nachtrag Nr. 2): ± keep 40 px and none of
 * the texts it shows falls below 11 px — those it draws at the Maßstab in full, the Kartenkopf and
 * the hint line at their damped factor. Groß and Breit carry the pills, the operating modes and the
 * readings; Mittel only its Kartenkopf row and a Meldung's hint line (the set-point in the dial is
 * far larger, the dial's instrument keeps its own least size).
 *
 * @param arrangement - The arrangement.
 * @param shape - What the plan reads beyond the box.
 * @returns The least Maßstab.
 */
function vollLeast(arrangement: VollArrangement, shape: ThermostatShape): number {
    const { shown } = shape;
    const design = THERMOSTAT_DESIGN;
    const mittel = arrangement === 'mittel';
    const hint = mittel ? shown.hint === 'message' : shown.hint !== 'none';
    const pills = !mittel && (shown.pills || segmentRows(shown) > 0);
    const readings = !mittel && shown.readings;
    return leastScale({
        controls: [design.step.stage],
        texts: [
            ...(pills ? [PILL_DESIGN.font] : []),
            ...(readings ? [design.readings.value, design.readings.label] : []),
        ],
        damped: [...KARTENKOPF_DAMPED_TEXTS, ...(hint ? [design.hint.line.font] : [])],
    });
}

/**
 * The heights of the parts beside the dial at a Maßstab as they draw, in px.
 *
 * @param sizes - The sizes at the Maßstab.
 * @param shape - What the plan reads beyond the box: the theme's spacing unit and text line, and
 *   the parts the content shows.
 * @returns The heights: the Kartenkopf full (symbol and Unterzeile) and in its short row, the hint
 *   line of Groß and Breit and that of Mittel (a Meldung only), the column of pills, operating
 *   modes and readings — the shown ones with a gap between each — and one gap between regions.
 */
function partHeights(
    sizes: ThermostatSizes,
    shape: ThermostatShape,
): {
    headFull: number;
    headRow: number;
    hint: number;
    message: number;
    controls: number;
    gap: number;
} {
    const { head, hint, pills, readings, gaps } = sizes;
    const { measures, shown } = shape;
    const { spacing, textLine } = measures;
    const gap = gaps.region * spacing;
    const rows = segmentRows(shown);
    const controls = [
        shown.pills ? pills.height : undefined,
        rows ? rows * pills.height + (rows - 1) * gaps.modes * spacing : undefined,
        // The bar's top line of 1 px does not scale.
        shown.readings
            ? readings.topUnits * spacing +
              1 +
              Math.max(readings.value * textLine, readings.icon) +
              readings.itemGapUnits * spacing +
              readings.label * textLine
            : undefined,
    ].filter((height): height is number => height !== undefined);
    return {
        headFull: kartenkopfNeed(head, HEAD_SHOWN.full, measures).height,
        headRow: kartenkopfNeed(head, HEAD_SHOWN.row, measures).height,
        hint: hintLineHeight(hint, shown.hint, measures),
        message: hintLineHeight(hint, shown.hint === 'message' ? 'message' : 'none', measures),
        controls: controls.reduce((sum, height) => sum + height, 0) + Math.max(0, controls.length - 1) * gap,
        gap,
    };
}

/** What an arrangement of Voll needs at a Maßstab: its box, and the room it leaves the dial. */
interface VollNeed extends MeasuredBox {
    /** The room for the dial: the box less every other part. */
    readonly dialRoom: (box: MeasuredBox) => MeasuredBox;
}

/**
 * The box an arrangement of Voll needs for the content it shows at a Maßstab — a Meldung and the
 * Urlaub row only while they show. Its regions stand with a gap between each, also where one is
 * empty.
 *
 * @param arrangement - The arrangement.
 * @param scale - The Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns The need.
 */
function vollNeed(arrangement: VollArrangement, scale: number, shape: ThermostatShape): VollNeed {
    const part = partHeights(thermostatSizes(scale, 'stage', shape.measures), shape);
    // The design's least ring at the Maßstab, never smaller than its instrument holds — in a box with
    // the room its scale labels need.
    const dial = dialBox(Math.max((DIAL_LEAST[arrangement] * scale) / DIAL_DESIGN, dialLeast(shape)));
    const column = vollColumn(scale, shape);
    // The content beside the dial: Kartenkopf, hint line and the column of controls.
    const content = part.headFull + part.hint + part.controls;
    switch (arrangement) {
        case 'gross': {
            // Kartenkopf, dial, hint line and the column below one another — three gaps.
            const beside = content + 3 * part.gap;
            return {
                width: Math.max(dial, column),
                height: beside + dial,
                dialRoom: box => ({ width: box.width, height: box.height - beside }),
            };
        }
        case 'breit': {
            // The dial, a gap and the column beside it: Kartenkopf, hint line and controls, two gaps.
            const beside = part.gap + column;
            return {
                width: dial + beside,
                height: Math.max(dial, content + 2 * part.gap),
                dialRoom: box => ({ width: box.width - beside, height: box.height }),
            };
        }
        default: {
            const beside = part.headRow + part.message + 2 * part.gap;
            return {
                width: dial,
                height: beside + dial,
                dialRoom: box => ({ width: box.width, height: box.height - beside }),
            };
        }
    }
}

/**
 * Whether an arrangement of Voll holds its whole content in a box at a Maßstab.
 *
 * @param arrangement - The arrangement.
 * @param box - The box.
 * @param scale - The Maßstab.
 * @param shape - What the plan reads beyond the box.
 * @returns `true` when the need fits.
 */
function vollFits(arrangement: VollArrangement, box: MeasuredBox, scale: number, shape: ThermostatShape): boolean {
    return boxHolds(box)(vollNeed(arrangement, scale, shape));
}

/**
 * The Maßstab an arrangement of Voll draws at in a box: the largest its box holds, at most 2.0, to a
 * thousandth (`fittingScale`).
 *
 * @param arrangement - The arrangement.
 * @param box - The box.
 * @param shape - What the plan reads beyond the box.
 * @returns The Maßstab (below the least when the arrangement does not hold).
 */
function vollScale(arrangement: VollArrangement, box: MeasuredBox, shape: ThermostatShape): number {
    return fittingScale(scale => vollFits(arrangement, box, scale, shape));
}

/**
 * The least box of an arrangement of Voll: its need at the least Maßstab, to the px above.
 *
 * @param arrangement - The arrangement.
 * @param input - What the plan reads beyond the box; the standard where left out.
 * @returns The least box.
 */
export function vollLeastBox(arrangement: VollArrangement, input: ThermostatShapeInput = {}): MeasuredBox {
    const shape = shapeOf(input);
    const need = vollNeed(arrangement, vollLeast(arrangement, shape), shape);
    return { width: Math.ceil(need.width), height: Math.ceil(need.height) };
}

/** The arrangements of Voll that show the whole content, besides Mittel. */
const VOLL_FULL: readonly VollArrangement[] = ['gross', 'breit'];

/**
 * Whether a box holds Voll: one of its arrangements holds its whole content at the least Maßstab.
 *
 * @param box - The measured box.
 * @param shape - What the plan reads beyond the box.
 * @returns `true` for Voll.
 */
function vollHolds(box: MeasuredBox, shape: ThermostatShape): boolean {
    return [...VOLL_FULL, 'mittel' as const].some(arrangement =>
        vollFits(arrangement, box, vollLeast(arrangement, shape), shape),
    );
}

/**
 * The arrangement of Voll for a box: of the arrangements with the whole content the one with the
 * largest Maßstab, Mittel only when none holds at the least Maßstab (Nr. 5).
 *
 * @param box - The measured box.
 * @param shape - What the plan reads beyond the box.
 * @returns The arrangement and its Maßstab.
 */
function vollArrangement(box: MeasuredBox, shape: ThermostatShape): { arrangement: VollArrangement; scale: number } {
    let best: { arrangement: VollArrangement; scale: number } | undefined;
    for (const arrangement of VOLL_FULL) {
        const scale = vollScale(arrangement, box, shape);
        if (vollFits(arrangement, box, vollLeast(arrangement, shape), shape) && scale > (best?.scale ?? -1)) {
            best = { arrangement, scale };
        }
    }
    return best ?? { arrangement: 'mittel', scale: vollScale('mittel', box, shape) };
}

/**
 * The dial of an arrangement of Voll in a box at its Maßstab: as large as the room the other parts
 * leave it, at most twice the design; its ring yields the room its scale labels need at 11 px
 * (`ringFactor`), its instrument stands at the ring's factor.
 *
 * @param need - The arrangement's need at its Maßstab.
 * @param box - The box.
 * @param measures - The theme's measures.
 * @returns The dial.
 */
function vollDial(need: VollNeed, box: MeasuredBox, measures: ThemeMeasures): ThermostatDial {
    const room = need.dialRoom(box);
    // Not rounded: a dial rounded down would draw ± below 40 px at the least Maßstab.
    const size = Math.min(room.width, room.height, dialBox(SCALE_BOUNDS.max));
    const k = ringFactor(size);
    const ring = k * DIAL_DESIGN;
    const sizes = thermostatSizes(k, 'stage', measures);
    const fit = SETPOINT_FIT;
    return {
        size,
        ring,
        labelFont: dialLabelFont(k),
        font: thermostatDialFont(ring),
        step: sizes.step,
        stepIcon: sizes.stepIcon,
        actual: sizes.actual,
        gap: sizes.gaps.dial,
        actualGap: sizes.gaps.actual,
        padding: Math.round(fit.dialPadding * k),
        stepsBottom: fit.dialStepsBottom * k,
        stepsGap: Math.round(fit.dialStepsGap * k),
    };
}

/**
 * The plan of Voll for a box.
 *
 * @param box - The measured box.
 * @param shape - What the plan reads beyond the box.
 * @returns The plan of its arrangement.
 */
function vollPlan(box: MeasuredBox, shape: ThermostatShape): ThermostatVollPlan {
    const { arrangement, scale } = vollArrangement(box, shape);
    const sizes = thermostatSizes(scale, 'stage', shape.measures);
    const dial = vollDial(vollNeed(arrangement, scale, shape), box, shape.measures);
    return arrangement === 'mittel'
        ? { arrangement, sizes, dial }
        : { arrangement, sizes, dial, column: vollColumn(scale, shape) };
}

/** The optional parts of the Raumthermostat tile. */
export interface ThermostatTileParts {
    /** The ± beside the set-point. */
    buttons: boolean;
    /** The footer line (actual temperature or Meldung). */
    footer: boolean;
}

/** The tile's parts and the Maßstab it draws them at. */
export interface ThermostatTileFit extends ThermostatTileParts {
    /** The Maßstab: 0 when not even the set-point fits at the smallest. */
    readonly scale: number;
}

/** The least Maßstab of the tile's ±: they keep 40 px (44 px at the design). */
const TILE_BUTTONS_LEAST = leastScale({ controls: [THERMOSTAT_DESIGN.step.tile], texts: [] });

/**
 * The least Maßstab of the tile's footer line: the text it shows keeps 11 px — a Meldung's 12 px, else
 * the actual temperature in the theme's text.
 *
 * @param shape - What the plan reads beyond the box.
 * @returns The least Maßstab; `null` when the content shows neither.
 */
function tileFooterLeast(shape: ThermostatShape): number | null {
    const { measures, shown } = shape;
    if (shown.hint === 'message') {
        return leastScale({ controls: [], texts: [THERMOSTAT_DESIGN.hint.tile.font] });
    }
    return shown.actual ? leastScale({ controls: [], texts: [measures.text] }) : null;
}

/**
 * The factor of the tile hull's head row at the tile's Maßstab: damped, and never below the hull's
 * design — the tile is the smallest step, its name and open symbol do not shrink.
 *
 * @param scale - The tile's Maßstab.
 * @returns The head row's factor.
 */
const tileHeadScale = (scale: number): number => headScale(Math.max(1, scale));

/**
 * The room the tile's parts leave its set-point at a Maßstab: the width beside ± with the hull's gap
 * where they show, the height below the head row's growth over the design the area already left and
 * above the footer line — a Meldung's padded line or the actual temperature, as it draws — with the
 * hull's row gap.
 *
 * @param scale - The Maßstab.
 * @param area - The area the hull leaves the tile.
 * @param parts - Which optional parts show.
 * @param shape - What the plan reads beyond the box.
 * @returns The room in px.
 */
function tileRoom(scale: number, area: TileArea, parts: ThermostatTileParts, shape: ThermostatShape): MeasuredBox {
    const step = THERMOSTAT_DESIGN.step.tile * scale;
    const footer = parts.footer ? area.rowGap + lineBelow(thermostatSizes(scale, 'tile', shape.measures), shape) : 0;
    return {
        width: area.width - (parts.buttons ? 2 * (step + area.controlGap) : 0),
        height: area.height - area.head * (tileHeadScale(scale) - 1) - footer,
    };
}

/**
 * Whether the tile's parts fit its area at a Maßstab: the set-point at the tile's design font in the
 * room they leave it, ± beside it as high as their edge.
 *
 * @param scale - The Maßstab.
 * @param area - The area the hull leaves the tile.
 * @param parts - Which optional parts show.
 * @param shape - What the plan reads beyond the box.
 * @returns `true` when they fit.
 */
function tileFits(scale: number, area: TileArea, parts: ThermostatTileParts, shape: ThermostatShape): boolean {
    const fit = SETPOINT_FIT;
    const room = tileRoom(scale, area, parts, shape);
    const font = fit.tileFont * scale;
    const step = parts.buttons ? THERMOSTAT_DESIGN.step.tile * scale : 0;
    return fit.glyphsPerFontPx * font <= room.width && Math.max(step, fit.lineHeight * font) <= room.height;
}

/**
 * The parts the tile's area holds and its Maßstab (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“
 * Nr. 9): ± as soon as they fit at 40 px, then the footer line — what the content shows there — as
 * soon as it fits beside them at its least Maßstab; the tile then draws them at the largest Maßstab
 * its area holds.
 *
 * @param area - The area the hull leaves the tile's content.
 * @param stepping - Whether the set-point has ± at all (writable).
 * @param shape - What the plan reads beyond the box.
 * @returns Which optional parts to show and the Maßstab.
 */
function thermostatTile(area: TileArea, stepping: boolean, shape: ThermostatShape): ThermostatTileFit {
    // Whether a part holds is asked at its exact least Maßstab; the found Maßstab is rounded down.
    const buttons = stepping && tileFits(TILE_BUTTONS_LEAST, area, { buttons: true, footer: false }, shape);
    const buttonsLeast = buttons ? TILE_BUTTONS_LEAST : 0;
    const footerLeast = tileFooterLeast(shape);
    // The footer beside ± at the larger of both least Maßstäbe: ± never fall below 40 px for it.
    const withFooter = footerLeast === null ? null : Math.max(buttonsLeast, footerLeast);
    const footer = withFooter !== null && tileFits(withFooter, area, { buttons, footer: true }, shape);
    const scale = fittingScale(at => tileFits(at, area, { buttons, footer }, shape));
    const least = footer && withFooter !== null ? withFooter : buttonsLeast;
    return { buttons, footer, scale: Math.max(least, scale) };
}

/**
 * The set-point's font size in the tile: as large as the room its parts leave it holds, at most the
 * big set-point's 48 px times the Maßstab and at least 12 px (ADR-0122: the stage's box holds its
 * parts).
 *
 * @param area - The area the hull leaves the tile.
 * @param tile - Its parts and Maßstab as {@link thermostatTile} decided them, not decided again here.
 * @param shape - What the plan reads beyond the box.
 * @returns The font size in px.
 */
function thermostatSetpointFont(area: TileArea, tile: ThermostatTileFit, shape: ThermostatShape): number {
    const fit = SETPOINT_FIT;
    const room = tileRoom(tile.scale, area, tile, shape);
    const font = Math.min(room.width / fit.glyphsPerFontPx, room.height / fit.lineHeight);
    return Math.max(fit.minFont, Math.min(fit.maxFont * tile.scale, Math.floor(font)));
}

/**
 * The set-point's font size in the dial: the design's 48 px at the ring's factor (its edge over the
 * design's 320 px) while it fits, else as large as keeps its far corner inside the ring's inner edge
 * — the set-point, the gap and the actual line stand centred above the dial's bottom padding, all at
 * that factor (ADR-0122: the stage's box holds its parts).
 *
 * @param ring - The ring's edge length in px.
 * @returns The font size in px.
 */
function thermostatDialFont(ring: number): number {
    const fit = SETPOINT_FIT;
    const k = ring / DIAL_DESIGN;
    const inside = (font: number): boolean => {
        const top = (fit.dialPadding / 2) * k + (fit.lineHeight * font + fit.dialBelow * k) / 2;
        return Math.hypot((fit.glyphsPerFontPx * font) / 2, top) <= fit.dialInner * k;
    };
    let font = Math.max(fit.minFont, Math.floor(fit.maxFont * k));
    while (font > fit.minFont && !inside(font)) {
        font -= 1;
    }
    return font;
}

/**
 * The dial of an arrangement of Voll: its box's edge length, the ring in it with its scale labels, and
 * the instrument inside at the ring's factor (its edge over the design's 320 px) — the set-point's
 * font, ±, their symbol, the actual temperature and its gaps.
 */
export interface ThermostatDial {
    /** The dial's box in px: the ring and its scale labels. */
    readonly size: number;
    /** The ring's edge in px (the design's 320-unit box at the ring's factor), centred in the box. */
    readonly ring: number;
    /** The scale labels' size in px: the design's 12 px at the ring's factor, at least 11 px. */
    readonly labelFont: number;
    readonly font: number;
    /** The ± edge in px. */
    readonly step: number;
    /** The ± symbol in px (drawn in the theme's rem). */
    readonly stepIcon: number;
    /** The actual temperature's line in px: the theme's text at the dial's factor. */
    readonly actual: number;
    /** Between set-point and actual line, in spacing units. */
    readonly gap: number;
    /** Between the word „Ist“ and the actual temperature, in spacing units. */
    readonly actualGap: number;
    /** The bottom padding of the centred set-point column in px. */
    readonly padding: number;
    /** ± from the ring's bottom edge and the gap between them, in px. */
    readonly stepsBottom: number;
    readonly stepsGap: number;
}

/** The Raumthermostat tile's parts, the set-point's font size beside them and the hull's head factor. */
export interface ThermostatTilePlan extends ThermostatTileParts {
    readonly setpointFont: number;
    /** The factor the hull draws its head row at (damped). */
    readonly headScale: number;
}

/** What every plan names: the sizes of its parts at its Maßstab. */
interface SizedPlan {
    readonly sizes: ThermostatSizes;
}

/** The plan of a drawn stage: an arrangement of Voll or Einfach and the sizes it draws with. */
export type ThermostatStagePlan = SizedPlan &
    (
        | {
              readonly arrangement: 'gross';
              readonly dial: ThermostatDial;
              /** The centred column of pills, operating modes and readings in px. */
              readonly column: number;
          }
        | {
              readonly arrangement: 'breit';
              readonly dial: ThermostatDial;
              /** The column beside the dial: Kartenkopf, hint line, pills, operating modes, readings, in px. */
              readonly column: number;
          }
        | { readonly arrangement: 'mittel'; readonly dial: ThermostatDial }
        | {
              readonly arrangement: 'quer';
              readonly modes: boolean;
              /** The big set-point's font in px. */
              readonly setpointFont: number;
          }
        | { readonly arrangement: 'kompakt'; readonly setpointFont: number }
    );

/** The plan of Voll: an arrangement with the dial. */
export type ThermostatVollPlan = Extract<ThermostatStagePlan, { readonly dial: ThermostatDial }>;

/** The plan of the Mini stage: the tile. */
export interface ThermostatMiniPlan extends SizedPlan {
    readonly arrangement: 'mini';
    readonly tile: ThermostatTilePlan;
}

/**
 * The whole plan of the Raumthermostat for a box: the arrangement and every size it draws with,
 * each computed once. The arrangements place the parts by it (`ThermostatStage`).
 */
export type ThermostatPlan = ThermostatStagePlan | ThermostatMiniPlan;

/**
 * The Raumthermostat's arrangement plan (ADR-0122 Nachtrag K7): from the effective stage, the box
 * and whether the set-point is writable to the arrangement, its Maßstab and the sizes of all parts,
 * the operating-mode segment in Quer, the dial's size and font, the set-point's font, the column of
 * Groß and the tile's parts.
 *
 * @param stage - The effective stage (Mini for the tile).
 * @param box - The measured Content-Box; for the tile the area the hull leaves it.
 * @param writable - Whether the set-point is writable: only then it has ±.
 * @param input - What the plan reads beyond the box (the theme's measures); the standard where left out.
 * @returns The plan.
 */
export function thermostatPlan(
    stage: 'mini',
    box: TileArea,
    writable: boolean,
    input?: ThermostatShapeInput,
): ThermostatMiniPlan;
export function thermostatPlan(
    stage: 'voll',
    box: MeasuredBox,
    writable: boolean,
    input?: ThermostatShapeInput,
): ThermostatVollPlan;
export function thermostatPlan(
    stage: DrawnStage,
    box: MeasuredBox,
    writable: boolean,
    input?: ThermostatShapeInput,
): ThermostatStagePlan;
export function thermostatPlan(
    stage: SizeStage,
    box: MeasuredBox | TileArea,
    writable: boolean,
    input: ThermostatShapeInput = {},
): ThermostatPlan {
    const shape = shapeOf(input);
    if (stage === 'mini') {
        const area = box as TileArea;
        const tile = thermostatTile(area, writable, shape);
        return {
            arrangement: 'mini',
            sizes: thermostatSizes(tile.scale, 'tile', shape.measures),
            tile: {
                buttons: tile.buttons,
                footer: tile.footer,
                setpointFont: thermostatSetpointFont(area, tile, shape),
                headScale: tileHeadScale(tile.scale),
            },
        };
    }
    if (stage === 'einfach') {
        return thermostatEinfachPlan(box, writable, shape);
    }
    return vollPlan(box, shape);
}

/**
 * The plan of Einfach: Quer or Kompakt at the Maßstab of {@link thermostatEinfachChoice}, the big
 * set-point in the theme's h3 times it.
 *
 * @param box - The measured Content-Box.
 * @param writable - Whether the set-point is writable.
 * @param shape - What the plan reads beyond the box.
 * @returns The plan.
 */
function thermostatEinfachPlan(box: MeasuredBox, writable: boolean, shape: ThermostatShape): ThermostatStagePlan {
    const choice = thermostatEinfachChoice(box, writable, shape);
    const sizes = thermostatSizes(choice.scale, 'stage', shape.measures);
    const setpointFont = shape.measures.h3 * choice.scale;
    return choice.arrangement === 'quer'
        ? { arrangement: 'quer', sizes, modes: choice.modes, setpointFont }
        : { arrangement: 'kompakt', sizes, setpointFont };
}

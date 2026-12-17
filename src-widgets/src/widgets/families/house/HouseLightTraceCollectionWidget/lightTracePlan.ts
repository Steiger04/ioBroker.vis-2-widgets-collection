/**
 * The plan of the widget „Lichtspur“: from its box to its size stage, the arrangement, the Maßstab and the sizes of
 * every part — the Kartenkopf, the time, the play button, the lanes with their names and the hours (ADR-0122 Nachtrag
 * „Maßstab und Anordnungswahl“).
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/lightTracePlan
 * @remarks
 * Voll gives up the names beside the lanes first, then the symbol of the Kartenkopf. Einfach is the name with the time
 * over the lanes. The lanes take the height the others leave; the plan counts {@link COUNTED_LANES} of them, more get
 * narrower, and once each has its least height they scroll in Voll; Einfach shows whole ones only and names the others
 * ({@link wholeLanes}). Measures named `…Units` are in the theme's spacing units,
 * the others in px. Pure; no component.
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

/** The design measures of the parts around and below the Kartenkopf. */
export const LIGHT_TRACE_DESIGN = {
    /** Between Kartenkopf and lanes, between the names and the lanes, and between time and button. */
    gapUnits: 1.75,
    /** The time, in Voll and in Einfach. */
    time: 30,
    simpleTime: 22,
    /** The play button: its edge, its corners and its symbol. */
    button: 44,
    buttonRadius: 14,
    buttonIcon: 24,
    /** The names beside the lanes, and what stands in a lane. */
    name: 12.5,
    laneText: 12,
    laneRadius: 14,
    /** The hours below the lanes: their row and their font. */
    hours: 20,
    hour: 12,
    /** A message over the lanes and a note below them. */
    title: 20,
    text: 14.5,
    note: 12.5,
} as const;

/** The sizes of the parts around and below the Kartenkopf. */
export type LightTracePartSizes = { readonly [Key in keyof typeof LIGHT_TRACE_DESIGN]: number };

/** The sizes the widget draws at: the Maßstab and every measure at it. */
export interface LightTraceSizes {
    readonly scale: number;
    readonly head: KartenkopfSizes;
    readonly parts: LightTracePartSizes;
}

/** The lanes the plan counts: those of a house with nine rooms and its front door. */
const COUNTED_LANES = 10;

/** The least height of a lane: one with its name beside it or a text in it, and one that only shows. */
export const LEAST_LANE = { text: 15, plain: 10 } as const;

/** The height of a lane at the design, with its name beside it and without. */
const DESIGN_LANE = { text: 22, plain: 16 } as const;

/** The width the day keeps, in px: an hour is then at least as wide as the line that shows the moment, thrice. */
const LEAST_DAY = { voll: 300, einfach: 230 } as const;

/** The characters of a name beside the lanes the plan counts; a longer one ends with an ellipsis. */
const NAME_CHARS = 14;

/** The part of the box the names take at most. */
const NAMES_SHARE = 0.28;

/** The characters of the time: the longest way to write it, with the half of the day. */
const TIME_CHARS = 8;

/** How the parts of Voll stand. */
export interface LightTraceLayout {
    /** Whether the names stand beside the lanes. */
    readonly names: boolean;
    /** Whether the Kartenkopf has its symbol. */
    readonly symbol: boolean;
}

/** What the plan reads beyond the box. */
export interface LightTraceInput {
    /** The Kartenkopf's lines that stand unshortened (the Start-Anordnung). */
    readonly headLines?: KartenkopfLines;
    /** The theme's measures; the standard where left out. */
    readonly measures?: ThemeMeasures;
}

/** The least Maßstab: every text keeps 11 px, the Kartenkopf damped, and the button stays a target for a finger. */
const LEAST = leastScale({
    controls: [LIGHT_TRACE_DESIGN.button],
    texts: [
        LIGHT_TRACE_DESIGN.name,
        LIGHT_TRACE_DESIGN.laneText,
        LIGHT_TRACE_DESIGN.hour,
        LIGHT_TRACE_DESIGN.text,
        LIGHT_TRACE_DESIGN.note,
    ],
    damped: KARTENKOPF_DAMPED_TEXTS,
});

/** The sizes at a Maßstab. */
const sizesAt = (scale: number): LightTraceSizes => ({
    scale,
    head: kartenkopfSizes(headScale(scale)),
    parts: scaled(LIGHT_TRACE_DESIGN, scale),
});

/** The height the counted lanes keep at a Maßstab: from their least to their design, then growing with it. */
function lanesAt(kind: keyof typeof LEAST_LANE, scale: number): number {
    const least = LEAST_LANE[kind];
    const design = DESIGN_LANE[kind];
    const lane = scale < 1 ? least + ((design - least) * (scale - LEAST)) / (1 - LEAST) : design * scale;
    return COUNTED_LANES * lane;
}

/** An arrangement of Voll. */
interface VollArrangement extends Arrangement {
    readonly layout: LightTraceLayout;
}

/** Voll in a layout. */
const vollArrangement = (
    layout: LightTraceLayout,
    { headLines, measures = STANDARD_THEME_MEASURES }: LightTraceInput,
): VollArrangement => ({
    layout,
    least: LEAST,
    need: scale => {
        const { head, parts } = sizesAt(scale);
        const gap = parts.gapUnits * measures.spacing;
        const kartenkopf = kartenkopfNeed(
            head,
            { form: 'zeile', symbol: layout.symbol, secondLine: true, chips: [], lines: headLines },
            measures,
        );
        const names = layout.names ? textWidth(NAME_CHARS, parts.name) + gap : 0;
        return {
            width: Math.max(
                kartenkopf.width + gap + textWidth(TIME_CHARS, parts.time) + gap + parts.button,
                names + LEAST_DAY.voll * Math.max(1, scale),
            ),
            height:
                Math.max(kartenkopf.height, parts.button, parts.time) +
                gap +
                lanesAt(layout.names ? 'text' : 'plain', scale) +
                parts.hours,
        };
    },
});

/** The layout a placed widget starts with. */
const START_LAYOUT: LightTraceLayout = { names: true, symbol: true };

/** The layout of the narrowest box. */
const NARROWEST_LAYOUT: LightTraceLayout = { names: false, symbol: false };

/** The layouts of Voll in ranks: an earlier one gives up less. */
const LAYOUTS: readonly (readonly LightTraceLayout[])[] = [
    [START_LAYOUT],
    [{ names: false, symbol: true }],
    [NARROWEST_LAYOUT],
];

const vollArrangements = (input: LightTraceInput): VollArrangement[][] =>
    LAYOUTS.map(rank => rank.map(layout => vollArrangement(layout, input)));

/** Einfach: the name with the time over the lanes. */
const einfachArrangement = ({ measures = STANDARD_THEME_MEASURES }: LightTraceInput): Arrangement => ({
    least: LEAST,
    need: scale => {
        const { head, parts } = sizesAt(scale);
        const gap = parts.gapUnits * measures.spacing;
        const kartenkopf = kartenkopfNeed(head, { form: 'zeile', chips: [] }, measures);
        return {
            width: Math.max(
                kartenkopf.width + gap + textWidth(TIME_CHARS, parts.simpleTime),
                LEAST_DAY.einfach * Math.max(1, scale),
            ),
            height: Math.max(kartenkopf.height, parts.simpleTime) + gap + lanesAt('plain', scale) + parts.hours,
        };
    },
});

/**
 * The stage of a box: Voll while one of its layouts holds, else Einfach while the lanes have their least size, else the
 * tile.
 *
 * @param box - The measured box inside the Inhaltsabstand.
 * @param input - What the plan reads beyond the box.
 * @returns The stage.
 */
export const lightTraceStage = (box: MeasuredBox, input: LightTraceInput = {}): SizeStage =>
    boxStage({ voll: vollArrangements(input).flat(), einfach: [einfachArrangement(input)] }, box);

/** The plan of a drawn stage. */
export interface LightTracePlan {
    readonly sizes: LightTraceSizes;
    /** How the parts of Voll stand; none in Einfach. */
    readonly layout?: LightTraceLayout;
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
export function lightTracePlan(stage: DrawnStage, box: MeasuredBox, input: LightTraceInput = {}): LightTracePlan {
    if (stage === 'einfach') {
        const einfach = einfachArrangement(input);
        return { sizes: sizesAt(chooseArrangement([[einfach]], box, einfach).scale) };
    }
    const floor = vollArrangement(NARROWEST_LAYOUT, input);
    const { arrangement, scale } = chooseArrangement(vollArrangements(input), box, floor);
    return { sizes: sizesAt(scale), layout: arrangement.layout };
}

/**
 * The width of the names beside the lanes: of the longest one, at most a part of the box.
 *
 * @param names - The names.
 * @param font - Their font in px.
 * @param width - The width of the box.
 * @returns The width in px.
 */
export const namesWidth = (names: readonly string[], font: number, width: number): number =>
    Math.round(Math.min(NAMES_SHARE * width, textWidth(Math.max(0, ...names.map(({ length }) => length)), font)));

/**
 * The lanes a box without scrolling holds whole: the front door always, then the rooms in their order.
 *
 * @param lanes - The lanes, the front door last.
 * @param leastOf - The least height of a lane in px.
 * @param room - The height for them in px.
 * @param line - What the line with the names of the others takes of it, in px.
 * @returns The lanes that are drawn and those that are left out.
 */
export function wholeLanes<Lane extends { readonly kind: string }>(
    lanes: readonly Lane[],
    leastOf: (lane: Lane) => number,
    room: number,
    line: number,
): { readonly drawn: readonly Lane[]; readonly left: readonly Lane[] } {
    const heightOf = (some: readonly Lane[]): number => some.reduce((sum, lane) => sum + leastOf(lane), 0);
    if (heightOf(lanes) <= room) {
        return { drawn: lanes, left: [] };
    }
    const door = lanes.filter(({ kind }) => kind === 'door');
    const rooms = lanes.filter(({ kind }) => kind !== 'door');
    const free = room - line - heightOf(door);
    const fit = rooms.filter((_lane, index) => heightOf(rooms.slice(0, index + 1)) <= free).length;
    const count = Math.max(fit, door.length ? 0 : 1);
    return { drawn: [...rooms.slice(0, count), ...door], left: rooms.slice(count) };
}

/**
 * The height Voll needs in the Mini-Dialog: that of the lowest layout its width holds.
 *
 * @param area - The dialog's area.
 * @param input - What the plan reads beyond the box.
 * @returns The height in px.
 */
export function lightTraceDialogHeight(area: MeasuredBox, input: LightTraceInput = {}): number {
    const needs = vollArrangements(input)
        .flat()
        .map(arrangement => arrangementLeastBox(arrangement));
    const held = needs.filter(({ width }) => width <= area.width);
    return Math.ceil(Math.min(...(held.length ? held : needs.slice(-1)).map(({ height }) => height)));
}

/**
 * The Start-Anordnung's Kartenkopf, unshortened: the type name in the longest interface language, and the line of
 * light in three rooms.
 */
export const LIGHT_TRACE_START_HEAD: KartenkopfLines = { name: 16, second: 32 };

/** Voll with the names beside the lanes and the Kartenkopf unshortened. */
const START = vollArrangement(START_LAYOUT, { headLines: LIGHT_TRACE_START_HEAD });

/** The Start-Anordnung of the widget „Lichtspur“ (ADR-0122 Nachtrag 2026-11-30, K2). */
export const LIGHT_TRACE_START: StartArrangement = startArrangementOf({
    least: arrangementLeastBox(START),
    stage: lightTraceStage,
    shows: box =>
        arrangementHolds(START, box) &&
        showsVoll(
            box,
            { stage: lightTraceStage, plan: (inBox, input) => lightTracePlan('voll', inBox, input) },
            { counted: { headLines: LIGHT_TRACE_START_HEAD }, drawn: {} },
            ({ layout }) => layout?.names === true,
        ),
});

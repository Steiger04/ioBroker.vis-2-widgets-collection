/**
 * The plan of the Darstellung Mondzyklus: how the arc or the strip, the age and the phase name above it and the next
 * main phases below it lie in a box, how large they are and what is left out.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/cyclePlan
 * @remarks
 * The arc — nine small moons from new moon over full moon back to new moon with the mark at today's place — is the
 * main display; in a box too flat for it the narrow strip takes its place, the same moons in a row. Neither is ever
 * left out. What has no room goes from the back: the later two of the next four main phases (the end of Voll), all of
 * them; then the arc gives way to the strip, which keeps the age and the phase name, the phase name first. The main
 * phases stand in two columns or in one, whichever lets everything be larger. A tall box is no flat one: where it is
 * too narrow for the arc and the age beside the phase name, the age stands above the phase name and the arc draws
 * narrower — its moons down to those of the strip — before anything is left out. The tile is that of the Darstellung Mond:
 * the Mondzeichen with the phase name. Counted with the widest texts of the settings, never with the moon of the day:
 * the size never follows the sky. Pure; all sizes in px.
 */
import { leastScale } from '@/widgets/families/shared/scaleRule';
import { boxStage, chooseArrangement, type Arrangement, type TextWidths } from '@/widgets/families/shared/stageChoice';
import type { MeasuredBox, SizeRule } from '@/widgets/families/shared/stageRule';
import { MAIN_PHASES } from './cycleFacts';
import { CYCLE_FONTS, CYCLE_LINE, WHEN_GAP, type CycleWidthName } from './cycleTexts';
import { dialogHeightOf } from './pictureWithLines';
import type { SunMoonSettings } from './sunMoonSettings';

/**
 * The measures at Maßstab 1, in px: below the age, between the age and the phase name, above the main phases, between
 * their rows and columns, the moon of a main phase and the gap after it.
 */
export const CYCLE = { headGap: 8, nameGap: 10, mainsGap: 12, rowGap: 8, columnGap: 16, icon: 20, iconGap: 8 } as const;

/**
 * The arc at Maßstab 1, in px: its small moons, the mark round today's place, how far the middle rises above the ends,
 * the least step between two moons, and how much wider than high it grows at most.
 */
export const ARC = { station: 26, mark: 40, rise: 58, step: 30, aspect: 5 } as const;

/** The strip at Maßstab 1, in px: its small moons, the mark, the least step, the gap below the age, its widest. */
export const STRIP = { station: 18, mark: 28, step: 21, headGap: 6, aspect: 16 } as const;

/**
 * The moon of today in its mark, at Maßstab 1 in px: the ring and the gap round it. The small moons beside the mark
 * give way to it, by a hair more; one that would be smaller than this share of the others is not drawn.
 */
export const TODAY = { room: 4, gap: 1.5, leastShare: 0.4 } as const;

/** How small the arc may draw in a narrow box, against its Maßstab: its moons as small as those of the strip. */
const ARC_NARROWEST = STRIP.station / ARC.station;

/** How many small moons the arc and the strip carry: every eighth of the cycle, the new moon at both ends. */
export const STATIONS = 9;

/** The least Maßstab: no text below 11 px. */
const LEAST = leastScale({ controls: [], texts: Object.values(CYCLE_FONTS) });

/** How the cycle lies: as the arc, as the strip, or as the tile. */
export type CycleArrangement = 'bogen' | 'leiste' | 'kachel';

/** What the plan reads: the settings and the widths of the texts in em. */
export interface CycleInput extends SunMoonSettings {
    readonly textWidths: TextWidths<CycleWidthName>;
}

/** What it shows beside the arc or the strip. */
export interface CycleShown {
    /** The age above it. */
    readonly age: boolean;
    /** The phase name above it; in the tile beside the Mondzeichen. */
    readonly name: boolean;
    /** How many of the next main phases. */
    readonly mains: number;
}

/** What is set up and has no room. */
export interface CycleLeftOut {
    readonly name: boolean;
    readonly age: boolean;
    /** How many of the next main phases. */
    readonly mains: number;
}

/** The Darstellung Mondzyklus in a box; the tile is planned by the Darstellung Mond. */
export interface CyclePlan {
    readonly arrangement: Exclude<CycleArrangement, 'kachel'>;
    readonly scale: number;
    /** The Maßstab of the arc or the strip; in a box too narrow for the arc below the Maßstab of the texts. */
    readonly drawingScale: number;
    /** Whether the age stands above the phase name instead of beside it. */
    readonly stacked: boolean;
    /** The columns of the main phases. */
    readonly columns: number;
    /** The box the arc or the strip is drawn in. */
    readonly drawing: MeasuredBox;
    readonly shown: CycleShown;
    readonly leftOut: CycleLeftOut;
}

/** An arrangement with a content, as the shared choice takes it. */
interface Candidate extends Arrangement {
    readonly name: CyclePlan['arrangement'];
    readonly columns: number;
    readonly stacked: boolean;
    readonly shown: CycleShown;
}

/** Width and height at Maßstab 1. */
type Size = MeasuredBox;

/** The age and the phase name in one row, or the age above the phase name, at Maßstab 1. */
function headOf({ age, name }: CycleShown, widths: TextWidths<CycleWidthName>, stacked: boolean): Size {
    if (!age && !name) {
        return { width: 0, height: 0 };
    }
    const ageWidth = age ? widths.cycleAge * CYCLE_FONTS.age : 0;
    const nameWidth = name ? widths.name * CYCLE_FONTS.name : 0;
    if (stacked) {
        return {
            width: Math.max(ageWidth, nameWidth),
            height: ((age ? CYCLE_FONTS.age : 0) + (name ? CYCLE_FONTS.name : 0)) * CYCLE_LINE,
        };
    }
    return {
        width: ageWidth + (age && name ? CYCLE.nameGap : 0) + nameWidth,
        height: (age ? CYCLE_FONTS.age : CYCLE_FONTS.name) * CYCLE_LINE,
    };
}

/** One main phase at Maßstab 1: its moon, its name above its date and time. */
function mainOf(widths: TextWidths<CycleWidthName>): Size {
    const word = widths.mainWord * CYCLE_FONTS.mainWord;
    const when = (widths.mainDate + WHEN_GAP + widths.time) * CYCLE_FONTS.mainWhen;
    return {
        width: CYCLE.icon + CYCLE.iconGap + Math.max(word, when),
        height: Math.max(CYCLE.icon, (CYCLE_FONTS.mainWord + CYCLE_FONTS.mainWhen) * CYCLE_LINE),
    };
}

/** The main phases in their columns at Maßstab 1. */
function mainsOf(count: number, columns: number, widths: TextWidths<CycleWidthName>): Size {
    if (count === 0) {
        return { width: 0, height: 0 };
    }
    const one = mainOf(widths);
    const used = Math.min(columns, count);
    const rows = Math.ceil(count / columns);
    return {
        width: used * one.width + (used - 1) * CYCLE.columnGap,
        height: rows * one.height + (rows - 1) * CYCLE.rowGap,
    };
}

/** The least size of the arc or the strip at Maßstab 1. */
const drawingLeast = (name: Candidate['name']): Size =>
    name === 'bogen'
        ? { width: ARC.mark + (STATIONS - 1) * ARC.step, height: ARC.rise + ARC.mark }
        : { width: STRIP.mark + (STATIONS - 1) * STRIP.step, height: STRIP.mark };

/**
 * The Maßstab of the arc or the strip in a box: the arc draws narrower where the box is narrower than it, down to
 * {@link ARC_NARROWEST} of the Maßstab; the strip draws at the Maßstab.
 *
 * @param name - The arc or the strip.
 * @param scale - The Maßstab of the texts.
 * @param box - The box.
 * @returns The Maßstab of the drawing.
 */
function drawingScaleOf(name: Candidate['name'], scale: number, box: MeasuredBox): number {
    return name === 'bogen'
        ? Math.min(scale, Math.max(box.width / drawingLeast(name).width, ARC_NARROWEST * scale))
        : scale;
}

/** What an arrangement needs at a Maßstab in a box. */
function needOf(
    candidate: Omit<Candidate, 'least' | 'need'>,
    input: CycleInput,
    scale: number,
    box: MeasuredBox,
): MeasuredBox {
    const { name, columns, stacked, shown } = candidate;
    const head = headOf(shown, input.textWidths, stacked);
    const drawing = drawingLeast(name);
    const drawingScale = drawingScaleOf(name, scale, box);
    const mains = mainsOf(shown.mains, columns, input.textWidths);
    const headGap = head.height > 0 ? (name === 'bogen' ? CYCLE.headGap : STRIP.headGap) : 0;
    return {
        width: Math.max(head.width * scale, drawing.width * drawingScale, mains.width * scale),
        height:
            (head.height + headGap + (mains.height > 0 ? CYCLE.mainsGap + mains.height : 0)) * scale +
            drawing.height * drawingScale,
    };
}

const candidate = (
    name: Candidate['name'],
    columns: number,
    shown: CycleShown,
    input: CycleInput,
    stacked = false,
): Candidate => ({
    name,
    columns,
    stacked,
    shown,
    least: LEAST,
    need: (scale, box) => needOf({ name, columns, stacked, shown }, input, scale, box),
});

/** Everything that is set up: the age, the phase name and the next four main phases. */
const EVERYTHING: CycleShown = { age: true, name: true, mains: MAIN_PHASES };

/** Nothing beside the strip. */
const STRIP_ALONE: CycleShown = { age: false, name: false, mains: 0 };

/** Both column counts of a content. */
const inColumns = (shown: CycleShown, input: CycleInput): Candidate[] => [
    candidate('bogen', 2, shown, input),
    candidate('bogen', 1, shown, input),
];

/** A content over the arc with the age above the phase name: only in one column, the way a narrow box holds it. */
const stackedOf = (shown: CycleShown, input: CycleInput): Candidate[] => [candidate('bogen', 1, shown, input, true)];

/**
 * What each drawn stage may show, in ranks, the fullest first; the age above the phase name only where it beside
 * the phase name has no room, so every box that held a content before draws it as before.
 */
function ranksOf(input: CycleInput): Record<'voll' | 'einfach', Candidate[][]> {
    const half = { ...EVERYTHING, mains: MAIN_PHASES / 2 };
    const noMains = { ...EVERYTHING, mains: 0 };
    return {
        // Voll ends with the earlier two of the main phases.
        voll: [
            inColumns(EVERYTHING, input),
            stackedOf(EVERYTHING, input),
            inColumns(half, input),
            stackedOf(half, input),
        ],
        einfach: [
            [candidate('bogen', 1, noMains, input)],
            stackedOf(noMains, input),
            [candidate('leiste', 1, noMains, input)],
            [candidate('leiste', 1, { ...STRIP_ALONE, age: true }, input)],
            [candidate('leiste', 1, STRIP_ALONE, input)],
        ],
    };
}

/**
 * The stage of a box: Voll while the arc holds the earlier two main phases, Einfach while the strip holds; else the
 * tile.
 */
export const cycleStage: SizeRule<CycleInput> = (box, input) => {
    const { voll, einfach } = ranksOf(input);
    return boxStage({ voll: voll.flat(), einfach: einfach.flat() }, box);
};

/**
 * What is left out of what is set up.
 *
 * @param shown - What it shows.
 * @returns What is missing.
 */
export const cycleLeftOutOf = (shown: CycleShown): CycleLeftOut => ({
    name: !shown.name,
    age: !shown.age,
    mains: MAIN_PHASES - shown.mains,
});

/** The box the arc or the strip is drawn in at its Maßstab: as wide as the box lets it, up to its widest. */
function drawingOf(name: Candidate['name'], drawingScale: number, box: MeasuredBox): MeasuredBox {
    const least = drawingLeast(name);
    const height = least.height * drawingScale;
    const widest = (name === 'bogen' ? ARC.aspect : STRIP.aspect) * height;
    return { width: Math.max(least.width * drawingScale, Math.min(box.width, widest)), height };
}

/**
 * How the Darstellung Mondzyklus lies in a box.
 *
 * @param stage - The stage it is drawn in; `dialog`: everything, in the Mini-Dialog. The tile is that of the
 *   Darstellung Mond.
 * @param box - The box.
 * @param input - The settings and the widths of the texts.
 * @returns The plan; in a box too small for the stage the strip alone.
 */
export function cyclePlan(stage: 'voll' | 'einfach' | 'dialog', box: MeasuredBox, input: CycleInput): CyclePlan {
    const ranks = stage === 'dialog' ? [inColumns(EVERYTHING, input)] : ranksOf(input)[stage];
    const floor = candidate('leiste', 1, STRIP_ALONE, input);
    const { arrangement, scale } = chooseArrangement(ranks, box, floor);
    const drawingScale = drawingScaleOf(arrangement.name, scale, box);
    return {
        arrangement: arrangement.name,
        scale,
        drawingScale,
        stacked: arrangement.stacked,
        columns: arrangement.columns,
        drawing: drawingOf(arrangement.name, drawingScale, box),
        shown: arrangement.shown,
        leftOut: cycleLeftOutOf(arrangement.shown),
    };
}

/**
 * The height everything needs in the Mini-Dialog: the lower of the column counts that are not too wide for it.
 *
 * @param area - The area of the dialog.
 * @param input - The settings and the widths of the texts.
 * @returns The height in px.
 */
export const cycleDialogHeight = (area: MeasuredBox, input: CycleInput): number =>
    dialogHeightOf(inColumns(EVERYTHING, input), area.width);

/** A point in the drawing, in px. */
export interface DrawingPoint {
    readonly x: number;
    readonly y: number;
}

/**
 * Where a place of the cycle stands in the drawing: along the arc, rising to the full moon, or along the strip.
 *
 * @param arrangement - The arc or the strip.
 * @param drawing - The box it is drawn in.
 * @param scale - The Maßstab of the drawing.
 * @param phase - The place, 0 the new moon, 0.5 the full moon, 1 the next new moon.
 * @returns Its middle.
 */
export function cyclePointOf(
    arrangement: CyclePlan['arrangement'],
    drawing: MeasuredBox,
    scale: number,
    phase: number,
): DrawingPoint {
    const measures = arrangement === 'bogen' ? ARC : STRIP;
    const edge = (measures.mark * scale) / 2;
    const x = edge + phase * (drawing.width - 2 * edge);
    const y = arrangement === 'bogen' ? edge + ARC.rise * scale * (1 - Math.sin(Math.PI * phase)) : drawing.height / 2;
    return { x, y };
}

/**
 * How large a small moon stands beside the mark of today: as the others where it is clear of it, smaller beside it,
 * not at all under it ({@link TODAY}), so the moon of today stands alone in its mark.
 *
 * @param at - The middle of the small moon.
 * @param today - The middle of the mark; none: every moon stands whole.
 * @param arrangement - The arc or the strip.
 * @param scale - The Maßstab of the drawing.
 * @returns Its width in px; 0: not drawn.
 */
export function stationWidthOf(
    at: DrawingPoint,
    today: DrawingPoint | undefined,
    arrangement: CyclePlan['arrangement'],
    scale: number,
): number {
    const { station, mark } = arrangement === 'bogen' ? ARC : STRIP;
    const whole = station * scale;
    if (!today) {
        return whole;
    }
    const free = 2 * (Math.hypot(at.x - today.x, at.y - today.y) - (mark / 2 + TODAY.gap) * scale);
    return free < TODAY.leastShare * whole ? 0 : Math.min(whole, free);
}

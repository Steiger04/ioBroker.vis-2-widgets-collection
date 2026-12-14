/**
 * The plan of the 24-hour ring: how it arranges itself in a box, how large the ring, its band, its hours, its time
 * and its date are, and what it leaves out.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/dayRingPlan
 * @remarks
 * The ring is the main display and fills the box without an upper bound; the time fills the width of the inner
 * circle and stands at least 2.5 times as large as the date (ADR-0122). Once a Terminquelle is chosen, a lane for
 * the Terminbögen runs around the ring and the Ringlegende stands beside it with `termineAnzahl` lines, whatever the
 * day holds. Three arrangements: Hoch (the legend below), Breit (the legend on the right) and Quer (a small ring as
 * high as the box, beside it in a row the time, the date over the sun line and the legend). What has no room goes in
 * the order of the spec: the legend from the back down to one line (the end of Voll), the hours (also in Voll, below
 * 11 px), sunrise and sunset, the last line of the legend, the date, its short form first (the end of Einfach), the
 * Terminbögen, the seconds. The ring, its Jetzt-Marke, the time and AM or PM never go. Of the arrangements that show
 * the most the one with the largest ring wins, then the one with the larger time. Counted with the widest texts of
 * the settings, never with the time or the day it is: the size never follows the clock. The Lichtphasen (ADR-0145)
 * are planned as the ring: the current Lichtphase stands and goes where sunrise and sunset do, the next changes where
 * the legend's lines do; they have no Terminbögen. Pure; all sizes in px.
 */
import { fixedTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { hasPeriod, type TimeAndDateSettings } from '@/widgets/families/datetime/shared/timeAndDate';
import { readDayRingData, type DayRingData } from './dayRingFields';
import type { TextWidths } from '@/widgets/families/shared/stageChoice';
import type { MeasuredBox, SizeRule, SizeStage } from '@/widgets/families/shared/stageRule';
import { startArrangementOf } from '@/widgets/families/shared/startArrangement';
import { isWorthDialog, legendLinesOf, ringLeftOutOf, showsLightPhases, type RingLeftOut } from './dayRingLeftOut';
import {
    LEGEND_WHEN,
    OPEN_SIGN,
    PHASE_LINE,
    RING_FONTS,
    SUN_LINE,
    TEXT_LINE,
    TIME_ASIDE,
    TIME_LINE,
    dayRingTexts,
    type DayRingText,
} from './dayRingTexts';

/** The diameter the measures at Maßstab 1 belong to, in px. */
const RING_DESIGN = 240;

/** The least size of every text but the time, in px. */
const LEAST_TEXT = 11;

/** The time is at least this many times as large as the date. */
const TIME_OVER_DATE = 2.5;

/**
 * The least size of the time, in px: where the date reaches its least. Below it the Terminbögen and then the seconds
 * go; the time alone is drawn smaller still.
 */
const LEAST_TIME = LEAST_TEXT * TIME_OVER_DATE;

/**
 * The measures of the ring at Maßstab 1, in px: its band (at least 6 px, a twentieth of the diameter), how far the
 * Jetzt-Marke reaches beyond it, its core and its edge, the gap between band, hours and centre, the gap between time
 * and date in em of the date.
 */
export const RING = { band: 6, bandShare: 1 / 20, reach: 3, core: 2, edge: 1.5, gap: 6, dateGap: 0.2 } as const;

/**
 * The lane of the Terminbögen around the ring, at Maßstab 1 of the ring with its lane, in px: its width with the dot
 * and the gap to the ring (at least 1 px, beyond the Jetzt-Marke's reach). Below its least width (3 px) the
 * Terminbögen go.
 */
export const LANE = { width: 6, least: 3, gap: 2, leastGap: 1 } as const;

/**
 * The Ringlegende at Maßstab 1, in px: the room above it (Hoch), the gap beside the ring and between the parts of a
 * row (Breit, Quer), the height of a line, the sizes of the Zeitangabe and the title, the gap between them, the least
 * width of a title. Its texts never stand below 11 px.
 */
export const LEGEND = { above: 8, beside: 16, line: 22, when: LEGEND_WHEN, title: 13, gap: 8, leastTitle: 64 } as const;

/** How the ring arranges itself: the legend below, on the right, or a small ring with everything in a row. */
export type RingArrangement = 'hoch' | 'breit' | 'quer';

/** What a Tagesring writes and shows by. */
export interface DayRingSettings extends TimeAndDateSettings {
    readonly data: DayRingData;
    /**
     * Whether a Standort is set, at the widget or in ioBroker: only then the sun line has room. It is set while one
     * at the widget is awaited or cannot be used, so the size never follows the place.
     */
    readonly hasPlace: boolean;
    /** Whether a Terminquelle is chosen: only then are there Terminbögen and a legend. */
    readonly hasAppointments: boolean;
}

/** What the plan reads: the settings and the widths of the texts in em. */
export interface DayRingInput extends DayRingSettings {
    readonly textWidths: TextWidths<DayRingText>;
    /**
     * Whether the Standort holds: it has come and can be used. Only then sunrise and sunset count for the
     * Mini-Dialog; it never changes what the ring shows.
     */
    readonly placeHolds: boolean;
}

/** How the date is shown: in full, in its short form, or not. */
export type DateForm = 'long' | 'short' | false;

/** What the ring shows. */
export interface RingShown {
    /** The lines of the legend. */
    readonly legend: number;
    readonly hours: boolean;
    readonly date: DateForm;
    /** Sunrise and sunset below the date; in the Lichtphasen the current Lichtphase. */
    readonly sun: boolean;
    /** The Terminbögen on their lane. */
    readonly arcs: boolean;
    readonly seconds: boolean;
    /** The open symbol beside the date: there while a tap opens the Mini-Dialog, gone with the date. */
    readonly open: boolean;
}

/** Where time and lines stand inside the ring: the tops of the time and of the first line, from the ring's middle, in px. */
export interface RingCentre {
    readonly time: number;
    readonly lines: number;
}

/** The ring in a box. */
export interface DayRingPlan {
    readonly arrangement: RingArrangement;
    /** The stage of what it shows: Voll while the legend alone gives way, Einfach while the date stands. */
    readonly stage: SizeStage;
    /** The diameter of the ring with the lane of the Terminbögen; the same as `diameter` without one. */
    readonly outer: number;
    /** The lane of the Terminbögen: its width and the gap to the ring; none without them. */
    readonly lane?: { readonly width: number; readonly gap: number };
    /** The diameter of the ring with the Jetzt-Marke's reach. */
    readonly diameter: number;
    /** The Maßstab: the diameter against that of the design. */
    readonly scale: number;
    /** The width of its band. */
    readonly band: number;
    /** The Jetzt-Marke: how far it reaches beyond the band, its core and its edge. */
    readonly mark: { readonly reach: number; readonly core: number; readonly edge: number };
    /** The gap between band, hours and centre. */
    readonly gap: number;
    /** The sizes of the texts; the sun line is as large as the date. */
    readonly fonts: { readonly time: number; readonly date: number; readonly sun: number; readonly hours: number };
    /** Where time and lines stand in the ring; none in Quer, where they stand beside it. */
    readonly centre?: RingCentre;
    /** The gap between ring and legend in Breit and between the parts of the row in Quer. */
    readonly beside: number;
    /** The Maßstab of the legend. */
    readonly legendScale: number;
    readonly shown: RingShown;
    /** What is set up and has no room. */
    readonly leftOut: RingLeftOut;
    /** Whether there is more to see than it shows: then a tap opens the rest. */
    readonly opens: boolean;
}

/** What one try of the plan shows, with the stage it belongs to. */
interface Content extends Omit<RingShown, 'hours'> {
    readonly stage: SizeStage;
    /** Whether the hours stand where they reach 11 px. */
    readonly hours: boolean;
}

/** The ring's measures, its centre, and how large its time is: what decides between two arrangements. */
type Ring = Omit<DayRingPlan, 'arrangement' | 'stage' | 'shown' | 'leftOut' | 'opens'> & { readonly hours: boolean };

/** The plan before it knows what it leaves out. */
type BarePlan = Omit<DayRingPlan, 'leftOut' | 'opens'>;

/**
 * The width of the time in em of its size: hours and minutes in Ziffernplätze, beside them smaller the seconds and
 * AM or PM.
 *
 * @param input - The settings and the widths.
 * @param seconds - Whether the seconds stand.
 * @returns The width in em.
 */
function timeWidthOf(input: DayRingInput, seconds: boolean): number {
    const { digit, digitLeft, digitRight, colon, period } = input.textWidths;
    const places = (count: number): number => digitLeft + count * digit + digitRight;
    const asides = [...(seconds ? [places(2)] : []), ...(hasPeriod(input) ? [period] : [])];
    return places(4) + colon + asides.reduce((sum, aside) => sum + TIME_ASIDE.gap + TIME_ASIDE.font * aside, 0);
}

/**
 * The widths of the lines below the time in em of their size: the date (with the open symbol beside it, if it
 * stands), then two times with their arrows or the name of a polar day; in the Lichtphasen the widest Lichtphase
 * behind its dot.
 *
 * @param input - The settings and the widths.
 * @param content - What it shows.
 * @returns The widths.
 */
function linesOf(input: DayRingInput, content: Content): number[] {
    const { textWidths } = input;
    return [
        ...(content.date
            ? [
                  textWidths[content.date === 'long' ? 'date' : 'dateShort'] +
                      (content.open ? OPEN_SIGN.gap + OPEN_SIGN.size : 0),
              ]
            : []),
        ...(content.sun
            ? [
                  showsLightPhases(input)
                      ? PHASE_LINE.dot + PHASE_LINE.gap + textWidths.lightPhase
                      : Math.max(2 * (SUN_LINE.arrow + textWidths.sunTime) + SUN_LINE.gap, textWidths.polarDay),
              ]
            : []),
    ];
}

/** The width of the legend at Maßstab 1: the widest Zeitangabe (in the Lichtphasen a time) and the least title. */
const legendWidthOf = (input: DayRingInput): number =>
    input.textWidths[showsLightPhases(input) ? 'sunTime' : 'legendWhen'] * LEGEND.when + LEGEND.gap + LEGEND.leastTitle;

/** The Maßstab of the legend beside a ring with its lane: that of the ring, but its texts never below 11 px. */
const legendScaleOf = (outer: number): number => Math.max(outer / RING_DESIGN, LEAST_TEXT / LEGEND.when);

/**
 * The largest ring with its lane in a room, beside something that grows with the legend's Maßstab.
 *
 * @param room - The room along the line ring and legend stand on.
 * @param beside - What stands beside the ring at Maßstab 1.
 * @returns The diameter of the ring with its lane.
 */
function ringAlong(room: number, beside: number): number {
    // Beside grows with the ring; below its least Maßstab it stays.
    const scaled = room / (1 + beside / RING_DESIGN);
    return Math.max(0, scaled / RING_DESIGN >= LEAST_TEXT / LEGEND.when ? scaled : room - beside * legendScaleOf(0));
}

/** The measures of a ring of a diameter, without its texts. */
function measuresOf(diameter: number): Pick<DayRingPlan, 'diameter' | 'band' | 'mark' | 'gap' | 'scale'> {
    const scale = diameter / RING_DESIGN;
    return {
        diameter,
        scale,
        band: Math.max(RING.band, diameter * RING.bandShare),
        mark: {
            reach: Math.max(1, RING.reach * scale),
            core: Math.max(2, RING.core * scale),
            edge: Math.max(1, RING.edge * scale),
        },
        gap: Math.max(2, RING.gap * scale),
    };
}

/**
 * The largest value up to which a test holds, to a tenth: the test holds from `low` on up to some value.
 *
 * @param low - Where it holds.
 * @param high - Where it does not hold any more.
 * @param holds - The test.
 * @returns The value.
 */
function largestHolding(low: number, high: number, holds: (value: number) => boolean): number {
    let [from, to] = [low, high];
    while (to - from > 0.1) {
        const middle = (from + to) / 2;
        if (holds(middle)) {
            from = middle;
        } else {
            to = middle;
        }
    }
    return from;
}

/** The time with its date: their sizes and where they stand. */
interface Centre {
    readonly time: number;
    readonly date: number;
    readonly at: RingCentre;
}

/**
 * The largest time and date in a ring, and where they stand, or none where the try has no room.
 *
 * @remarks
 * Each row keeps inside the circle and away from the hours: inside the top and bottom hours, and between those on
 * the left and right where it runs beside them. The rows stand as one block in the middle, or — where that gives the
 * time more room — the time above the hours on the left and right, the lines below them. The time grows first, as
 * large as the room allows; date and sun line take what is left, never larger than the time asks (2.5:1) and never
 * below 11 px.
 * @param diameter - The ring's diameter.
 * @param input - The settings and the widths.
 * @param content - What it shows.
 * @returns The sizes with the hours, or `undefined`.
 */
function centreOf(
    diameter: number,
    input: DayRingInput,
    content: Content,
): { centre: Centre; hours: number | false } | undefined {
    const { band, mark, gap, scale } = measuresOf(diameter);
    const radius = diameter / 2 - mark.reach - band - gap;
    if (radius <= 0) {
        return undefined;
    }
    const hoursFont = RING_FONTS.hours * scale;
    const hours = content.hours && hoursFont >= LEAST_TEXT;
    const hourLine = hours ? hoursFont * TEXT_LINE : 0;
    // The block keeps inside the top and bottom hours, a row beside those on the left and right inside them.
    const upright = hours ? radius - hourLine - gap : radius;
    const across = hours ? radius - hoursFont * input.textWidths.hours - gap : radius;
    const axis = hourLine / 2;
    const timeEm = timeWidthOf(input, content.seconds);
    const lines = linesOf(input, content);
    if (upright <= 0 || across <= 0) {
        return undefined;
    }

    /** Whether a row from one height to another, as wide as given, keeps its room. */
    const rowKeeps = (top: number, bottom: number, width: number): boolean => {
        const far = Math.max(Math.abs(top), Math.abs(bottom));
        if (top < -upright || bottom > upright || far >= radius) {
            return false;
        }
        const beside = hours && top < axis && bottom > -axis;
        return width / 2 <= Math.min(Math.sqrt(radius ** 2 - far ** 2), beside ? across : radius);
    };
    /** Where the rows stand: the top of the time and of the first line; the block in the middle or split. */
    const placed = (time: number, date: number, split: boolean): RingCentre => {
        const timeHeight = time * TIME_LINE;
        const linesHeight = lines.length * date * (RING.dateGap + TEXT_LINE);
        if (split) {
            return { time: -axis - gap - timeHeight, lines: axis + gap };
        }
        const top = -(timeHeight + linesHeight) / 2;
        return { time: top, lines: top + timeHeight + RING.dateGap * date };
    };
    /** Whether time and date have room, the block in the middle or split. */
    const fits = (time: number, date: number, split: boolean): boolean => {
        const at = placed(time, date, split);
        return (
            rowKeeps(at.time, at.time + time * TIME_LINE, time * timeEm) &&
            lines.every((em, index) => {
                const top = at.lines + index * date * (RING.dateGap + TEXT_LINE);
                return rowKeeps(top, top + date * TEXT_LINE, date * em);
            })
        );
    };
    const largestOf = (split: boolean): Centre | undefined => {
        const leastDate = lines.length > 0 ? LEAST_TEXT : 0;
        if (!fits(LEAST_TIME, leastDate, split)) {
            return undefined;
        }
        const time = largestHolding(LEAST_TIME, 2 * radius, value => fits(value, leastDate, split));
        const date = lines.length
            ? largestHolding(leastDate, time / TIME_OVER_DATE, value => fits(time, value, split))
            : 0;
        return { time, date, at: placed(time, date, split) };
    };
    const ways = [largestOf(false), ...(hours && lines.length ? [largestOf(true)] : [])].filter(
        (way): way is Centre => way !== undefined,
    );
    const best = ways.reduce<Centre | undefined>(
        (found, way) => (!found || way.time > found.time + 0.1 ? way : found),
        undefined,
    );
    return best && { centre: best, hours: hours && hoursFont };
}

/**
 * The ring with its lane, its measures and its centre, in a diameter with the lane.
 *
 * @param outer - The diameter of the ring with its lane.
 * @param input - The settings and the widths.
 * @param content - What it shows.
 * @param inside - Whether time and lines stand inside the ring (Hoch, Breit) or beside it (Quer).
 * @returns The ring, or `undefined` where it has no room.
 */
function ringOf(outer: number, input: DayRingInput, content: Content, inside: boolean): Ring | undefined {
    const ringScale = outer / RING_DESIGN;
    // The lane never narrows below its least width; in Mini, where nothing but the time is left to give way, the
    // Terminbögen go once it would.
    if (content.arcs && content.stage === 'mini' && LANE.width * ringScale < LANE.least) {
        return undefined;
    }
    const lane = content.arcs
        ? { width: Math.max(LANE.least, LANE.width * ringScale), gap: Math.max(LANE.leastGap, LANE.gap * ringScale) }
        : undefined;
    const diameter = Math.max(0, outer - (lane ? 2 * (lane.width + lane.gap) : 0));
    const measures = measuresOf(diameter);
    const legendScale = legendScaleOf(outer);
    const common = { outer, ...(lane && { lane }), ...measures, legendScale, beside: LEGEND.beside * legendScale };
    if (inside) {
        const found = centreOf(diameter, input, content);
        return (
            found && {
                ...common,
                fonts: {
                    time: found.centre.time,
                    date: found.centre.date,
                    sun: found.centre.date,
                    hours: found.hours || 0,
                },
                centre: found.centre.at,
                hours: found.hours !== false,
            }
        );
    }
    // Beside the time, the ring holds only its hours.
    const hoursFont = RING_FONTS.hours * measures.scale;
    const radius = diameter / 2 - measures.mark.reach - measures.band - measures.gap;
    const hours =
        content.hours &&
        hoursFont >= LEAST_TEXT &&
        radius > hoursFont * Math.max(input.textWidths.hours, TEXT_LINE) + measures.gap;
    return { ...common, fonts: { time: 0, date: 0, sun: 0, hours: hours ? hoursFont : 0 }, hours };
}

/**
 * Hoch: the ring with its lane, the legend below it.
 *
 * @param box - The box.
 * @param input - The settings and the widths.
 * @param content - What it shows.
 * @returns The ring, or `undefined` where it has no room.
 */
function hochOf(box: MeasuredBox, input: DayRingInput, content: Content): Ring | undefined {
    const below = content.legend ? LEGEND.above + content.legend * LEGEND.line : 0;
    const outer = Math.min(box.width, below ? ringAlong(box.height, below) : box.height);
    if (content.legend && legendWidthOf(input) * legendScaleOf(outer) > box.width) {
        return undefined;
    }
    return ringOf(outer, input, content, true);
}

/**
 * Breit: the ring with its lane, the legend on the right.
 *
 * @param box - The box.
 * @param input - The settings and the widths.
 * @param content - What it shows.
 * @returns The ring, or `undefined` where it has no room or there is no legend.
 */
function breitOf(box: MeasuredBox, input: DayRingInput, content: Content): Ring | undefined {
    if (!content.legend) {
        return undefined;
    }
    const outer = Math.min(box.height, ringAlong(box.width, LEGEND.beside + legendWidthOf(input)));
    if (content.legend * LEGEND.line * legendScaleOf(outer) > box.height) {
        return undefined;
    }
    return ringOf(outer, input, content, true);
}

/**
 * Quer: a small ring as high as the box; beside it in a row the time, the date over the sun line and the legend.
 *
 * @param box - The box.
 * @param input - The settings and the widths.
 * @param content - What it shows.
 * @returns The ring, or `undefined` where it has no room.
 */
function querOf(box: MeasuredBox, input: DayRingInput, content: Content): Ring | undefined {
    const ring = ringOf(box.height, input, content, false);
    if (!ring || content.legend * LEGEND.line * ring.legendScale > box.height) {
        return undefined;
    }
    const lines = linesOf(input, content);
    const timeEm = timeWidthOf(input, content.seconds);
    const legend = content.legend ? ring.beside + legendWidthOf(input) * ring.legendScale : 0;
    // The lines stand one over the other in the height.
    const highestDate = lines.length
        ? box.height / (lines.length * TEXT_LINE + (lines.length - 1) * RING.dateGap)
        : Infinity;
    const linesEm = Math.max(0, ...lines);
    const widthOf = (time: number, date: number): number =>
        ring.outer + ring.beside + time * timeEm + (lines.length ? ring.beside + date * linesEm : 0) + legend;
    const leastDate = lines.length ? LEAST_TEXT : 0;
    if (leastDate > highestDate) {
        return undefined;
    }
    const fits = (time: number, date: number): boolean =>
        time * TIME_LINE <= box.height && widthOf(time, date) <= box.width;
    if (!fits(LEAST_TIME, leastDate)) {
        return undefined;
    }
    const time = largestHolding(LEAST_TIME, box.height / TIME_LINE + 0.1, value => fits(value, leastDate));
    const date = lines.length
        ? largestHolding(leastDate, Math.min(time / TIME_OVER_DATE, highestDate), value => fits(time, value))
        : 0;
    return { ...ring, fonts: { ...ring.fonts, time, date, sun: date } };
}

/** The arrangements in the order a tie keeps. */
const ARRANGEMENTS: readonly [RingArrangement, typeof hochOf][] = [
    ['hoch', hochOf],
    ['breit', breitOf],
    ['quer', querOf],
];

/**
 * What the ring tries to show, the fullest first, in the order the spec leaves parts out, each with its stage.
 *
 * @param input - The settings.
 * @param open - Whether the open symbol stands beside the date.
 * @returns The tries.
 */
function triesOf(input: DayRingInput, open: boolean): Content[] {
    const { data, hasAppointments, hasPlace } = input;
    const phases = showsLightPhases(input);
    // The Ringmitte of the Lichtphasen holds the time and the phase alone.
    const date: DateForm = data.datumZeigen && !phases ? 'long' : false;
    // In the Lichtphasen the current one, whatever `sonnenzeitenZeigen` says.
    const sun = hasPlace && (phases || data.sonnenzeitenZeigen);
    const arcs = !phases && hasAppointments;
    const lines = legendLinesOf(input);
    const first = Math.min(lines, 1);
    const full: Content = {
        stage: 'voll',
        legend: lines,
        hours: true,
        date,
        sun,
        arcs,
        seconds: data.sekundenZeigen,
        open,
    };
    const voll = Array.from({ length: Math.max(lines, 1) }, (_line, index) => ({ ...full, legend: lines - index }));
    const withoutHours: Content = { ...full, stage: 'einfach', legend: first, hours: false };
    const withoutSun: Content = { ...withoutHours, sun: false };
    const withoutLegend: Content = { ...withoutSun, legend: 0 };
    const withoutDate: Content = { ...withoutLegend, stage: 'mini', date: false };
    const withoutArcs: Content = { ...withoutDate, arcs: false };
    return [
        ...voll,
        withoutHours,
        ...(sun ? [withoutSun] : []),
        ...(first ? [withoutLegend] : []),
        ...(date ? [{ ...withoutLegend, date: 'short' as const }, withoutDate] : []),
        ...(arcs ? [withoutArcs] : []),
        ...(data.sekundenZeigen ? [{ ...withoutArcs, seconds: false }] : []),
    ];
}

/**
 * The ring in a box, before it knows what it leaves out.
 *
 * @param box - The box the ring stands in.
 * @param input - The settings and the widths.
 * @param stage - The stage it is drawn in.
 * @param open - Whether the open symbol stands beside the date and takes room.
 * @returns The plan.
 */
function barePlanOf(box: MeasuredBox, input: DayRingInput, stage: SizeStage | undefined, open: boolean): BarePlan {
    const tries = triesOf(input, open).filter(content => stage !== 'einfach' || content.legend <= 1);
    for (const content of tries) {
        let best: { arrangement: RingArrangement; ring: Ring } | undefined;
        for (const [arrangement, ringIn] of ARRANGEMENTS) {
            const ring = ringIn(box, input, content);
            if (
                ring &&
                (!best ||
                    ring.diameter > best.ring.diameter + 0.1 ||
                    (ring.diameter > best.ring.diameter - 0.1 && ring.fonts.time > best.ring.fonts.time + 0.1))
            ) {
                best = { arrangement, ring };
            }
        }
        if (best) {
            const { hours, ...ring } = best.ring;
            const shown = { ...content, hours, open: content.open && !!content.date };
            return { arrangement: best.arrangement, stage: content.stage, ...ring, shown };
        }
    }
    // The time never goes: as large as the room inside the band allows.
    const content = { ...tries[tries.length - 1], legend: 0, hours: false, sun: false, date: false as const };
    const outer = Math.max(0, Math.min(box.width, box.height));
    const measures = measuresOf(outer);
    const radius = Math.max(0, outer / 2 - measures.mark.reach - measures.band - measures.gap);
    const time = (2 * radius * 0.9) / timeWidthOf(input, content.seconds);
    return {
        arrangement: 'hoch',
        stage: 'mini',
        outer,
        ...measures,
        fonts: { time, date: 0, sun: 0, hours: 0 },
        centre: { time: (-time * TIME_LINE) / 2, lines: (time * TIME_LINE) / 2 },
        beside: LEGEND.beside * legendScaleOf(outer),
        legendScale: legendScaleOf(outer),
        shown: { ...content, arcs: false, open: false },
    };
}

/** Whether two plans show the same, the open symbol aside. */
const showSame = (one: BarePlan, other: BarePlan): boolean =>
    one.arrangement === other.arrangement &&
    (['legend', 'hours', 'date', 'sun', 'arcs', 'seconds'] as const).every(
        part => one.shown[part] === other.shown[part],
    );

/**
 * The ring in a box. Where it leaves out something of the Zählliste, a tap opens the Mini-Dialog, and the open
 * symbol stands beside the date where it costs nothing the ring shows: without room for it the surface opens all the
 * same. It hangs on the box and the settings, never on the day.
 *
 * @param box - The box the ring stands in.
 * @param input - The settings and the widths.
 * @param stage - The stage it is drawn in: Einfach (also by `ansicht`) shortens the legend to one line.
 * @param inDialog - Whether it is drawn in its Mini-Dialog, which opens nothing.
 * @returns The plan.
 */
export function dayRingPlan(box: MeasuredBox, input: DayRingInput, stage?: SizeStage, inDialog = false): DayRingPlan {
    const bare = barePlanOf(box, input, stage, false);
    const leftOut = ringLeftOutOf(bare.shown, input);
    if (inDialog || !isWorthDialog(leftOut)) {
        return { ...bare, leftOut, opens: false };
    }
    const signed = barePlanOf(box, input, stage, true);
    return { ...(showSame(signed, bare) ? signed : bare), leftOut, opens: true };
}

/**
 * The height everything set up needs in the Mini-Dialog's area: the least in which the ring at the area's width shows
 * all of its Zählliste. Where the width keeps it from that, the area's.
 *
 * @param area - The dialog's area.
 * @param input - The settings and the widths.
 * @returns The height in px.
 */
export function dayRingDialogHeight(area: MeasuredBox, input: DayRingInput): number {
    const showsAll = (height: number): boolean =>
        !isWorthDialog(dayRingPlan({ width: area.width, height }, input, 'voll', true).leftOut);
    let [low, high] = [area.height, Math.max(area.height, 4096)];
    if (showsAll(low) || !showsAll(high)) {
        return area.height;
    }
    while (high - low > 1) {
        const middle = (low + high) / 2;
        if (showsAll(middle)) {
            high = middle;
        } else {
            low = middle;
        }
    }
    return Math.ceil(high);
}

/**
 * The stage of the ring in a box: Voll while only the legend gives way, Einfach while the date stands, else the
 * tile.
 *
 * @param box - The box.
 * @param input - The settings and the widths.
 * @returns The stage.
 */
export const dayRingStage: SizeRule<DayRingInput> = (box, input): SizeStage => dayRingPlan(box, input).stage;

/**
 * The settings of the Start-Anordnung: the defaults — three appointments, sunrise and sunset, the date in full —
 * with a Terminquelle and a Standort, the time with AM and PM. Without a Terminquelle the widget keeps the size.
 */
const START_SETTINGS: DayRingSettings = {
    data: readDayRingData({}),
    lang: 'en',
    hasPlace: true,
    hasAppointments: true,
};

/** With fixed widths: nothing can be measured while the widget types load. */
const START: DayRingInput = {
    ...START_SETTINGS,
    textWidths: fixedTextWidths(dayRingTexts(START_SETTINGS)),
    placeHolds: true,
};

/**
 * Whether a box shows the Start-Anordnung: Hoch in Voll, with every line of the legend, the Terminbögen, the hours,
 * the sun line and the date in full.
 *
 * @param box - The box.
 * @returns Whether it does.
 */
function showsStart(box: MeasuredBox): boolean {
    const { arrangement, stage, shown } = dayRingPlan(box, START);
    return (
        arrangement === 'hoch' &&
        stage === 'voll' &&
        shown.legend === legendLinesOf(START) &&
        shown.arcs &&
        shown.hours &&
        shown.sun &&
        shown.date === 'long'
    );
}

/**
 * The box of Hoch around a ring with its lane: as wide as the ring or the legend, as high as both.
 *
 * @param outer - The diameter of the ring with its lane.
 * @returns The box.
 */
function hochBoxOf(outer: number): MeasuredBox {
    const lines = legendLinesOf(START);
    const legendScale = legendScaleOf(outer);
    return {
        width: Math.max(outer, legendWidthOf(START) * legendScale),
        height: outer + (LEGEND.above + lines * LEGEND.line) * legendScale,
    };
}

/**
 * The least box that shows the Start-Anordnung, to a hundredth of a px of the ring.
 *
 * @returns The box.
 */
function leastStartBox(): MeasuredBox {
    let low = 0;
    let high = 4096;
    while (high - low > 0.01) {
        const middle = (low + high) / 2;
        if (showsStart(hochBoxOf(middle))) {
            high = middle;
        } else {
            low = middle;
        }
    }
    return hochBoxOf(high);
}

/** The Start-Anordnung — Hoch in Voll with three appointments, the sun line and the full date — with the start size. */
export const DAY_RING_START = startArrangementOf({
    least: leastStartBox(),
    stage: box => dayRingStage(box, START),
    shows: showsStart,
});

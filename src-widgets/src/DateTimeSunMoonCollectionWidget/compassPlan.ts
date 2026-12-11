/**
 * The plan of the Darstellung Kompass: how the diagram and its Kennzeilen lie in a box, how large they are and what is
 * left out.
 *
 * @module DateTimeSunMoonCollectionWidget/compassPlan
 * @remarks
 * Laid out as the Darstellung Mond lays out its picture (`moonPlan`): the diagram is the main display, never left out,
 * and takes the room the lines leave. Breit puts the lines on the left, Hoch below; of those that show the most the
 * one with the larger diagram wins, Breit on a tie. What has no room goes from the back: sunrise and sunset (the end of
 * Voll), the sides in the sun, the height and the azimuth (the end of Einfach); where the sun stands goes only in the
 * tile, which shows a small diagram beside it. Without a Standort nothing is left out: there is nothing to show but
 * the Platzhinweis. Counted with the widest texts of the settings, never with the sun of the moment: the size never
 * follows the sky. Pure; all sizes in px.
 */
import { leastScale } from '../lib/widgetFamily/scaleRule';
import {
    arrangementHolds,
    boxStage,
    chooseArrangement,
    type Arrangement,
    type TextWidths,
} from '../lib/widgetFamily/stageChoice';
import type { MeasuredBox, SizeRule, SizeStage } from '../lib/widgetFamily/stageRule';
import { COMPASS_FONTS, COMPASS_LINES, SUN_TIMES_LINE, type CompassWidthName } from './compassTexts';
import type { MoonSettings } from './moonPlan';

/**
 * The measures at Maßstab 1, in px: the least diagram, the gap between diagram and lines, between where the sun stands
 * and its height, and above the sides in the sun.
 */
export const COMPASS = { picture: 176, gap: 16, whereGap: 4, blockGap: 10 } as const;

/** The tile at every size, in px: its text, the gap between diagram and text, the least diagram beside a text. */
export const COMPASS_TILE = { font: 13, gap: 8, least: 24 } as const;

/** The least Maßstab: no line below 11 px. */
const LEAST = leastScale({ controls: [], texts: Object.values(COMPASS_FONTS) });

/** How the diagram and its lines lie: side by side, one above the other, or as the tile. */
export type CompassArrangement = 'breit' | 'hoch' | 'kachel';

/** What the plan reads: the settings and the widths of the texts in em. */
export interface CompassInput extends MoonSettings {
    readonly textWidths: TextWidths<CompassWidthName>;
    /** Whether the Standort holds: without one there is nothing to show, so nothing is left out. */
    readonly placeHolds: boolean;
}

/** What the lines show beside the diagram. */
export interface CompassShown {
    /** Where the sun stands. */
    readonly where: boolean;
    /** Its height and azimuth. */
    readonly position: boolean;
    /** The sides in the sun. */
    readonly sides: boolean;
    /** Sunrise and sunset with their directions. */
    readonly sunTimes: boolean;
}

/** What is set up and has no room. */
export type CompassLeftOut = CompassShown;

/** The Darstellung Kompass in a box. */
export interface CompassPlan {
    readonly arrangement: CompassArrangement;
    /** The Maßstab of the lines; in the tile 1. */
    readonly scale: number;
    /** The width of the diagram, in px. */
    readonly picture: number;
    readonly shown: CompassShown;
    readonly leftOut: CompassLeftOut;
}

/** An arrangement with a content, as the shared choice takes it. */
interface Candidate extends Arrangement {
    readonly name: Exclude<CompassArrangement, 'kachel'>;
    readonly shown: CompassShown;
}

/** One line: its width, its height, and the gap above it. */
interface Line {
    readonly width: number;
    readonly height: number;
    readonly gap: number;
}

/**
 * The width of the line of sunrise and sunset in em: two times with their arrows and directions, or the name of the
 * polar day or night.
 *
 * @param widths - The widths of the texts.
 * @returns The width in em.
 */
function timesWidthOf(widths: TextWidths<CompassWidthName>): number {
    const { arrow, angleGap, gap } = SUN_TIMES_LINE;
    const turn = arrow + widths.moonTime + angleGap + widths.sunAngle;
    return Math.max(2 * turn + gap, widths.polar);
}

/** The lines of a content at a Maßstab, from the top. */
function linesOf(shown: CompassShown, widths: TextWidths<CompassWidthName>, scale: number): Line[] {
    const where = COMPASS_FONTS.where * scale;
    const line = COMPASS_FONTS.line * scale;
    const height = line * COMPASS_LINES.line;
    const head = [
        ...(shown.where ? [{ width: widths.where * where, height: where * COMPASS_LINES.where }] : []),
        ...(shown.position ? [{ width: widths.position * line, height }] : []),
    ].map((one, index) => ({ ...one, gap: index > 0 ? COMPASS.whereGap * scale : 0 }));
    const block = [
        ...(shown.sides ? [widths.sides * line] : []),
        ...(shown.sunTimes ? [timesWidthOf(widths) * line] : []),
    ].map((width, index) => ({ width, height, gap: index === 0 && head.length > 0 ? COMPASS.blockGap * scale : 0 }));
    return [...head, ...block];
}

/** The size of the lines together. */
const linesBox = (lines: readonly Line[]): MeasuredBox => ({
    width: Math.max(0, ...lines.map(line => line.width)),
    height: lines.reduce((sum, line) => sum + line.gap + line.height, 0),
});

/** What an arrangement needs at a Maßstab with its least diagram. */
function needOf(
    name: Candidate['name'],
    shown: CompassShown,
    widths: TextWidths<CompassWidthName>,
    scale: number,
): MeasuredBox {
    const lines = linesBox(linesOf(shown, widths, scale));
    const picture = COMPASS.picture * scale;
    const gap = lines.height > 0 ? COMPASS.gap * scale : 0;
    return name === 'breit'
        ? { width: lines.width + gap + picture, height: Math.max(lines.height, picture) }
        : { width: Math.max(lines.width, picture), height: picture + gap + lines.height };
}

const candidate = (name: Candidate['name'], shown: CompassShown, input: CompassInput): Candidate => ({
    name,
    shown,
    least: LEAST,
    need: scale => needOf(name, shown, input.textWidths, scale),
});

/** The diagram an arrangement draws at a Maßstab in a box: as large as the lines leave room. */
function pictureOf({ name, shown }: Candidate, scale: number, box: MeasuredBox, input: CompassInput): number {
    const lines = linesBox(linesOf(shown, input.textWidths, scale));
    const gap = lines.height > 0 ? COMPASS.gap * scale : 0;
    const room =
        name === 'breit'
            ? Math.min(box.height, box.width - lines.width - gap)
            : Math.min(box.width, box.height - lines.height - gap);
    return Math.max(0, room);
}

/** Everything: where the sun stands, its height and azimuth, the sides in the sun, sunrise and sunset. */
const EVERYTHING: CompassShown = { where: true, position: true, sides: true, sunTimes: true };

/** Nothing beside the diagram. */
const DIAGRAM_ALONE: CompassShown = { where: false, position: false, sides: false, sunTimes: false };

/** What each drawn stage may show, the fullest first. */
const CONTENTS: Record<'voll' | 'einfach', CompassShown[]> = {
    voll: [EVERYTHING, { ...EVERYTHING, sunTimes: false }],
    einfach: [
        { ...DIAGRAM_ALONE, where: true, position: true },
        { ...DIAGRAM_ALONE, where: true },
    ],
};

/** The arrangements of the contents in ranks: both arrangements of each content. */
const ranksOf = (contents: readonly CompassShown[], input: CompassInput): Candidate[][] =>
    contents.map(shown => [candidate('breit', shown, input), candidate('hoch', shown, input)]);

/**
 * The stage of a box: Voll while it holds everything but sunrise and sunset, Einfach while it holds where the sun
 * stands beside the diagram.
 */
export const compassStage: SizeRule<CompassInput> = (box, input) =>
    boxStage({ voll: ranksOf(CONTENTS.voll, input).flat(), einfach: ranksOf(CONTENTS.einfach, input).flat() }, box);

/**
 * What is left out of what is set up; without a Standort nothing.
 *
 * @param shown - What it shows.
 * @param input - The settings.
 * @returns What is missing.
 */
export const compassLeftOutOf = (shown: CompassShown, input: CompassInput): CompassLeftOut => ({
    where: input.placeHolds && !shown.where,
    position: input.placeHolds && !shown.position,
    sides: input.placeHolds && !shown.sides,
    sunTimes: input.placeHolds && !shown.sunTimes,
});

/**
 * The tile: a small diagram with where the sun stands beside it, as long as both have room; else the diagram alone.
 *
 * @param box - The box of the tile.
 * @param input - The settings.
 * @returns The plan.
 */
function tilePlan(box: MeasuredBox, input: CompassInput): CompassPlan {
    const text = input.textWidths.where * COMPASS_TILE.font;
    const beside = Math.min(box.height, box.width - COMPASS_TILE.gap - text);
    const hasWhere = beside >= COMPASS_TILE.least && box.height >= COMPASS_TILE.font * COMPASS_LINES.where;
    const shown = hasWhere ? { ...DIAGRAM_ALONE, where: true } : DIAGRAM_ALONE;
    return {
        arrangement: 'kachel',
        scale: 1,
        picture: Math.max(0, hasWhere ? beside : Math.min(box.width, box.height)),
        shown,
        leftOut: compassLeftOutOf(shown, input),
    };
}

/**
 * How the Darstellung Kompass lies in a box.
 *
 * @param stage - The stage it is drawn in; `mini`: the tile; `dialog`: everything, in the Mini-Dialog.
 * @param box - The box.
 * @param input - The settings and the widths of the texts.
 * @returns The plan; in a box too small for the stage the diagram alone.
 */
export function compassPlan(stage: SizeStage | 'dialog', box: MeasuredBox, input: CompassInput): CompassPlan {
    if (stage === 'mini') {
        return tilePlan(box, input);
    }
    const ranks = ranksOf(stage === 'dialog' ? [EVERYTHING] : CONTENTS[stage], input);
    const floor = candidate('hoch', DIAGRAM_ALONE, input);
    const { arrangement, scale } = chooseArrangement(ranks, box, floor, {
        compareBy: choice => pictureOf(choice.arrangement, choice.scale, box, input),
    });
    return {
        arrangement: arrangement.name,
        scale,
        picture: arrangement === floor ? Math.min(box.width, box.height) : pictureOf(arrangement, scale, box, input),
        shown: arrangement.shown,
        leftOut: compassLeftOutOf(arrangement.shown, input),
    };
}

/**
 * The height everything needs in the Mini-Dialog: the lower of the arrangements that are not too wide for it.
 *
 * @param area - The area of the dialog.
 * @param input - The settings and the widths of the texts.
 * @returns The height in px.
 */
export function compassDialogHeight(area: MeasuredBox, input: CompassInput): number {
    const box = { width: area.width, height: Infinity };
    const heights = ranksOf([EVERYTHING], input)
        .flat()
        .filter(one => arrangementHolds(one, box))
        .map(one => one.need(one.least, box).height);
    return heights.length > 0 ? Math.min(...heights) : 0;
}

/**
 * The plan of the Darstellung Kompass: how the diagram and its Kennzeilen lie in a box, how large they are and what is
 * left out.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/compassPlan
 * @remarks
 * Laid out as the Darstellung Mond lays out its picture (`pictureWithLines`): the diagram is the main display, never
 * left out, and takes the room the lines leave. Breit puts the lines on the left, Hoch below; of those that show the
 * most the one with the larger diagram wins, Breit on a tie. What has no room goes from the back: sunrise and sunset
 * (the end of Voll), the sides in the sun, the height and the azimuth (the end of Einfach); where the sun stands goes
 * only in the tile, which shows a small diagram beside it. Without a Standort nothing is left out: there is nothing to
 * show but the Platzhinweis. Counted with the widest texts of the settings, never with the sun of the moment: the size
 * never follows the sky. Pure; all sizes in px.
 */
import { leastScale } from '@/widgets/families/shared/scaleRule';
import { boxStage, type TextWidths } from '@/widgets/families/shared/stageChoice';
import type { MeasuredBox, SizeRule, SizeStage } from '@/widgets/families/shared/stageRule';
import { COMPASS_FONTS, COMPASS_LINES, SUN_TIMES_LINE, type CompassWidthName } from './compassTexts';
import {
    choosePicture,
    dialogHeightOf,
    pictureRanks,
    pictureTile,
    type KennLine,
    type PictureCandidate,
    type PictureLayout,
} from './pictureWithLines';
import type { SunMoonSettings } from './sunMoonSettings';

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
export interface CompassInput extends SunMoonSettings {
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

/**
 * The width of the line of sunrise and sunset in em: two times with their arrows and directions, or the name of the
 * polar day or night.
 *
 * @param widths - The widths of the texts.
 * @returns The width in em.
 */
function timesWidthOf(widths: TextWidths<CompassWidthName>): number {
    const { arrow, angleGap, gap } = SUN_TIMES_LINE;
    const turn = arrow + widths.time + angleGap + widths.sunAngle;
    return Math.max(2 * turn + gap, widths.polar);
}

/** The lines of a content at a Maßstab, from the top. */
function linesOf(shown: CompassShown, widths: TextWidths<CompassWidthName>, scale: number): KennLine[] {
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

/** The diagram with its lines, for the texts of the settings. */
const layoutOf = (input: CompassInput): PictureLayout<CompassShown> => ({
    measures: COMPASS,
    least: LEAST,
    linesOf: (shown, scale) => linesOf(shown, input.textWidths, scale),
});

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
const ranksOf = (contents: readonly CompassShown[], input: CompassInput): PictureCandidate<CompassShown>[][] =>
    pictureRanks(layoutOf(input), contents);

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
    const { hasText, picture } = pictureTile(box, COMPASS_TILE, input.textWidths.where, COMPASS_LINES.where);
    const shown = hasText ? { ...DIAGRAM_ALONE, where: true } : DIAGRAM_ALONE;
    return { arrangement: 'kachel', scale: 1, picture, shown, leftOut: compassLeftOutOf(shown, input) };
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
    const { arrangement, scale, picture, shown } = choosePicture(layoutOf(input), ranks, box, DIAGRAM_ALONE);
    return { arrangement, scale, picture, shown, leftOut: compassLeftOutOf(shown, input) };
}

/**
 * The height everything needs in the Mini-Dialog: the lower of the arrangements that are not too wide for it.
 *
 * @param area - The area of the dialog.
 * @param input - The settings and the widths of the texts.
 * @returns The height in px.
 */
export const compassDialogHeight = (area: MeasuredBox, input: CompassInput): number =>
    dialogHeightOf(ranksOf([EVERYTHING], input).flat(), area.width);

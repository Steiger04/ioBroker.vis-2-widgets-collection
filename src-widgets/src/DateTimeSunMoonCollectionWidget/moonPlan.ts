/**
 * The plan of the Darstellung Mond: how the Mondbild and its Kennzeilen lie in a box, how large they are and what is
 * left out.
 *
 * @module DateTimeSunMoonCollectionWidget/moonPlan
 * @remarks
 * The Mondbild is the main display: it is never left out and takes the room the lines leave. Two arrangements: Breit
 * (the lines on the left, the picture on the right) and Hoch (the picture above, the lines below); of those that show
 * the most the one with the larger picture wins, Breit on a tie. What has no room goes from the back: the next full
 * and new moon, the later first (down to one: the end of Voll), moonrise and moonset, the light and the age (the end
 * of Einfach); the phase name goes only in the tile, which shows a small picture beside it. Counted with the widest
 * texts of the settings, never with the moon of the day: the size never follows the sky. Pure; all sizes in px.
 */
import { fixedTextWidths } from '../lib/datetime/textWidths';
import type { TimeAndDateSettings } from '../lib/datetime/timeAndDate';
import { readSunMoonData, type SunMoonData } from '../lib/datetime/sunMoonFields';
import { leastScale } from '../lib/widgetFamily/scaleRule';
import {
    arrangementHolds,
    arrangementLeastBox,
    boxStage,
    chooseArrangement,
    type Arrangement,
    type TextWidths,
} from '../lib/widgetFamily/stageChoice';
import type { MeasuredBox, SizeRule, SizeStage } from '../lib/widgetFamily/stageRule';
import { startArrangementOf } from '../lib/widgetFamily/startArrangement';
import { MOON_FONTS, MOON_LINES, TIMES_LINE, moonTexts, type MoonText } from './moonTexts';

/**
 * The measures at Maßstab 1, in px: the least picture, the gap between picture and lines, between the phase name and
 * the light, and above moonrise, moonset and the next phases.
 */
export const MOON = { picture: 176, gap: 16, nameGap: 4, blockGap: 10 } as const;

/** The tile at every size, in px: its texts, the gap between picture and name, the least picture beside a name. */
export const MOON_TILE = { font: 13, gap: 8, least: 16 } as const;

/** How many next phases there are: the next full and the next new moon. */
export const NEXT_PHASES = 2;

/** The least Maßstab: no line below 11 px. */
const LEAST = leastScale({ controls: [], texts: [MOON_FONTS.line, MOON_FONTS.name] });

/** How the picture and its lines lie: side by side, one above the other, or as the tile. */
export type MoonArrangement = 'breit' | 'hoch' | 'kachel';

/** What the Darstellung Mond writes and shows by. */
export interface MoonSettings extends TimeAndDateSettings {
    readonly data: SunMoonData;
    /**
     * Whether a Standort is set, at the widget or in ioBroker: only then moonrise and moonset have room. It is set while
     * one at the widget is awaited or cannot be used, so the size never follows the place.
     */
    readonly hasPlace: boolean;
}

/** What the plan reads: the settings and the widths of the texts in em. */
export interface MoonInput extends MoonSettings {
    readonly textWidths: TextWidths<MoonText>;
    /** Whether the Standort holds: only then moonrise and moonset count for the Mini-Dialog. */
    readonly placeHolds: boolean;
}

/** What the lines show beside the picture. */
export interface MoonShown {
    readonly name: boolean;
    /** The light and the age. */
    readonly light: boolean;
    /** Moonrise and moonset. */
    readonly times: boolean;
    /** How many of the next full and new moon. */
    readonly phases: number;
}

/** What is set up and has no room; nothing that is not set up. */
export interface MoonLeftOut {
    readonly name: boolean;
    readonly light: boolean;
    readonly times: boolean;
    /** How many of the next phases. */
    readonly phases: number;
}

/** The parts of what is left out: each counts for the Mini-Dialog. */
export const MOON_PARTS = { name: 'content', light: 'content', times: 'content', phases: 'content' } as const;

/** The Darstellung Mond in a box. */
export interface MoonPlan {
    readonly arrangement: MoonArrangement;
    /** The Maßstab of the lines; in the tile 1. */
    readonly scale: number;
    /** The width of the picture, in px. */
    readonly picture: number;
    /** The width the lines take; nothing beside the picture without them. */
    readonly lines: number;
    readonly shown: MoonShown;
    readonly leftOut: MoonLeftOut;
}

/** An arrangement with a content, as the shared choice takes it. */
interface Candidate extends Arrangement {
    readonly name: Exclude<MoonArrangement, 'kachel'>;
    readonly shown: MoonShown;
}

/** One line: its width, its height, and the gap above it. */
interface Line {
    readonly width: number;
    readonly height: number;
    readonly gap: number;
}

/**
 * The width of the line of moonrise and moonset in em: two times with their arrows, a time and the word for none, or
 * the words for a day it stays up or down.
 *
 * @param widths - The widths of the texts.
 * @returns The width in em.
 */
function timesWidthOf(widths: TextWidths<MoonText>): number {
    const { arrow, gap } = TIMES_LINE;
    const time = arrow + widths.moonTime;
    return Math.max(2 * time + gap, time + gap + widths.noMoonTime, widths.allDay);
}

/**
 * The lines of a content at a Maßstab, from the top.
 *
 * @param shown - What they show.
 * @param widths - The widths of the texts.
 * @param scale - The Maßstab.
 * @returns The lines.
 */
function linesOf(shown: MoonShown, widths: TextWidths<MoonText>, scale: number): Line[] {
    const name = MOON_FONTS.name * scale;
    const line = MOON_FONTS.line * scale;
    const head = [
        ...(shown.name ? [{ width: widths.name * name, height: name * MOON_LINES.name }] : []),
        ...(shown.light ? [{ width: widths.light * line, height: line * MOON_LINES.line }] : []),
    ].map((one, index) => ({ ...one, gap: index > 0 ? MOON.nameGap * scale : 0 }));
    const phase = (widths.phaseWord + TIMES_LINE.phaseGap + widths.phaseDate) * line;
    const block = [
        ...(shown.times ? [timesWidthOf(widths) * line] : []),
        ...Array.from({ length: shown.phases }, () => phase),
    ].map((width, index) => ({
        width,
        height: line * MOON_LINES.line,
        gap: index === 0 && head.length > 0 ? MOON.blockGap * scale : 0,
    }));
    return [...head, ...block];
}

/** The size of the lines together: the widest and all of them one below the other. */
const linesBox = (lines: readonly Line[]): MeasuredBox => ({
    width: Math.max(0, ...lines.map(line => line.width)),
    height: lines.reduce((sum, line) => sum + line.gap + line.height, 0),
});

/** What an arrangement needs at a Maßstab with its least picture. */
function needOf(name: Candidate['name'], shown: MoonShown, widths: TextWidths<MoonText>, scale: number): MeasuredBox {
    const lines = linesBox(linesOf(shown, widths, scale));
    const picture = MOON.picture * scale;
    const gap = lines.height > 0 ? MOON.gap * scale : 0;
    return name === 'breit'
        ? { width: lines.width + gap + picture, height: Math.max(lines.height, picture) }
        : { width: Math.max(lines.width, picture), height: picture + gap + lines.height };
}

const candidate = (name: Candidate['name'], shown: MoonShown, input: MoonInput): Candidate => ({
    name,
    shown,
    least: LEAST,
    need: scale => needOf(name, shown, input.textWidths, scale),
});

/** The picture an arrangement draws at a Maßstab in a box: as large as the lines leave room. */
function pictureOf({ name, shown }: Candidate, scale: number, box: MeasuredBox, input: MoonInput): number {
    const lines = linesBox(linesOf(shown, input.textWidths, scale));
    const gap = lines.height > 0 ? MOON.gap * scale : 0;
    const room =
        name === 'breit'
            ? Math.min(box.height, box.width - lines.width - gap)
            : Math.min(box.width, box.height - lines.height - gap);
    return Math.max(0, room);
}

/**
 * Everything that is set up: the phase name, the light, moonrise and moonset where a Standort is set, the next full and
 * new moon.
 *
 * @param input - The settings.
 * @returns The content.
 */
export const everythingOf = (input: MoonSettings): MoonShown => ({
    name: true,
    light: true,
    times: input.hasPlace,
    phases: NEXT_PHASES,
});

/** What each drawn stage may show, the fullest first. */
function contentsOf(input: MoonInput): Record<'voll' | 'einfach', MoonShown[]> {
    const everything = everythingOf(input);
    return {
        // Voll ends with one of the next phases.
        voll: [everything, { ...everything, phases: 1 }],
        einfach: [
            { ...everything, phases: 0 },
            { ...everything, times: false, phases: 0 },
            { name: true, light: false, times: false, phases: 0 },
        ],
    };
}

/** The arrangements of the contents in ranks: both arrangements of each content. */
const ranksOf = (contents: readonly MoonShown[], input: MoonInput): Candidate[][] =>
    contents.map(shown => [candidate('breit', shown, input), candidate('hoch', shown, input)]);

/**
 * The stage of a box: Voll while it holds everything but the later of the next phases, Einfach while it holds the
 * phase name beside the picture.
 */
export const moonStage: SizeRule<MoonInput> = (box, input) => {
    const { voll, einfach } = contentsOf(input);
    return boxStage({ voll: ranksOf(voll, input).flat(), einfach: ranksOf(einfach, input).flat() }, box);
};

/**
 * What is left out of what is set up.
 *
 * @param shown - What it shows.
 * @param input - The settings.
 * @returns What is missing.
 */
export function moonLeftOutOf(shown: MoonShown, input: MoonInput): MoonLeftOut {
    return {
        name: !shown.name,
        light: !shown.light,
        times: input.placeHolds && !shown.times,
        phases: NEXT_PHASES - shown.phases,
    };
}

/** Nothing beside the picture. */
const PICTURE_ALONE: MoonShown = { name: false, light: false, times: false, phases: 0 };

/**
 * The tile: a small picture with the phase name beside it, as long as both have room; else the picture alone.
 *
 * @param box - The box of the tile.
 * @param input - The settings.
 * @returns The plan.
 */
function tilePlan(box: MeasuredBox, input: MoonInput): MoonPlan {
    const name = input.textWidths.name * MOON_TILE.font;
    const beside = Math.min(box.height, box.width - MOON_TILE.gap - name);
    const hasName = beside >= MOON_TILE.least && box.height >= MOON_TILE.font * MOON_LINES.name;
    const shown = hasName ? { ...PICTURE_ALONE, name: true } : PICTURE_ALONE;
    return {
        arrangement: 'kachel',
        scale: 1,
        picture: Math.max(0, hasName ? beside : Math.min(box.width, box.height)),
        lines: hasName ? name : 0,
        shown,
        leftOut: moonLeftOutOf(shown, input),
    };
}

/**
 * How the Darstellung Mond lies in a box.
 *
 * @param stage - The stage it is drawn in; `mini`: the tile; `dialog`: everything, in the Mini-Dialog.
 * @param box - The box.
 * @param input - The settings and the widths of the texts.
 * @returns The plan; in a box too small for the stage the picture alone.
 */
export function moonPlan(stage: SizeStage | 'dialog', box: MeasuredBox, input: MoonInput): MoonPlan {
    if (stage === 'mini') {
        return tilePlan(box, input);
    }
    const contents = contentsOf(input);
    const ranks = ranksOf(stage === 'dialog' ? [everythingOf(input)] : contents[stage], input);
    const floor = candidate('hoch', PICTURE_ALONE, input);
    const { arrangement, scale } = chooseArrangement(ranks, box, floor, {
        compareBy: choice => pictureOf(choice.arrangement, choice.scale, box, input),
    });
    const lines = linesBox(linesOf(arrangement.shown, input.textWidths, scale));
    return {
        arrangement: arrangement.name,
        scale,
        picture: arrangement === floor ? Math.min(box.width, box.height) : pictureOf(arrangement, scale, box, input),
        lines: lines.width,
        shown: arrangement.shown,
        leftOut: moonLeftOutOf(arrangement.shown, input),
    };
}

/**
 * The height everything needs in the Mini-Dialog: the lower of the arrangements that are not too wide for it.
 *
 * @param area - The area of the dialog.
 * @param area.width - Its width.
 * @param input - The settings and the widths of the texts.
 * @returns The height in px.
 */
export function moonDialogHeight({ width }: MeasuredBox, input: MoonInput): number {
    const box = { width, height: Infinity };
    const heights = ranksOf([everythingOf(input)], input)
        .flat()
        .filter(one => arrangementHolds(one, box))
        .map(one => one.need(one.least, box).height);
    return heights.length > 0 ? Math.min(...heights) : 0;
}

/** The settings of the Start-Anordnung: everything, with a Standort, in the language where it is the longest. */
const START_SETTINGS: MoonSettings = { data: readSunMoonData({}), lang: 'en', hasPlace: true };

/** With fixed widths: nothing can be measured while the widget types load. */
const START: MoonInput = {
    ...START_SETTINGS,
    textWidths: fixedTextWidths(moonTexts(START_SETTINGS)),
    placeHolds: true,
};

/** Whether a box shows everything in Breit. */
function showsEverything(box: MeasuredBox): boolean {
    const { arrangement, shown } = moonPlan('voll', box, START);
    const everything = everythingOf(START);
    return (
        moonStage(box, START) === 'voll' &&
        arrangement === 'breit' &&
        (Object.keys(everything) as (keyof MoonShown)[]).every(part => shown[part] === everything[part])
    );
}

/** The Start-Anordnung — Breit in Voll, everything shown — with the start size and the Mini-Dialog's size. */
export const MOON_START = startArrangementOf({
    least: arrangementLeastBox(candidate('breit', everythingOf(START), START)),
    stage: box => moonStage(box, START),
    shows: showsEverything,
});

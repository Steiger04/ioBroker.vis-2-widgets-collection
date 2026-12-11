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
 * texts of the settings, never with the moon of the day: the size never follows the sky. The picture and its lines lie
 * as every picture with Kennzeilen (`pictureWithLines`). Pure; all sizes in px.
 */
import { fixedTextWidths } from '../lib/datetime/textWidths';
import type { TimeAndDateSettings } from '../lib/datetime/timeAndDate';
import { readSunMoonData, type SunMoonData } from '../lib/datetime/sunMoonFields';
import { leastScale } from '../lib/widgetFamily/scaleRule';
import { arrangementLeastBox, boxStage, type TextWidths } from '../lib/widgetFamily/stageChoice';
import type { MeasuredBox, SizeRule, SizeStage } from '../lib/widgetFamily/stageRule';
import { startArrangementOf } from '../lib/widgetFamily/startArrangement';
import { MOON_FONTS, MOON_LINES, TIMES_LINE, moonTexts, type MoonText } from './moonTexts';
import {
    choosePicture,
    dialogHeightOf,
    pictureCandidate,
    pictureRanks,
    pictureTile,
    type KennLine,
    type PictureCandidate,
    type PictureLayout,
} from './pictureWithLines';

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
function linesOf(shown: MoonShown, widths: TextWidths<MoonText>, scale: number): KennLine[] {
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

/** The picture with its lines, for the texts of the settings. */
const layoutOf = (input: MoonInput): PictureLayout<MoonShown> => ({
    measures: MOON,
    least: LEAST,
    linesOf: (shown, scale) => linesOf(shown, input.textWidths, scale),
});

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
const ranksOf = (contents: readonly MoonShown[], input: MoonInput): PictureCandidate<MoonShown>[][] =>
    pictureRanks(layoutOf(input), contents);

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
    const { hasText, picture, text } = pictureTile(box, MOON_TILE, input.textWidths.name, MOON_LINES.name);
    const shown = hasText ? { ...PICTURE_ALONE, name: true } : PICTURE_ALONE;
    return { arrangement: 'kachel', scale: 1, picture, lines: text, shown, leftOut: moonLeftOutOf(shown, input) };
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
    const choice = choosePicture(layoutOf(input), ranks, box, PICTURE_ALONE);
    return { ...choice, leftOut: moonLeftOutOf(choice.shown, input) };
}

/**
 * The height everything needs in the Mini-Dialog: the lower of the arrangements that are not too wide for it.
 *
 * @param area - The area of the dialog.
 * @param area.width - Its width.
 * @param input - The settings and the widths of the texts.
 * @returns The height in px.
 */
export const moonDialogHeight = ({ width }: MeasuredBox, input: MoonInput): number =>
    dialogHeightOf(ranksOf([everythingOf(input)], input).flat(), width);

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
    least: arrangementLeastBox(pictureCandidate(layoutOf(START), 'breit', everythingOf(START))),
    stage: box => moonStage(box, START),
    shows: showsEverything,
});

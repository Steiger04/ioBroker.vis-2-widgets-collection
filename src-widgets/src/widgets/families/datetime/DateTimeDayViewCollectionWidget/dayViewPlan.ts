/**
 * The plan of the Tagesblick: its one size source (ADR-0122). From the box, the settings and the widths of its texts to
 * the size stage, what it shows, the arrangement and the sizes it is drawn in, and its start size; pure, it measures
 * nothing.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewPlan
 * @remarks
 * First the content, then the size: of what a stage may show (`dayViewContents`) the fullest that one of the
 * arrangements (`dayViewArrangements`) holds at its least Maßstab; of those that hold it the one with the largest
 * time of day. It is drawn at the largest Maßstab the box holds — there is no upper end —, and the time fills what
 * is left.
 */
import { showsLess, type LeavingOut } from '@/widgets/families/datetime/shared/leftOutReasons';
import { fixedTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import {
    arrangementHolds,
    arrangementLeastBox,
    boxStage,
    chooseArrangement,
    type Arrangement,
} from '@/widgets/families/shared/stageChoice';
import type { MeasuredBox, SizeRule, SizeStage } from '@/widgets/families/shared/stageRule';
import { startArrangementOf } from '@/widgets/families/shared/startArrangement';

import { readDayViewData } from './dayViewFields';
import {
    ARRANGEMENTS,
    arrangementNeed,
    columnGap,
    columnHeight,
    columnWidths,
    columnsOf,
    fillingTime,
    leastScaleOf,
    worthOf,
    type ArrangedContent,
    type ArrangementName,
    type PlacedColumn,
} from './dayViewArrangements';
import { TIME_ALONE, contentsOf, dialogFormsOf, everythingOf, formsOf, wholeOf } from './dayViewContents';
import { DAY_VIEW_PARTS, leftOutOf, type LeftOut } from './dayViewLeftOut';
import type { Area, Content, DayViewInput, DayViewSettings, PartNeed } from './dayViewPart';
import { dayViewTexts } from './dayViewTexts';
import { dateNeed, withShortPattern } from './dateNeed';
import { appointmentsNeed } from './appointmentsNeed';
import { sunNeed } from './sunNeed';

/** An arrangement with a content, as the shared choice takes it. */
interface Candidate extends Arrangement, ArrangedContent {}

const candidate = (name: ArrangementName, shown: Content, input: DayViewInput): Candidate => {
    const arranged = { name, shown, input };
    return { ...arranged, least: leastScaleOf(shown), need: (scale, box) => arrangementNeed(arranged, scale, box) };
};

/** Whether a part with a content is not too wide for the box, at the least Maßstab of that content. */
function holdsAcross({ width }: MeasuredBox, need: PartNeed, shown: Content, input: DayViewInput): boolean {
    const room = need({
        scale: leastScaleOf(shown),
        timeFont: 0,
        shown,
        input,
        below: false,
        stacked: false,
    });
    return !room || room.width <= width;
}

/** What is set up and not too wide for the box by itself: that goes alone, whatever room there is below. */
function fittingIn(box: MeasuredBox, input: DayViewInput, forms = formsOf): Content {
    const everything = everythingOf(input);
    const holds = (need: PartNeed, content: Partial<Content>): boolean =>
        holdsAcross(box, need, { ...TIME_ALONE, ...content }, input);
    const { date, lines, sun } = everything;
    const hasDate = date && forms({ ...TIME_ALONE, date }, input).some(form => holds(dateNeed, form));
    return {
        ...everything,
        ...(!hasDate && { date: undefined, week: false, moon: false }),
        ...(!holds(appointmentsNeed, { lines }) && { lines: 0 }),
        ...(!holds(sunNeed, { sun }) && { sun: undefined }),
    };
}

/**
 * A content with the date a box is wide enough for: a pattern too long for it costs the week, then itself, but nothing
 * else. The other formats are short enough, or have a short form.
 */
function withFittingDate(content: Content, box: MeasuredBox, input: DayViewInput): Content {
    if (input.data.datumsformat !== 'muster') {
        return content;
    }
    return (
        [content, { ...content, week: false }].find(shown =>
            holdsAcross(box, dateNeed, { ...shown, moon: false }, input),
        ) ?? { ...content, date: undefined, week: false, moon: false }
    );
}

/** An arrangement in the first of some forms of its content that a box holds; none: no arrangement. */
function heldIn(name: ArrangementName, forms: readonly Content[], box: MeasuredBox, input: DayViewInput): Candidate[] {
    const held = forms.map(form => candidate(name, form, input)).find(form => arrangementHolds(form, box));
    return held ? [held] : [];
}

/** The arrangements with each content a stage may show: in ranks, the fullest content first. */
function ranksOf(box: MeasuredBox, input: DayViewInput): Record<SizeStage, Candidate[][]> {
    const names = Object.keys(ARRANGEMENTS) as ArrangementName[];
    const contents = contentsOf(fittingIn(box, input), input);
    const held = (content: Content, of: DayViewInput): Candidate[] =>
        names.flatMap(name => heldIn(name, formsOf(content, of), box, of));
    const rank = (content: Content): Candidate[] => held(withFittingDate(content, box, input), input);
    // A date that is too long leaves its room to nothing that goes before it.
    const einfach = contents.einfach.filter(content => held(content, withShortPattern(input)).length);
    return { voll: contents.voll.map(rank), einfach: einfach.map(rank), mini: contents.mini.map(rank) };
}

/** The size stage of a box: Voll while it holds everything, of the list one line; Einfach while it holds the date. */
export const dayViewStage: SizeRule<DayViewInput> = (box, input) => {
    const { voll, einfach } = ranksOf(box, input);
    return boxStage({ voll: voll.flat(), einfach: einfach.flat() }, box);
};

/** What the Mini-Dialog may show: everything, in one column. */
const dialogRanksOf = (box: MeasuredBox, input: DayViewInput): Candidate[][] =>
    wholeOf(fittingIn(box, input, dialogFormsOf), input).map(content =>
        heldIn('hoch', dialogFormsOf(content, input), box, input),
    );

/**
 * The height everything needs in the Mini-Dialog.
 *
 * @param area - The area of the dialog.
 * @param area.width - Its width.
 * @param input - The settings and the widths of the texts.
 * @returns The height in px.
 */
export function dayViewDialogHeight({ width }: MeasuredBox, input: DayViewInput): number {
    const box = { width, height: Infinity };
    const least = dialogRanksOf(box, input).at(-1)?.[0];
    return least ? least.need(least.least, box).height : 0;
}

/** A column as it is drawn. */
export interface ColumnPlan {
    /** Its width in px. */
    readonly width: number;
    readonly parts: PlacedColumn;
}

/** How the Tagesblick is drawn in a box. */
export interface DayViewPlan {
    readonly arrangement: ArrangementName;
    readonly columns: readonly ColumnPlan[];
    /** What stands beside the time of day: the content chosen, without the signs. */
    readonly shown: Content;
    /**
     * The sign at the end of the date line, placed once the content is chosen: the moon, or the open symbol in its
     * place while there is a dialog; neither where the date leaves no room for it.
     */
    readonly signs: { readonly moon: boolean; readonly open: boolean };
    /** What is set up and has no room; the moon also where it gave way to the open symbol or to the date. */
    readonly leftOut: LeftOut;
    /** Whether there is more to see than it shows: then a tap opens the rest. */
    readonly opens: boolean;
    /** The Maßstab of everything but the time. */
    readonly scale: number;
    /** The size of the time of day in px. */
    readonly timeFont: number;
    /** Where its lines may write, and the lines between the columns: sun and stars keep off. */
    readonly texts: readonly Area[];
    /** The room kept for the sun on the sky, if there is any. */
    readonly sky?: Area;
}

/** The plan of an arrangement with a content at a Maßstab. */
function planOf(arranged: ArrangedContent, scale: number, box: MeasuredBox): DayViewPlan {
    const { name, shown } = arranged;
    const timeFont = fillingTime(arranged, scale, box);
    const columns = columnsOf(arranged, scale, timeFont);
    const widths = columnWidths(name, columns, scale, box.width);
    const texts: Area[] = [];
    let sky: Area | undefined;
    // First what the content leaves out and whether that opens a dialog, then the sign: it never counts.
    const leftOut = leftOutOf(shown, arranged.input);
    const opens = showsLess(DAY_VIEW_PARTS, leftOut, false);
    const signed = { ...shown, moon: shown.moon && !opens, open: opens };
    let hasSign = true;
    let left = 0;
    const drawn = columns.map((parts, index) => {
        const width = widths[index];
        let top = (box.height - columnHeight(parts)) / 2;
        for (const { gap, ...part } of parts) {
            const { free = 0, height } = part.room;
            top += gap;
            if (free) {
                sky = { left, top, width, height: free };
            }
            // Only the time has an end of its own.
            const written = part.name === 'clock' ? part.room.width : width;
            texts.push({ left, top: top + free, width: written, height: height - free });
            top += height;
            hasSign &&= part.name !== 'date' || (dateNeed({ ...part, shown: signed })?.width ?? 0) <= width;
        }
        left += width + columnGap(scale);
        if (index < columns.length - 1) {
            texts.push({ left: left - columnGap(scale) / 2, top: 0, width: 1, height: box.height });
        }
        return { width, parts };
    });
    const signs = hasSign ? { moon: signed.moon, open: opens } : { moon: false, open: false };
    return {
        arrangement: name,
        columns: drawn,
        shown,
        signs,
        leftOut: { ...leftOut, moon: leftOut.moon || (shown.moon && !signs.moon) },
        opens,
        scale,
        timeFont,
        texts,
        sky,
    };
}

/**
 * How the Tagesblick is drawn in a box.
 *
 * @param stage - The stage it is drawn in; `dialog`: everything, in the Mini-Dialog.
 * @param box - The measured box.
 * @param input - The settings and the widths of the texts.
 * @returns The plan; in a box too small for the stage the time alone.
 */
export function dayViewPlan(stage: SizeStage | 'dialog', box: MeasuredBox, input: DayViewInput): DayViewPlan {
    const { arrangement, scale } = chooseArrangement(
        stage === 'dialog' ? dialogRanksOf(box, input) : ranksOf(box, input)[stage],
        box,
        candidate('hoch', TIME_ALONE, input),
        { maxScale: Infinity, compareBy: choice => worthOf(choice.arrangement, choice.scale, box) },
    );
    return planOf(arrangement, scale, box);
}

/**
 * The settings of the Start-Anordnung: three appointments and the holiday, the time in the language where it is
 * the longest.
 */
const START_SETTINGS: DayViewSettings = {
    data: readDayViewData({}),
    lang: 'en',
    hasPlace: true,
    hasAppointments: true,
    hasHoliday: true,
};

/** With fixed widths: nothing can be measured while the widget types load. */
const START: DayViewInput = { ...START_SETTINGS, textWidths: fixedTextWidths(dayViewTexts(START_SETTINGS)) };

/** A placed widget: no list is set up yet. */
const PLACED: DayViewInput = { ...START, hasAppointments: false, hasHoliday: false };

/** Whether a box shows everything of some settings in the one column, the date in its long form. */
function showsInColumn(box: MeasuredBox, input: DayViewInput): boolean {
    const { arrangement, shown } = dayViewPlan('voll', box, input);
    const everything = everythingOf(input);
    return (
        arrangement === 'hoch' &&
        (['date', 'week', 'sun', 'lines'] as const).every(part => shown[part] === everything[part])
    );
}

/** The Start-Anordnung — Hoch in Voll — with the start size and the Mini-Dialog's size. */
export const DAY_VIEW_START = startArrangementOf({
    least: arrangementLeastBox(candidate('hoch', everythingOf(START), START)),
    stage: box => dayViewStage(box, START),
    shows: box => [START, PLACED].every(input => showsInColumn(box, input)),
});

/**
 * What the Tagesblick hands the family to say why it leaves something out and whether its Mini-Dialog exists
 * (`widgets/families/datetime/shared/leftOutReasons`): what its plan leaves out, its stage rule and a short Datumsmuster.
 */
export const DAY_VIEW_LEFT_OUT: LeavingOut<DayViewInput, LeftOut> = {
    stage: dayViewStage,
    leftOut: (stage, box, input) => dayViewPlan(stage, box, input).leftOut,
    parts: DAY_VIEW_PARTS,
    withShortPattern,
};

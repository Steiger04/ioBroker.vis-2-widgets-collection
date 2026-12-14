/**
 * The plan of the Kalender: the Monatsblatt and the Tagesdetails of the Blicktag (ADR-0139 no. 2) through the size
 * stages of the family (ADR-0122 with its Nachtrag „the types one operates“), by its Maßstab rule.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarPlan
 * @remarks
 * - **Voll:** the sheet (the Hauptanzeige, it fills the room of its arrangement without a bound), the KW column as
 *   set, and the Tagesdetails with their head line and `termineAnzahl` rows (none without a Terminquelle). Two
 *   arrangements: **Hoch**, the Tagesdetails below, and **Breit**, beside it; the larger sheet wins, Hoch on a tie.
 *   Ladder: the rows go from the back down to one — the end of Voll.
 * - **Einfach:** the sheet (still operable) with the head line; the KW column and the first row where they fit — the
 *   KW column goes first, then the last row.
 * - **Kachel:** below the sheet's least box; there is no week strip.
 * - **Mini-Dialog:** Voll with every row (no rolling list).
 * - **Mondtage** (ADR-0145 no. 5): where they are set, every step of Voll and Einfach comes first with them, then the
 *   same without — where the cells have no room for them, the moons go first, before a row or the KW column; whether a
 *   stage holds stays as without them. The Mini-Dialog shows them.
 *
 * The head line names the day in full or short, whichever fits, and keeps room after the day for the longest
 * Stellmeldung or count of Termine, and for the open button while there is a dialog; in Hoch, where one line does
 * not hold them, it takes two: the day, below it what follows the day. the size never follows the
 * day, the month, a value or a state. A dialog exists exactly while less shows than is set: a row or the KW column
 * missing. The Tagesdetails' texts follow the Maßstab damped and grow at most to 2.0. Pure; all sizes in px.
 */
import { appointmentCountOf } from '@/widgets/families/datetime/shared/appointmentFields';
import { showsLess, type LeavingOut } from '@/widgets/families/datetime/shared/leftOutReasons';
import { readCalendarData, type CalendarData } from './calendarFields';
import { MONTH_SHEET_LEAST_SCALE, monthSheetNeed } from '@/widgets/families/datetime/shared/monthSheetPlan';
import { SCALE_BOUNDS, fittingScale, headScale } from '@/widgets/families/shared/scaleRule';
import type { DrawnStage, MeasuredBox, SizeRule, SizeStage } from '@/widgets/families/shared/stageRule';
import { startArrangementOf } from '@/widgets/families/shared/startArrangement';
import { CALENDAR_FIXED_WIDTHS, type CalendarTextWidths } from './calendarTexts';

/**
 * The Tagesdetails at Maßstab 1, in px: the gap to the sheet, a line, the head line's and a row's texts, the gap
 * between a Zeitangabe and its title, the least room of a title in em, and the open button with its gap.
 */
export const DETAILS_DESIGN = {
    gap: 8,
    beside: 16,
    line: 20,
    head: 14,
    title: 14,
    when: 13,
    whenGap: 8,
    titleLeast: 3,
    open: 24,
} as const;

/** What a Kalender is planned by. */
export interface CalendarInput {
    readonly data: CalendarData;
    readonly lang: string;
    /** Whether a Terminquelle is chosen: only then the Tagesdetails have rows. */
    readonly listChosen: boolean;
    /** The widths of its texts in em, as measured; fixed ones where left out. */
    readonly textWidths?: Partial<CalendarTextWidths>;
}

/** Where the Tagesdetails stand: below the sheet or beside it. */
export type CalendarArrangement = 'hoch' | 'breit';

/** How the head line names the day. */
export type DayForm = 'lang' | 'kurz';

/** How many lines the head line takes: one, or in Hoch two — the day, below it what follows it. */
export type HeadLines = 1 | 2;

/** What a stage shows of the settings. */
interface Step {
    readonly weekNumbers: boolean;
    readonly rows: number;
    /** Whether every day of the sheet shows its moon. */
    readonly moons: boolean;
}

/** The plan of the Kalender in its box. */
export interface CalendarPlan {
    /** Whether the box holds the sheet at its lower bound with the rest of the step. */
    readonly holds: boolean;
    readonly arrangement: CalendarArrangement;
    /** The Maßstab of the sheet. */
    readonly scale: number;
    /** Whether the KW column stands. */
    readonly weekNumbers: boolean;
    /** Whether the Mondtage stand: every day of the sheet with its moon. */
    readonly moons: boolean;
    /** The rows of the Tagesdetails below their head line. */
    readonly rows: number;
    readonly dayForm: DayForm;
    readonly headLines: HeadLines;
    /** Whether it shows less than is set: then there is a dialog, and Voll and Einfach draw the open button. */
    readonly opens: boolean;
    /** What is set and does not show: the KW column, and how many rows; the sheet a stage always shows. */
    readonly leftOut: CalendarLeftOut;
    /** The room of the sheet. */
    readonly sheet: MeasuredBox;
    /** The Tagesdetails: their room, the gap to the sheet, a line, the sizes of their texts and the open button. */
    readonly details: {
        readonly width: number;
        readonly height: number;
        readonly gap: number;
        readonly line: number;
        readonly head: number;
        readonly title: number;
        readonly when: number;
        readonly whenGap: number;
        readonly open: number;
    };
}

/** How a plan is asked: for a stage of the widget, or for its Mini-Dialog. */
export type CalendarMode = DrawnStage | 'dialog';

/** The damped factor of the Tagesdetails at a Maßstab of the sheet: they grow up to 2.0, damped. */
const detailsFactorOf = (scale: number): number => headScale(Math.min(scale, SCALE_BOUNDS.max));

/**
 * The settings as counts: the rows set (none without a Terminquelle), whether the KW column is and the Mondtage are.
 *
 * @param input - The settings.
 * @param input.data - The data of the Kalender.
 * @param input.listChosen - Whether a Terminquelle is chosen.
 * @returns The counts.
 */
export const calendarSettings = ({ data, listChosen }: CalendarInput): Step => ({
    weekNumbers: data.kalenderwocheZeigen === true,
    rows: listChosen ? appointmentCountOf(data.termineAnzahl) : 0,
    moons: data.mondtageZeigen === true,
});

/** The steps of a mode without the Mondtage, the fullest first. */
function stepsWithoutMoons(mode: Exclude<CalendarMode, 'dialog'>, set: Step): Step[] {
    if (mode === 'voll') {
        const steps: Step[] = [];
        for (let rows = set.rows; rows >= Math.min(set.rows, 1); rows--) {
            steps.push({ weekNumbers: set.weekNumbers, rows, moons: false });
        }
        return steps;
    }
    const first = Math.min(set.rows, 1);
    const steps: Step[] = [
        { weekNumbers: set.weekNumbers, rows: first, moons: false },
        { weekNumbers: false, rows: first, moons: false },
        { weekNumbers: false, rows: 0, moons: false },
    ];
    return steps.filter(
        (step, index) =>
            steps.findIndex(other => other.weekNumbers === step.weekNumbers && other.rows === step.rows) === index,
    );
}

/** The steps of a mode, the fullest first: where the Mondtage are set, each with them, then the same without. */
function stepsOf(mode: CalendarMode, set: Step): Step[] {
    if (mode === 'dialog') {
        return [set];
    }
    const steps = stepsWithoutMoons(mode, set);
    return set.moons ? steps.flatMap(step => [{ ...step, moons: true }, step]) : steps;
}

/** What the Kalender leaves out of the settings. */
export interface CalendarLeftOut {
    /** The Monatsblatt itself: on the tile. */
    readonly sheet: boolean;
    readonly weekNumbers: boolean;
    /** How many rows. */
    readonly rows: number;
    /** The Mondtage. */
    readonly moons: boolean;
}

/** Its parts: every one counts for the Mini-Dialog; the sheet is the Hauptanzeige and its control at once. */
const CALENDAR_PARTS = { sheet: 'content', weekNumbers: 'content', rows: 'content', moons: 'content' } as const;

/** What a step leaves out of the settings. */
const goneAt = (step: Step, set: Step): CalendarLeftOut => ({
    sheet: false,
    weekNumbers: set.weekNumbers && !step.weekNumbers,
    rows: set.rows - step.rows,
    moons: set.moons && !step.moons,
});

/** Whether a step shows less than is set: then there is a dialog. */
const opensAt = (step: Step, set: Step): boolean => showsLess(CALENDAR_PARTS, goneAt(step, set), false);

/** How a step is laid out: its arrangement, how the head line names the day and on how many lines. */
interface Form {
    readonly arrangement: CalendarArrangement;
    readonly dayForm: DayForm;
    readonly headLines: HeadLines;
}

/** The forms in the order they win on a tie: Hoch, one head line, the full day. */
const FORMS: readonly Form[] = [
    { arrangement: 'hoch', dayForm: 'lang', headLines: 1 },
    { arrangement: 'hoch', dayForm: 'kurz', headLines: 1 },
    { arrangement: 'hoch', dayForm: 'lang', headLines: 2 },
    { arrangement: 'hoch', dayForm: 'kurz', headLines: 2 },
    { arrangement: 'breit', dayForm: 'lang', headLines: 1 },
    { arrangement: 'breit', dayForm: 'kurz', headLines: 1 },
];

/** A step laid out in a box: its form and Maßstab. */
interface Layout extends Form {
    readonly scale: number;
}

/** The measures a layout is counted by. */
interface Counting {
    readonly step: Step;
    readonly opens: boolean;
    readonly widths: CalendarTextWidths;
}

/**
 * The width the Tagesdetails need at a damped factor: the head line — on one line the day, what follows it and the
 * open button, on two the wider of the day with the open button and what follows it — and a row where there are any.
 */
function detailsWidthAt(
    factor: number,
    { dayForm, headLines }: Pick<Form, 'dayForm' | 'headLines'>,
    { step, opens, widths }: Counting,
): number {
    const day = (dayForm === 'lang' ? widths.dayLong : widths.dayShort) * DETAILS_DESIGN.head * factor;
    const after = widths.after * DETAILS_DESIGN.head * factor;
    const open = opens ? DETAILS_DESIGN.open * factor : 0;
    const head = headLines === 1 ? day + after + open : Math.max(day + open, after);
    const row =
        widths.when * DETAILS_DESIGN.when * factor +
        DETAILS_DESIGN.whenGap * factor +
        DETAILS_DESIGN.titleLeast * DETAILS_DESIGN.title * factor;
    return Math.max(head, step.rows > 0 ? row : 0);
}

/** The height of the head line and the rows at a damped factor. */
const linesHeightAt = (factor: number, rows: number, headLines: HeadLines): number =>
    factor * DETAILS_DESIGN.line * (headLines + rows);

/** Whether a layout fits a box at a Maßstab of the sheet. */
function fitsAt(box: MeasuredBox, form: Form, counting: Counting, scale: number): boolean {
    const factor = detailsFactorOf(scale);
    const sheet = monthSheetNeed(scale, counting.step.weekNumbers, counting.step.moons);
    const width = detailsWidthAt(factor, form, counting);
    const lines = linesHeightAt(factor, counting.step.rows, form.headLines);
    if (form.arrangement === 'hoch') {
        return (
            sheet.width <= box.width &&
            width <= box.width &&
            sheet.height + DETAILS_DESIGN.gap * factor + lines <= box.height
        );
    }
    return (
        sheet.width + DETAILS_DESIGN.beside * factor + width <= box.width &&
        sheet.height <= box.height &&
        lines <= box.height
    );
}

/** The layout of a step in a box with the largest sheet, on a tie the first of {@link FORMS}; none if it holds not. */
function layoutOf(box: MeasuredBox, counting: Counting): Layout | undefined {
    let best: Layout | undefined;
    for (const form of FORMS) {
        const scale = fittingScale(at => fitsAt(box, form, counting, at), Infinity);
        if (scale >= MONTH_SHEET_LEAST_SCALE && (!best || scale > best.scale)) {
            best = { ...form, scale };
        }
    }
    return best;
}

/** The head lines of the short day at a factor: one where they hold a width, else two. */
const headLinesWithin = (width: number, factor: number, counting: Counting): HeadLines =>
    detailsWidthAt(factor, { dayForm: 'kurz', headLines: 1 }, counting) <= width ? 1 : 2;

/** The widths of the texts: measured, fixed where left out. */
const widthsOf = (input: CalendarInput): CalendarTextWidths => ({ ...CALENDAR_FIXED_WIDTHS, ...input.textWidths });

/**
 * The plan of the Kalender in a box.
 *
 * @param box - The box inside the Inhaltsabstand.
 * @param input - The settings and the widths of the texts.
 * @param mode - The stage it is drawn in, or its Mini-Dialog.
 * @returns The plan: the fullest step of the mode that holds; where none does, the last one (the dialog's only one)
 *   drawn at the sheet's lower bound (`holds` false).
 */
export function calendarPlan(box: MeasuredBox, input: CalendarInput, mode: CalendarMode): CalendarPlan {
    const set = calendarSettings(input);
    const widths = widthsOf(input);
    const steps = stepsOf(mode, set);
    let chosen: { step: Step; layout: Layout | undefined } | undefined;
    for (const step of steps) {
        const layout = layoutOf(box, { step, opens: opensAt(step, set), widths });
        if (layout) {
            chosen = { step, layout };
            break;
        }
    }
    const step = chosen?.step ?? steps.at(-1)!;
    const opens = mode !== 'dialog' && opensAt(step, set);
    const least = detailsFactorOf(MONTH_SHEET_LEAST_SCALE);
    const layout: Layout = chosen?.layout ?? {
        arrangement: 'hoch',
        dayForm: 'kurz',
        headLines: headLinesWithin(box.width, least, { step, opens, widths }),
        scale: MONTH_SHEET_LEAST_SCALE,
    };
    const factor = detailsFactorOf(layout.scale);
    const lines = linesHeightAt(factor, step.rows, layout.headLines);
    const beside = layout.arrangement === 'breit';
    const detailsWidth = beside ? detailsWidthAt(factor, layout, { step, opens, widths }) : box.width;
    const gap = (beside ? DETAILS_DESIGN.beside : DETAILS_DESIGN.gap) * factor;
    const detailsHeight = beside ? box.height : lines + gap;
    return {
        holds: chosen !== undefined,
        arrangement: layout.arrangement,
        scale: layout.scale,
        weekNumbers: step.weekNumbers,
        moons: step.moons,
        rows: step.rows,
        dayForm: layout.dayForm,
        headLines: layout.headLines,
        opens,
        leftOut: goneAt(step, set),
        sheet: beside
            ? { width: Math.max(0, box.width - detailsWidth - gap), height: box.height }
            : { width: box.width, height: Math.max(0, box.height - detailsHeight) },
        details: {
            width: detailsWidth,
            height: detailsHeight,
            gap,
            line: DETAILS_DESIGN.line * factor,
            head: DETAILS_DESIGN.head * factor,
            title: DETAILS_DESIGN.title * factor,
            when: DETAILS_DESIGN.when * factor,
            whenGap: DETAILS_DESIGN.whenGap * factor,
            open: DETAILS_DESIGN.open * factor,
        },
    };
}

/**
 * The stage of a box: Voll where a step of Voll holds, else Einfach where one of it does, else the tile.
 *
 * @param box - The box.
 * @param input - The settings and the widths of the texts.
 * @returns The stage.
 */
export const calendarStage: SizeRule<CalendarInput> = (box, input): SizeStage => {
    if (calendarPlan(box, input, 'voll').holds) {
        return 'voll';
    }
    return calendarPlan(box, input, 'einfach').holds ? 'einfach' : 'mini';
};

/**
 * What the Kalender leaves out, for the reasons and the Mini-Dialog of the family (`widgets/families/datetime/shared/leftOutReasons`): the
 * tile leaves out the sheet and everything set, a stage what its plan does not show.
 */
export const CALENDAR_LEFT_OUT: LeavingOut<CalendarInput, CalendarLeftOut> = {
    stage: calendarStage,
    leftOut: (stage, box, input) =>
        stage === 'mini' ? { sheet: true, ...calendarSettings(input) } : calendarPlan(box, input, stage).leftOut,
    parts: CALENDAR_PARTS,
};

/**
 * The height the Mini-Dialog's content needs in an area: Voll with every row in the arrangement Hoch, the sheet as
 * wide as the area lets it, at least at its lower bound. What the area does not hold scrolls.
 *
 * @param area - The dialog's area.
 * @param input - The settings and the widths of the texts.
 * @returns The height in px.
 */
export function calendarDialogHeight(area: MeasuredBox, input: CalendarInput): number {
    const set = calendarSettings(input);
    const counting = { step: set, opens: false, widths: widthsOf(input) };
    const box = { width: area.width, height: Infinity };
    const plan = calendarPlan(box, input, 'dialog');
    const scale = Math.max(
        MONTH_SHEET_LEAST_SCALE,
        fittingScale(at => fitsAt(box, { ...plan, arrangement: 'hoch' }, counting, at), Infinity),
    );
    const factor = detailsFactorOf(scale);
    return (
        monthSheetNeed(scale, set.weekNumbers, set.moons).height +
        DETAILS_DESIGN.gap * factor +
        linesHeightAt(factor, set.rows, plan.headLines)
    );
}

/** The settings of the Start-Anordnung: a Terminquelle, three rows, the KW column, the fixed text widths. */
const START: CalendarInput = {
    data: readCalendarData({ kalenderwocheZeigen: true }),
    lang: 'en',
    listChosen: true,
};

/** Whether a box shows the Start-Anordnung: Voll in the arrangement Hoch, the KW column, every row. */
const showsStart = (box: MeasuredBox): boolean => {
    if (calendarStage(box, START) !== 'voll') {
        return false;
    }
    const plan = calendarPlan(box, START, 'voll');
    return plan.arrangement === 'hoch' && plan.weekNumbers && plan.rows === calendarSettings(START).rows;
};

/**
 * The least box of the Start-Anordnung: the sheet at its lower bound with the KW column, the head line with the short
 * day — on one line where the sheet's width holds it, else on two.
 */
const START_LEAST: MeasuredBox = (() => {
    const set = calendarSettings(START);
    const factor = detailsFactorOf(MONTH_SHEET_LEAST_SCALE);
    const need = monthSheetNeed(MONTH_SHEET_LEAST_SCALE, true);
    const counting = { step: set, opens: false, widths: CALENDAR_FIXED_WIDTHS };
    const headLines = headLinesWithin(need.width, factor, counting);
    return {
        width: Math.max(need.width, detailsWidthAt(factor, { dayForm: 'kurz', headLines }, counting)),
        height: need.height + DETAILS_DESIGN.gap * factor + linesHeightAt(factor, set.rows, headLines),
    };
})();

/** The Start-Anordnung — Hoch, Voll, with the KW column, the Feiertag and three rows — with the start size. */
export const CALENDAR_START = startArrangementOf({
    least: START_LEAST,
    stage: box => calendarStage(box, START),
    shows: showsStart,
});

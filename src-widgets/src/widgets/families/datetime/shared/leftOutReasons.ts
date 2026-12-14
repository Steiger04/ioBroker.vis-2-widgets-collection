/**
 * Why a widget of the family leaves something out, and whether its Mini-Dialog exists (ADR-0122 Nachtrag 2026-12-08
 * no. 1): one module for every type.
 *
 * @module widgets/families/datetime/shared/leftOutReasons
 * @remarks
 * A type hands in its pure plan of what a stage leaves out in a box, its size rule, its parts with how each counts for
 * the Mini-Dialog, and, where a long Datumsmuster may cost something, its settings with a short one. Out come what is
 * left out by its Weglassgrund — the Ansicht, the Datumsmuster, the size — and the Mini-Dialog question.
 *
 * The reasons are found by asking the plan what it would leave out without them, in the stage the box gives without
 * the Ansicht; what several reasons have a part in counts for the last, the size. The tile has a box of its own and no
 * Ansicht leads to it: it is never blamed on the Ansicht, and a pattern only for what the tile itself would show with
 * a short one.
 *
 * The Mini-Dialog exists exactly while the widget shows less than is set up (Nachträge 2026-12-04, 2026-12-05): a part
 * of the content is left out, or a control while a Stellwert can be written (Nachtrag 2026-12-07 no. 1). A sign — the
 * Mondzeichen — never counts; a plan places such signs after this question. Pure.
 *
 * A type asks both questions of one render through {@link leftOutPer}: the plan of the stage drawn is asked once for
 * the Mini-Dialog question and the Platzhinweis, the stage without the Ansicht and the plans of the reasons only when
 * the Platzhinweis asks (the editor).
 */
import type { MeasuredBox, SizeRule, SizeStage } from '@/widgets/families/shared/stageRule';
import { SHORT_DATE } from './dateFormat';

/** What a stage leaves out, part by part: whether a part is gone, or how many of it. */
export type LeftOutParts<Parts> = { readonly [Part in keyof Parts]: boolean | number };

/**
 * How a part counts for the Mini-Dialog: `content` always; `control` — of a Stellwert — while one can be written;
 * `sign` never (decoration, told all the same).
 */
export type PartCount = 'content' | 'control' | 'sign';

/** What a type hands in. */
export interface LeavingOut<Input, Parts extends LeftOutParts<Parts>> {
    /** What a stage leaves out in a box; `mini`: the tile in its own box. Pure, from the box and the settings. */
    readonly leftOut: (stage: SizeStage, box: MeasuredBox, input: Input) => Parts;
    /** The type's size rule: the stage a box gives, without the Ansicht. */
    readonly stage: SizeRule<Input>;
    /** Its parts, each with how it counts for the Mini-Dialog. */
    readonly parts: { readonly [Part in keyof Parts]: PartCount };
    /** The settings with a Datumsmuster no longer than a short date; none: a pattern is never the reason. */
    readonly withShortPattern?: (input: Input) => Input;
    /** The settings without the Ansicht, where they carry it (a list keeping to its Kernzeilen); none: they do not. */
    readonly withoutAnsicht?: (input: Input) => Input;
}

/**
 * Settings with a Datumsmuster no longer than a short date ({@link LeavingOut.withShortPattern}): the widths of the
 * date texts named at most {@link SHORT_DATE}; another format stays as it is.
 *
 * @param input - The settings and the widths of the texts.
 * @param dates - The texts of the date whose width the pattern decides.
 * @returns The settings with a short pattern.
 */
export function withShortDate<
    Key extends string,
    Input extends {
        readonly data: { readonly datumsformat?: unknown };
        readonly textWidths: { readonly [Text in Key]: number };
    },
>(input: Input, dates: readonly Key[]): Input {
    if (input.data.datumsformat !== 'muster') {
        return input;
    }
    const shortened = Object.fromEntries(dates.map(date => [date, Math.min(input.textWidths[date], SHORT_DATE)]));
    return { ...input, textWidths: { ...input.textWidths, ...shortened } };
}

/** Why something is left out. */
export type Weglassgrund = 'ansicht' | 'muster' | 'groesse';

/** What is left out by each Weglassgrund. */
export type LeftOutByReason<Parts> = { readonly [Reason in Weglassgrund]: Parts };

/** Two of the same parts put together, part by part; a part that is a flag stays one. */
function partwise<Parts extends LeftOutParts<Parts>>(
    one: Parts,
    other: Parts,
    count: (one: number, other: number) => number,
): Parts {
    return Object.fromEntries(
        (Object.entries(one) as [keyof Parts & string, boolean | number][]).map(([part, gone]) => {
            const left = count(Number(gone), Number(other[part]));
            return [part, typeof gone === 'number' ? left : left > 0];
        }),
    ) as Parts;
}

/** What both leave out. */
const inBoth = <Parts extends LeftOutParts<Parts>>(one: Parts, other: Parts): Parts => partwise(one, other, Math.min);

/** What the first leaves out beyond the second. */
const beyond = <Parts extends LeftOutParts<Parts>>(one: Parts, other: Parts): Parts =>
    partwise(one, other, (more, less) => Math.max(0, more - less));

/**
 * What a stage leaves out in a box, by its Weglassgrund.
 *
 * @param type - What the type hands in.
 * @param stage - The stage it is drawn in (`ansicht` capped); `mini`: the tile.
 * @param box - The box it is drawn in; of the tile its own.
 * @param input - The settings and the widths of the texts.
 * @returns What each reason leaves out.
 */
export const leftOutByReason = <Input, Parts extends LeftOutParts<Parts>>(
    type: LeavingOut<Input, Parts>,
    stage: SizeStage,
    box: MeasuredBox,
    input: Input,
): LeftOutByReason<Parts> => reasonsOf(type, stage, box, input, type.leftOut(stage, box, input));

/** What is left out by each Weglassgrund, where what the stage leaves out is known. */
function reasonsOf<Input, Parts extends LeftOutParts<Parts>>(
    type: LeavingOut<Input, Parts>,
    stage: SizeStage,
    box: MeasuredBox,
    input: Input,
    leftOut: Parts,
): LeftOutByReason<Parts> {
    // The tile has a box of its own, and no Ansicht leads to it.
    const without = (changed: Input): Parts =>
        type.leftOut(stage === 'mini' ? stage : type.stage(box, changed), box, changed);
    const free = type.withoutAnsicht?.(input) ?? input;
    const despiteView = inBoth(leftOut, without(free));
    const short = type.withShortPattern?.(free);
    const despitePattern = short === undefined ? despiteView : inBoth(despiteView, without(short));
    return {
        ansicht: beyond(leftOut, despiteView),
        muster: beyond(despiteView, despitePattern),
        groesse: despitePattern,
    };
}

/**
 * Whether what is left out makes the widget show less than is set up.
 *
 * @param parts - The type's parts, each with how it counts.
 * @param gone - What is left out.
 * @param writable - Whether a Stellwert can be written: then a missing control counts.
 * @returns Whether it shows less.
 */
export function showsLess<Parts extends LeftOutParts<Parts>>(
    parts: LeavingOut<unknown, Parts>['parts'],
    gone: Parts,
    writable: boolean,
): boolean {
    return (Object.keys(gone) as (keyof Parts)[]).some(
        part => !!gone[part] && (parts[part] === 'content' || (parts[part] === 'control' && writable)),
    );
}

/**
 * Whether the Mini-Dialog exists in a stage and box: while the widget shows less there than is set up.
 *
 * @param type - What the type hands in.
 * @param stage - The stage it is drawn in; `mini`: the tile.
 * @param box - The box it is drawn in.
 * @param input - The settings and the widths of the texts.
 * @param writable - Whether a Stellwert can be written.
 * @returns Whether it exists.
 */
export const hasMiniDialog = <Input, Parts extends LeftOutParts<Parts>>(
    type: LeavingOut<Input, Parts>,
    stage: SizeStage,
    box: MeasuredBox,
    input: Input,
    writable: boolean,
): boolean => showsLess(type.parts, type.leftOut(stage, box, input), writable);

/** What a type leaves out in one stage and box: the Mini-Dialog question, and the Weglassgründe once asked. */
export interface LeftOutAt<Parts> {
    /** Whether the Mini-Dialog exists. */
    readonly opens: boolean;
    /** What is left out by each Weglassgrund; found when first asked, from what the stage leaves out. */
    readonly reasons: () => LeftOutByReason<Parts>;
}

/**
 * What a type leaves out, for one render: per stage and box, its plan is asked once for the Mini-Dialog question and
 * the Platzhinweis. A type makes it anew in each render, so nothing outlives the settings it was made with.
 *
 * @param type - What the type hands in.
 * @param input - The settings and the widths of the texts.
 * @param writable - Whether a Stellwert can be written.
 * @returns What it leaves out in a stage and box; the same answer for the same stage and box.
 */
export function leftOutPer<Input, Parts extends LeftOutParts<Parts>>(
    type: LeavingOut<Input, Parts>,
    input: Input,
    writable: boolean,
): (stage: SizeStage, box: MeasuredBox) => LeftOutAt<Parts> {
    let last: { readonly stage: SizeStage; readonly box: MeasuredBox; readonly at: LeftOutAt<Parts> } | undefined;
    return (stage, box) => {
        if (last?.stage === stage && last.box.width === box.width && last.box.height === box.height) {
            return last.at;
        }
        const leftOut = type.leftOut(stage, box, input);
        let reasons: LeftOutByReason<Parts> | undefined;
        const at: LeftOutAt<Parts> = {
            opens: showsLess(type.parts, leftOut, writable),
            reasons: () => (reasons ??= reasonsOf(type, stage, box, input, leftOut)),
        };
        last = { stage, box, at };
        return at;
    };
}

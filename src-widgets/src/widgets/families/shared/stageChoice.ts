/**
 * The stage-choice scaffold (ADR-0122 Nachtrag 2026-11-30, K2): from a type's
 * arrangements — each its need at a Maßstab and its least Maßstab — to the box's stage, the
 * arrangement a stage draws, its Maßstab and an arrangement's least box.
 *
 * @module widgets/families/shared/stageChoice
 * @remarks
 * The plan function stays each type's only size source (ADR-0122 Nachtrag K7): the type names its
 * arrangements, their needs, least Maßstäbe and ranks, and keeps every threshold; this module only
 * runs the choice the types share. An arrangement holds while its need at its least Maßstab fits the
 * box (`boxHolds`); it draws at the largest Maßstab its box holds (`fittingScale`), never below its
 * least. A type may hand in an upper bound of the Maßstab, what two arrangements are compared by and its
 * text widths (ADR-0122 Nachtrag 2026-12-04); nothing is measured here. Pure; no component.
 */

import { fittingScale } from './scaleRule';
import { boxHolds, type MeasuredBox, type SizeStage } from './stageRule';

/**
 * The widths of a type's texts, each in em of the font it is drawn in, by the names the type gives them:
 * measured in the theme's font, or fixed where nothing can be measured.
 */
export type TextWidths<Name extends string = string> = Readonly<Record<Name, number>>;

/** An arrangement as its type names it. A type may add what its plan reads (a column count, say). */
export interface Arrangement<Name extends string = string> {
    /** The least Maßstab it may draw at (`leastScale`). */
    readonly least: number;
    /**
     * What its parts need at a Maßstab, in px. It may read the box's width where parts wrap in it; it
     * must grow with the Maßstab. It counts its texts by the text widths handed in; without them by the
     * type's own (an estimate or fixed widths).
     */
    readonly need: (scale: number, box: MeasuredBox, textWidths?: TextWidths<Name>) => MeasuredBox;
}

/**
 * A stage's arrangements in ranks: an earlier rank wins whenever one of its arrangements holds;
 * within a rank the one with the larger Maßstab (or what the type compares by) wins, the earlier on a tie.
 */
export type StageRanks<A> = readonly (readonly A[])[];

/** The arrangement a stage draws in a box and the Maßstab it draws at. */
export interface ArrangementChoice<A> {
    readonly arrangement: A;
    readonly scale: number;
}

/** The text widths a type hands in; left out, its arrangements count their own. */
export interface TextInputs<Name extends string = string> {
    readonly textWidths?: TextWidths<Name>;
}

/**
 * What a type hands in when it chooses an arrangement (ADR-0122 Nachtrag 2026-12-04); what it leaves out
 * follows the shared rule.
 */
export interface ChoiceInputs<A, Name extends string = string> extends TextInputs<Name> {
    /** The upper bound of the Maßstab; `Infinity`: none. Left out: 2.0. */
    readonly maxScale?: number;
    /**
     * What two arrangements of a rank are compared by: the larger wins. It gets each arrangement with
     * the Maßstab it would draw at. Left out: the Maßstab.
     */
    readonly compareBy?: (choice: ArrangementChoice<A>, box: MeasuredBox, textWidths?: TextWidths<Name>) => number;
}

/**
 * Whether an arrangement holds its content in a box: its need at its least Maßstab fits.
 *
 * @param arrangement - The arrangement.
 * @param box - The measured box.
 * @param inputs - The type's text widths, if any.
 * @returns `true` while it holds.
 */
export const arrangementHolds = <Name extends string>(
    arrangement: Arrangement<Name>,
    box: MeasuredBox,
    inputs: TextInputs<Name> = {},
): boolean => boxHolds(box)(arrangement.need(arrangement.least, box, inputs.textWidths));

/**
 * The box's stage (ADR-0122 Nr. 5): Voll while one of its arrangements holds, else Einfach while one
 * of its arrangements holds, else Mini.
 *
 * @param stages - The arrangements each drawn stage holds by, as the type's rule counts them.
 * @param stages.voll - Voll's arrangements.
 * @param stages.einfach - Einfach's arrangements.
 * @param box - The measured box.
 * @param inputs - The type's text widths, if any.
 * @returns The stage the box allows.
 */
export function boxStage<Name extends string>(
    stages: { readonly voll: readonly Arrangement<Name>[]; readonly einfach: readonly Arrangement<Name>[] },
    box: MeasuredBox,
    inputs: TextInputs<Name> = {},
): SizeStage {
    const holds = (arrangement: Arrangement<Name>): boolean => arrangementHolds(arrangement, box, inputs);
    if (stages.voll.some(holds)) {
        return 'voll';
    }
    return stages.einfach.some(holds) ? 'einfach' : 'mini';
}

/**
 * The arrangement a stage draws in a box: of the first rank with a holding arrangement the one whose
 * box holds the larger Maßstab — or that is larger by what the type compares by — (the earlier on a
 * tie), at the largest Maßstab its box holds and never below its least. A box too small for the stage —
 * floored in the dialog — draws the type's floor at its least Maßstab.
 *
 * @param ranks - The stage's arrangements in ranks.
 * @param box - The measured box.
 * @param floor - What a box too small for the stage draws.
 * @param inputs - Where the type deviates from the shared rule.
 * @returns The arrangement and its Maßstab.
 */
export function chooseArrangement<A extends Arrangement<Name>, Name extends string = string>(
    ranks: StageRanks<A>,
    box: MeasuredBox,
    floor: A,
    inputs: ChoiceInputs<A, Name> = {},
): ArrangementChoice<A> {
    const fits = boxHolds(box);
    const { maxScale, compareBy, textWidths } = inputs;
    for (const rank of ranks) {
        let best: { choice: ArrangementChoice<A>; size: number } | undefined;
        for (const arrangement of rank) {
            if (!arrangementHolds(arrangement, box, inputs)) {
                continue;
            }
            const found = fittingScale(scale => fits(arrangement.need(scale, box, textWidths)), maxScale);
            const choice = { arrangement, scale: Math.max(arrangement.least, found) };
            // The Maßstab is compared as found, before the least: it is rounded down to a thousandth.
            const size = compareBy ? compareBy(choice, box, textWidths) : found;
            if (!best || size > best.size) {
                best = { choice, size };
            }
        }
        if (best) {
            return best.choice;
        }
    }
    return { arrangement: floor, scale: floor.least };
}

/** A box without bounds: the first pass of the least box, before the parts that wrap have a width. */
const UNBOUNDED: MeasuredBox = { width: Infinity, height: Infinity };

/**
 * The least box an arrangement holds in: its need at its least Maßstab — parts that wrap laid out in
 * the width the arrangement needs itself.
 *
 * @param arrangement - The arrangement.
 * @param inputs - The type's text widths, if any.
 * @returns The least box in px.
 */
export function arrangementLeastBox<Name extends string>(
    arrangement: Arrangement<Name>,
    inputs: TextInputs<Name> = {},
): MeasuredBox {
    const { least, need } = arrangement;
    const { textWidths } = inputs;
    return need(least, { ...UNBOUNDED, width: need(least, UNBOUNDED, textWidths).width }, textWidths);
}

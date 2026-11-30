/**
 * The stage-choice scaffold of the heating family (ADR-0122 Nachtrag 2026-11-30, K2): from a type's
 * arrangements — each its need at a Maßstab and its least Maßstab — to the box's stage, the
 * arrangement a stage draws, its Maßstab and an arrangement's least box.
 *
 * @module lib/heating/stageChoice
 * @remarks
 * The plan function stays each type's only size source (ADR-0122 Nachtrag K7): the type names its
 * arrangements, their needs, least Maßstäbe and ranks, and keeps every threshold; this module only
 * runs the choice the types share. An arrangement holds while its need at its least Maßstab fits the
 * box (`boxHolds`); it draws at the largest Maßstab its box holds (`fittingScale`), never below its
 * least. Pure; no component.
 */

import { fittingScale } from './scaleRule';
import { boxHolds, type MeasuredBox, type SizeStage } from './stageRule';

/** An arrangement as its type names it. A type may add what its plan reads (column count, segment). */
export interface Arrangement {
    /** The least Maßstab it may draw at (`leastScale`). */
    readonly least: number;
    /**
     * What its parts need at a Maßstab, in px. It may read the box's width where parts wrap in it; it
     * must grow with the Maßstab.
     */
    readonly need: (scale: number, box: MeasuredBox) => MeasuredBox;
}

/**
 * A stage's arrangements in ranks: an earlier rank wins whenever one of its arrangements holds;
 * within a rank the one with the larger Maßstab wins, the earlier on a tie.
 */
export type StageRanks<A extends Arrangement> = readonly (readonly A[])[];

/** The arrangement a stage draws in a box and the Maßstab it draws at. */
export interface ArrangementChoice<A extends Arrangement> {
    readonly arrangement: A;
    readonly scale: number;
}

/**
 * Whether an arrangement holds its content in a box: its need at its least Maßstab fits.
 *
 * @param arrangement - The arrangement.
 * @param box - The measured box.
 * @returns `true` while it holds.
 */
export const arrangementHolds = (arrangement: Arrangement, box: MeasuredBox): boolean =>
    boxHolds(box)(arrangement.need(arrangement.least, box));

/**
 * The box's stage (ADR-0122 Nr. 5): Voll while one of its arrangements holds, else Einfach while one
 * of its arrangements holds, else Mini.
 *
 * @param stages - The arrangements each drawn stage holds by, as the type's rule counts them.
 * @param stages.voll - Voll's arrangements.
 * @param stages.einfach - Einfach's arrangements.
 * @param box - The measured box.
 * @returns The stage the box allows.
 */
export function boxStage(
    stages: { readonly voll: readonly Arrangement[]; readonly einfach: readonly Arrangement[] },
    box: MeasuredBox,
): SizeStage {
    if (stages.voll.some(arrangement => arrangementHolds(arrangement, box))) {
        return 'voll';
    }
    return stages.einfach.some(arrangement => arrangementHolds(arrangement, box)) ? 'einfach' : 'mini';
}

/**
 * The arrangement a stage draws in a box: of the first rank with a holding arrangement the one whose
 * box holds the larger Maßstab (the earlier on a tie), at that Maßstab and never below its least. A
 * box too small for the stage — floored in the dialog — draws the type's floor at its least Maßstab.
 *
 * @param ranks - The stage's arrangements in ranks.
 * @param box - The measured box.
 * @param floor - What a box too small for the stage draws.
 * @returns The arrangement and its Maßstab.
 */
export function chooseArrangement<A extends Arrangement>(
    ranks: StageRanks<A>,
    box: MeasuredBox,
    floor: A,
): ArrangementChoice<A> {
    const fits = boxHolds(box);
    for (const rank of ranks) {
        let best: { arrangement: A; found: number } | undefined;
        for (const arrangement of rank) {
            if (!arrangementHolds(arrangement, box)) {
                continue;
            }
            // Compared as found, before the least: a found Maßstab is rounded down to a thousandth.
            const found = fittingScale(scale => fits(arrangement.need(scale, box)));
            if (!best || found > best.found) {
                best = { arrangement, found };
            }
        }
        if (best) {
            return { arrangement: best.arrangement, scale: Math.max(best.arrangement.least, best.found) };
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
 * @returns The least box in px.
 */
export function arrangementLeastBox(arrangement: Arrangement): MeasuredBox {
    const { least, need } = arrangement;
    return need(least, { ...UNBOUNDED, width: need(least, UNBOUNDED).width });
}

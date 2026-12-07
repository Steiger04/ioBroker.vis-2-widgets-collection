/**
 * What a list of the family leaves out of what is set up, and why: its size or its Ansicht (`lib/datetime/listPlan`).
 *
 * @module lib/datetime/listLeftOut
 * @remarks
 * The places it has no room for and the parts of its rows switched on that its plan does not show; what is not set up
 * is never left out, nor anything of a list without rows. Found by asking the plan what it would leave out without the
 * Ansicht, as the Tagesblick and the Tagesring do. It hangs on the box and the settings, never on the day: a hidden
 * row is no place left out. Pure.
 */
import type { MeasuredBox, SizeStage } from '../widgetFamily/stageRule';
import { listPlan, listStage, type ListPlan, type PlannedList } from './listPlan';

/** What a list leaves out. */
export interface ListLeftOut<Parts> {
    /** How many of the places set up have no room. */
    readonly places: number;
    /** The parts of its rows that are switched on and not shown. */
    readonly parts: readonly (keyof Parts)[];
}

/** What a list leaves out for each reason; what both have a part in counts for the size. */
export interface ListLeftOutReasons<Parts> {
    readonly ansicht: ListLeftOut<Parts>;
    readonly groesse: ListLeftOut<Parts>;
}

/** Nothing left out. */
const NOTHING = { places: 0, parts: [] } as const;

/**
 * What a plan leaves out of a list.
 *
 * @param plan - The plan.
 * @param list - The list.
 * @returns What it leaves out.
 */
function leftOutOf<Parts>(plan: ListPlan<Parts>, list: PlannedList<Parts>): ListLeftOut<Parts> {
    if (list.count === 0) {
        return NOTHING;
    }
    const full = list.ladder[0].parts as Readonly<Record<keyof Parts, unknown>>;
    const shown = plan.parts as Readonly<Record<keyof Parts, unknown>>;
    return {
        places: list.count - plan.places,
        parts: (Object.keys(full) as (keyof Parts)[]).filter(part => full[part] === true && shown[part] !== true),
    };
}

/**
 * What a list leaves out in a stage and box, by its reasons.
 *
 * @param stage - The stage it is drawn in (`ansicht` capped); `mini`: the tile.
 * @param box - The box it is drawn in.
 * @param list - The list as the type hands it in.
 * @returns What is left out, by its reasons.
 */
export function listLeftOutReasons<Parts>(
    stage: SizeStage,
    box: MeasuredBox,
    list: PlannedList<Parts>,
): ListLeftOutReasons<Parts> {
    const leftOut = leftOutOf(listPlan(stage, box, list), list);
    if (!list.coreOnly) {
        return { ansicht: NOTHING, groesse: leftOut };
    }
    // The tile has a box of its own, and no Ansicht leads to it.
    const free = { ...list, coreOnly: false };
    const despite = leftOutOf(listPlan(stage === 'mini' ? stage : listStage(box, free), box, free), free);
    const groesse = {
        places: Math.min(leftOut.places, despite.places),
        parts: leftOut.parts.filter(part => despite.parts.includes(part)),
    };
    return {
        ansicht: {
            places: leftOut.places - groesse.places,
            parts: leftOut.parts.filter(part => !groesse.parts.includes(part)),
        },
        groesse,
    };
}

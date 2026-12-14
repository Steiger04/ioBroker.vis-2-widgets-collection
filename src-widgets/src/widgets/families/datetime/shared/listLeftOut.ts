/**
 * What a list of the family leaves out of what is set up (`widgets/families/datetime/shared/listPlan`), as the family module of the
 * Weglassgründe and the Mini-Dialog takes it (`widgets/families/datetime/shared/leftOutReasons`).
 *
 * @module widgets/families/datetime/shared/listLeftOut
 * @remarks
 * The places it has no room for, the name on a tile too small for it, and the parts of its rows switched on that its
 * plan does not show — of these only the ones the type names: they count for the Mini-Dialog and the Platzhinweis
 * tells them; a part it does not name (the Symbol of the Zeitpunkte) only decorates. What is not set up is never left
 * out, nor anything of a list without rows. The Ansicht is the list's own setting (`coreOnly`): without it the list
 * shows more than its Kernzeilen. It hangs on the box and the settings, never on the day: a hidden row is no place left
 * out. Pure.
 */
import type { LeavingOut, PartCount } from './leftOutReasons';
import { listPlan, listStage, type PlannedList } from './listPlan';

/** What a list leaves out: how many places, the name on the tile, and each part of its rows the type names. */
export type ListLeftOut<Parts> = { readonly places: number; readonly name: boolean } & {
    readonly [Part in keyof Parts]: boolean;
};

/**
 * What a list hands the family.
 *
 * @param named - The parts of its rows that count, in the order the Platzhinweis names them.
 * @returns What it leaves out in a stage and box, its stage rule and its settings without the Ansicht.
 */
export function listLeftOut<Parts>(
    named: readonly (keyof Parts & string)[],
): LeavingOut<PlannedList<Parts>, ListLeftOut<Parts>> {
    const counted = (gone: (part: keyof Parts) => boolean): Record<keyof Parts & string, boolean> =>
        Object.fromEntries(named.map(part => [part, gone(part)])) as Record<keyof Parts & string, boolean>;
    return {
        stage: listStage,
        leftOut: (stage, box, list) => {
            if (list.count === 0) {
                return { places: 0, name: false, ...counted(() => false) } as ListLeftOut<Parts>;
            }
            const plan = listPlan(stage, box, list);
            const full = list.ladder[0].parts as Readonly<Record<keyof Parts, unknown>>;
            const shown = plan.parts as Readonly<Record<keyof Parts, unknown>>;
            return {
                places: list.count - plan.places,
                name: !plan.named,
                ...counted(part => full[part] === true && shown[part] !== true),
            } as ListLeftOut<Parts>;
        },
        parts: {
            places: 'content',
            name: 'content',
            ...Object.fromEntries(named.map(part => [part, 'content'])),
        } as { readonly [Part in keyof ListLeftOut<Parts>]: PartCount },
        withoutAnsicht: list => ({ ...list, coreOnly: false }),
    };
}

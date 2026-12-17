/**
 * Where the water of a Beet stands (ADR-0147): what its valve reports, with what it was told and has not reported yet.
 *
 * @module widgets/families/house/shared/waterStatus
 * @remarks
 * Guard rail „water is never glossed over“: `off` is only a valve that has reported so and was told nothing since that it
 * has not answered. Pure.
 */
import type { OpenWater, Water } from './bedWater';
import { REPORT_MS, type GardenDeed } from './gardenActions';
import type { BedSituation } from './gardenSituation';

/** What the Beete were told, by their ids. */
export interface OperatedWater {
    /** What has not been reported yet. */
    readonly asked: ReadonlyMap<string, GardenDeed>;
    /** What was not answered. */
    readonly silent: ReadonlyMap<string, GardenDeed>;
}

/** Nothing was told. */
export const NOTHING_TOLD: OperatedWater = { asked: new Map(), silent: new Map() };

/** Where the water of a Beet stands. */
export type WaterStatus =
    /** It runs, whoever started it. */
    | { readonly kind: 'running'; readonly water: OpenWater }
    | {
          /**
           * `opening`, `closing`: the valve was told so and has not reported it yet. `unclear`: it did not answer, the
           * water may be running. `waiting`: the valve is closed and opens once its turn has come, also where it was told
           * to stop before that. The others: what the valve reports, `none` without one.
           */
          readonly kind: 'off' | 'opening' | 'closing' | 'unclear' | Exclude<Water['kind'], 'open' | 'closed'>;
      };

/**
 * Whether the valve of a Beet should have closed by now: it was told so, by whomever, and still reports that it is open.
 *
 * @param bed - The Beet.
 * @param bed.water - Its water.
 * @param now - The current time (ms).
 * @returns Whether it should.
 */
export const isOverdue = ({ water }: Pick<BedSituation, 'water'>, now: number): boolean =>
    water.kind === 'open' && water.told !== undefined && now - water.told >= REPORT_MS;

/**
 * Where the water of a Beet stands.
 *
 * @param bed - The Beet.
 * @param bed.device - The device of the list.
 * @param bed.device.id - Its id.
 * @param bed.water - What its valve reports.
 * @param operated - Where operating the garden stands.
 * @param operated.asked - What has not been reported yet.
 * @param operated.silent - What was not answered.
 * @param overdue - The ids of the Beete that should have closed by now ({@link isOverdue}).
 * @returns The status.
 */
export function waterStatus(
    { device: { id }, water }: { readonly device: { readonly id: string }; readonly water: Water },
    { asked, silent }: OperatedWater,
    overdue: ReadonlySet<string>,
): WaterStatus {
    const deed = asked.get(id);
    if (deed && water.kind !== 'waiting') {
        return { kind: deed === 'stop' ? 'closing' : 'opening' };
    }
    if (silent.has(id) || overdue.has(id)) {
        return { kind: 'unclear' };
    }
    if (water.kind === 'open') {
        return water.told === undefined ? { kind: 'running', water } : { kind: 'closing' };
    }
    return { kind: water.kind === 'closed' ? 'off' : water.kind };
}

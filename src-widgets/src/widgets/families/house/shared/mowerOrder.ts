/**
 * What a mower was told and has not reported yet (ADR-0147).
 *
 * @module widgets/families/house/shared/mowerOrder
 * @remarks
 * It stands beside what the mower does, never in its place: a mower is where it says it is, not where it was sent. Pure.
 */
import type { GardenOperatorState } from './gardenOperator';
import { isStuck, type MowerSituation } from './mowerSituation';

/** `go`, `dock`: it was told so and has not reported it yet; `silent`: it did not react. */
export type MowerOrder = 'go' | 'dock' | 'silent';

/**
 * What a mower was told last.
 *
 * @param mower - The mower.
 * @param operated - Where operating the garden stands.
 * @param operated.asked - What has not been reported yet.
 * @param operated.silent - What was not answered.
 * @returns The order; `undefined` where it has done it or was told nothing, and for one that is stuck: that counts.
 */
export function mowerOrder(
    mower: MowerSituation,
    { asked, silent }: Pick<GardenOperatorState, 'asked' | 'silent'>,
): MowerOrder | undefined {
    const { id } = mower.device;
    const deed = asked.get(id);
    if (isStuck(mower)) {
        return undefined;
    }
    return deed === 'go' || deed === 'dock' ? deed : silent.has(id) ? 'silent' : undefined;
}

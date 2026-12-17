/**
 * Which water has gone past its time, as time passes.
 *
 * @module widgets/families/house/shared/useLateWater
 */
import { useMemo } from 'react';

import { useNowReading } from '@/widgets/families/shared/now';
import type { BedSituation } from './gardenSituation';
import { lateWaterAt, NOTHING_LATE, type LateWater } from './valves';

/**
 * The Beete that should have closed by now, and those whose water runs too long. The component is drawn anew when one of
 * them gets there.
 *
 * @param beds - The Beete.
 * @returns Their ids; the same object as long as nothing has changed.
 */
export function useLateWater(beds: readonly BedSituation[]): LateWater {
    const ids = useNowReading(now => {
        const { overdue, tooLong } = now && beds.length ? lateWaterAt(beds, now.at) : NOTHING_LATE;
        return JSON.stringify([[...overdue], [...tooLong]]);
    });
    return useMemo(() => {
        const [overdue, tooLong] = JSON.parse(ids) as [string[], string[]];
        return { overdue: new Set(overdue), tooLong: new Set(tooLong) };
    }, [ids]);
}

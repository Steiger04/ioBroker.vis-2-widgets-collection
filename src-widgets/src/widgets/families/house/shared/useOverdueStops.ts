/**
 * Which Beete should have closed by now, as time passes.
 *
 * @module widgets/families/house/shared/useOverdueStops
 */
import { useMemo } from 'react';

import { useNowReading } from '@/widgets/families/shared/now';
import type { BedSituation } from './gardenSituation';
import { isOverdue } from './waterStatus';

/**
 * The Beete that were told to stop and should have by now. The component is drawn anew when one of them gets there.
 *
 * @param beds - The Beete.
 * @returns Their ids.
 */
export function useOverdueStops(beds: readonly BedSituation[]): ReadonlySet<string> {
    const ids = useNowReading(now =>
        JSON.stringify(now ? beds.filter(bed => isOverdue(bed, now.at)).map(({ device }) => device.id) : []),
    );
    return useMemo(() => new Set(JSON.parse(ids) as string[]), [ids]);
}

/**
 * The sun of a widget: of the calendar day it shows, at its Standort, and how high it stands now.
 *
 * @module widgets/families/datetime/shared/daySun
 * @remarks
 * Everything that draws the sun reads it here, so loading, missing and keeping it are settled once: no part
 * puts the time, the Standort and the sun of a day (`widgets/families/datetime/shared/sunCore`) together itself.
 */
import { useMemo, useState } from 'react';

import { useLocation } from './location';
import type { Reported } from '@/widgets/families/shared/missing';
import { useNow } from '@/widgets/families/shared/now';
import { keepDaySun, type DaySun } from './sunCore';

/**
 * The sun of the widget, by the rule for what is missing (`widgets/families/shared/missing`).
 *
 * @returns The sun; `undefined` while there is no time or the Standort is awaited, `null` without a Standort.
 */
export function useDaySun(): Reported<DaySun> {
    const now = useNow('minute');
    const { point } = useLocation();
    const [sunAt] = useState(keepDaySun);
    const at = now?.at;
    const zone = now?.zone;
    return useMemo(() => {
        if (at === undefined || zone === undefined || point === undefined) {
            return undefined;
        }
        return point ? sunAt({ at, zone }, point) : null;
    }, [sunAt, at, zone, point]);
}

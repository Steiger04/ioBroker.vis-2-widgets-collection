/**
 * Zeitraum renderer.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/DateTimePeriodCollection
 * @remarks
 * The body inside the Collection frame: the frame draws the card and its general lines `header` and `footer`
 * without a main OID (`useData('')`), no corner icon; everything else is the content (`PeriodContent`).
 */
import type { ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import useData from '@/core/state/useData';
import PeriodContent from './PeriodContent';

/**
 * The Zeitraum in its frame.
 *
 * @param props - Component props.
 * @param props.weekStart - The Wochenbeginn as the class read it from the system settings, 0 = Sunday; none (a body
 *     rendered on its own): that of the language.
 * @param props.storedArt - `art` as the project stores it.
 * @returns The frame with the content.
 */
function DateTimePeriodCollection({
    weekStart,
    storedArt,
}: {
    readonly weekStart?: number;
    readonly storedArt?: unknown;
}): ReactElement {
    const { data } = useData('');

    return (
        <CollectionBase
            data={data}
            cornerIcon={false}
        >
            <PeriodContent
                weekStart={weekStart}
                storedArt={storedArt}
            />
        </CollectionBase>
    );
}

export default DateTimePeriodCollection;

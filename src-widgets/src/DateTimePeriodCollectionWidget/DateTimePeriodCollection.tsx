/**
 * Zeitraum renderer.
 *
 * @module DateTimePeriodCollectionWidget/DateTimePeriodCollection
 * @remarks
 * The body inside the Collection frame: the frame draws the card and its general lines `header` and `footer`
 * without a main OID (`useData('')`), no corner icon; everything else is the content (`PeriodContent`).
 */
import type { ReactElement } from 'react';

import CollectionBase from '../components/CollectionBase';
import useData from '../hooks/useData';
import PeriodContent from './PeriodContent';

/**
 * The Zeitraum in its frame.
 *
 * @param props - Component props.
 * @param props.weekStart - The Wochenbeginn, 0 = Sunday; Monday (ISO) where none is handed.
 * @param props.storedArt - `art` as the project stores it.
 * @returns The frame with the content.
 */
function DateTimePeriodCollection({
    weekStart = 1,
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

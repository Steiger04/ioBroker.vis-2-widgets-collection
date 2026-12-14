/**
 * Tagesring renderer.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/DateTimeDayRingCollection
 * @remarks
 * The body inside the Collection frame: the frame draws the card and its general lines `header` and `footer`
 * without a main OID (`useData('')`), no corner icon; everything else is the content (`DayRingContent`).
 */
import type { ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import useData from '@/core/state/useData';
import DayRingContent, { type DayRingHost } from './DayRingContent';

/**
 * The Tagesring in its frame.
 *
 * @param host - See {@link DayRingHost}.
 * @returns The frame with the content.
 */
function DateTimeDayRingCollection(host: DayRingHost): ReactElement {
    const { data } = useData('');

    return (
        <CollectionBase
            data={data}
            cornerIcon={false}
        >
            <DayRingContent {...host} />
        </CollectionBase>
    );
}

export default DateTimeDayRingCollection;

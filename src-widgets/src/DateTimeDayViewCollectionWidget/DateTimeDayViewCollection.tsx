/**
 * Uhr und Tagesblick renderer.
 *
 * @module DateTimeDayViewCollectionWidget/DateTimeDayViewCollection
 * @remarks
 * The body inside the Collection frame: the frame draws the card and its general lines `header` and
 * `footer` without a main OID (`useData('')`), no corner icon; everything else is the content
 * (`DayViewContent`). Without anything bound there is a time to show, so it never needs a notice.
 */
import type { ReactElement } from 'react';

import CollectionBase from '../components/CollectionBase';
import useData from '../hooks/useData';
import DayViewContent, { type DayViewHost } from './DayViewContent';

/**
 * The Tagesblick in its frame.
 *
 * @param host - See {@link DayViewHost}.
 * @returns The frame with the content.
 */
function DateTimeDayViewCollection(host: DayViewHost): ReactElement {
    const { data } = useData('');

    return (
        <CollectionBase
            data={data}
            cornerIcon={false}
        >
            <DayViewContent {...host} />
        </CollectionBase>
    );
}

export default DateTimeDayViewCollection;

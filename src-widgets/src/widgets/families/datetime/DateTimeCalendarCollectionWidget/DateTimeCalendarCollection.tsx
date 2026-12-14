/**
 * Kalender renderer.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/DateTimeCalendarCollection
 * @remarks
 * The body inside the Collection frame: the frame draws the card and its general lines `header` and `footer`
 * without a main OID (`useData('')`), no corner icon; everything else is the content (`CalendarContent`).
 */
import type { ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import useData from '@/core/state/useData';
import CalendarContent, { type CalendarHost } from './CalendarContent';

/**
 * The Kalender in its frame.
 *
 * @param host - See {@link CalendarHost}.
 * @returns The frame with the content.
 */
function DateTimeCalendarCollection(host: CalendarHost): ReactElement {
    const { data } = useData('');

    return (
        <CollectionBase
            data={data}
            cornerIcon={false}
        >
            <CalendarContent {...host} />
        </CollectionBase>
    );
}

export default DateTimeCalendarCollection;

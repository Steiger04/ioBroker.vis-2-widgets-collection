/**
 * Wecker renderer.
 *
 * @module DateTimeAlarmCollectionWidget/DateTimeAlarmCollection
 * @remarks
 * The body inside the Collection frame: the frame draws the card and its general lines `header` and `footer`
 * without a main OID (`useData('')`), no corner icon; everything else is the content (`AlarmContent`).
 */
import type { ReactElement } from 'react';

import CollectionBase from '../components/CollectionBase';
import useData from '../hooks/useData';
import AlarmContent, { type AlarmContentProps } from './AlarmContent';

/**
 * The Wecker in its frame.
 *
 * @param props - See {@link AlarmContentProps}.
 * @param props.weekStart - The Wochenbeginn as the class read it.
 * @returns The frame with the content.
 */
function DateTimeAlarmCollection({ weekStart }: AlarmContentProps): ReactElement {
    const { data } = useData('');

    return (
        <CollectionBase
            data={data}
            cornerIcon={false}
        >
            <AlarmContent weekStart={weekStart} />
        </CollectionBase>
    );
}

export default DateTimeAlarmCollection;

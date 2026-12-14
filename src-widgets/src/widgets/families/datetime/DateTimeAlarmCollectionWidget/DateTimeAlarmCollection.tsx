/**
 * Wecker renderer.
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/DateTimeAlarmCollection
 * @remarks
 * The body inside the Collection frame: the frame draws the card and its general lines `header` and `footer`
 * without a main OID (`useData('')`), no corner icon; everything else is the content (`AlarmContent`). While the
 * Wecker will ring its card is the sky of that moment (`wakeScene`); else it is the theme's.
 */
import { useState, type ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import useData from '@/core/state/useData';
import AlarmContent, { type AlarmContentProps } from './AlarmContent';
import { WAKE_SURFACE } from './wakeScene';

/**
 * The Wecker in its frame.
 *
 * @param props - See {@link AlarmContentProps}.
 * @param props.weekStart - The Wochenbeginn as the class read it.
 * @returns The frame with the content.
 */
function DateTimeAlarmCollection({ weekStart }: Pick<AlarmContentProps, 'weekStart'>): ReactElement {
    const { data } = useData('');
    const [ringing, setRinging] = useState(false);

    return (
        <CollectionBase
            data={data}
            cornerIcon={false}
            surface={ringing ? WAKE_SURFACE : undefined}
        >
            <AlarmContent
                weekStart={weekStart}
                onRinging={setRinging}
            />
        </CollectionBase>
    );
}

export default DateTimeAlarmCollection;

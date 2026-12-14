/**
 * Sonne & Mond renderer.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/DateTimeSunMoonCollection
 * @remarks
 * The body inside the Collection frame: the frame draws the card and its general lines `header` and `footer`
 * without a main OID (`useData('')`), no corner icon; everything else is the content (`SunMoonContent`).
 */
import type { ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import useData from '@/core/state/useData';
import SunMoonContent, { type SunMoonHost } from './SunMoonContent';

/**
 * Sonne & Mond in its frame.
 *
 * @param host - See {@link SunMoonHost}.
 * @returns The frame with the content.
 */
function DateTimeSunMoonCollection(host: SunMoonHost): ReactElement {
    const { data } = useData('');

    return (
        <CollectionBase
            data={data}
            cornerIcon={false}
        >
            <SunMoonContent {...host} />
        </CollectionBase>
    );
}

export default DateTimeSunMoonCollection;

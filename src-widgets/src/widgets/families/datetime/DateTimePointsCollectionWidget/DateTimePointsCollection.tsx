/**
 * Zeitpunkte renderer.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/DateTimePointsCollection
 * @remarks
 * The body inside the Collection frame: the frame draws the card and its general lines `header` and `footer`
 * without a main OID (`useData('')`), no corner icon; everything else is the content (`PointsContent`).
 */
import type { ReactElement } from 'react';

import CollectionBase from '@/components/CollectionBase';
import useData from '@/hooks/useData';
import PointsContent from './PointsContent';

/**
 * The Zeitpunkte in their frame.
 *
 * @returns The frame with the content.
 */
function DateTimePointsCollection(): ReactElement {
    const { data } = useData('');

    return (
        <CollectionBase
            data={data}
            cornerIcon={false}
        >
            <PointsContent />
        </CollectionBase>
    );
}

export default DateTimePointsCollection;

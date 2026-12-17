/**
 * The widget „Lichtspur“ in its frame, over the house of the installation.
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/HouseLightTraceCollection
 * @remarks
 * The frame draws the card and its general lines `header` / `footer` without a main OID (`useData('')`) and without
 * a corner icon.
 */
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import useData from '@/core/state/useData';
import CollectionBase from '@/core/widget/CollectionBase';
import { StoredHouse } from '@/widgets/families/house/shared/House';

import HouseLightTraceContent from './HouseLightTraceContent';
import type { HouseLightTraceCollectionContextProps } from '@/types';

/**
 * The widget „Lichtspur“ in its frame.
 *
 * @returns The frame with the content.
 */
function HouseLightTraceCollection(): ReactElement {
    const { socket, setValue } = useContext(CollectionContext) as HouseLightTraceCollectionContextProps;
    const { data } = useData('');

    return (
        <CollectionBase
            data={data}
            cornerIcon={false}
        >
            <StoredHouse
                connection={socket}
                write={setValue}
            >
                <HouseLightTraceContent />
            </StoredHouse>
        </CollectionBase>
    );
}

export default HouseLightTraceCollection;

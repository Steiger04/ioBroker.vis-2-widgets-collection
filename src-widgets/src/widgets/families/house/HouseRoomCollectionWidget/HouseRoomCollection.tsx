/**
 * The widget „Raum“ in its frame, over the house of the installation.
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/HouseRoomCollection
 * @remarks
 * The frame draws the card and its general lines `header` / `footer` without a main OID (`useData('')`) and without
 * a corner icon.
 */
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import useData from '@/core/state/useData';
import CollectionBase from '@/core/widget/CollectionBase';
import { StoredHouse } from '@/widgets/families/house/shared/House';

import HouseRoomContent from './HouseRoomContent';
import type { HouseRoomCollectionContextProps } from '@/types';

/**
 * The widget „Raum“ in its frame.
 *
 * @returns The frame with the content.
 */
function HouseRoomCollection(): ReactElement {
    const { socket, setValue } = useContext(CollectionContext) as HouseRoomCollectionContextProps;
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
                <HouseRoomContent />
            </StoredHouse>
        </CollectionBase>
    );
}

export default HouseRoomCollection;

/**
 * The widget „Gute Nacht“ in its frame, over the house of the installation.
 *
 * @module widgets/families/house/HouseGoodNightCollectionWidget/HouseGoodNightCollection
 * @remarks
 * The frame draws the card and its general lines `header` / `footer` without a main OID (`useData('')`) and without
 * a corner icon. Inside it the stored house (`StoredHouse`) around the content: a preview draws the same content over
 * a list of its own.
 */
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import useData from '@/core/state/useData';
import CollectionBase from '@/core/widget/CollectionBase';
import { StoredHouse } from '@/widgets/families/house/shared/House';

import HouseGoodNightContent from './HouseGoodNightContent';
import type { HouseGoodNightCollectionContextProps } from '@/types';

/**
 * The widget „Gute Nacht“ in its frame.
 *
 * @returns The frame with the content.
 */
function HouseGoodNightCollection(): ReactElement {
    const { socket, setValue } = useContext(CollectionContext) as HouseGoodNightCollectionContextProps;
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
                <HouseGoodNightContent />
            </StoredHouse>
        </CollectionBase>
    );
}

export default HouseGoodNightCollection;

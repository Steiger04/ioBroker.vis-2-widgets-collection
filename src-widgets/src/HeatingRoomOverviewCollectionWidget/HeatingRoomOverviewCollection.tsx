/**
 * Raumübersicht renderer.
 *
 * @module HeatingRoomOverviewCollectionWidget/HeatingRoomOverviewCollection
 * @remarks
 * The body inside the Collection frame (ADR-0123): the frame draws the card and its general lines
 * `header` / `footer` without a main OID (`useData('')`, as Light2), no corner icon. Without an
 * entry the frame shows the type's own notice „Heizzonen hinzufügen“ and reports a valid type
 * (ADR-0123 Nachtrag 2026-11-28), never its OID hint. Otherwise it shows the content
 * (`RoomOverviewContent`).
 */
import { useContext, type ReactElement } from 'react';

import CollectionBase from '../components/CollectionBase';
import { CollectionContext } from '../components/CollectionProvider';
import useData from '../hooks/useData';
import { entryCountOf } from '../lib/heating/entryListShape';
import { translate } from '../lib/translate';
import RoomOverviewContent from './RoomOverviewContent';
import type { HeatingRoomOverviewCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The notice without an entry (the family's namespace; house types with circuits name their own). */
export const ADD_ZONES_NOTICE = 'heating_notice_add_zones';

/**
 * The Raumübersicht in its frame.
 *
 * @returns The frame with the notice or the content.
 */
function HeatingRoomOverviewCollection(): ReactElement {
    const {
        widget: { data: rxData },
    } = useContext(CollectionContext) as HeatingRoomOverviewCollectionContextProps;

    // Header and footer without a main OID: the main Bedeutung of an entry is no `oid` (ADR-0123 Nr. 5).
    const { data } = useData('');
    const empty = entryCountOf(rxData as WidgetData) === 0;

    return (
        <CollectionBase
            data={data}
            notice={empty ? translate(ADD_ZONES_NOTICE) : undefined}
            cornerIcon={false}
        >
            <RoomOverviewContent />
        </CollectionBase>
    );
}

export default HeatingRoomOverviewCollection;

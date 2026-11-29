/**
 * Servicemeldungen renderer.
 *
 * @module HeatingServiceMessagesCollectionWidget/HeatingServiceMessagesCollection
 * @remarks
 * The body inside the Collection frame (ADR-0123): the frame draws the card and its general lines
 * `header` / `footer` without a main OID (`useData('')`, as Light2), no corner icon. Without a
 * device in its list and with the Homematic-Zusatz off, the frame shows the type's own notice
 * „Geräte hinzufügen oder Servicemeldungen der Zentrale einschalten“ and reports a valid type
 * (ADR-0123 Nr. 5 and Nachtrag 2026-11-28 „Empty list“), never its OID hint. Otherwise it shows the
 * content (`ServiceMessagesContent`).
 */
import { useContext, type ReactElement } from 'react';

import CollectionBase from '../components/CollectionBase';
import { CollectionContext } from '../components/CollectionProvider';
import useData from '../hooks/useData';
import { entryCountOf } from '../lib/heating/entryListShape';
import { translate } from '../lib/translate';
import ServiceMessagesContent from './ServiceMessagesContent';
import type { HeatingServiceMessagesCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The notice without devices and without the Homematic-Zusatz. */
export const ADD_DEVICES_NOTICE = 'heating_notice_add_devices_or_central';

/**
 * The Servicemeldungen in its frame.
 *
 * @returns The frame with the notice or the content.
 */
function HeatingServiceMessagesCollection(): ReactElement {
    const {
        widget: { data: rxData },
    } = useContext(CollectionContext) as HeatingServiceMessagesCollectionContextProps;

    // Header and footer without a main OID: the main Bedeutung is no `oid` (ADR-0123 Nr. 5).
    const { data } = useData('');
    const stored = rxData as WidgetData;
    const empty = entryCountOf(stored) === 0 && stored.servicemeldungenZentrale !== true;

    return (
        <CollectionBase
            data={data}
            notice={empty ? translate(ADD_DEVICES_NOTICE) : undefined}
            cornerIcon={false}
        >
            <ServiceMessagesContent />
        </CollectionBase>
    );
}

export default HeatingServiceMessagesCollection;

/**
 * Verlauf renderer.
 *
 * @module HeatingHistoryCollectionWidget/HeatingHistoryCollection
 * @remarks
 * The body inside the Collection frame (ADR-0123): the frame draws the card and its general lines
 * `header` / `footer` without a main OID (`useData('')`, as Light2), no corner icon. Without an id
 * of its main Bedeutung `ist` the frame shows the type's own notice „Ist binden“ and
 * reports a valid type (ADR-0123 Nr. 5), never its OID hint. Otherwise it shows the content
 * (`HistoryContent`).
 */
import { useContext, type ReactElement } from 'react';

import CollectionBase from '../components/CollectionBase';
import { CollectionContext } from '../components/CollectionProvider';
import useData from '../hooks/useData';
import { meaningKeys } from '../lib/heating/meaningCatalog';
import { boundIdOf } from '../lib/heating/zoneReading';
import { translate } from '../lib/translate';
import HistoryContent from './HistoryContent';
import type { HeatingHistoryCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The notice without the zone's main Bedeutung. */
export const BIND_ACTUAL_NOTICE = 'heating_notice_bind_actual';

/**
 * The Verlauf in its frame.
 *
 * @returns The frame with the notice or the content.
 */
function HeatingHistoryCollection(): ReactElement {
    const {
        widget: { data: rxData },
    } = useContext(CollectionContext) as HeatingHistoryCollectionContextProps;

    // Header and footer without a main OID: the main Bedeutung is no `oid` (ADR-0123 Nr. 5).
    const { data } = useData('');
    const unbound = boundIdOf(rxData as WidgetData, meaningKeys('ist').field) === undefined;

    return (
        <CollectionBase
            data={data}
            notice={unbound ? translate(BIND_ACTUAL_NOTICE) : undefined}
            cornerIcon={false}
        >
            <HistoryContent />
        </CollectionBase>
    );
}

export default HeatingHistoryCollection;

/**
 * Fußbodenheizung renderer.
 *
 * @module HeatingFloorCollectionWidget/HeatingFloorCollection
 * @remarks
 * The body inside the Collection frame (ADR-0123): the frame draws the card and its general lines
 * `header` / `footer` without a main OID (`useData('')`, as Light2), no corner icon. Without a
 * circuit the frame shows the type's own notice „Heizkreise hinzufügen“ and reports a valid type
 * (ADR-0123 Nachtrag 2026-11-28), never its OID hint. Otherwise it shows the content
 * (`FloorHeatingContent`).
 */
import { useContext, type ReactElement } from 'react';

import CollectionBase from '../components/CollectionBase';
import { CollectionContext } from '../components/CollectionProvider';
import useData from '../hooks/useData';
import { numberedListCountOf } from '../lib/heating/numberedList';
import { VALVE_NUMBERED_LIST } from '../lib/heating/valveListShape';
import { translate } from '../lib/translate';
import FloorHeatingContent from './FloorHeatingContent';
import type { HeatingFloorCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The notice without a circuit. */
export const ADD_CIRCUITS_NOTICE = 'heating_notice_add_circuits';

/**
 * The Fußbodenheizung in its frame.
 *
 * @returns The frame with the notice or the content.
 */
function HeatingFloorCollection(): ReactElement {
    const {
        widget: { data: rxData },
    } = useContext(CollectionContext) as HeatingFloorCollectionContextProps;

    // Header and footer without a main OID: the main Bedeutung of a zone is no `oid` (ADR-0123 Nr. 5).
    const { data } = useData('');
    const empty = numberedListCountOf(VALVE_NUMBERED_LIST, rxData as WidgetData) === 0;

    return (
        <CollectionBase
            data={data}
            notice={empty ? translate(ADD_CIRCUITS_NOTICE) : undefined}
            cornerIcon={false}
        >
            <FloorHeatingContent />
        </CollectionBase>
    );
}

export default HeatingFloorCollection;

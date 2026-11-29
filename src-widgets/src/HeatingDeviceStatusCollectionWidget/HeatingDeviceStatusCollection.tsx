/**
 * Gerätestatus renderer.
 *
 * @module HeatingDeviceStatusCollectionWidget/HeatingDeviceStatusCollection
 * @remarks
 * The body inside the Collection frame (ADR-0123): the frame draws the card and its general lines
 * `header` / `footer` without a main OID (`useData('')`, as Light2), no corner icon. Without an id
 * of its main Bedeutung `erreichbarkeit` the frame shows the type's own notice „Gerät binden“ and
 * reports a valid type (ADR-0123 Nr. 5), never its OID hint. Otherwise it shows the content
 * (`DeviceStatusContent`).
 */
import { useContext, type ReactElement } from 'react';

import CollectionBase from '../components/CollectionBase';
import { CollectionContext } from '../components/CollectionProvider';
import useData from '../hooks/useData';
import { meaningKeys } from '../lib/heating/meaningCatalog';
import { boundIdOf } from '../lib/heating/zoneReading';
import { translate } from '../lib/translate';
import DeviceStatusContent from './DeviceStatusContent';
import type { HeatingDeviceStatusCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The notice without the device's main Bedeutung. */
export const BIND_DEVICE_NOTICE = 'heating_notice_bind_device';

/**
 * The Gerätestatus in its frame.
 *
 * @returns The frame with the notice or the content.
 */
function HeatingDeviceStatusCollection(): ReactElement {
    const {
        widget: { data: rxData },
    } = useContext(CollectionContext) as HeatingDeviceStatusCollectionContextProps;

    // Header and footer without a main OID: the main Bedeutung is no `oid` (ADR-0123 Nr. 5).
    const { data } = useData('');
    const unbound = boundIdOf(rxData as WidgetData, meaningKeys('erreichbarkeit').field) === undefined;

    return (
        <CollectionBase
            data={data}
            notice={unbound ? translate(BIND_DEVICE_NOTICE) : undefined}
            cornerIcon={false}
        >
            <DeviceStatusContent />
        </CollectionBase>
    );
}

export default HeatingDeviceStatusCollection;

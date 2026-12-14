/**
 * Gerätestatus renderer.
 *
 * @module widgets/families/heating/HeatingDeviceStatusCollectionWidget/HeatingDeviceStatusCollection
 * @remarks
 * The body inside the Collection frame (ADR-0123): the frame draws the card and its general lines
 * `header` / `footer` without a main OID (`useData('')`, as Light2), no corner icon. Without a usable
 * object of its main Bedeutung `erreichbarkeit` the frame shows the notice of its type declaration
 * (`widgets/families/heating/shared/typeDeclaration`) „Gerät binden“; the reachability takes every value
 * type, so no object type gives a notice. It
 * reports a valid type (ADR-0123 Nr. 5), never its OID hint. Otherwise it shows the content
 * (`DeviceStatusContent`).
 */
import { useContext, type ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import { CollectionContext } from '@/core/state/CollectionContext';
import useData from '@/core/state/useData';
import { DEVICE_STATUS_TYPE } from './deviceStatusFields';
import { typeNoticeKey } from '@/widgets/families/heating/shared/typeDeclaration';
import { translate } from '@/core/util/translate';
import DeviceStatusContent from '@/widgets/families/heating/shared/DeviceStatusContent';
import type { HeatingDeviceStatusCollectionContextProps } from '@/types';

import type { WidgetData } from '@iobroker/types-vis-2';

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
    const noticeKey = typeNoticeKey(DEVICE_STATUS_TYPE, rxData as WidgetData);

    return (
        <CollectionBase
            data={data}
            notice={noticeKey === undefined ? undefined : translate(noticeKey)}
            cornerIcon={false}
        >
            <DeviceStatusContent />
        </CollectionBase>
    );
}

export default HeatingDeviceStatusCollection;

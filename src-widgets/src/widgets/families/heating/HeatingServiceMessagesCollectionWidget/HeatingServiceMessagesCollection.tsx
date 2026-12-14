/**
 * Servicemeldungen renderer.
 *
 * @module widgets/families/heating/HeatingServiceMessagesCollectionWidget/HeatingServiceMessagesCollection
 * @remarks
 * The body inside the Collection frame (ADR-0123): the frame draws the card and its general lines
 * `header` / `footer` without a main OID (`useData('')`, as Light2), no corner icon. Without a
 * device in its list and with the Homematic-Zusatz off, the frame shows the notice of its type declaration
 * „Geräte hinzufügen oder Servicemeldungen der Zentrale einschalten“ and reports a valid type
 * (ADR-0123 Nr. 5 and Nachtrag 2026-11-28 „Empty list“), never its OID hint. Otherwise it shows the
 * content (`ServiceMessagesContent`).
 */
import { useContext, type ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import { CollectionContext } from '@/core/state/CollectionContext';
import useData from '@/core/state/useData';
import { SERVICE_MESSAGES_TYPE } from '@/widgets/families/heating/shared/serviceMessagesFields';
import { typeNoticeKey } from '@/widgets/families/heating/shared/typeDeclaration';
import { translate } from '@/core/util/translate';
import ServiceMessagesContent from './ServiceMessagesContent';
import type { HeatingServiceMessagesCollectionContextProps } from '@/types';

import type { WidgetData } from '@iobroker/types-vis-2';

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
    const noticeKey = typeNoticeKey(SERVICE_MESSAGES_TYPE, rxData as WidgetData);

    return (
        <CollectionBase
            data={data}
            notice={noticeKey === undefined ? undefined : translate(noticeKey)}
            cornerIcon={false}
        >
            <ServiceMessagesContent />
        </CollectionBase>
    );
}

export default HeatingServiceMessagesCollection;

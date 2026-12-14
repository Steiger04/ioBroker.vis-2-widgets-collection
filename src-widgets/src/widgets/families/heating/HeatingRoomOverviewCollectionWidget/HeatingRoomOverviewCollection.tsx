/**
 * Raumübersicht renderer.
 *
 * @module widgets/families/heating/HeatingRoomOverviewCollectionWidget/HeatingRoomOverviewCollection
 * @remarks
 * The body inside the Collection frame (ADR-0123): the frame draws the card and its general lines
 * `header` / `footer` without a main OID (`useData('')`, as Light2), no corner icon. Without an
 * entry the frame shows the notice of its type declaration „Heizzonen hinzufügen“ and reports a valid type
 * (ADR-0123 Nachtrag 2026-11-28), never its OID hint. Otherwise it shows the content
 * (`RoomOverviewContent`).
 */
import { useContext, type ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import { CollectionContext } from '@/core/state/CollectionContext';
import useData from '@/core/state/useData';
import { ROOM_OVERVIEW_TYPE } from './roomOverviewFields';
import { typeNoticeKey } from '@/widgets/families/heating/shared/typeDeclaration';
import { translate } from '@/core/util/translate';
import RoomOverviewContent from './RoomOverviewContent';
import type { HeatingRoomOverviewCollectionContextProps } from '@/types';

import type { WidgetData } from '@iobroker/types-vis-2';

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
    const noticeKey = typeNoticeKey(ROOM_OVERVIEW_TYPE, rxData as WidgetData);

    return (
        <CollectionBase
            data={data}
            notice={noticeKey === undefined ? undefined : translate(noticeKey)}
            cornerIcon={false}
        >
            <RoomOverviewContent />
        </CollectionBase>
    );
}

export default HeatingRoomOverviewCollection;

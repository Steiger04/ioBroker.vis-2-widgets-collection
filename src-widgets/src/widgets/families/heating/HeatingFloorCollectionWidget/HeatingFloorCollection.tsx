/**
 * Fußbodenheizung renderer.
 *
 * @module widgets/families/heating/HeatingFloorCollectionWidget/HeatingFloorCollection
 * @remarks
 * The body inside the Collection frame (ADR-0123): the frame draws the card and its general lines
 * `header` / `footer` without a main OID (`useData('')`, as Light2), no corner icon. Without a
 * circuit the frame shows the notice of its type declaration „Heizkreise hinzufügen“ and reports a valid type
 * (ADR-0123 Nachtrag 2026-11-28), never its OID hint. Otherwise it shows the content
 * (`FloorHeatingContent`).
 */
import { useContext, type ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import { CollectionContext } from '@/core/state/CollectionContext';
import useData from '@/core/state/useData';
import { FLOOR_HEATING_TYPE } from './floorHeatingFields';
import { typeNoticeKey } from '@/widgets/families/heating/shared/typeDeclaration';
import { translate } from '@/core/util/translate';
import FloorHeatingContent from './FloorHeatingContent';
import type { HeatingFloorCollectionContextProps } from '@/types';

import type { WidgetData } from '@iobroker/types-vis-2';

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
    const noticeKey = typeNoticeKey(FLOOR_HEATING_TYPE, rxData as WidgetData);

    return (
        <CollectionBase
            data={data}
            notice={noticeKey === undefined ? undefined : translate(noticeKey)}
            cornerIcon={false}
        >
            <FloorHeatingContent />
        </CollectionBase>
    );
}

export default HeatingFloorCollection;

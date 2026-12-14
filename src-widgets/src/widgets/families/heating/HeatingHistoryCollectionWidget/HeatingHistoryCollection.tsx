/**
 * Verlauf renderer.
 *
 * @module widgets/families/heating/HeatingHistoryCollectionWidget/HeatingHistoryCollection
 * @remarks
 * The body inside the Collection frame (ADR-0123): the frame draws the card and its general lines
 * `header` / `footer` without a main OID (`useData('')`, as Light2), no corner icon. Without a usable
 * object of its main Bedeutung `ist` the frame shows the notice of its type declaration
 * (`widgets/families/heating/shared/typeDeclaration`) „Ist binden“; for an actual-value object of another
 * type it says the actual value must be a number. It
 * reports a valid type (ADR-0123 Nr. 5), never its OID hint. Otherwise it shows the content
 * (`HistoryContent`).
 */
import { useContext, type ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import { CollectionContext } from '@/core/state/CollectionContext';
import useData from '@/core/state/useData';
import { HISTORY_TYPE } from './historyFields';
import { typeNoticeKey } from '@/widgets/families/heating/shared/typeDeclaration';
import { translate } from '@/core/util/translate';
import HistoryContent from './HistoryContent';
import type { HeatingHistoryCollectionContextProps } from '@/types';

import type { WidgetData } from '@iobroker/types-vis-2';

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
    const noticeKey = typeNoticeKey(HISTORY_TYPE, rxData as WidgetData);

    return (
        <CollectionBase
            data={data}
            notice={noticeKey === undefined ? undefined : translate(noticeKey)}
            cornerIcon={false}
        >
            <HistoryContent />
        </CollectionBase>
    );
}

export default HeatingHistoryCollection;

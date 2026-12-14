/**
 * Boost und Urlaub renderer.
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/HeatingBoostHolidayCollection
 * @remarks
 * The body inside the Collection frame (ADR-0123): the frame draws the card and its general lines
 * `header` / `footer` without a main OID (`useData('')`, as Light2), no corner icon. Without a usable
 * object of its main Bedeutung `soll` the frame shows the notice of its type declaration
 * (`widgets/families/heating/shared/typeDeclaration`) „Heizzone binden“; for a set-point object of another
 * type it says the set-point must be a number. It
 * reports a valid type (ADR-0123 Nr. 5), never its OID hint. Otherwise it shows the content
 * (`BoostHolidayContent`).
 */
import { useContext, type ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import { CollectionContext } from '@/core/state/CollectionContext';
import useData from '@/core/state/useData';
import { BOOST_HOLIDAY_TYPE } from './boostHolidayFields';
import { typeNoticeKey } from '@/widgets/families/heating/shared/typeDeclaration';
import { translate } from '@/core/util/translate';
import BoostHolidayContent from './BoostHolidayContent';
import type { HeatingBoostHolidayCollectionContextProps } from '@/types';

import type { WidgetData } from '@iobroker/types-vis-2';

/**
 * The Boost und Urlaub in its frame.
 *
 * @returns The frame with the notice or the content.
 */
function HeatingBoostHolidayCollection(): ReactElement {
    const {
        widget: { data: rxData },
    } = useContext(CollectionContext) as HeatingBoostHolidayCollectionContextProps;

    // Header and footer without a main OID: the main Bedeutung is no `oid` (ADR-0123 Nr. 5).
    const { data } = useData('');
    const noticeKey = typeNoticeKey(BOOST_HOLIDAY_TYPE, rxData as WidgetData);

    return (
        <CollectionBase
            data={data}
            notice={noticeKey === undefined ? undefined : translate(noticeKey)}
            cornerIcon={false}
        >
            <BoostHolidayContent />
        </CollectionBase>
    );
}

export default HeatingBoostHolidayCollection;

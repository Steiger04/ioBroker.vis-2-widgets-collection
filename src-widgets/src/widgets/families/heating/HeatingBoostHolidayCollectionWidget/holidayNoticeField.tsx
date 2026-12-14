/**
 * The panel InfoBox of Boost und Urlaub that says its Urlaub only shows (stage-3 spec „Boost und
 * Urlaub (Typ)“: without a writable Ende or trigger the surface is display only, with an InfoBox in
 * the panel).
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/holidayNoticeField
 * @remarks
 * Declared by the type's field module right after the Urlaubstemperatur. A custom field that stores
 * nothing: its name `urlaub:anzeige` is no data key. It reads the stored binding as the panel holds
 * it (ids, picked objects, Wertezuordnungen) through the Heizzonen-Lesung and the Urlaub's write rule
 * (`widgets/families/heating/HeatingBoostHolidayCollectionWidget/holidayWrites`); hidden while the zone is unbound — the type's own notice speaks then
 * — or while the Urlaub may be planned.
 */
import type React from 'react';

import { InfoBox } from '@/core/ui/controls';
import { guardWidgetData } from '@/core/fields/fieldFactories';
import { translate } from '@/core/util/translate';
import { holidayPlannable } from './holidayWrites';
import { meaningKeys } from '@/widgets/families/heating/shared/meaningCatalog';
import { boundIdOf, readZone } from '@/widgets/families/heating/shared/zoneReading';

import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** The name of the notice: no data key carries a colon. */
export const HOLIDAY_NOTICE_FIELD = 'urlaub:anzeige';

/** Whether the notice hides: the zone is unbound, or its Urlaub may be planned. */
const hidesNotice = (data: WidgetData): boolean =>
    boundIdOf(data, meaningKeys('soll').field) === undefined || holidayPlannable(readZone(data, {}));

/** The InfoBox. */
function HolidayNotice(): React.JSX.Element {
    return <InfoBox text={translate('heating_urlaub_nur_anzeige')} />;
}

/**
 * The notice field of the Urlaub that only shows.
 *
 * @returns The custom field.
 */
export function holidayNoticeField(): RxWidgetInfoAttributesField {
    return {
        name: HOLIDAY_NOTICE_FIELD,
        type: 'custom',
        label: '',
        noBinding: true,
        hidden: (data: WidgetData) => hidesNotice(data),
        component: guardWidgetData(() => <HolidayNotice />),
    };
}

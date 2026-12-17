/**
 * The fields of the widget „Gute Nacht“.
 *
 * @module widgets/families/house/HouseGoodNightCollectionWidget/houseGoodNightFields
 * @remarks
 * The devices are no fields: they stand in the device list of the installation (ADR-0147), and the first field opens
 * the window that sets it up. Stored in user projects from the first release on: `bezeichnung`, `ansicht` and
 * `inhaltsabstand`, as in the other families. It is always night here, so a missing location costs no more than the
 * season.
 */
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { locationNoteField } from '@/widgets/families/house/shared/locationNote';
import { houseSetupField } from '@/widgets/families/house/shared/setup/houseSetupField';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';

import type { RxWidgetInfoGroup } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
export const HOUSE_GOOD_NIGHT_TYPE_NAME = 'house_good_night_collection_widget';

/**
 * The panel groups of the widget „Gute Nacht“.
 *
 * @returns `common` and `house`.
 */
export function houseGoodNightFieldGroups(): RxWidgetInfoGroup[] {
    return [
        {
            name: 'common',
            // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
            fields: [createAiGuideField(`${HOUSE_GOOD_NIGHT_TYPE_NAME}_ai_guide`), ...familyCommonFields()],
        },
        {
            name: 'house',
            label: HOUSE_GOOD_NIGHT_TYPE_NAME,
            fields: [
                houseSetupField(),
                { name: 'bezeichnung', type: 'text', label: 'house_bezeichnung' },
                viewField(),
                contentInsetField(),
                locationNoteField('house_ohne_standort_nacht'),
            ],
        },
    ];
}

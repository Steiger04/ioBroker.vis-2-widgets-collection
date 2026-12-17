/**
 * The fields of the widget „Haus“.
 *
 * @module widgets/families/house/HouseOverviewCollectionWidget/houseOverviewFields
 * @remarks
 * The devices are no fields: they stand in the device list of the installation (ADR-0147), and the first field opens
 * the window that sets it up. Stored in user projects
 * from the first release on: `bezeichnung`, `ansicht` and `inhaltsabstand`, as in the other families.
 */
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { locationNoteField } from '@/widgets/families/house/shared/locationNote';
import { houseSetupField } from '@/widgets/families/house/shared/setup/houseSetupField';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';

import type { RxWidgetInfoGroup } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
export const HOUSE_OVERVIEW_TYPE_NAME = 'house_overview_collection_widget';

/**
 * The panel groups of the widget „Haus“.
 *
 * @returns `common` and `house`.
 */
export function houseOverviewFieldGroups(): RxWidgetInfoGroup[] {
    return [
        {
            name: 'common',
            // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
            fields: [createAiGuideField(`${HOUSE_OVERVIEW_TYPE_NAME}_ai_guide`), ...familyCommonFields()],
        },
        {
            name: 'house',
            label: HOUSE_OVERVIEW_TYPE_NAME,
            fields: [
                houseSetupField(),
                { name: 'bezeichnung', type: 'text', label: 'house_bezeichnung' },
                viewField(),
                contentInsetField(),
                locationNoteField(),
            ],
        },
    ];
}

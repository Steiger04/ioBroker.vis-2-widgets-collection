/**
 * The fields of the panel group „Sonne“ of the Tagesblick: its Sonnendarstellung and the Standort of the family.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewSunFields
 * @remarks
 * Fields of one type, not of the family: no other module of the family imports it; the Tagesblick hands
 * {@link showsSun} to its sources ({@link DAY_VIEW_LOCATION}). Stored in user projects from the first release on:
 * `sonnendarstellung` — how the sun is shown (ADR-0127, only the Tagesblick has Sonnendarstellungen). The Standort
 * is `widgets/families/datetime/shared/locationFields`.
 */
import { locationFields } from '@/widgets/families/datetime/shared/locationFields';
import { noteField } from '@/widgets/families/datetime/shared/PanelNote';
import type { LocationNaming } from '@/widgets/families/datetime/shared/WidgetLocation';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { DateTimeDayViewFieldsRxData } from '@/types/field-definitions/date-time-day-view-fields';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/** The values of `sonnendarstellung` with their label keys. */
export const SUN_VIEWS = [
    { value: 'tageskurve', label: 'datetime_sonnendarstellung_tageskurve' },
    { value: 'himmelsband', label: 'datetime_sonnendarstellung_himmelsband' },
    { value: 'himmel', label: 'datetime_sonnendarstellung_himmel' },
    { value: 'horizont', label: 'datetime_sonnendarstellung_horizont' },
    { value: 'keine', label: 'datetime_sonnendarstellung_keine' },
];

/**
 * Whether the Tagesblick shows a sun: with every Sonnendarstellung but „keine“. A bound one may be any.
 *
 * @param data - The widget's data, as they read or as they are stored.
 * @param data.sonnendarstellung - Its Sonnendarstellung.
 * @returns Whether it shows one.
 */
export const showsSun = ({ sonnendarstellung }: Pick<DateTimeDayViewFieldsRxData, 'sonnendarstellung'>): boolean =>
    sonnendarstellung !== 'keine';

/**
 * How the Tagesblick names its Standort (`widgets/families/datetime/shared/WidgetSources`): with a sun but for „keine“. Data without a
 * Sonnendarstellung read as with one, as an unset field does.
 */
export const DAY_VIEW_LOCATION: LocationNaming = {
    showsSun: data => !('sonnendarstellung' in data) || showsSun(data),
};

/**
 * The fields of the group.
 *
 * @returns `sonnendarstellung` (`tageskurve`), the note on the colour of the text on the sky, and the Standort,
 *   hidden without a sun.
 */
export function dayViewSunFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [
        {
            name: 'sonnendarstellung',
            type: 'select',
            label: 'datetime_sonnendarstellung',
            options: SUN_VIEWS,
            default: 'tageskurve',
            emptiedReadsUnset: true,
        },
        noteField('schriftfarbe', 'info'),
        ...locationFields(({ sonnendarstellung }) => !showsSun({ sonnendarstellung })),
    ];
}

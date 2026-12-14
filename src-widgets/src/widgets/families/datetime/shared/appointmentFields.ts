/**
 * The fields of the panel group „Termine und Feiertag“ of the date-and-time types (ADR-0130).
 *
 * @module widgets/families/datetime/shared/appointmentFields
 * @remarks
 * Stored in user projects from the first release on, like those of `widgets/families/datetime/shared/clockFields`:
 * - `termine` — the id of the data point with the list (`widgets/families/datetime/shared/appointments`). It has no default:
 *   appointments are private, so none are read until the user chooses a list;
 * - `termineAnzahl` — how many appointments are shown at most.
 */
import type { WidgetData, RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import { noteField } from './PanelNote';

/** How many appointments a widget may show. */
export const APPOINTMENT_COUNT = { min: 1, max: 10, standard: 3 } as const;

/**
 * How many appointments a widget shows at most, by its `termineAnzahl` as it reads it.
 *
 * @param termineAnzahl - The field's value, its default where it is unset.
 * @returns The number, rounded and within {@link APPOINTMENT_COUNT}.
 */
export const appointmentCountOf = (termineAnzahl: unknown): number =>
    Math.min(Math.max(Math.round(Number(termineAnzahl)), APPOINTMENT_COUNT.min), APPOINTMENT_COUNT.max);

/**
 * The fields of the group.
 *
 * @returns `termine` (empty) and, once it is set, `termineAnzahl` (3).
 */
export function appointmentFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [
        { name: 'termine', type: 'id', label: 'datetime_termine' },
        noteField('termine'),
        {
            name: 'termineAnzahl',
            type: 'number',
            label: 'datetime_termine_anzahl',
            min: APPOINTMENT_COUNT.min,
            max: APPOINTMENT_COUNT.max,
            default: APPOINTMENT_COUNT.standard,
            emptiedReadsUnset: true,
            hidden: (data: WidgetData) => !data.termine,
        },
    ];
}

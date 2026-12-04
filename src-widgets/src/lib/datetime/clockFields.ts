/**
 * The fields of the panel group „Uhr und Datum“ of the date-and-time types.
 *
 * @module lib/datetime/clockFields
 * @remarks
 * Stored in user projects from the first release on: a value may join, none disappears or changes its
 * meaning, and every later type uses the same names. An unknown stored value reads as the default.
 * - `sekundenZeigen` — the seconds in the time of day;
 * - `stundenformat` — the Stundenformat of every time in the widget (`lib/datetime/timeOfDay`).
 */
import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/** The values of `stundenformat` with their label keys. */
const HOURS = [
    { value: 'sprache', label: 'datetime_stundenformat_sprache' },
    { value: 'h24', label: 'datetime_stundenformat_h24' },
    { value: 'h12', label: 'datetime_stundenformat_h12' },
];

/**
 * The fields of the group.
 *
 * @returns `sekundenZeigen` (off) and `stundenformat` (`sprache`).
 */
export function clockFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [
        { name: 'sekundenZeigen', type: 'checkbox', label: 'datetime_sekunden', default: false },
        {
            name: 'stundenformat',
            type: 'select',
            label: 'datetime_stundenformat',
            options: HOURS,
            default: 'sprache',
            emptiedReadsUnset: true,
        },
    ];
}

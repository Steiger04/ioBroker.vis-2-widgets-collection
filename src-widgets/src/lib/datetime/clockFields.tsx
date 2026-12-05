/**
 * The fields of the panel group „Uhr und Datum“ of the date-and-time types.
 *
 * @module lib/datetime/clockFields
 * @remarks
 * Stored in user projects from the first release on: a value may join, none disappears or changes its
 * meaning, and every later type uses the same names. An unknown stored value reads as the default.
 * - `sekundenZeigen` — the seconds in the time of day;
 * - `stundenformat` — the Stundenformat of every time in the widget (`lib/datetime/timeOfDay`);
 * - the fields of the date (`lib/datetime/dateFields`);
 * - `zeitzone` — the IANA name of the zone everything in the widget is shown in; without one the device's
 *   (`lib/datetime/WidgetTime`);
 * - `zeitquelle` — the clock everything in the widget goes by (`lib/datetime/serverClock`).
 */
import { guardWidgetData } from '../fieldFactories';
import { dateFields } from './dateFields';
import { noteField } from './PanelNote';
import TimeZoneField from './TimeZoneField';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/** The values of `stundenformat` with their label keys. */
const HOURS = [
    { value: 'sprache', label: 'datetime_stundenformat_sprache' },
    { value: 'h24', label: 'datetime_stundenformat_h24' },
    { value: 'h12', label: 'datetime_stundenformat_h12' },
];

/** The values of `zeitquelle` with their label keys. */
const CLOCKS = [
    { value: 'geraet', label: 'datetime_zeitquelle_geraet' },
    { value: 'server', label: 'datetime_zeitquelle_server' },
];

/**
 * The fields of the group.
 *
 * @returns `sekundenZeigen` (off), `stundenformat` (`sprache`), the date, `zeitzone` (empty) and `zeitquelle`
 * (`geraet`).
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
        ...dateFields(),
        {
            name: 'zeitzone',
            type: 'custom',
            label: 'datetime_zeitzone',
            storedValue: 'string',
            default: '',
            component: guardWidgetData((_field: unknown, data, onDataChange, props) => (
                <TimeZoneField
                    name="zeitzone"
                    data={data}
                    onDataChange={onDataChange}
                    props={props}
                />
            )),
        },
        noteField('zeitzone'),
        {
            name: 'zeitquelle',
            type: 'select',
            label: 'datetime_zeitquelle',
            // Not in the option: the host widens the panel's table for a long one and cuts off every field.
            tooltip: 'datetime_zeitquelle_tooltip',
            options: CLOCKS,
            default: 'geraet',
            emptiedReadsUnset: true,
        },
        noteField('zeitquelle'),
    ];
}

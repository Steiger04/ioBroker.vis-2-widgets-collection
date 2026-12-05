/**
 * The family fields of the clock: each type puts its group „Uhr und Datum“ (or „Uhrzeit“) together from those
 * that act in it.
 *
 * @module lib/datetime/clockFields
 * @remarks
 * Stored in user projects from the first release on: a value may join, none disappears or changes its
 * meaning, and every later type uses the same names. An unknown stored value reads as the default.
 * - `sekundenZeigen` — the seconds in the time of day ({@link secondsField});
 * - `stundenformat` — the Stundenformat of every time in the widget (`lib/datetime/timeOfDay`, {@link hoursField});
 * - the fields of the date (`lib/datetime/dateFields`);
 * - `zeitzone` — the IANA name of the zone everything in the widget is shown in; without one the device's
 *   (`lib/datetime/WidgetTime`, {@link zoneFields});
 * - `zeitquelle` — the clock everything in the widget goes by (`lib/datetime/serverClock`, {@link clockSourceFields}).
 */
import { guardWidgetData } from '../fieldFactories';
import { noteField } from './PanelNote';
import TimeZoneField from './TimeZoneField';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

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

/** What a type adds to a family field: when it hides, what explains it. */
export interface FieldInType {
    readonly hidden?: (data: WidgetData) => boolean;
    readonly tooltip?: string;
}

/**
 * Whether the time of day shows its seconds.
 *
 * @returns `sekundenZeigen`, off.
 */
export const secondsField = (): RxWidgetInfoAttributesField => ({
    name: 'sekundenZeigen',
    type: 'checkbox',
    label: 'datetime_sekunden',
    default: false,
});

/**
 * The Stundenformat.
 *
 * @param inType - What the type adds.
 * @returns `stundenformat`, `sprache`.
 */
export const hoursField = (inType: FieldInType = {}): ExtendedField => ({
    name: 'stundenformat',
    type: 'select',
    label: 'datetime_stundenformat',
    options: HOURS,
    default: 'sprache',
    emptiedReadsUnset: true,
    ...inType,
});

/**
 * The zone of the widget, with its note.
 *
 * @param inType - What the type adds.
 * @returns `zeitzone`, empty, and the note.
 */
export const zoneFields = (inType: FieldInType = {}): (RxWidgetInfoAttributesField | ExtendedField)[] => [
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
        ...inType,
    },
    noteField('zeitzone'),
];

/**
 * The clock the widget goes by, with its note.
 *
 * @returns `zeitquelle`, `geraet`, and the note.
 */
export const clockSourceFields = (): (RxWidgetInfoAttributesField | ExtendedField)[] => [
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

/**
 * The family fields of the clock: each type puts its group „Uhr und Datum“ (or „Uhrzeit“) together from those
 * that act in it.
 *
 * @module widgets/families/datetime/shared/clockFields
 * @remarks
 * Stored in user projects from the first release on: a value may join, none disappears or changes its
 * meaning, and every later type uses the same names. An unknown stored value reads as the default.
 * - `sekundenZeigen` — the seconds in the time of day ({@link secondsField});
 * - `doppelpunktBlinken` and `blinktempo` — whether the colon of the running time blinks, and how fast
 *   (`widgets/families/datetime/shared/blink`, {@link blinkFields}): only in a type that shows the present time in digits;
 * - `stundenformat` — the Stundenformat of every time in the widget (`widgets/families/datetime/shared/timeOfDay`, {@link hoursField});
 * - the fields of the date (`widgets/families/datetime/shared/dateFields`);
 * - `zeitzone` — the IANA name of the zone everything in the widget is shown in; without one the device's
 *   (`widgets/families/datetime/shared/WidgetTime`, {@link zoneFields});
 * - `zeitquelle` — the clock everything in the widget goes by (`widgets/families/datetime/shared/serverClock`, {@link clockSourceFields}).
 */
import { noteField } from './PanelNote';
import { widgetZoneField } from './zoneFields';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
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

/** The values of `blinktempo` with their label keys. */
const TEMPOS = [
    { value: 'ruhig', label: 'datetime_blinktempo_ruhig' },
    { value: 'normal', label: 'datetime_blinktempo_normal' },
    { value: 'schnell', label: 'datetime_blinktempo_schnell' },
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
 * The blinking of the colon between hours and minutes.
 *
 * @param inType - What the type adds.
 * @param inType.hidden - Where the type shows no time in digits.
 * @returns `doppelpunktBlinken`, off, and with it `blinktempo`, `normal`.
 */
export const blinkFields = ({ hidden }: Pick<FieldInType, 'hidden'> = {}): (
    RxWidgetInfoAttributesField | ExtendedField
)[] => [
    {
        name: 'doppelpunktBlinken',
        type: 'checkbox',
        label: 'datetime_doppelpunkt_blinken',
        default: false,
        ...(hidden && { hidden }),
    },
    {
        name: 'blinktempo',
        type: 'select',
        label: 'datetime_blinktempo',
        // Not in the options: the host widens the panel's table for a long one and cuts off every field.
        tooltip: 'datetime_blinktempo_tooltip',
        options: TEMPOS,
        default: 'normal',
        emptiedReadsUnset: true,
        hidden: (data: WidgetData) => !data.doppelpunktBlinken || !!hidden?.(data),
    },
];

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
    { ...widgetZoneField(), ...inType },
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

/**
 * The zone fields of the date-and-time types: the widget's `zeitzone` and the zone of an Ort.
 *
 * @module widgets/families/datetime/shared/zoneFields
 * @remarks
 * Both store a whole IANA name or nothing (`widgets/families/datetime/shared/TimeZoneField`) and settle by one rule
 * (`widgets/families/datetime/shared/zoneSetting`). They differ in what holds while they are empty and in the binding: only the widget's
 * zone can be bound, so the zone of an Ort has no binding button (ADR-0129, Nachtrag „a zone per Ort“).
 */
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

import { guardWidgetData } from '@/core/fields/fieldFactories';
import { translate } from '@/core/util/translate';
import { isBinding } from '@/core/util/usableWidgetData';
import TimeZoneField from './TimeZoneField';
import { deviceZone } from '@/widgets/families/shared/deviceZone';

import type { ExtendedField } from '@/types/field-definitions/extended-field';

/**
 * A zone field.
 *
 * @param name - The stored key.
 * @param empty - What it says while it is empty, by the stored data of the selected widgets.
 * @returns The custom field, empty by default.
 */
const zoneField = (
    name: string,
    empty: (selected: readonly WidgetData[]) => string,
): RxWidgetInfoAttributesField | ExtendedField => ({
    name,
    type: 'custom',
    label: 'datetime_zeitzone',
    storedValue: 'string',
    default: '',
    component: guardWidgetData((_field: unknown, data, onDataChange, props) => (
        <TimeZoneField
            name={name}
            data={data}
            onDataChange={onDataChange}
            props={props}
            empty={empty}
        />
    )),
});

/**
 * The field `zeitzone`: empty is the device's zone.
 *
 * @returns The field.
 */
export const widgetZoneField = (): RxWidgetInfoAttributesField | ExtendedField =>
    zoneField('zeitzone', () => translate('datetime_zeitzone_geraet', deviceZone()));

/**
 * The zone an Ort without one of its own stands for, as the panel names it.
 *
 * @param selected - The stored data of the selected widgets.
 * @returns The widget's `zeitzone` as stored, the device's zone while it is empty; `undefined` while it is bound or
 *   the selected widgets differ in it.
 */
export function widgetZoneOf(selected: readonly WidgetData[]): string | undefined {
    const zones = new Set(selected.map(one => String(one.zeitzone ?? '')));
    const [zone] = zones;
    if (zones.size !== 1 || isBinding(zone)) {
        return undefined;
    }
    return zone || deviceZone();
}

/**
 * What an Ort without a zone of its own goes by, in words: the widget's zone.
 *
 * @param selected - The stored data of the selected widgets.
 * @returns „Like the widget (Europe/Berlin)“; without the zone while it is bound or differs between them.
 */
export function likeTheWidget(selected: readonly WidgetData[]): string {
    const zone = widgetZoneOf(selected);
    return zone ? translate('datetime_zeitzone_widget', zone) : translate('datetime_zeitzone_widget_kurz');
}

/**
 * The field of the zone of an Ort, `zeitzone{n}`: empty is the widget's zone; it cannot be bound.
 *
 * @param name - The stored key.
 * @returns The field.
 */
export const placeZoneField = (name: string): RxWidgetInfoAttributesField | ExtendedField => ({
    ...zoneField(name, likeTheWidget),
    noBinding: true,
});

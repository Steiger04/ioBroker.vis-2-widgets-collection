/**
 * The fields of the Standort of the date-and-time types: only a type that shows a sun has them.
 *
 * @module widgets/families/datetime/shared/locationFields
 * @remarks
 * Stored in user projects from the first release on, like those of `widgets/families/datetime/shared/clockFields`:
 * `standortBreite`, `standortLaenge` — the widget's own Standort; without one ioBroker's
 * (`widgets/families/datetime/shared/WidgetLocation`).
 *
 * The coordinates are text fields: a number field of the host takes no „52,52“ in some browsers, and the
 * Rückfall-Regel would drop one that is stored. What cannot be used is marked and stays as it is.
 */
import { translate } from '@/core/util/translate';
import { isBinding } from '@/core/util/usableWidgetData';
import { FURTHEST, coordinateOf, isNowhere } from '@/widgets/families/shared/geoPoint';
import { displayField } from '@/widgets/families/shared/panelDisplay';
import { noteField, textField } from './PanelNote';
import PlaceInForce from './PlaceInForce';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** Whether the widget shows no sun now, by its raw data: then a Standort changes nothing. */
type WithoutSun = (data: WidgetData) => boolean;

/** A coordinate of the widget's own Standort. */
const coordinateField = (
    name: string,
    label: string,
    furthest: number,
    withoutSun: WithoutSun,
): RxWidgetInfoAttributesField => ({
    name,
    type: 'text',
    label,
    hidden: withoutSun,
    error: (data: WidgetData) =>
        isNowhere(data.standortBreite, data.standortLaenge) ||
        ((data[name] ?? '') !== '' && !isBinding(data[name]) && coordinateOf(data[name], furthest) === undefined),
});

/**
 * The fields of the Standort.
 *
 * @param withoutSun - Whether the widget shows no sun now; then they are hidden.
 * @returns `standortBreite` and `standortLaenge` (empty), and the Standort that holds, with a note that the time
 *   does not follow it.
 */
export function locationFields(withoutSun: WithoutSun): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [
        coordinateField('standortBreite', 'datetime_standort_breite', FURTHEST.latitude, withoutSun),
        coordinateField('standortLaenge', 'datetime_standort_laenge', FURTHEST.longitude, withoutSun),
        displayField('standort:gilt', (_data, props) => <PlaceInForce props={props} />, {
            label: 'datetime_standort_gilt',
            hidden: withoutSun,
        }),
        noteField('standort'),
        textField(
            'standort:zone',
            () => translate('datetime_standort_zone'),
            data => withoutSun(data) || !!data.zeitzone || !(data.standortBreite || data.standortLaenge),
        ),
    ];
}

/**
 * The fields of the panel group „Sonne“ of the date-and-time types.
 *
 * @module lib/datetime/sunFields
 * @remarks
 * Stored in user projects from the first release on, like those of `lib/datetime/clockFields`:
 * - `sonnendarstellung` — how the sun is shown;
 * - `standortBreite`, `standortLaenge` — the widget's own Standort; without one ioBroker's
 *   (`lib/datetime/WidgetLocation`).
 *
 * The coordinates are text fields: a number field of the host takes no „52,52“ in some browsers, and the
 * Rückfall-Regel would drop one that is stored. What cannot be used is marked and stays as it is.
 */
import { ThemeProvider } from '@mui/material';

import { InfoBox } from '../../components/controls';
import { guardWidgetData } from '../fieldFactories';
import { translate } from '../translate';
import { isBinding } from '../usableWidgetData';
import { FURTHEST, coordinateOf } from './location';
import { noteField } from './PanelNote';
import PlaceInForce from './PlaceInForce';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** The values of `sonnendarstellung` with their label keys. */
export const SUN_VIEWS = [
    { value: 'tageskurve', label: 'datetime_sonnendarstellung_tageskurve' },
    { value: 'himmelsband', label: 'datetime_sonnendarstellung_himmelsband' },
    { value: 'himmel', label: 'datetime_sonnendarstellung_himmel' },
    { value: 'keine', label: 'datetime_sonnendarstellung_keine' },
];

/** Without a sun a Standort changes nothing. A bound `sonnendarstellung` may be any. */
const withoutSun = (data: WidgetData): boolean => data.sonnendarstellung === 'keine';

/** A coordinate of the widget's own Standort. */
const coordinateField = (name: string, label: string, furthest: number): RxWidgetInfoAttributesField => ({
    name,
    type: 'text',
    label,
    hidden: withoutSun,
    error: (data: WidgetData) =>
        (data[name] ?? '') !== '' && !isBinding(data[name]) && coordinateOf(data[name], furthest) === undefined,
});

/**
 * The fields of the group.
 *
 * @returns `sonnendarstellung` (`tageskurve`), `standortBreite` and `standortLaenge` (empty), and the
 *   Standort that holds, with a note that the time does not follow it.
 */
export function sunFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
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
        coordinateField('standortBreite', 'datetime_standort_breite', FURTHEST.latitude),
        coordinateField('standortLaenge', 'datetime_standort_laenge', FURTHEST.longitude),
        {
            name: 'standort:gilt',
            type: 'custom',
            label: 'datetime_standort_gilt',
            noBinding: true,
            hidden: withoutSun,
            component: guardWidgetData((_field: unknown, _data, _onDataChange, props) => (
                <PlaceInForce props={props} />
            )),
        },
        noteField('standort'),
        {
            name: 'standort:zone',
            type: 'custom',
            label: '',
            noBinding: true,
            hidden: (data: WidgetData) =>
                withoutSun(data) || !!data.zeitzone || !(data.standortBreite || data.standortLaenge),
            component: guardWidgetData((_field: unknown, _data, _onDataChange, props) => (
                <ThemeProvider theme={props.context.theme}>
                    <InfoBox text={translate('datetime_standort_zone')} />
                </ThemeProvider>
            )),
        },
    ];
}

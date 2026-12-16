/**
 * The fields of the date in the panel group „Uhr und Datum“ (ADR-0128).
 *
 * @module widgets/families/datetime/shared/dateFields
 * @remarks
 * - `datumZeigen` — the date, with whatever stands in its line;
 * - `datumsformat` — how it is written; the choices are written as the widget writes them;
 * - `datumsmuster` — the pattern, for the choice `muster` alone;
 * - `kalenderwocheZeigen` — the calendar week beside it, and `mondZeigen` — the phase of the moon beside it: only
 *   where they act ({@link weekAndMoonFields}).
 */
import { guardWidgetData } from '@/core/fields/fieldFactories';
import { translate } from '@/core/util/translate';
import { isBinding } from '@/core/util/usableWidgetData';
import { calendarDayOf } from './calendarDay';
import DateFormatField from './DateFormatField';
import { formatDate, type DateFormat } from './dateFormat';
import { textField } from './PanelNote';
import { deviceZone } from '@/widgets/families/shared/deviceZone';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/** Today, as a widget in the language of the editor writes it. */
const today = (format: Omit<DateFormat, 'lang'>): string =>
    formatDate(calendarDayOf(Date.now(), deviceZone()), {
        lang: (window as { sysLang?: string }).sysLang ?? 'en',
        ...format,
    });

/**
 * A choice whose label is made when the panel reads it: the fields are made once, before the host knows
 * its language, and a day may pass.
 */
const choice = (value: string, text: () => string): { value: string; label: string } => ({
    value,
    get label() {
        return text();
    },
});

const example = (name: string): { value: string; label: string } => choice(name, () => today({ name }));

/** The formats, the default first. */
const FORMATS = [
    example('lang'),
    example('langJahr'),
    example('kurz'),
    choice('system', () => translate('datetime_datumsformat_system')),
    choice('muster', () => translate('datetime_datumsformat_muster')),
];

/** Whether the date is off; a bound switch may be on. */
const isOff = (data: Record<string, unknown>): boolean => data.datumZeigen === false;

/** Whether a pattern has no effect. */
const hasNoPattern = (data: Record<string, unknown>): boolean =>
    isOff(data) || (data.datumsformat !== 'muster' && !isBinding(data.datumsformat));

/**
 * The fields of the date.
 *
 * @returns `datumZeigen` (on), `datumsformat` (`lang`), `datumsmuster` (empty) and the help with the pattern.
 */
export function dateFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [
        { name: 'datumZeigen', type: 'checkbox', label: 'datetime_datum', default: true },
        {
            name: 'datumsformat',
            type: 'custom',
            label: 'datetime_datumsformat',
            storedValue: 'string',
            // For the assistant, which reads the values a field may hold from here.
            options: FORMATS,
            noTranslation: true,
            default: 'lang',
            hidden: isOff,
            component: guardWidgetData((_field: unknown, data, onDataChange, props) => (
                <DateFormatField
                    name="datumsformat"
                    choices={FORMATS}
                    data={data}
                    onDataChange={onDataChange}
                    props={props}
                />
            )),
        } as ExtendedField,
        {
            name: 'datumsmuster',
            type: 'text',
            label: 'datetime_datumsmuster',
            storedValue: 'string',
            default: '',
            hidden: hasNoPattern,
        },
        textField(
            'datumsmuster:bausteine',
            () => translate('datetime_datumsmuster_hilfe', today({ name: 'muster', pattern: 'DD-MMM' })),
            hasNoPattern,
        ),
    ];
}

/**
 * What stands beside the date; they follow {@link dateFields}.
 *
 * @returns `kalenderwocheZeigen` (on) and `mondZeigen` (on), hidden without the date.
 */
export function weekAndMoonFields(): RxWidgetInfoAttributesField[] {
    return [
        {
            name: 'kalenderwocheZeigen',
            type: 'checkbox',
            label: 'datetime_kalenderwoche',
            default: true,
            hidden: isOff,
        },
        { name: 'mondZeigen', type: 'checkbox', label: 'datetime_mondphase', default: true, hidden: isOff },
    ];
}

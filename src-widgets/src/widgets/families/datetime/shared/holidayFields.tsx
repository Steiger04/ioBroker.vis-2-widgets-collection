/**
 * The fields of the Feiertag in the panel group „Termine und Feiertag“ (ADR-0130).
 *
 * @module widgets/families/datetime/shared/holidayFields
 * @remarks
 * Stored in user projects from the first release on, like those of `widgets/families/datetime/shared/clockFields`, each the id of
 * a data point: `feiertagName` and `feiertagDatum` of the next holiday, `feiertagHeute` with the name of
 * today's. None has a default. Picking the name fills in the other two, by the names of the data points
 * beside it; nothing else ever does.
 */
import { commitOidChange, loadObjectOrNoneAsync } from '@/core/fields/commonObjectFields';
import { translate } from '@/core/util/translate';
import { noteField, textField } from './PanelNote';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { Connection } from '@iobroker/gui-components';
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** What the data points of a holiday are called beside each other; feiertage writes them in both languages. */
const NEIGHBOURS = [
    { feiertagName: '.next.name', feiertagDatum: '.next.date', feiertagHeute: '.today.name' },
    { feiertagName: '.naechster.Name', feiertagDatum: '.naechster.Datum', feiertagHeute: '.heute.Name' },
] as const;

/** Fills in the data points beside a picked name, where they exist and their fields are empty. */
const fillInNeighboursAsync = async (
    _field: RxWidgetInfoAttributesField,
    data: WidgetData,
    changeData: (newData: WidgetData) => void,
    socket: Connection,
): Promise<void> => {
    const picked = String(data.feiertagName ?? '');
    const names = NEIGHBOURS.find(({ feiertagName }) => picked.endsWith(feiertagName));
    if (!names) {
        return;
    }
    const parent = picked.slice(0, -names.feiertagName.length);
    const found: WidgetData = {};
    for (const field of ['feiertagDatum', 'feiertagHeute'] as const) {
        const object = data[field] ? undefined : await loadObjectOrNoneAsync(socket, parent + names[field]);
        if (object) {
            found[field] = parent + names[field];
        }
    }
    if (Object.keys(found).length) {
        commitOidChange({ ...data, ...found }, changeData);
    }
};

/** Whether the widget has a holiday to show. */
const hasHoliday = (data: WidgetData): boolean => !!(data.feiertagName || data.feiertagHeute);

/** Alone a date shows nothing, but whoever has stored one must find it. */
const withoutHoliday = (data: WidgetData): boolean => !hasHoliday(data) && !data.feiertagDatum;

/**
 * The fields of the holiday.
 *
 * @param options - What the type adds.
 * @param options.adapterNote - Whether the note on the adapters of the group stands here; a type with a note of its
 *   own on its sources leaves it out.
 * @returns `feiertagName` and, once one of the three is set, `feiertagDatum` and `feiertagHeute` (all empty),
 *   and a note on the adapters of the group while one of its sources is missing.
 */
export function holidayFields({ adapterNote = true } = {}): (RxWidgetInfoAttributesField | ExtendedField)[] {
    const fields: (RxWidgetInfoAttributesField | ExtendedField)[] = [
        { name: 'feiertagName', type: 'id', label: 'datetime_feiertag_name', onChange: fillInNeighboursAsync },
        { name: 'feiertagDatum', type: 'id', label: 'datetime_feiertag_datum', hidden: withoutHoliday },
        noteField('feiertag'),
        { name: 'feiertagHeute', type: 'id', label: 'datetime_feiertag_heute', hidden: withoutHoliday },
    ];
    return !adapterNote
        ? fields
        : [
              ...fields,
              textField(
                  'feiertag:adapter',
                  data =>
                      [
                          !data.termine && translate('datetime_termine_adapter'),
                          !hasHoliday(data) && translate('datetime_feiertag_adapter'),
                      ]
                          .filter(Boolean)
                          .join(' '),
                  data => !!data.termine && hasHoliday(data),
              ),
          ];
}

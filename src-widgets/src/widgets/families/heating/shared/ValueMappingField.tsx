/**
 * The value cell of a Bedeutung's Wertezuordnung in the attribute panel (ADR-0120 „Panel“): the
 * rows of the mapping (`widgets/families/shared/ValueMappingRows`), read from and stored in the widget data
 * (`widgets/families/heating/shared/mappingField`).
 *
 * @module widgets/families/heating/shared/ValueMappingField
 * @remarks
 * The rows show the effective mapping — what the widget reads: the stored one, else for a bound
 * Bedeutung without its stored mapping (inserted by the AI assistant, or its last chip taken out)
 * the one the pick of that field derives (the Lese-Naht, read through the same hook as the widget,
 * `core/fields/usePickedWidgetData`; without a stored object its derived object supplies the value list).
 * Showing it writes nothing; the first change stores the whole effective mapping. Taking the last
 * chip out therefore shows the derived mapping again; „nicht vorhanden“ stays the way to map a
 * neutral value to nothing.
 *
 * Every change reports the whole `<bedeutung>Zuordnung` in one patch (`null` for an emptied one):
 * vis-2 keeps a missing key's old value. Under a multi-selection the field reads the first selected
 * widget, as the other custom fields do, and its patch goes into every selected widget.
 */
import { useMemo } from 'react';
import type React from 'react';

import { readSelectedWidgetDatas } from '@/core/fields/selectedWidgets';
import usePickedWidgetData from '@/core/fields/usePickedWidgetData';
import { NO_FIELD_DEFAULTS } from '@/core/util/fieldDefaults';
import { NEUTRAL_LABELS } from './meaningCatalog';
import { isEmptyMapping, readValueMapping } from '@/widgets/families/shared/valueMapping';
import ValueMappingRows, { type MappedObject } from '@/widgets/families/shared/ValueMappingRows';

import type { MeaningKeys, NeutralKey } from './meaningCatalog';
import type { MappingShape } from '@/widgets/families/shared/valueMapping';
import type { OidPickField, WidgetDataReading } from '@/core/fields/pickedWidgetData';
import type { RxWidgetInfoCustomComponentProperties, WidgetData } from '@iobroker/types-vis-2';

/**
 * A stored id field with a Wertezuordnung: a Bedeutung's (`widgets/families/heating/shared/mappingField`), or a valve's
 * Ventilzustand.
 */
export interface MappedField {
    /** Its stored keys: id field, object, Wertezuordnung. */
    readonly keys: MeaningKeys;
    /** The shape of its Wertezuordnung. */
    readonly shape: MappingShape<NeutralKey>;
    /** Its pick as the Lese-Naht reads it: the derivation of a missing Wertezuordnung. */
    readonly pick: OidPickField;
}

/** Props of {@link ValueMappingField}: the mapped field and what vis-2 hands the custom field. */
export type ValueMappingFieldProps = {
    /** The mapped field. */
    mapped: MappedField;
    /** Locks every row (the selected widgets hold different lists). */
    disabled?: boolean;
    /** The data vis-2 hands the field (`commonValues` under a multi-selection). */
    data: WidgetData;
    /** Writes a patch into every selected widget (`null` deletes a key). */
    onDataChange: (patch: WidgetData) => void;
    /** The vis-2 editor context. */
    props: RxWidgetInfoCustomComponentProperties;
};

/**
 * Renders the Wertezuordnung of a mapped field.
 *
 * @param fieldProps - See {@link ValueMappingFieldProps}.
 * @param fieldProps.mapped - The mapped field: keys, shape and pick.
 * @param fieldProps.disabled - Locks every row.
 * @param fieldProps.data - The data vis-2 hands the field.
 * @param fieldProps.onDataChange - Writes a patch into every selected widget.
 * @param fieldProps.props - The vis-2 editor context.
 * @returns The rows of the mapping.
 */
function ValueMappingField({ mapped, disabled, data, onDataChange, props }: ValueMappingFieldProps): React.JSX.Element {
    const { keys, shape, pick } = mapped;
    const widget = readSelectedWidgetDatas(data, props)[0];
    // The Lese-Naht of this one field, as the widget runs it: no defaults, only its own pick.
    const reading = useMemo<WidgetDataReading>(() => ({ oidPickFields: [pick], defaults: NO_FIELD_DEFAULTS }), [pick]);
    const effective = usePickedWidgetData(widget, reading, props.context.socket);

    return (
        <ValueMappingRows
            name={keys.field}
            shape={shape}
            labels={NEUTRAL_LABELS}
            missingNotice="heating_zuordnung_fehlt"
            object={effective[keys.object] as MappedObject}
            mapping={readValueMapping(effective[keys.mapping], shape)}
            disabled={disabled}
            // The whole mapping in one key: a missing key keeps its old value, `null` deletes it.
            onChange={next => onDataChange({ [keys.mapping]: isEmptyMapping(next) ? null : next })}
        />
    );
}

export default ValueMappingField;

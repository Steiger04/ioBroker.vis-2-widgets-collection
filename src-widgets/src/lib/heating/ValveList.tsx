/**
 * The value cell of the valve list (`ventilAnzahl`): one native id field per valve with a remove
 * button, then the add button (`lib/heating/valveListFields`).
 *
 * @module lib/heating/ValveList
 * @remarks
 * Each valve's id field is rendered through vis-2's `Editor`, so it looks and picks like every id
 * field of the panel; vis-2 writes the id into all selected widgets and runs the field's own
 * `onChange` (the shared pick). `Editor` is a new function on every vis-2 render, so it is called,
 * not mounted (see `components/StateEditor/StateDetailField`), in a component keyed by the valve's
 * name.
 *
 * The buttons are vis-2's group-head buttons (`lib/heating/panelParts`). One patch goes into
 * every selected widget, so add and remove are locked while the selected widgets hold different
 * valve lists; an InfoBox says why.
 *
 * With an entry number (`zone`, the detail of a house type's list entry) the list stays the flat
 * one: it shows only the valves whose zone reference `ventil{m}Zone` is that entry, an added valve
 * gets it in the same patch, and a remove moves every later valve up — those of other entries too.
 */
import { Box } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import type React from 'react';

import { InfoBox } from '../../components/controls';
import { readSelectedWidgetDatas } from '../../components/selectedWidgets';
import { vis2EditorOf } from '../../components/StateEditor/StateDetailField';
import optionalNumber from '../helper/optionalNumber';
import { translate } from '../translate';
import { VALVE_LIST } from './meaningCatalog';
import { EditorSlot, ListButton } from './panelParts';
import { addValvePatch, removeValvePatch, valveCountOf, valveIdField, valveKeys } from './valveListShape';

import type { RxWidgetInfoCustomComponentProperties, WidgetData } from '@iobroker/types-vis-2';

/** Props of {@link ValveList}: what vis-2 hands the custom field. */
export type ValveListProps = {
    /** The data vis-2 hands the field (`commonValues` under a multi-selection). */
    data: WidgetData;
    /** Writes a patch into every selected widget (`null` deletes a key). */
    onDataChange: (patch: WidgetData) => void;
    /** The vis-2 editor context. */
    props: RxWidgetInfoCustomComponentProperties;
    /** The entry number whose valves the list shows and adds to; none lists every valve. */
    zone?: number;
    /** Locks every edit, the valves' id fields included (the entry lists differ). */
    locked?: boolean;
};

/** The valve list of one widget as a comparable text: count and ids. */
const valveListSignature = (data: WidgetData): string => {
    const count = valveCountOf(data);
    return JSON.stringify(Array.from({ length: count }, (_, i) => data[valveKeys(i + 1).field] ?? ''));
};

/**
 * Renders the valve list.
 *
 * @param fieldProps See {@link ValveListProps}.
 * @param fieldProps.data The data vis-2 hands the field.
 * @param fieldProps.onDataChange Writes a patch into every selected widget.
 * @param fieldProps.props The vis-2 editor context.
 * @param fieldProps.zone The entry number whose valves the list shows; none lists every valve.
 * @param fieldProps.locked Locks every edit.
 * @returns The valve rows and the add button.
 */
function ValveList({ data, onDataChange, props, zone, locked = false }: ValveListProps): React.JSX.Element {
    const widgets = readSelectedWidgetDatas(data, props);
    const first = widgets[0];
    const count = valveCountOf(first);
    const differs = new Set(widgets.map(valveListSignature)).size > 1;
    const Editor = vis2EditorOf(props);
    const shown = Array.from({ length: count }, (_, i) => i + 1).filter(
        m => zone === undefined || optionalNumber(first[valveKeys(m).zone]) === zone,
    );
    const removeLabel = translate('heating_ventil_entfernen');

    return (
        <Box data-valve-list>
            {shown.map(m => (
                <Box
                    key={valveKeys(m).field}
                    sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
                >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        {Editor && (
                            <EditorSlot
                                Editor={Editor}
                                field={valveIdField(m)}
                                disabled={locked || undefined}
                            />
                        )}
                    </Box>
                    <ListButton
                        label={removeLabel}
                        disabled={locked || differs}
                        onClick={() => onDataChange(removeValvePatch(first, m))}
                    >
                        <DeleteIcon />
                    </ListButton>
                </Box>
            ))}
            <ListButton
                label={translate('heating_ventil_hinzufuegen')}
                disabled={locked || differs || count >= VALVE_LIST.max}
                onClick={() => onDataChange(addValvePatch(first, zone))}
            >
                <AddIcon />
            </ListButton>
            {differs && <InfoBox text={translate('heating_ventile_verschieden')} />}
        </Box>
    );
}

export default ValveList;

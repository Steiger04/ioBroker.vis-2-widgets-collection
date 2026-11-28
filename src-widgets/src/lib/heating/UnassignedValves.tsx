/**
 * The valves without a heating zone in the list editor of the Raumübersicht, below the entry list
 * (spec „Ventile eines entfernten Eintrags verlieren den Zonenbezug“).
 *
 * @module lib/heating/UnassignedValves
 * @remarks
 * Removing an entry leaves its valves stored without zone; no entry's detail shows them and the
 * widget counts them nowhere. This block makes them reachable: shown only while such valves exist,
 * an InfoBox and per valve its id with a remove button (`removeValvePatch`, the later valves move
 * up). The remove is locked while the selected widgets hold different valves or entry lists — one
 * patch goes into all of them.
 */
import { Box } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import type React from 'react';

import { InfoBox } from '../../components/controls';
import { translate } from '../translate';
import { ListButton } from './panelParts';
import { NO_VALUE } from './readingFormat';
import { removeValvePatch, unassignedValvesOf, valveKeys, valveListSignature } from './valveListShape';

import type { WidgetData } from '@iobroker/types-vis-2';

/** Props of {@link UnassignedValves}. */
export interface UnassignedValvesProps {
    /** The stored data of every selected widget; the first stands for all while they agree. */
    readonly widgets: readonly WidgetData[];
    /** The number of list entries of the first widget. */
    readonly entries: number;
    /** The entry lists of the selected widgets differ. */
    readonly locked: boolean;
    /** Writes one patch into every selected widget (`null` deletes a key). */
    readonly onDataChange: (patch: WidgetData) => void;
}

/**
 * Renders the valves without a heating zone.
 *
 * @param props - See {@link UnassignedValvesProps}.
 * @param props.widgets - The stored data of every selected widget.
 * @param props.entries - The number of list entries.
 * @param props.locked - The entry lists differ.
 * @param props.onDataChange - Writes a patch.
 * @returns The block; nothing while every valve has a zone.
 */
export default function UnassignedValves({
    widgets,
    entries,
    locked,
    onDataChange,
}: UnassignedValvesProps): React.JSX.Element | null {
    const first = widgets[0];
    const valves = unassignedValvesOf(first, entries);
    if (!valves.length) {
        return null;
    }
    const differs = locked || new Set(widgets.map(valveListSignature)).size > 1;
    return (
        <Box
            data-unassigned-valves
            sx={{ mt: 1 }}
        >
            <InfoBox text={translate('heating_ventile_ohne_zone')} />
            {valves.map(m => {
                const id = first[valveKeys(m).field];
                return (
                    <Box
                        key={m}
                        sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
                    >
                        <Box
                            component="span"
                            data-unassigned-valve={m}
                            sx={{
                                flex: 1,
                                minWidth: 0,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {typeof id === 'string' && id ? id : NO_VALUE}
                        </Box>
                        <ListButton
                            label={translate('heating_ventil_entfernen')}
                            disabled={differs}
                            onClick={() => onDataChange(removeValvePatch(first, m))}
                        >
                            <DeleteIcon />
                        </ListButton>
                    </Box>
                );
            })}
        </Box>
    );
}

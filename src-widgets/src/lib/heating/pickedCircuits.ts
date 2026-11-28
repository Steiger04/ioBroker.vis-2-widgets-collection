/**
 * A multi-pick of the circuit list as one patch: every picked valve id becomes a new circuit at the
 * end of the list (ADR-0121 Nachtrag 2026-11-28; ADR-0119: nothing is prefilled).
 *
 * @module lib/heating/pickedCircuits
 * @remarks
 * Per id: the add of the circuit list (`CIRCUIT_LIST`, it clears what a former circuit left under
 * the new number — zone and label included), the id, and the object a pick of that circuit's id
 * field stores (`ventil{m}Object`, the shared pick with „real range only“ as in `valveIdField`). No
 * zone and no label: the user states the Kreiszuordnung. The ids come in natural id order
 * (`MultiIdDialog`), so the channels of one actuator become circuits 1…n in channel order.
 */
import { applyOidChangeAsync } from '../commonObjectFields';
import { assignStateRowPatch } from '../stateRows';
import { VALVE_LIST } from './meaningCatalog';
import { numberedListPatch } from './numberedList';
import { CIRCUIT_LIST, valveCountOf, valveKeys } from './valveListShape';

import type { Connection } from '@iobroker/gui-components';
import type { WidgetData } from '@iobroker/types-vis-2';

/** The result of a multi-pick of circuits. */
export interface PickedCircuits {
    /** The one vis-2 patch: the counter and every key of the new circuits. */
    readonly patch: WidgetData;
    /** The number of the first new circuit. */
    readonly first: number;
}

/**
 * The patch of a multi-pick of circuits.
 *
 * @param socket - The object access of the pick.
 * @param data - The widget data; read only.
 * @param ids - The picked valve ids, in the order the circuits get (natural id order).
 * @returns The patch; `null` without ids or without room: at the limit of 99 the ids beyond it are
 *   left out.
 */
export const pickedCircuitsAsync = async (
    socket: Connection,
    data: WidgetData,
    ids: readonly string[],
): Promise<PickedCircuits | null> => {
    const cleared: WidgetData = { ...data };
    const patch: WidgetData = {};
    const added: { m: number; id: string }[] = [];
    for (const id of ids) {
        const add = numberedListPatch(CIRCUIT_LIST, cleared, { kind: 'add' });
        if (!add) {
            break;
        }
        assignStateRowPatch(cleared, add);
        Object.assign(patch, add);
        const m = valveCountOf(cleared);
        patch[valveKeys(m).field] = id;
        added.push({ m, id });
    }
    if (added.length === 0) {
        return null;
    }
    // What the pick of each circuit's id field stores: its object, nothing else (a Hilfs-ID).
    const objects = await Promise.all(
        added.map(async ({ m, id }) => {
            const { field, object } = valveKeys(m);
            const picked: WidgetData = { [field]: id };
            await applyOidChangeAsync(socket, picked, VALVE_LIST.valueTypes, field, { inventRange: false });
            return [object, picked[object] ?? null] as const;
        }),
    );
    for (const [key, value] of objects) {
        patch[key] = value;
    }
    return { patch, first: added[0].m };
};

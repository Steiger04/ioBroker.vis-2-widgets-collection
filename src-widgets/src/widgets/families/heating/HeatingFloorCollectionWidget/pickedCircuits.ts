/**
 * A multi-pick of the circuit list as one patch: every picked valve id becomes a new circuit at the
 * end of the list (ADR-0121 Nachtrag 2026-11-28; ADR-0119: nothing the user states is prefilled).
 *
 * @module widgets/families/heating/HeatingFloorCollectionWidget/pickedCircuits
 * @remarks
 * Per id: the add of the circuit list (`CIRCUIT_LIST`, it clears what a former circuit left under
 * the new number — zone and label included), the id, and the object a pick of that circuit's id
 * field stores (`ventil{m}Object`, the shared pick with the valve's pick options
 * `VALVE_PICK_OPTIONS`, as in `valveIdField`), with the Ventilzustand that pick prefills from the
 * valve's channel (`prefillValveStateAsync`, ADR-0119 Nachtrag 2026-11-29) where the type's circuits
 * carry it. No zone and no label:
 * the user states the Kreiszuordnung. The ids come in natural id order (`MultiIdDialog`), so the channels of one
 * actuator become circuits 1…n in channel order.
 */
import { applyOidChangeAsync } from '@/core/fields/commonObjectFields';
import { VALVE_LIST } from '@/widgets/families/heating/shared/meaningCatalog';
import { numberedListAppend } from '@/widgets/families/shared/numberedList';
import {
    CIRCUIT_LIST,
    prefillValveStateAsync,
    VALVE_PICK_OPTIONS,
    valveKeys,
    valveStateKeys,
} from '@/widgets/families/heating/shared/valveListShape';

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
 * @param options - What the circuits carry.
 * @param options.valveState - Whether the pick prefills each circuit's Ventilzustand; it does where
 *   left out.
 * @returns The patch; `null` without ids or without room: at the limit of 99 the ids beyond it are
 *   left out.
 */
export const pickedCircuitsAsync = async (
    socket: Connection,
    data: WidgetData,
    ids: readonly string[],
    { valveState = true }: { valveState?: boolean } = {},
): Promise<PickedCircuits | null> => {
    const { patch, added } = numberedListAppend(CIRCUIT_LIST, data, ids);
    if (added.length === 0) {
        return null;
    }
    for (const { entry: m, item: id } of added) {
        patch[valveKeys(m).field] = id;
    }
    // What the pick of each circuit's id field stores: its object (a Hilfs-ID) and the Ventilzustand
    // it prefills.
    const stored = await Promise.all(
        added.map(async ({ entry: m, item: id }) => {
            const { field, object } = valveKeys(m);
            const picked: WidgetData = { [field]: id };
            await applyOidChangeAsync(socket, picked, VALVE_LIST.valueTypes, field, VALVE_PICK_OPTIONS);
            if (valveState) {
                await prefillValveStateAsync(socket, picked, m);
            }
            const state = Object.values(valveStateKeys(m)).filter(key => picked[key] !== undefined);
            return [object, ...state].map(key => [key, picked[key] ?? null] as const);
        }),
    );
    for (const [key, value] of stored.flat()) {
        patch[key] = value;
    }
    return { patch, first: added[0].entry };
};

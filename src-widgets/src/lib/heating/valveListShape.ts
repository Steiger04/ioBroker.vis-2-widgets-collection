/**
 * The stored shape of the valve list and its two edits (ADR-0119, ADR-0121): `ventil1…ventilN`,
 * each with `ventil{m}Object`, counted by `ventilAnzahl`.
 *
 * @module lib/heating/valveListShape
 * @remarks
 * The keys of one valve are named only here ({@link valveKeys}), its zone reference
 * `ventil{m}Zone` included: the house types store which list entry a valve belongs to (ADR-0121
 * Nachtrag 2026-11-27). The key is read from stage 1 on; a field for it arrives in stage 2.
 * A circuit of the Fußbodenheizung also carries its label `ventil{m}Bezeichnung`
 * ({@link circuitLabelKey}, ADR-0121 Nachtrag 2026-11-28; empty reads „Kreis m“).
 */
import { createIdField } from '../commonObjectFields';
import optionalNumber from '../helper/optionalNumber';
import { VALVE_LIST } from './meaningCatalog';
import { countUnder } from './numberedList';

import type { NumberedList } from './numberedList';
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** The stored keys of one valve. */
export interface ValveKeys {
    /** The id field. */
    readonly field: string;
    /** The object its pick stores. */
    readonly object: string;
    /** The entry number of the list entry it belongs to (house types). */
    readonly zone: string;
}

/**
 * The stored keys of valve `m`.
 *
 * @param m - The valve number (1-based).
 * @returns `ventil{m}`, `ventil{m}Object` and `ventil{m}Zone`.
 */
export const valveKeys = (m: number): ValveKeys => {
    const field = `${VALVE_LIST.field}${m}`;
    return { field, object: `${field}Object`, zone: `${field}Zone` };
};

/**
 * The stored label of circuit `m` (Fußbodenheizung only).
 *
 * @param m - The valve number (1-based): the circuit number.
 * @returns `ventil{m}Bezeichnung`.
 */
export const circuitLabelKey = (m: number): string => `${valveKeys(m).field}Bezeichnung`;

/** Every stored key of valve `m`: what moves with it and what goes with its number. */
const allValveKeys = (m: number): string[] => Object.values(valveKeys(m));

/**
 * The circuits of the Fußbodenheizung as a numbered list: the valves with every key of theirs
 * ({@link valveKeys}) plus the circuit's label ({@link circuitLabelKey}), so an add, a move and a
 * remove carry the label and the zone along. Its order is the circuit number.
 */
export const CIRCUIT_LIST: NumberedList = {
    counter: VALVE_LIST.counter,
    max: VALVE_LIST.max,
    keysOf: m => [...allValveKeys(m), circuitLabelKey(m)],
};

/**
 * The patch that assigns circuit `m` to a zone.
 *
 * @param m - The circuit number (1-based).
 * @param zone - The entry number of the zone; none: „nicht belegt“, the reference is deleted.
 * @returns The vis-2 patch (`null` deletes a key).
 */
export const circuitZonePatch = (m: number, zone: number | undefined): WidgetData => ({
    [valveKeys(m).zone]: zone ?? null,
});

/**
 * The id field of valve `m`: the shared pick under the numbered name, a Hilfs-ID with „real range
 * only“, so its pick stores only `ventil{m}Object`.
 *
 * @param m - The valve number (1-based).
 * @returns The field the panel renders natively.
 */
export const valveIdField = (m: number): RxWidgetInfoAttributesField => ({
    ...createIdField(valveKeys(m).field, VALVE_LIST.valueTypes, { inventRange: false }),
    label: VALVE_LIST.label,
});

/**
 * The number of valves a widget stores: the counter, within 0…99.
 *
 * @param data - The widget data.
 * @returns The counted valves.
 */
export const valveCountOf = (data: WidgetData): number => countUnder(data, VALVE_LIST.counter, VALVE_LIST.max);

/**
 * The valve list of one widget as a comparable text: count and every key of every valve (id,
 * object, zone reference) — what an add or a remove of a valve writes (a patch goes into every
 * selected widget).
 *
 * @param data - The widget data.
 * @returns The text.
 */
export const valveListSignature = (data: WidgetData): string => {
    const count = valveCountOf(data);
    const keys = Array.from({ length: count }, (_, i) => allValveKeys(i + 1)).flat();
    return JSON.stringify([count, keys.map(key => data[key] ?? null)]);
};

/**
 * The valves without a (valid) zone: no zone reference, or one that names no list entry — the
 * valves of a removed entry (ADR-0121 Nachtrag 2026-11-28), which no entry shows.
 *
 * @param data - The widget data.
 * @param entries - The number of list entries (`eintragAnzahl`).
 * @returns The valve numbers, in order.
 */
export const unassignedValvesOf = (data: WidgetData, entries: number): number[] =>
    Array.from({ length: valveCountOf(data) }, (_, i) => i + 1).filter(m => {
        const zone = optionalNumber(data[valveKeys(m).zone]);
        return zone === undefined || !Number.isInteger(zone) || zone < 1 || zone > entries;
    });

/**
 * The patch that adds an empty valve after the last one; it clears every leftover key under the
 * new number ({@link valveKeys}), except the zone reference when the valve gets one.
 *
 * @param data - The widget data.
 * @param zone - The entry number the new valve belongs to (house types); none leaves it without.
 * @returns The vis-2 patch (`null` deletes a key).
 */
export const addValvePatch = (data: WidgetData, zone?: number): WidgetData => {
    const next = valveCountOf(data) + 1;
    return {
        [VALVE_LIST.counter]: next,
        ...Object.fromEntries(allValveKeys(next).map(key => [key, null])),
        [valveKeys(next).zone]: zone ?? null,
    };
};

/**
 * The patch that removes valve `m`: the later valves move up with every key of theirs
 * ({@link valveKeys}: id, object, zone reference — a missing key moves as a deletion), the last
 * number goes, the counter follows.
 *
 * @param data - The widget data.
 * @param m - The valve number to remove (1-based).
 * @returns The vis-2 patch (`null` deletes a key).
 */
export const removeValvePatch = (data: WidgetData, m: number): WidgetData => {
    const count = valveCountOf(data);
    const patch: WidgetData = { [VALVE_LIST.counter]: count - 1 };
    for (let k = m; k < count; k++) {
        const next = allValveKeys(k + 1);
        allValveKeys(k).forEach((key, i) => {
            patch[key] = data[next[i]] ?? null;
        });
    }
    for (const key of allValveKeys(count)) {
        patch[key] = null;
    }
    return patch;
};

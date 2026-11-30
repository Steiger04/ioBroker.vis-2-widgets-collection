/**
 * The stored shape of the valve list (ADR-0119, ADR-0121): `ventil1…ventilN`, each with
 * `ventil{m}Object`, counted by `ventilAnzahl` — a Nummernliste like the list entries (ADR-0121
 * Nachtrag 2026-11-29).
 *
 * @module lib/heating/valveListShape
 * @remarks
 * The keys of one valve are named only here ({@link valveKeys}), its zone reference
 * `ventil{m}Zone` included: the house types store which list entry a valve belongs to (ADR-0121
 * Nachtrag 2026-11-27). A circuit of the Fußbodenheizung also carries its label
 * `ventil{m}Bezeichnung` ({@link circuitLabelKey}, ADR-0121 Nachtrag 2026-11-28; empty reads
 * „Kreis m“). Two declarations name what moves with a number: the valves ({@link VALVE_NUMBERED_LIST},
 * no label) and the circuits ({@link CIRCUIT_LIST}, with label); their edits and signature are the
 * generic ones of `lib/heating/numberedList`.
 *
 * The Kreiszuordnung is read here, by one rule ({@link circuitAssignmentOf}, ADR-0121 Nachtrag
 * 2026-11-29): the panel (zone choice, the valves of an entry, „Ventile ohne Zone“), the circuits
 * of the Fußbodenheizung and the Heizzonen-Lesung's valve mean read through it.
 */
import { applyOidChangeAsync, commitOidChange, createIdField } from '../commonObjectFields';
import optionalNumber from '../helper/optionalNumber';
import { VALVE_LIST, VALVE_STATE } from './meaningCatalog';
import { numberedListCountOf } from './numberedList';
import { prefillValveCompanionAsync } from './companionPrefill';
import { recogniseValveState } from './recognition';

import type { PickDerivation, PickedObject } from '../commonObjectFields';
import type { ValveCompanion } from './companionPrefill';
import type { Connection } from '@iobroker/gui-components';
import type { DataPickFields, OidPickField } from '../pickedWidgetData';
import type { MeaningKeys } from './meaningCatalog';
import type { NumberedList } from './numberedList';
import type { MappedField } from './ValueMappingField';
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
 * The stored keys of valve `m`'s Ventilzustand (`VALVE_STATE`): optional, so they are no
 * {@link ValveKeys} — a valve without them stores and writes as before.
 *
 * @param m - The valve number (1-based).
 * @returns `ventilZustand{m}`, `ventilZustand{m}Object` and `ventilZustand{m}Zuordnung`.
 */
export const valveStateKeys = (m: number): MeaningKeys => {
    const field = `${VALVE_STATE.field}${m}`;
    return { field, object: `${field}Object`, mapping: `${field}Zuordnung` };
};

/**
 * The stored label of circuit `m` (Fußbodenheizung only).
 *
 * @param m - The valve number (1-based): the circuit number.
 * @returns `ventil{m}Bezeichnung`.
 */
export const circuitLabelKey = (m: number): string => `${valveKeys(m).field}Bezeichnung`;

/**
 * The valves as a numbered list: every key of a valve ({@link valveKeys}: id, object, zone
 * reference) moves with it, its Ventilzustand too ({@link valveStateKeys}, optional: written only
 * where held); its label does not — only a circuit has one ({@link CIRCUIT_LIST}). Named apart from
 * the Bedeutung's catalog entry `VALVE_LIST`, whose counter and limit it takes.
 */
export const VALVE_NUMBERED_LIST: NumberedList = {
    counter: VALVE_LIST.counter,
    max: VALVE_LIST.max,
    keysOf: m => Object.values(valveKeys(m)),
    optionalKeysOf: m => Object.values(valveStateKeys(m)),
};

/**
 * The numbers of the valves a widget stores, in valve order: 1…`ventilAnzahl`.
 *
 * @param data - The widget data.
 * @returns The counted valve numbers.
 */
export const valveNumbersOf = (data: WidgetData): number[] =>
    Array.from({ length: numberedListCountOf(VALVE_NUMBERED_LIST, data) }, (_, i) => i + 1);

/**
 * The circuits of the Fußbodenheizung as a numbered list: the valves with every key of theirs
 * ({@link VALVE_NUMBERED_LIST}) plus the circuit's label ({@link circuitLabelKey}), so an add, a
 * move and a remove carry the label and the zone along. Its order is the circuit number.
 */
export const CIRCUIT_LIST: NumberedList = {
    ...VALVE_NUMBERED_LIST,
    keysOf: m => [...VALVE_NUMBERED_LIST.keysOf(m), circuitLabelKey(m)],
};

/**
 * The options of a valve's pick, the same wherever a valve id is picked (its id field, the
 * hidden base field, the multi-pick of circuits): a Hilfs-ID with „real range only“, so the pick
 * stores only `ventil{m}Object`.
 */
export const VALVE_PICK_OPTIONS = { inventRange: false } as const;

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
 * The options of the pick of valve `m`'s Ventilzustand: a Hilfs-ID with „real range only“ that
 * derives its Wertezuordnung from the picked data point (`recogniseValveState`), wherever it is
 * picked — its id field, the prefill on the valve's pick, the Lese-Naht.
 *
 * @param m - The valve number (1-based).
 */
export const valveStatePickOptions = (m: number): { inventRange: false; pickDerivation: PickDerivation } => {
    const { mapping } = valveStateKeys(m);
    const pickDerivation = Object.assign(
        ({ object, channel }: PickedObject) => {
            const recognised = recogniseValveState(object, channel);
            return recognised ? { [mapping]: recognised } : undefined;
        },
        { keys: [mapping] },
    );
    return { inventRange: false, pickDerivation };
};

/**
 * Valve `m`'s Ventilzustand as a companion its valve's pick prefills (`lib/heating/companionPrefill`).
 *
 * @param m - The valve number (1-based).
 */
const valveStateCompanion = (m: number): ValveCompanion => ({
    field: valveStateKeys(m).field,
    allowedTypes: VALVE_STATE.valueTypes,
    options: valveStatePickOptions(m),
    recognises: (object, channel) => recogniseValveState(object, channel) !== undefined,
});

/**
 * What a pick of valve `m` stores beyond the shared pick: its Ventilzustand from the valve's channel,
 * only into an empty field (ADR-0119 Nachtrag 2026-11-29). The id field's pick and the multi-pick of
 * circuits run it alike.
 *
 * @param socket - The object access of the pick.
 * @param data - The widget data after the valve's own pick; changed in place.
 * @param m - The valve number (1-based).
 */
export const prefillValveStateAsync = (socket: Connection, data: WidgetData, m: number): Promise<void> =>
    prefillValveCompanionAsync(socket, data, data[valveKeys(m).field], valveStateCompanion(m));

/**
 * The id field of valve `m`: the shared pick under the numbered name, with the valve's pick
 * options ({@link VALVE_PICK_OPTIONS}), then — where the list offers it — the prefill of its
 * Ventilzustand ({@link prefillValveStateAsync}).
 *
 * @param m - The valve number (1-based).
 * @param options - What the list offers per valve.
 * @param options.valveState - Whether the pick prefills the Ventilzustand; it does where left out.
 * @returns The field the panel renders natively.
 */
export const valveIdField = (
    m: number,
    { valveState = true }: { valveState?: boolean } = {},
): RxWidgetInfoAttributesField => {
    const { field } = valveKeys(m);
    return {
        ...createIdField(field, VALVE_LIST.valueTypes, VALVE_PICK_OPTIONS),
        label: VALVE_LIST.label,
        onChange: async (
            _field: RxWidgetInfoAttributesField,
            data: WidgetData,
            changeData: (newData: WidgetData) => void,
            socket: Connection,
        ): Promise<void> => {
            await applyOidChangeAsync(socket, data, VALVE_LIST.valueTypes, field, VALVE_PICK_OPTIONS);
            if (valveState) {
                await prefillValveStateAsync(socket, data, m);
            }
            commitOidChange(data, changeData);
        },
    };
};

/**
 * The id field of valve `m`'s Ventilzustand, rendered in the valve list beside the valve.
 *
 * @param m - The valve number (1-based).
 * @returns The field the panel renders natively.
 */
export const valveStateIdField = (m: number): RxWidgetInfoAttributesField => ({
    ...createIdField(valveStateKeys(m).field, VALVE_STATE.valueTypes, valveStatePickOptions(m)),
    label: VALVE_STATE.label,
});

/**
 * Valve `m`'s Ventilzustand as the Lese-Naht reads it: the object and the Wertezuordnung its pick
 * would have stored.
 *
 * @param m - The valve number (1-based).
 */
export const valveStatePickField = (m: number): OidPickField => ({
    name: valveStateKeys(m).field,
    allowedTypes: VALVE_STATE.valueTypes,
    ...valveStatePickOptions(m),
});

/**
 * The Lese-Naht of every counted valve's Ventilzustand: a widget class with a valve list hands it
 * (with its other data-built fields) to `Generic`'s `dataPickFieldsOf`.
 *
 * @param data - The widget data.
 * @returns The Ventilzustand of valves 1…`ventilAnzahl`.
 */
export const valveStatePickFields: DataPickFields = (data: WidgetData): OidPickField[] =>
    valveNumbersOf(data).map(valveStatePickField);

/**
 * A house type's Lese-Naht: its own data-built fields and every counted valve's Ventilzustand.
 *
 * @param fields - The type's own data-built fields (its entries' Bedeutungen).
 * @returns Both, in that order.
 */
export const withValveStatePickFields =
    (fields: DataPickFields): DataPickFields =>
    (data: WidgetData): OidPickField[] => [...fields(data), ...valveStatePickFields(data)];

/** The mapped field of each valve's Ventilzustand, built once per number (a stable Lese-Naht reading). */
const valveStateMappedFields = new Map<number, MappedField>();

/**
 * Valve `m`'s Ventilzustand as its Wertezuordnung cell edits it: keys, shape and pick.
 *
 * @param m - The valve number (1-based).
 * @returns The same object for the same number.
 */
export const valveStateMapped = (m: number): MappedField => {
    let mapped = valveStateMappedFields.get(m);
    if (!mapped) {
        mapped = { keys: valveStateKeys(m), shape: VALVE_STATE.mapping, pick: valveStatePickField(m) };
        valveStateMappedFields.set(m, mapped);
    }
    return mapped;
};

/** The Kreiszuordnung of one widget: which list entry — which Heizzone — each valve belongs to. */
export interface CircuitAssignment {
    /**
     * The zone of valve `m`: the entry number its reference names; none — „ohne Zone“ (its circuit
     * „nicht belegt“) — when the reference is missing, no whole number or names no list entry.
     */
    readonly zoneOf: (m: number) => number | undefined;
    /** The valves of zone `n`, in valve order. */
    readonly valvesOf: (n: number) => readonly number[];
    /**
     * The valves without a zone, in valve order — among them the valves of a removed entry
     * (ADR-0121 Nachtrag 2026-11-28), which no entry shows.
     */
    readonly unassigned: readonly number[];
}

/**
 * Reads the Kreiszuordnung: from the data and the entry count alone, without values — the panel
 * has none.
 *
 * @param data - The widget data.
 * @param entries - The number of list entries (`eintragAnzahl`): a reference beyond names none.
 * @returns The zone per valve, the valves per zone and those without a zone.
 */
export const circuitAssignmentOf = (data: WidgetData, entries: number): CircuitAssignment => {
    const zoneOf = (m: number): number | undefined => {
        const zone = optionalNumber(data[valveKeys(m).zone]);
        return zone !== undefined && Number.isInteger(zone) && zone >= 1 && zone <= entries ? zone : undefined;
    };
    const valves = valveNumbersOf(data);
    return {
        zoneOf,
        valvesOf: n => valves.filter(m => zoneOf(m) === n),
        unassigned: valves.filter(m => zoneOf(m) === undefined),
    };
};

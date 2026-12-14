/**
 * The Nummernliste at its interface: the edits as vis-2 patches and the signature that locks a
 * list under a multi-selection — the same for every declaration of the family (ADR-0121 with its
 * Nachtrag 2026-11-29, K1): list entries with the valves' zone as reference, circuits with their
 * label, valves.
 *
 * @module widgets/families/heating/shared/numberedList.test
 * @remarks
 * Observed: the data in, the stored widget out (the patch applied as vis-2 applies a custom
 * field's patch, `null` deletes a key) and whether two widgets' signatures agree. The expected
 * widgets are written out by hand.
 */
import { describe, expect, it } from 'vitest';

import type { WidgetData } from '@iobroker/types-vis-2';

import { entryListDeclarationOf } from './entryListShape';
import { ROOM_THERMOSTAT } from './meaningCatalog';
import { numberedListPatch, numberedListSignature } from '@/widgets/families/shared/numberedList';
import { CIRCUIT_LIST, VALVE_NUMBERED_LIST } from './valveListShape';

import type { NumberedList, NumberedListEdit } from '@/widgets/families/shared/numberedList';

/** Applies a vis-2 patch: `null` deletes, every other value is set. */
const applied = (data: WidgetData, patch: WidgetData | null): WidgetData => {
    if (!patch) {
        throw new Error('the edit was refused');
    }
    const next = { ...data };
    for (const [key, value] of Object.entries(patch)) {
        if (value === null) {
            delete next[key];
        } else {
            next[key] = value;
        }
    }
    return next;
};

/** Three valves A–C; C has no object, so its missing key moves as a deletion. */
const VALVES: WidgetData = {
    ventilAnzahl: 3,
    ventil1: 'v.A',
    ventil1Object: { _id: 'v.A' },
    ventil1Zone: 1,
    ventil2: 'v.B',
    ventil2Object: { _id: 'v.B' },
    ventil2Zone: 2,
    ventil3: 'v.C',
    ventil3Zone: 1,
    bezeichnung: 'House',
};

/** The same valves as circuits: A and C carry a label, B reads „Kreis 2“. */
const CIRCUITS: WidgetData = { ...VALVES, ventil1Bezeichnung: 'Bad', ventil3Bezeichnung: 'Flur' };

/** Three list entries A–C (C without Unterzeile) and two valves referring to entries 1 and 3. */
const ENTRIES: WidgetData = {
    eintragAnzahl: 3,
    soll1: 'A.SET',
    soll1Object: { _id: 'A.SET' },
    bezeichnung1: 'Room A',
    soll2: 'B.SET',
    soll2Object: { _id: 'B.SET' },
    bezeichnung2: 'Room B',
    unterzeile2: 'Device B',
    soll3: 'C.SET',
    soll3Object: { _id: 'C.SET' },
    bezeichnung3: 'Room C',
    ventilAnzahl: 2,
    ventil1: 'v.A',
    ventil1Zone: 1,
    ventil2: 'v.C',
    ventil2Zone: 3,
    bezeichnung: 'House',
};

interface EditCase {
    readonly name: string;
    readonly list: NumberedList;
    readonly data: WidgetData;
    readonly edit: NumberedListEdit;
    readonly stored: WidgetData;
}

const EDITS: readonly EditCase[] = [
    {
        name: 'valves: add clears what a former valve left under the new number',
        list: VALVE_NUMBERED_LIST,
        data: { ...VALVES, ventil4: 'stale', ventil4Zone: 7 },
        edit: { kind: 'add' },
        stored: { ...VALVES, ventilAnzahl: 4 },
    },
    {
        name: 'valves: remove moves the later valves up with id, object and zone',
        list: VALVE_NUMBERED_LIST,
        data: VALVES,
        edit: { kind: 'remove', entry: 1 },
        stored: {
            ventilAnzahl: 2,
            ventil1: 'v.B',
            ventil1Object: { _id: 'v.B' },
            ventil1Zone: 2,
            ventil2: 'v.C',
            ventil2Zone: 1,
            bezeichnung: 'House',
        },
    },
    {
        name: 'valves: move swaps two valves with every key of theirs',
        list: VALVE_NUMBERED_LIST,
        data: VALVES,
        edit: { kind: 'move', entry: 3, to: 2 },
        stored: {
            ventilAnzahl: 3,
            ventil1: 'v.A',
            ventil1Object: { _id: 'v.A' },
            ventil1Zone: 1,
            ventil2: 'v.C',
            ventil2Zone: 1,
            ventil3: 'v.B',
            ventil3Object: { _id: 'v.B' },
            ventil3Zone: 2,
            bezeichnung: 'House',
        },
    },
    {
        name: 'circuits: add clears a leftover label under the new number',
        list: CIRCUIT_LIST,
        data: { ...CIRCUITS, ventil4Bezeichnung: 'stale' },
        edit: { kind: 'add' },
        stored: { ...CIRCUITS, ventilAnzahl: 4 },
    },
    {
        name: 'circuits: remove moves the later circuits up with their labels',
        list: CIRCUIT_LIST,
        data: CIRCUITS,
        edit: { kind: 'remove', entry: 1 },
        stored: {
            ventilAnzahl: 2,
            ventil1: 'v.B',
            ventil1Object: { _id: 'v.B' },
            ventil1Zone: 2,
            ventil2: 'v.C',
            ventil2Zone: 1,
            ventil2Bezeichnung: 'Flur',
            bezeichnung: 'House',
        },
    },
    {
        name: 'circuits: move swaps two circuits with their labels',
        list: CIRCUIT_LIST,
        data: CIRCUITS,
        edit: { kind: 'move', entry: 3, to: 2 },
        stored: {
            ventilAnzahl: 3,
            ventil1: 'v.A',
            ventil1Object: { _id: 'v.A' },
            ventil1Zone: 1,
            ventil1Bezeichnung: 'Bad',
            ventil2: 'v.C',
            ventil2Zone: 1,
            ventil2Bezeichnung: 'Flur',
            ventil3: 'v.B',
            ventil3Object: { _id: 'v.B' },
            ventil3Zone: 2,
            bezeichnung: 'House',
        },
    },
    {
        name: 'entries: add clears what a former entry left and touches no valve',
        list: entryListDeclarationOf(ROOM_THERMOSTAT).list,
        data: { ...ENTRIES, soll4: 'stale', bezeichnung4: 'stale' },
        edit: { kind: 'add' },
        stored: { ...ENTRIES, eintragAnzahl: 4 },
    },
    {
        name: 'entries: remove moves the later entries up, the zone references follow',
        list: entryListDeclarationOf(ROOM_THERMOSTAT).list,
        data: ENTRIES,
        edit: { kind: 'remove', entry: 1 },
        stored: {
            eintragAnzahl: 2,
            soll1: 'B.SET',
            soll1Object: { _id: 'B.SET' },
            bezeichnung1: 'Room B',
            unterzeile1: 'Device B',
            soll2: 'C.SET',
            soll2Object: { _id: 'C.SET' },
            bezeichnung2: 'Room C',
            ventilAnzahl: 2,
            // The valve of the removed entry loses its zone.
            ventil1: 'v.A',
            ventil2: 'v.C',
            ventil2Zone: 2,
            bezeichnung: 'House',
        },
    },
    {
        name: 'entries: move swaps two entries, the zone references follow',
        list: entryListDeclarationOf(ROOM_THERMOSTAT).list,
        data: ENTRIES,
        edit: { kind: 'move', entry: 3, to: 2 },
        stored: {
            eintragAnzahl: 3,
            soll1: 'A.SET',
            soll1Object: { _id: 'A.SET' },
            bezeichnung1: 'Room A',
            soll2: 'C.SET',
            soll2Object: { _id: 'C.SET' },
            bezeichnung2: 'Room C',
            soll3: 'B.SET',
            soll3Object: { _id: 'B.SET' },
            bezeichnung3: 'Room B',
            unterzeile3: 'Device B',
            ventilAnzahl: 2,
            ventil1: 'v.A',
            ventil1Zone: 1,
            ventil2: 'v.C',
            ventil2Zone: 2,
            bezeichnung: 'House',
        },
    },
];

describe('Nummernliste — edits of every declaration', () => {
    it.each(EDITS)('$name', ({ list, data, edit, stored }) => {
        expect(applied(data, numberedListPatch(list, data, edit))).toEqual(stored);
    });
});

interface SignatureCase {
    readonly name: string;
    readonly list: NumberedList;
    readonly data: WidgetData;
    /** A change of a key an edit moves: the signatures differ. */
    readonly moved: WidgetData;
    /** A change outside the list: the signatures agree. */
    readonly outside: WidgetData;
}

const SIGNATURES: readonly SignatureCase[] = [
    {
        name: 'valves: a differing zone reference',
        list: VALVE_NUMBERED_LIST,
        data: VALVES,
        moved: { ventil2Zone: 1 },
        outside: { ventil2Bezeichnung: 'Küche', bezeichnung: 'Other' },
    },
    {
        name: 'valves: a differing object',
        list: VALVE_NUMBERED_LIST,
        data: VALVES,
        moved: { ventil3Object: { _id: 'v.C' } },
        outside: { ventil4: 'beyond the counter' },
    },
    {
        name: 'circuits: a differing label',
        list: CIRCUIT_LIST,
        data: CIRCUITS,
        moved: { ventil2Bezeichnung: 'Küche' },
        outside: { bezeichnung: 'Other' },
    },
    {
        name: 'entries: a differing zone reference of a valve',
        list: entryListDeclarationOf(ROOM_THERMOSTAT).list,
        data: ENTRIES,
        moved: { ventil2Zone: 2 },
        outside: { ventil2: 'v.other', komfort: 21 },
    },
    {
        name: 'entries: a differing Unterzeile',
        list: entryListDeclarationOf(ROOM_THERMOSTAT).list,
        data: ENTRIES,
        moved: { unterzeile3: 'Device C' },
        outside: { soll4: 'beyond the counter' },
    },
];

describe('Nummernliste — the signature locks a list on every key an edit moves', () => {
    it.each(SIGNATURES)('$name', ({ list, data, moved, outside }) => {
        const signature = numberedListSignature(list, data);

        expect(numberedListSignature(list, { ...data })).toBe(signature);
        expect(numberedListSignature(list, { ...data, ...moved })).not.toBe(signature);
        expect(numberedListSignature(list, { ...data, ...outside })).toBe(signature);
    });
});

describe('Nummernliste — optional keys move with their entry, written only where held', () => {
    /** A stand-in list: entries `a{n}` with an optional companion `b{n}`. */
    const LIST: NumberedList = {
        counter: 'count',
        max: 9,
        keysOf: n => [`a${n}`],
        optionalKeysOf: n => [`b${n}`],
    };
    const DATA: WidgetData = { count: 3, a1: 'A', a2: 'B', b2: 'b of B', a3: 'C' };

    it('a remove without the companion at old or new places leaves it out of the patch', () => {
        expect(numberedListPatch(LIST, { count: 2, a1: 'A', a2: 'B' }, { kind: 'remove', entry: 1 })).toEqual({
            count: 1,
            a1: 'B',
            a2: null,
        });
    });

    it('a remove moves the companion up and deletes it where it no longer belongs', () => {
        const patch = numberedListPatch(LIST, DATA, { kind: 'remove', entry: 1 });

        expect(patch).toEqual({ count: 2, a1: 'B', b1: 'b of B', a2: 'C', b2: null, a3: null });
        expect(applied(DATA, patch)).toEqual({ count: 2, a1: 'B', b1: 'b of B', a2: 'C' });
    });

    it('a move swaps the companion, an add clears a leftover one, the signature counts it', () => {
        expect(applied(DATA, numberedListPatch(LIST, DATA, { kind: 'move', entry: 2, to: 3 }))).toEqual({
            count: 3,
            a1: 'A',
            a2: 'C',
            a3: 'B',
            b3: 'b of B',
        });
        expect(
            applied({ ...DATA, b4: 'stale' }, numberedListPatch(LIST, { ...DATA, b4: 'stale' }, { kind: 'add' })),
        ).toEqual({ ...DATA, count: 4 });
        expect(numberedListSignature(LIST, { ...DATA, b2: 'other' })).not.toBe(numberedListSignature(LIST, DATA));
    });
});

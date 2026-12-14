/**
 * The stored shape of a house type's list entries and the patches of its list edits (ADR-0121 with
 * its Nachtrag 2026-11-28: renumbering, cloning, the zone reference of the valves).
 *
 * @module widgets/families/heating/shared/entryListShape.test
 * @remarks
 * Observed at the interface of the pure patch function: the data in, the vis-2 patch out (`null`
 * deletes a key, a missing key keeps its value). The patch is applied the way vis-2 applies a
 * custom field's patch, so the expectations read as the stored widget afterwards.
 */
import { describe, expect, it } from 'vitest';

import type { WidgetData } from '@iobroker/types-vis-2';

import { entryListDeclarationOf } from './entryListShape';
import { ROOM_THERMOSTAT } from './meaningCatalog';
import { numberedListPatch } from '@/widgets/families/shared/numberedList';

import type { NumberedListEdit } from '@/widgets/families/shared/numberedList';

const ENTRIES = entryListDeclarationOf(ROOM_THERMOSTAT).list;

/** The binding of one entry as a pick would store it: id, object, a mapping, the names. */
const entry = (n: number, id: string): WidgetData => ({
    [`soll${n}`]: `${id}.SET_POINT_TEMPERATURE`,
    [`soll${n}Object`]: { _id: `${id}.SET_POINT_TEMPERATURE` },
    [`betriebsart${n}`]: `${id}.SET_POINT_MODE`,
    [`betriebsart${n}Object`]: { _id: `${id}.SET_POINT_MODE` },
    [`betriebsart${n}Zuordnung`]: { auto: [0], manuell: [1] },
    [`bezeichnung${n}`]: `Room ${id}`,
    [`unterzeile${n}`]: `Device ${id}`,
});

/** Four entries A–D, each with one valve whose zone is its entry, plus widget values. */
const FOUR: WidgetData = {
    eintragAnzahl: 4,
    ...entry(1, 'A'),
    ...entry(2, 'B'),
    ...entry(3, 'C'),
    ...entry(4, 'D'),
    ventilAnzahl: 5,
    ventil1: 'valve.A',
    ventil1Zone: 1,
    ventil2: 'valve.B',
    ventil2Zone: 2,
    ventil3: 'valve.C',
    ventil3Zone: 3,
    ventil4: 'valve.D',
    ventil4Zone: 4,
    ventil5: 'valve.B2',
    ventil5Zone: 2,
    bezeichnung: 'House',
    komfort: 22,
};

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

const edit = (data: WidgetData, op: NumberedListEdit): WidgetData =>
    applied(data, numberedListPatch(ENTRIES, data, op));

describe('entry list — remove', () => {
    it('moves entries 3 and 4 up to 2 and 3 with every key, the valves following their zone', () => {
        expect(edit(FOUR, { kind: 'remove', entry: 2 })).toEqual({
            eintragAnzahl: 3,
            ...entry(1, 'A'),
            ...entry(2, 'C'),
            ...entry(3, 'D'),
            ventilAnzahl: 5,
            ventil1: 'valve.A',
            ventil1Zone: 1,
            // The valves of the removed entry lose their zone.
            ventil2: 'valve.B',
            ventil3: 'valve.C',
            ventil3Zone: 2,
            ventil4: 'valve.D',
            ventil4Zone: 3,
            ventil5: 'valve.B2',
            bezeichnung: 'House',
            komfort: 22,
        });
    });

    it('moves a missing key as a deletion, so an entry does not inherit what its successor lacks', () => {
        const data = { ...FOUR };
        delete data.unterzeile3;

        expect(edit(data, { kind: 'remove', entry: 2 }).unterzeile2).toBeUndefined();
    });

    it('removes the last entry, leaving none of its keys behind', () => {
        expect(edit(FOUR, { kind: 'remove', entry: 4 })).toEqual({
            ...FOUR,
            eintragAnzahl: 3,
            ...Object.fromEntries(Object.keys(entry(4, 'D')).map(key => [key, undefined])),
            ventil4Zone: undefined,
        });
    });

    it('refuses an entry that does not exist', () => {
        expect(numberedListPatch(ENTRIES, FOUR, { kind: 'remove', entry: 5 })).toBeNull();
    });
});

describe('entry list — move', () => {
    it('swaps every key of two neighbouring entries together with their zone references', () => {
        expect(edit(FOUR, { kind: 'move', entry: 2, to: 3 })).toEqual({
            ...FOUR,
            ...entry(2, 'C'),
            ...entry(3, 'B'),
            ventil2Zone: 3,
            ventil3Zone: 2,
            ventil5Zone: 3,
        });
    });

    it('moves up as well, and touches no other entry', () => {
        const patch = numberedListPatch(ENTRIES, FOUR, { kind: 'move', entry: 4, to: 3 }) ?? {};

        expect(Object.keys(patch).some(key => /^(soll|bezeichnung)[12]$/.test(key))).toBe(false);
        expect(applied(FOUR, patch)).toMatchObject({
            ...entry(3, 'D'),
            ...entry(4, 'C'),
            ventil3Zone: 4,
            ventil4Zone: 3,
        });
    });

    it('refuses a move beyond the list', () => {
        expect(numberedListPatch(ENTRIES, FOUR, { kind: 'move', entry: 1, to: 0 })).toBeNull();
        expect(numberedListPatch(ENTRIES, FOUR, { kind: 'move', entry: 4, to: 5 })).toBeNull();
    });
});

describe('entry list — clone', () => {
    it('inserts a copy behind the entry without valves; the later entries move down', () => {
        expect(edit(FOUR, { kind: 'clone', entry: 2 })).toEqual({
            ...FOUR,
            eintragAnzahl: 5,
            ...entry(3, 'B'),
            ...entry(4, 'C'),
            ...entry(5, 'D'),
            // The valves stay with the original; the copy has none.
            ventil3Zone: 4,
            ventil4Zone: 5,
        });
    });

    it('refuses a clone at the limit of 99 entries', () => {
        expect(numberedListPatch(ENTRIES, { eintragAnzahl: 99 }, { kind: 'clone', entry: 1 })).toBeNull();
    });
});

describe('entry list — add', () => {
    it('counts one more entry and clears every leftover key under its number', () => {
        const data = { eintragAnzahl: 1, ...entry(1, 'A'), soll2: 'stale', bezeichnung2: 'stale' };

        expect(numberedListPatch(ENTRIES, data, { kind: 'add' })).toMatchObject({
            eintragAnzahl: 2,
            soll2: null,
            soll2Object: null,
            betriebsart2Zuordnung: null,
            bezeichnung2: null,
        });
        expect(edit(data, { kind: 'add' })).toEqual({ eintragAnzahl: 2, ...entry(1, 'A') });
    });

    it('adds the first entry to a widget without a counter, and refuses the 100th', () => {
        expect(edit({}, { kind: 'add' })).toEqual({ eintragAnzahl: 1 });
        expect(numberedListPatch(ENTRIES, { eintragAnzahl: 99 }, { kind: 'add' })).toBeNull();
    });

    it('leaves the valves alone', () => {
        const patch = numberedListPatch(ENTRIES, FOUR, { kind: 'add' }) ?? {};

        expect(Object.keys(patch).filter(key => key.startsWith('ventil'))).toEqual([]);
    });
});

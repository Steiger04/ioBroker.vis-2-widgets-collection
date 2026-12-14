/**
 * The data-dependent reading of numbered Bedeutung fields (ADR-0121 Nachtrag 2026-11-28,
 * checkpoint 2): for n = 1 … the counter, the one-field reading of every Bedeutung of a subset.
 *
 * @module widgets/families/heating/shared/meaningPick.test
 * @remarks
 * Pure function at its interface. The reading of entry n is checked against what the panel's
 * binding block of entry n declares to the existing recognition (`oidPickFieldsOf`): the fields
 * whose pick stores the object and the Wertezuordnung.
 */
import { describe, expect, it } from 'vitest';

import { oidPickFieldsOf, type OidPickField } from '@/core/fields/pickedWidgetData';
import { heatingBindingFields } from './bindingFields';
import { entryListDeclarationOf } from './entryListShape';
import { ROOM_THERMOSTAT, type MeaningSubset } from './meaningCatalog';
import { numberedMeaningPickFields } from './meaningPick';

/** A small subset: the main Bedeutung and one with a Wertezuordnung. */
const SUBSET: MeaningSubset = { main: 'soll', meanings: ['soll', 'betriebsart'] };

/** The list declaration of a type whose entries offer {@link SUBSET}, counted by `eintragAnzahl`. */
const DECLARATION = entryListDeclarationOf(SUBSET);

/** What a field reads, without the derivation's closure: comparable across two builds. */
const comparable = (field: OidPickField): Record<string, unknown> => ({
    name: field.name,
    allowedTypes: field.allowedTypes,
    inventRange: field.inventRange,
    derivedKeys: field.pickDerivation?.keys ?? [],
});

describe('numberedMeaningPickFields — the reading up to the counter', () => {
    it('reads every Bedeutung of the subset for each entry up to the counter, entry by entry', () => {
        const fields = numberedMeaningPickFields(DECLARATION)({ eintragAnzahl: 2 });

        expect(fields.map(comparable)).toEqual([
            { name: 'soll1', allowedTypes: ['number'], inventRange: false, derivedKeys: [] },
            {
                name: 'betriebsart1',
                allowedTypes: expect.any(Array),
                inventRange: false,
                derivedKeys: ['betriebsart1Zuordnung'],
            },
            { name: 'soll2', allowedTypes: ['number'], inventRange: false, derivedKeys: [] },
            {
                name: 'betriebsart2',
                allowedTypes: expect.any(Array),
                inventRange: false,
                derivedKeys: ['betriebsart2Zuordnung'],
            },
        ]);
    });

    it('reads entry n as the panel declares the binding of entry n', () => {
        const fields = numberedMeaningPickFields(entryListDeclarationOf(ROOM_THERMOSTAT))({ eintragAnzahl: 2 });
        const declared = [1, 2].flatMap(n =>
            oidPickFieldsOf([{ name: 'binding', fields: heatingBindingFields(ROOM_THERMOSTAT, n) }]),
        );

        expect(fields.map(comparable)).toEqual(declared.map(comparable));
    });

    it('reads the counter as the number field stores it', () => {
        expect(numberedMeaningPickFields(DECLARATION)({ eintragAnzahl: '1' }).map(field => field.name)).toEqual([
            'soll1',
            'betriebsart1',
        ]);
    });

    it.each([
        ['no counter', {}],
        ['an emptied counter', { eintragAnzahl: '' }],
        ['zero', { eintragAnzahl: 0 }],
        ['a negative counter', { eintragAnzahl: -2 }],
        ['a counter that is no number', { eintragAnzahl: 'abc' }],
    ])('reads nothing with %s', (_case, data) => {
        expect(numberedMeaningPickFields(DECLARATION)(data)).toEqual([]);
    });

    it('reads no entry beyond the counter and no unnumbered field', () => {
        const names = numberedMeaningPickFields(DECLARATION)({ eintragAnzahl: 1, soll: 'a', soll2: 'b' }).map(
            field => field.name,
        );

        expect(names).toEqual(['soll1', 'betriebsart1']);
    });

    it('reads up to the 99 entries the host subscribes (two trailing digits)', () => {
        const names = numberedMeaningPickFields(DECLARATION)({ eintragAnzahl: 150 }).map(field => field.name);

        expect(names).toHaveLength(2 * 99);
        expect(names.at(-1)).toBe('betriebsart99');
    });

    it('reads the counter the type names', () => {
        const zones = { ...DECLARATION, list: { ...DECLARATION.list, counter: 'zonen' } };

        expect(numberedMeaningPickFields(zones)({ zonen: 1, eintragAnzahl: 3 })).toHaveLength(2);
    });
});

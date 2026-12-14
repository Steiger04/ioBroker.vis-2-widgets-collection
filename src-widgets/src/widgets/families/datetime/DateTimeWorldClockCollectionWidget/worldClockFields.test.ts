/**
 * The fields of the Weltzeit: its defaults in one list against the field definitions, also those of an Ort, a field
 * with a default in every group, and the groups in the order of the family.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockFields.test
 */
import { describe, expect, it } from 'vitest';

import { PLACE_FIELDS, readPlace, readWorldClockData, worldClockFieldGroups } from './worldClockFields';

interface Field {
    name: string;
    default?: unknown;
    noBinding?: boolean;
    tooltip?: string;
}

const GROUPS = worldClockFieldGroups();

const fieldsOf = (group: string): Field[] => GROUPS.find(({ name }) => name === group)?.fields as Field[];

describe('the fields of the Weltzeit', () => {
    it('stand in the groups of the family: common, its places, the clock, the display', () => {
        expect(GROUPS.map(({ name, label }) => [name, label])).toEqual([
            ['common', undefined],
            ['places', 'datetime_group_places'],
            ['clock', 'datetime_group_time'],
            ['display', 'datetime_group_display'],
        ]);
        expect(fieldsOf('common')[0].name).toBe('aiGuide');
    });

    it('read every field with a default as set: the list of defaults matches the definitions when it loads', () => {
        const read: object = readWorldClockData({});
        const preset = GROUPS.filter(({ name }) => name !== 'common')
            .flatMap(({ fields }) => fields as Field[])
            .filter(field => 'default' in field && !field.name.includes(':'));

        expect(preset.map(({ name }) => name)).toEqual([
            'tagesleisteZeigen',
            'unterzeileZeigen',
            'nachtsAbdunkeln',
            'ortAnzahl',
            'doppelpunktBlinken',
            'blinktempo',
            'stundenformat',
            'zeitzone',
            'zeitquelle',
            'ansicht',
            'inhaltsabstand',
        ]);
        expect(read).toMatchObject({
            ortAnzahl: 1,
            tagesleisteZeigen: true,
            unterzeileZeigen: true,
            nachtsAbdunkeln: true,
            doppelpunktBlinken: false,
            blinktempo: 'normal',
            stundenformat: 'sprache',
            zeitzone: '',
            zeitquelle: 'geraet',
            ansicht: 'voll',
            inhaltsabstand: 1.5,
        });
    });

    it('have a field with a default in each group, or the host folds it', () => {
        for (const { name } of GROUPS) {
            expect(fieldsOf(name).some(field => 'default' in field)).toBe(true);
        }
    });

    it('have the fields of the clock that act in it: no seconds, no date', () => {
        expect(fieldsOf('clock').map(({ name }) => name)).toEqual([
            'doppelpunktBlinken',
            'blinktempo',
            'stundenformat',
            'zeitzone',
            'hinweis:zeitzone',
            'zeitquelle',
            'hinweis:zeitquelle',
        ]);
        expect(fieldsOf('clock')[3].tooltip).toBe('datetime_weltzeit_zeitzone_tooltip');
    });

    it('show the list of places between the switches above it and the detail of a place, its note right under it, the Platzhinweis last', () => {
        expect(fieldsOf('places').map(({ name }) => name)).toEqual([
            'tagesleisteZeigen',
            'unterzeileZeigen',
            'nachtsAbdunkeln',
            'ortAnzahl',
            'hinweis:orte',
            'eintrag:bezeichnung',
            'eintrag:zeitzone',
            'hinweis:platzOrte',
        ]);
    });
});

describe('the fields of an Ort', () => {
    it('are its name and its zone, the zone without a binding', () => {
        const fields = PLACE_FIELDS(3) as Field[];

        expect(fields.map(({ name }) => name)).toEqual(['bezeichnung3', 'zeitzone3']);
        expect(fields[1].noBinding).toBe(true);
    });

    it('read every field with a default as set: the list of defaults matches the definitions', () => {
        const preset = (PLACE_FIELDS() as Field[]).filter(field => 'default' in field).map(({ name }) => name);

        expect(preset).toEqual(['zeitzone']);
        expect(readPlace({ ortAnzahl: 2, bezeichnung2: 'Grandma' }, 2)).toEqual({
            bezeichnung: 'Grandma',
            zeitzone: '',
        });
        expect(readPlace({ ortAnzahl: 2, zeitzone2: 'Asia/Tokyo' }, 2)).toEqual({ zeitzone: 'Asia/Tokyo' });
    });
});

/**
 * The fields of the Zeitpunkte: their defaults in one list — the fields of an entry among them — against the field
 * definitions, a field with a default in every group, the groups in the order of the family, and the base fields
 * through which the host subscribes the numbered data points.
 *
 * @module lib/datetime/pointsFields.test
 */
import { describe, expect, it } from 'vitest';

import { pointEntryOf, pointFieldsOf, pointsFieldGroups, readPointsData } from './pointsFields';

interface Field {
    name: string;
    type?: string;
    label?: string;
    default?: unknown;
    hidden?: unknown;
}

const GROUPS = pointsFieldGroups();

const fieldsOf = (group: string): Field[] => GROUPS.find(({ name }) => name === group)?.fields as Field[];

const allFields = (): Field[] => GROUPS.flatMap(({ fields }) => fields as Field[]);

describe('the fields of the Zeitpunkte', () => {
    it('stand in the groups of the family: common, the entries, the time, the display', () => {
        expect(GROUPS.map(({ name, label }) => [name, label])).toEqual([
            ['common', undefined],
            ['entries', 'datetime_group_entries'],
            ['clock', 'datetime_group_time'],
            ['display', 'datetime_group_display'],
        ]);
    });

    it('put the note on the entries right under the list, before the detail of an entry', () => {
        const names = fieldsOf('entries').map(({ name }) => name);

        expect(names.slice(names.indexOf('eintragAnzahl'), names.indexOf('eintragAnzahl') + 3)).toEqual([
            'eintragAnzahl',
            'hinweis:eintraege',
            'eintrag:bezeichnung',
        ]);
    });

    it('lead `common` with the KI-Leitfaden', () => {
        expect(fieldsOf('common')[0]).toMatchObject({
            name: 'aiGuide',
            label: 'datetime_points_collection_widget_ai_guide',
        });
    });

    it('read every field of the widget with a default as set: the list matches the definitions when it loads', () => {
        const preset = GROUPS.filter(({ name }) => name !== 'common')
            .flatMap(({ fields }) => fields as Field[])
            .filter(field => 'default' in field && !field.name.includes(':'));

        expect(preset.map(({ name }) => name)).toEqual([
            'reihenfolge',
            'unterzeileZeigen',
            'eintragAnzahl',
            'stundenformat',
            'zeitzone',
            'zeitquelle',
            'ansicht',
            'inhaltsabstand',
        ]);
        expect(readPointsData({})).toMatchObject({
            reihenfolge: 'fest',
            unterzeileZeigen: true,
            eintragAnzahl: 0,
            stundenformat: 'sprache',
            zeitzone: '',
            zeitquelle: 'geraet',
            ansicht: 'voll',
            inhaltsabstand: 1.5,
        });
    });

    it('read every field of an entry with a default as set, from the same definitions', () => {
        const preset = pointFieldsOf().filter(field => 'default' in field);

        expect(preset.map(({ name }) => name)).toEqual([
            'deutung',
            'aufloesung',
            'nachAblauf',
            'bedingung',
            'warnschwelleEinheit',
        ]);
        expect(pointEntryOf({ eintragAnzahl: 1 }, 1)).toMatchObject({
            deutung: 'zeitpunkt',
            aufloesung: 'auto',
            nachAblauf: 'weiter',
            bedingung: 'immer',
            warnschwelleEinheit: 'min',
        });
    });

    it('number every field of an entry before its suffix (ADR-0121)', () => {
        expect(pointFieldsOf(3).map(({ name }) => name)).toEqual([
            'bezeichnung3',
            'symbol3',
            'datenpunkt3',
            'deutung3',
            'ausKommentar3',
            'form3',
            'einheit3',
            'gesamtdauer3',
            'aufloesung3',
            'nachAblauf3',
            'bedingung3',
            'warnschwelle3',
            'warnschwelle3Einheit',
        ]);
    });

    it('read an entry’s own fields under its number', () => {
        expect(
            pointEntryOf(
                { bezeichnung2: 'Abfahrt', datenpunkt2: 'a.b', form2: 'iso', aufloesung2: 'tage', deutung1: 'x' },
                2,
            ),
        ).toMatchObject({ bezeichnung: 'Abfahrt', datenpunkt: 'a.b', form: 'iso', aufloesung: 'tage' });
    });

    it('keep a Deutung it does not know, so the entry stays unreadable; an unknown display value is its default', () => {
        expect(pointEntryOf({ deutung1: 'spaeter', aufloesung1: 'jahre', nachAblauf1: 7 }, 1)).toMatchObject({
            deutung: 'spaeter',
            aufloesung: 'auto',
            nachAblauf: 'weiter',
        });
    });

    it('have a field with a default in each group, or the host folds it', () => {
        for (const { name } of GROUPS) {
            expect(fieldsOf(name).some(field => 'default' in field)).toBe(true);
        }
    });

    it('hide the Stundenformat once no Unterzeile is shown, by the raw data', () => {
        const hours = fieldsOf('clock').find(({ name }) => name === 'stundenformat');
        const hidden = hours?.hidden as (data: Record<string, unknown>) => boolean;

        expect(hidden({ unterzeileZeigen: false })).toBe(true);
        expect(hidden({})).toBe(false);
        expect(hidden({ unterzeileZeigen: '{a.b}' })).toBe(false);
    });

    it('store no object of a data point', () => {
        expect(allFields().map(({ name }) => name)).not.toContain('datenpunktObject');
        expect(pointFieldsOf(1).map(({ name }) => name)).not.toContain('datenpunkt1Object');
    });
});

describe('the data points of the entries', () => {
    /** The base field the host finds for a key, by its digit rule: up to two trailing digits off (`Vis/visUtils`). */
    const baseFieldOf = (key: string): Field | undefined =>
        allFields().find(({ name }) => name === key.replace(/\d{0,2}$/, ''));

    it.each(['datenpunkt', 'gesamtdauer'])(
        'declare the base field %s once, hidden, as an id field for the assistant alone',
        name => {
            const declared = allFields().filter(field => field.name === name);

            expect(declared).toHaveLength(1);
            expect(declared[0].type).toBe('id');
            expect(typeof declared[0].hidden === 'function' && (declared[0].hidden as () => boolean)()).toBe(true);
            expect(declared[0].label).toBe('datetime_basis_leer');
        },
    );

    it('let the host subscribe the data point and the Gesamtdauer of every entry up to 99', () => {
        for (const n of [1, 9, 10, 42, 99]) {
            expect(baseFieldOf(`datenpunkt${n}`)?.type).toBe('id');
            expect(baseFieldOf(`gesamtdauer${n}`)?.type).toBe('id');
        }
    });

    it('declare the data point of an entry as an id field', () => {
        const fields = pointFieldsOf(4) as Field[];

        expect(fields.find(({ name }) => name === 'datenpunkt4')?.type).toBe('id');
        expect(fields.find(({ name }) => name === 'gesamtdauer4')?.type).toBe('id');
    });
});

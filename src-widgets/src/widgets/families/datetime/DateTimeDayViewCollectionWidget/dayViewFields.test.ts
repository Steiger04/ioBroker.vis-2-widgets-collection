/**
 * The fields of the Tagesblick: its defaults in one list against the field definitions, and its group „Uhr und
 * Datum“ as it is stored in user projects.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewFields.test
 */
import { describe, expect, it } from 'vitest';

import { dayViewFieldGroups, readDayViewData } from './dayViewFields';

interface Field {
    name: string;
    type?: string;
    label?: string;
    default?: unknown;
    hidden?: unknown;
    tooltip?: string;
}

const GROUPS = dayViewFieldGroups();

const fieldsOf = (group: string): Field[] => GROUPS.find(({ name }) => name === group)?.fields as Field[];

describe('the fields of the Tagesblick', () => {
    it('keep their group „Uhr und Datum“ as stored from the first release on', () => {
        expect(
            fieldsOf('clock').map(({ name, type, label, default: preset, hidden, tooltip }) => ({
                name,
                type,
                label,
                preset,
                hides: typeof hidden === 'function',
                tooltip,
            })),
        ).toEqual([
            { name: 'sekundenZeigen', type: 'checkbox', label: 'datetime_sekunden', preset: false, hides: false },
            {
                name: 'doppelpunktBlinken',
                type: 'checkbox',
                label: 'datetime_doppelpunkt_blinken',
                preset: false,
                hides: false,
            },
            {
                name: 'blinktempo',
                type: 'select',
                label: 'datetime_blinktempo',
                preset: 'normal',
                hides: true,
                tooltip: 'datetime_blinktempo_tooltip',
            },
            { name: 'stundenformat', type: 'select', label: 'datetime_stundenformat', preset: 'sprache', hides: false },
            { name: 'datumZeigen', type: 'checkbox', label: 'datetime_datum', preset: true, hides: false },
            { name: 'datumsformat', type: 'custom', label: 'datetime_datumsformat', preset: 'lang', hides: true },
            { name: 'datumsmuster', type: 'text', label: 'datetime_datumsmuster', preset: '', hides: true },
            { name: 'datumsmuster:bausteine', type: 'custom', label: '', hides: true },
            {
                name: 'kalenderwocheZeigen',
                type: 'checkbox',
                label: 'datetime_kalenderwoche',
                preset: true,
                hides: true,
            },
            { name: 'mondZeigen', type: 'checkbox', label: 'datetime_mondphase', preset: true, hides: true },
            { name: 'zeitzone', type: 'custom', label: 'datetime_zeitzone', preset: '', hides: false },
            { name: 'hinweis:zeitzone', type: 'custom', label: '', hides: false },
            {
                name: 'zeitquelle',
                type: 'select',
                label: 'datetime_zeitquelle',
                preset: 'geraet',
                hides: false,
                tooltip: 'datetime_zeitquelle_tooltip',
            },
            { name: 'hinweis:zeitquelle', type: 'custom', label: '', hides: false },
            { name: 'hinweis:platzUhr', type: 'custom', label: '', hides: false },
        ]);
    });

    it('read every field with a default as set: the list of defaults matches the definitions when it loads', () => {
        const read: object = readDayViewData({});
        const preset = GROUPS.filter(({ name }) => name !== 'common')
            .flatMap(({ fields }) => fields as Field[])
            .filter(field => 'default' in field && !field.name.includes(':'));

        expect(preset.map(({ name }) => name)).toEqual([
            'sekundenZeigen',
            'doppelpunktBlinken',
            'blinktempo',
            'stundenformat',
            'datumZeigen',
            'datumsformat',
            'datumsmuster',
            'kalenderwocheZeigen',
            'mondZeigen',
            'zeitzone',
            'zeitquelle',
            'sonnendarstellung',
            'termineAnzahl',
            'feiertagskalender',
            'ansicht',
            'inhaltsabstand',
        ]);
        expect(read).toMatchObject(Object.fromEntries(preset.map(({ name, default: value }) => [name, value])));
    });

    it('have a field with a default in each group, or the host folds it', () => {
        for (const { name } of GROUPS) {
            expect(fieldsOf(name).some(field => 'default' in field)).toBe(true);
        }
    });
});

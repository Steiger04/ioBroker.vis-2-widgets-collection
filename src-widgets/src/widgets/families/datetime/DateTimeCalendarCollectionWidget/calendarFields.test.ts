/**
 * The fields of the Kalender (spec „Was gespeichert wird“, table „Kalender“): their groups and order, when each
 * appears — read from the raw data —, and the Vorgaben in one list against the field definitions.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarFields.test
 */
import { describe, expect, it } from 'vitest';

import type { WidgetData } from '@iobroker/types-vis-2';

import { calendarFieldGroups, readCalendarData } from './calendarFields';

interface Field {
    name: string;
    default?: unknown;
    hidden?: (data: WidgetData) => boolean;
    disabled?: (data: WidgetData) => boolean;
}

const GROUPS = calendarFieldGroups();

const fieldsOf = (group: string): Field[] => GROUPS.find(({ name }) => name === group)?.fields as Field[];

/** The fields of a group that show for raw data. */
const shownIn = (group: string, data: WidgetData): string[] =>
    fieldsOf(group)
        .filter(field => !field.hidden?.(data))
        .map(({ name }) => name);

describe('the fields of the Kalender', () => {
    it('stand in the groups of the spec, the own group „Monatsblatt“ second', () => {
        expect(GROUPS.map(({ name, label }) => [name, label])).toEqual([
            ['common', undefined],
            ['month', 'datetime_group_month'],
            ['clock', 'datetime_group_time'],
            ['events', 'datetime_group_events_holidays'],
            ['display', 'datetime_group_display'],
        ]);
    });

    it('show in the group „Monatsblatt“ the form, the past and „Nur anzeigen“ only with a bound date', () => {
        expect(shownIn('month', {})).toEqual([
            'datum',
            'hinweis:datum',
            'kalenderwocheZeigen',
            'mondtageZeigen',
            'hinweis:platzMonat',
        ]);
        expect(shownIn('month', { datum: 'a.b' })).toEqual([
            'datum',
            'datumForm',
            'hinweis:datum',
            'vergangenheitSperren',
            'onlyDisplay',
            'kalenderwocheZeigen',
            'mondtageZeigen',
            'hinweis:platzMonat',
        ]);
        // „Nur anzeigen“ stays hidden while the date cannot be written.
        expect(shownIn('month', { datum: 'a.b', datumObject: { type: 'string', write: false } })).not.toContain(
            'onlyDisplay',
        );
    });

    it('show the Stundenformat only with a Terminquelle: it writes only the times of Termine', () => {
        expect(shownIn('clock', {})).toEqual(['zeitzone', 'hinweis:zeitzone', 'zeitquelle', 'hinweis:zeitquelle']);
        expect(shownIn('clock', { termine: 'ical.0.data.table' })[0]).toBe('stundenformat');
    });

    it('show the note on the sources while no list is chosen, the rows and the Feiertagskalender once one is', () => {
        expect(shownIn('events', {})).toEqual([
            'termine:quelle',
            'termine',
            'hinweis:termine',
            'hinweis:reichweite',
            'feiertagName',
            'hinweis:feiertag',
            'hinweis:platzTermine',
        ]);
        expect(shownIn('events', { termine: 'ical.0.data.table', feiertagName: 'feiertage.0.next.name' })).toEqual([
            'termine',
            'hinweis:termine',
            'hinweis:reichweite',
            'termineAnzahl',
            'feiertagskalender',
            'feiertagName',
            'feiertagDatum',
            'hinweis:feiertag',
            'feiertagHeute',
            'hinweis:platzTermine',
        ]);
    });

    it('read every field with a default as set: the list of Vorgaben matches the definitions when it loads', () => {
        const preset = GROUPS.filter(({ name }) => name !== 'common')
            .flatMap(({ fields }) => fields as Field[])
            .filter(field => 'default' in field && !field.name.includes(':'));

        expect(Object.fromEntries(preset.map(({ name, default: value }) => [name, value]))).toEqual({
            vergangenheitSperren: false,
            onlyDisplay: false,
            kalenderwocheZeigen: false,
            mondtageZeigen: false,
            stundenformat: 'sprache',
            zeitzone: '',
            zeitquelle: 'geraet',
            termineAnzahl: 3,
            feiertagskalender: '',
            ansicht: 'voll',
            inhaltsabstand: 1.5,
        });
        expect(readCalendarData({})).toMatchObject(
            Object.fromEntries(preset.map(({ name, default: value }) => [name, value])),
        );
    });

    it('have a field with a default in each group, or the host folds it', () => {
        for (const { name } of GROUPS) {
            expect(fieldsOf(name).some(field => 'default' in field)).toBe(true);
        }
    });

    it('have no fields of the family that do not act here', () => {
        const names = GROUPS.flatMap(({ fields }) => (fields as Field[]).map(({ name }) => name));

        for (const absent of ['sekundenZeigen', 'datumZeigen', 'datumsformat', 'datumsmuster', 'mondZeigen']) {
            expect(names).not.toContain(absent);
        }
        expect(names.filter(name => name?.startsWith('standort'))).toEqual([]);
    });
});

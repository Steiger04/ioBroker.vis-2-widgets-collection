/**
 * The fields of the Wecker: its groups in the order of the family, its defaults in one list against the field
 * definitions, a field with a default in every group, the family fields that act in it alone, and what the panel shows
 * by the raw data.
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/alarmFields.test
 */
import { describe, expect, it } from 'vitest';

import { alarmFieldGroups, readAlarmData } from './alarmFields';

interface Field {
    name: string;
    default?: unknown;
}

const GROUPS = alarmFieldGroups();

const fieldsOf = (group: string): Field[] => GROUPS.find(({ name }) => name === group)?.fields as Field[];

describe('the fields of the Wecker', () => {
    it('stand in the groups of the family: common, Wecker, Uhrzeit, Darstellung', () => {
        expect(GROUPS.map(({ name, label }) => [name, label])).toEqual([
            ['common', undefined],
            ['alarm', 'datetime_group_alarm'],
            ['clock', 'datetime_group_time'],
            ['display', 'datetime_group_display'],
        ]);
    });

    it('lead the group common with the KI-Leitfaden', () => {
        expect(fieldsOf('common')[0].name).toBe('aiGuide');
    });

    it('put the own group in the order of the spec: Bezeichnung, each Stellwert with form and note, options, Platzhinweis', () => {
        expect(fieldsOf('alarm').map(({ name }) => name)).toEqual([
            'bezeichnung',
            'tageszeit',
            'tageszeitForm',
            'hinweis:tageszeit',
            'wochentage',
            'wochentageForm',
            'hinweis:wochentage',
            'aktiv',
            'hinweis:aktiv',
            'beimAendernEinschalten',
            'minutenschritt',
            'onlyDisplay',
            'hinweis:platzWecker',
        ]);
    });

    it('read every field with a default as set: the list of defaults matches the definitions when it loads', () => {
        const read: object = readAlarmData({});
        const preset = GROUPS.filter(({ name }) => name !== 'common')
            .flatMap(({ fields }) => fields as Field[])
            .filter(field => 'default' in field && !field.name.includes(':'));

        expect(preset.map(({ name }) => name)).toEqual([
            'beimAendernEinschalten',
            'minutenschritt',
            'onlyDisplay',
            'stundenformat',
            'zeitzone',
            'zeitquelle',
            'ansicht',
            'inhaltsabstand',
        ]);
        expect(read).toMatchObject({
            beimAendernEinschalten: false,
            minutenschritt: '5',
            onlyDisplay: false,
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

    it('offer the Minutenschritte 1, 5, 10, 15 and 30', () => {
        const step = fieldsOf('alarm').find(({ name }) => name === 'minutenschritt') as Field & {
            options: { value: string }[];
        };

        expect(step.options.map(({ value }) => value)).toEqual(['1', '5', '10', '15', '30']);
    });

    it('leave out the family fields that do not act in it: seconds, date, moon, Standort', () => {
        const names = GROUPS.flatMap(({ fields }) => fields as Field[])
            .map(({ name }) => name)
            .filter(Boolean);

        for (const name of [
            'sekundenZeigen',
            'datumZeigen',
            'datumsformat',
            'datumsmuster',
            'mondZeigen',
            'standortBreite',
            'standortLaenge',
            'termine',
        ]) {
            expect(names).not.toContain(name);
        }
    });
});

interface Group {
    name: string;
    hidden?: (data: Record<string, unknown>) => boolean;
    fields: { name: string; hidden?: boolean | ((data: Record<string, unknown>) => boolean) }[];
}

/**
 * Whether the panel shows a field for raw data, as the host asks: its group's `hidden`, then its own.
 *
 * @param data - The raw data of the widget.
 * @param name - The field.
 * @returns Whether it shows.
 */
function shows(data: Record<string, unknown>, name: string): boolean {
    const group = (GROUPS as unknown as Group[]).find(({ fields }) => fields.some(field => field.name === name));
    const field = group?.fields.find(candidate => candidate.name === name);
    if (!group || !field) {
        throw new Error(`No field ${name}`);
    }
    const hides = (hidden: Group['hidden'] | boolean | undefined): boolean =>
        typeof hidden === 'function' ? hidden(data) : !!hidden;
    return !hides(group.hidden) && !hides(field.hidden);
}

/** The fields of the table „Wecker“ in the panel, without the notes (they show when the widget says something). */
const TABLE = [
    'bezeichnung',
    'tageszeit',
    'tageszeitForm',
    'wochentage',
    'aktiv',
    'beimAendernEinschalten',
    'minutenschritt',
    'onlyDisplay',
    'stundenformat',
    'zeitzone',
    'zeitquelle',
    'ansicht',
    'inhaltsabstand',
];

/** What the panel shows of the table for raw data. */
const shownOf = (data: Record<string, unknown>): string[] => TABLE.filter(name => shows(data, name));

/** The table but these fields. */
const but = (...left: string[]): string[] => TABLE.filter(name => !left.includes(name));

const P = '0_userdata.0.collection-test-states.zeit-datum';

describe('the panel of the Wecker', () => {
    it.each<[string, Record<string, unknown>, string[]]>([
        [
            'freshly placed: no form, no option of Aktiv, no „Nur anzeigen“',
            {},
            but('tageszeitForm', 'beimAendernEinschalten', 'onlyDisplay'),
        ],
        [
            'a bound Tageszeit: its form and „Nur anzeigen“',
            { tageszeit: `${P}.wecker.tageszeit`, tageszeitObject: { type: 'string', write: true } },
            but('beimAendernEinschalten'),
        ],
        [
            'a bound Aktiv: „Beim Ändern einschalten“',
            { aktiv: `${P}.wecker.aktiv`, aktivObject: { type: 'boolean', write: true } },
            but('tageszeitForm'),
        ],
        [
            'only Stellwerte that cannot be written: no „Nur anzeigen“',
            { tageszeit: `${P}.wecker.nurLesen`, tageszeitObject: { type: 'string', write: false } },
            but('beimAendernEinschalten', 'onlyDisplay'),
        ],
        [
            'an emptied id field hides its form, deleting nothing',
            { tageszeit: '', tageszeitForm: 'minuten' },
            but('tageszeitForm', 'beimAendernEinschalten', 'onlyDisplay'),
        ],
    ])('shows each field by the table: %s', (_case, data, shown) => {
        expect(shownOf(data)).toEqual(shown);
    });
});

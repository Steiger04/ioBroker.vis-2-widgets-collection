/**
 * The fields of the Tagesring: its defaults in one list against the field definitions, a field with a default in
 * every group, and the groups in the order of the family.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/dayRingFields.test
 */
import { describe, expect, it } from 'vitest';

import { dayRingFieldGroups, readDayRingData } from './dayRingFields';

interface Field {
    name: string;
    default?: unknown;
}

const GROUPS = dayRingFieldGroups();

const fieldsOf = (group: string): Field[] => GROUPS.find(({ name }) => name === group)?.fields as Field[];

describe('the fields of the Tagesring', () => {
    it('stand in the groups of the family: common, its own, the clock, the sun, the appointments, the display', () => {
        expect(GROUPS.map(({ name, label }) => [name, label])).toEqual([
            ['common', undefined],
            ['dial', 'datetime_group_dial'],
            ['clock', 'datetime_group_clock'],
            ['sun', 'datetime_group_sun'],
            ['events', 'datetime_group_ring_events'],
            ['display', 'datetime_group_display'],
        ]);
    });

    it('read every field with a default as set: the list of defaults matches the definitions when it loads', () => {
        const read: object = readDayRingData({});
        const preset = GROUPS.filter(({ name }) => name !== 'common')
            .flatMap(({ fields }) => fields as Field[])
            .filter(field => 'default' in field && !field.name.includes(':'));

        expect(preset.map(({ name }) => name)).toEqual([
            'darstellung',
            'ziffern',
            'sekundenZeigen',
            'doppelpunktBlinken',
            'blinktempo',
            'stundenformat',
            'datumZeigen',
            'datumsformat',
            'datumsmuster',
            'zeitzone',
            'zeitquelle',
            'sonnenzeitenZeigen',
            'termineAnzahl',
            'legendeZeigen',
            'ansicht',
            'inhaltsabstand',
        ]);
        expect(read).toMatchObject({
            darstellung: 'ring',
            ziffern: 'vier',
            sekundenZeigen: false,
            doppelpunktBlinken: false,
            blinktempo: 'normal',
            stundenformat: 'sprache',
            datumZeigen: true,
            datumsformat: 'lang',
            datumsmuster: '',
            zeitzone: '',
            zeitquelle: 'geraet',
            sonnenzeitenZeigen: true,
            termineAnzahl: 3,
            legendeZeigen: true,
            ansicht: 'voll',
            inhaltsabstand: 1.5,
        });
    });

    it('have a field with a default in each group, or the host folds it', () => {
        for (const { name } of GROUPS) {
            expect(fieldsOf(name).some(field => 'default' in field)).toBe(true);
        }
    });

    it('leave out the calendar week, the moon and the holiday: they are the Tagesblick’s', () => {
        const names = GROUPS.flatMap(({ fields }) => fields as Field[])
            .map(({ name }) => name)
            .filter(Boolean);

        expect(names).not.toContain('kalenderwocheZeigen');
        expect(names).not.toContain('mondZeigen');
        expect(names.filter(name => name.startsWith('feiertag'))).toEqual([]);
        expect(names).toEqual(expect.arrayContaining(['standortBreite', 'standortLaenge', 'termine']));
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

/** The fields of the tables „Tagesring“ in the panel. */
const TABLE = [
    'darstellung',
    'ziffern',
    'sekundenZeigen',
    'stundenformat',
    'datumZeigen',
    'datumsformat',
    'datumsmuster',
    'zeitzone',
    'zeitquelle',
    'sonnenzeitenZeigen',
    'standortBreite',
    'standortLaenge',
    'termine',
    'termineAnzahl',
    'legendeZeigen',
    'ansicht',
    'inhaltsabstand',
];

/** What the panel shows of the table for raw data. */
const shownOf = (data: Record<string, unknown>): string[] => TABLE.filter(name => shows(data, name));

/** The table but these fields. */
const but = (...left: string[]): string[] => TABLE.filter(name => !left.includes(name));

describe('the panel of the Tagesring', () => {
    it.each<[string, Record<string, unknown>, string[]]>([
        ['the ring that blinks', { doppelpunktBlinken: true }, ['doppelpunktBlinken', 'blinktempo']],
        ['the ring that does not', {}, ['doppelpunktBlinken']],
        ['a bound switch, which may be on', { doppelpunktBlinken: '{a.b}' }, ['doppelpunktBlinken', 'blinktempo']],
        ['the clock face, without digits', { darstellung: 'zifferblatt', doppelpunktBlinken: true }, []],
    ])('shows the blinking of the colon where there is one: %s', (_case, data, shown) => {
        expect(['doppelpunktBlinken', 'blinktempo'].filter(name => shows(data, name))).toEqual(shown);
    });

    it.each<[string, Record<string, unknown>, string[]]>([
        ['unset, as the ring', {}, but('ziffern', 'datumsmuster', 'termineAnzahl', 'legendeZeigen')],
        ['the ring', { darstellung: 'ring' }, but('ziffern', 'datumsmuster', 'termineAnzahl', 'legendeZeigen')],
        [
            'an unknown Darstellung, as the ring',
            { darstellung: 'spirale' },
            but('ziffern', 'datumsmuster', 'termineAnzahl', 'legendeZeigen'),
        ],
        [
            'the clock face: no sun, no appointments',
            { darstellung: 'zifferblatt' },
            but(
                'datumsmuster',
                'sonnenzeitenZeigen',
                'standortBreite',
                'standortLaenge',
                'termine',
                'termineAnzahl',
                'legendeZeigen',
            ),
        ],
        [
            'the Lichtphasen: no date, no sunrise and sunset, no appointments',
            { darstellung: 'lichtphasen', termine: 'calendar.0.data.json', datumsformat: 'muster' },
            but(
                'ziffern',
                'datumZeigen',
                'datumsformat',
                'datumsmuster',
                'sonnenzeitenZeigen',
                'termine',
                'termineAnzahl',
                'legendeZeigen',
            ),
        ],
        [
            'a bound Darstellung: everything',
            { darstellung: '{0_userdata.0.darstellung}' },
            but('datumsmuster', 'termineAnzahl', 'legendeZeigen'),
        ],
        [
            'the ring with appointments and an own pattern',
            { termine: 'calendar.0.data.json', datumsformat: 'muster' },
            but('ziffern'),
        ],
        [
            'the ring without the date',
            { datumZeigen: false, datumsformat: 'muster' },
            but('ziffern', 'datumsformat', 'datumsmuster', 'termineAnzahl', 'legendeZeigen'),
        ],
        [
            'the clock face with appointments and an own pattern',
            { darstellung: 'zifferblatt', termine: 'calendar.0.data.json', datumsformat: 'muster' },
            but('sonnenzeitenZeigen', 'standortBreite', 'standortLaenge', 'termine', 'termineAnzahl', 'legendeZeigen'),
        ],
    ])('shows each field by the tables: %s', (_case, data, shown) => {
        expect(shownOf(data)).toEqual(shown);
    });

    it('says nothing of the Standort or the appointment source with the clock face', () => {
        const data = { darstellung: 'zifferblatt', termine: 'calendar.0.data.json' };
        const told = (GROUPS as unknown as Group[])
            .filter(({ name }) => name === 'sun' || name === 'events')
            .flatMap(({ fields }) => fields.map(({ name }) => name))
            .filter(name => shows(data, name));

        expect(told).toEqual([]);
    });
});

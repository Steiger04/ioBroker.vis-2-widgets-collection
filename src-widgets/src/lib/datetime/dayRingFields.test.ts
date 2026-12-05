/**
 * The fields of the Tagesring: its defaults in one list against the field definitions, a field with a default in
 * every group, and the groups in the order of the family.
 *
 * @module lib/datetime/dayRingFields.test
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

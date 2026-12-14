/**
 * The family fields of the clock: each type puts together those that act in it.
 *
 * @module widgets/families/datetime/shared/clockFields.test
 */
import { describe, expect, it } from 'vitest';

import { blinkFields, clockSourceFields, hoursField, secondsField, zoneFields } from './clockFields';
import { dateFields, weekAndMoonFields } from './dateFields';

interface Field {
    name: string;
    hidden?: (data: Record<string, unknown>) => boolean;
    tooltip?: string;
}

const namesOf = (fields: readonly unknown[]): string[] => (fields as Field[]).map(({ name }) => name);

describe('the family fields of the clock', () => {
    it('come one by one, each with its note', () => {
        expect(namesOf([secondsField(), hoursField()])).toEqual(['sekundenZeigen', 'stundenformat']);
        expect(namesOf(zoneFields())).toEqual(['zeitzone', 'hinweis:zeitzone']);
        expect(namesOf(clockSourceFields())).toEqual(['zeitquelle', 'hinweis:zeitquelle']);
    });

    it('ask for the tempo only of a colon that blinks or may blink', () => {
        const [blinks, tempo] = blinkFields() as Field[];

        expect(namesOf([blinks, tempo])).toEqual(['doppelpunktBlinken', 'blinktempo']);
        expect(blinks.hidden).toBeUndefined();
        expect(
            [{}, { doppelpunktBlinken: false }, { doppelpunktBlinken: '' }].map(data => tempo.hidden?.(data)),
        ).toEqual([true, true, true]);
        expect(
            [{ doppelpunktBlinken: true }, { doppelpunktBlinken: '{a.b}' }].map(data => tempo.hidden?.(data)),
        ).toEqual([false, false]);
    });

    it('give the date without the calendar week and the moon, which come apart', () => {
        expect(namesOf(dateFields())).toEqual([
            'datumZeigen',
            'datumsformat',
            'datumsmuster',
            'datumsmuster:bausteine',
        ]);
        expect(namesOf(weekAndMoonFields())).toEqual(['kalenderwocheZeigen', 'mondZeigen']);
    });

    it('take what hides them or explains them in a type', () => {
        const hours = hoursField({ hidden: data => data.unterzeileZeigen === false }) as Field;
        const [zone] = zoneFields({ tooltip: 'datetime_weltzeit_zeitzone_tooltip' }) as Field[];

        expect(hours.hidden?.({ unterzeileZeigen: false })).toBe(true);
        expect(hours.hidden?.({})).toBe(false);
        expect(zone.tooltip).toBe('datetime_weltzeit_zeitzone_tooltip');
        expect((hoursField() as Field).hidden).toBeUndefined();
        expect((zoneFields()[0] as Field).tooltip).toBeUndefined();
    });
});

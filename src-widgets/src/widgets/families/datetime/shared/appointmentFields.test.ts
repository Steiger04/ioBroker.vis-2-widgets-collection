/**
 * The panel group „Termine und Feiertag“.
 *
 * @module widgets/families/datetime/shared/appointmentFields.test
 */
import { describe, expect, it } from 'vitest';

import { appointmentFields } from './appointmentFields';

/** A field as vis-2 reads it. */
interface Field {
    name: string;
    type?: string;
    default?: unknown;
    hidden?: (data: object) => boolean;
}

const FIELDS = appointmentFields() as unknown as Field[];
const fieldOf = (name: string): Field => FIELDS.find(field => field.name === name) as Field;
const list = fieldOf('termine');
const count = fieldOf('termineAnzahl');

describe('the list of appointments', () => {
    it('is chosen by the user, never by default', () => {
        expect(list.type).toBe('id');
        expect(list.default).toBeUndefined();
    });

    it('comes with a number by default: without any the host folds the group and drops its fields', () => {
        expect(count.default).toBe(3);
    });

    it.each([
        [undefined, false],
        ['', false],
        ['ical.0.data.table', true],
        ['{calendar.id}', true],
    ])('%s offers how many are shown: %s', (termine, shown) => {
        expect(count.hidden?.({ termine })).toBe(!shown);
    });
});

/**
 * The panel group „Termine und Feiertag“.
 *
 * @module lib/datetime/appointmentFields.test
 */
import { describe, expect, it } from 'vitest';

import { appointmentFields } from './appointmentFields';

/** A field as vis-2 reads it. */
interface Field {
    name: string;
    default?: unknown;
    hidden?: (data: object) => boolean;
}

const [list, count] = appointmentFields() as unknown as Field[];

describe('the list of appointments', () => {
    it('is chosen by the user, never by default', () => {
        expect(list).toMatchObject({ name: 'termine', type: 'id' });
        expect(list.default).toBeUndefined();
    });

    it('comes with a number by default: without any the host folds the group and drops its fields', () => {
        expect(count).toMatchObject({ name: 'termineAnzahl', default: 3 });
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

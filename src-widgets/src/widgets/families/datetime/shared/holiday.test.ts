/**
 * The next Feiertag from what feiertage writes.
 *
 * @module widgets/families/datetime/shared/holiday.test
 */
import { describe, expect, it } from 'vitest';

import { readHolidayDate } from './holiday';

const NEW_YEAR = Date.UTC(2027, 0, 1) / 86_400_000;

describe('the date of a holiday', () => {
    it.each(['01.01.2027', '2027.01.01', '01/01/2027', '2027-01-01'])('is read from %s', text => {
        expect(readHolidayDate(text)).toBe(NEW_YEAR);
    });

    it('keeps day and month apart', () => {
        const days = ['05.01.2027', '2027.01.05', '01/05/2027', '2027-01-05'].map(readHolidayDate);
        expect(days).toEqual(Array(4).fill(NEW_YEAR + 4));
    });

    it.each([undefined, null, '', 'tomorrow', '01-01-2027', '01.01.', '99.99.2027', 1_798_761_600_000])(
        'is not read from %s',
        value => {
            expect(readHolidayDate(value)).toBeUndefined();
        },
    );
});

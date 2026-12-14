/**
 * The stored forms of the Stellwerte (ADR-0133, ADR-0137, ADR-0132, ADR-0136): what a Stellwert writes in its form,
 * when a form fits the data point, and that every written value reads back unchanged.
 *
 * @module widgets/families/datetime/shared/stellwertForms.test
 */
import { describe, expect, it } from 'vitest';

import { fitsDataPoint, writtenValue } from './stellwertForms';
import { readActive, readCalendarDay, readMoment, readTimeOfDay } from './valueForms';
import { readWeekdays } from './weekdays';

/** 06:30 in ms after midnight. */
const SIX_THIRTY = (6 * 60 + 30) * 60_000;

describe('a Tageszeit written in its form', () => {
    it.each<[string, string, unknown]>([
        ['HH:mm', 'string', '06:30'],
        ['HH:mm:ss', 'string', '06:30:00'],
        ['HH.mm', 'string', '06.30'],
        ['minuten', 'number', 390],
    ])('writes 06:30 under %s', (form, type, written) => {
        expect(writtenValue({ kind: 'tageszeit', time: SIX_THIRTY }, { form, type })).toBe(written);
    });

    it('writes whole minutes: seconds that were set write as 00', () => {
        expect(
            writtenValue({ kind: 'tageszeit', time: SIX_THIRTY + 15_000 }, { form: 'HH:mm:ss', type: 'string' }),
        ).toBe('06:30:00');
        expect(
            writtenValue({ kind: 'tageszeit', time: SIX_THIRTY + 15_000 }, { form: 'minuten', type: 'number' }),
        ).toBe(390);
    });

    it.each<[string, string, unknown]>([
        ['HH:mm', 'mixed', '06:30'],
        ['minuten', 'mixed', 390],
    ])('writes %s into a mixed state', (form, type, written) => {
        expect(writtenValue({ kind: 'tageszeit', time: SIX_THIRTY }, { form, type })).toBe(written);
    });

    it.each<[string, string]>([
        ['HH:mm', 'number'],
        ['minuten', 'string'],
        ['HH:mm', 'boolean'],
        ['HH:mm', 'array'],
        ['HH:mm', 'json'],
        ['minuten', 'object'],
    ])('writes nothing where the form %s does not fit a %s state', (form, type) => {
        expect(writtenValue({ kind: 'tageszeit', time: SIX_THIRTY }, { form, type })).toBeUndefined();
    });

    it('writes nothing a conversion on the way would change: a pattern text that reads as a number into mixed', () => {
        expect(writtenValue({ kind: 'tageszeit', time: SIX_THIRTY }, { form: 'HHmm', type: 'string' })).toBe('0630');
        expect(writtenValue({ kind: 'tageszeit', time: SIX_THIRTY }, { form: 'HHmm', type: 'mixed' })).toBeUndefined();
        // 06.30 would arrive as the number 6.3.
        expect(writtenValue({ kind: 'tageszeit', time: SIX_THIRTY }, { form: 'HH.mm', type: 'mixed' })).toBeUndefined();
    });

    it.each<[string]>([['YYYY-MM-DD'], ['HH'], ['tag'], ['iso'], ['']])(
        'writes nothing in the form %j, no Tageszeit form',
        form => {
            expect(writtenValue({ kind: 'tageszeit', time: SIX_THIRTY }, { form, type: 'string' })).toBeUndefined();
        },
    );

    it('writes nothing outside a day', () => {
        expect(
            writtenValue({ kind: 'tageszeit', time: 86_400_000 }, { form: 'minuten', type: 'number' }),
        ).toBeUndefined();
        expect(writtenValue({ kind: 'tageszeit', time: -60_000 }, { form: 'HH:mm', type: 'string' })).toBeUndefined();
    });
});

/** A calendar day, counted from 1 January 1970. */
const dayOf = (iso: string): number => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

describe('a Kalendertag written in its form', () => {
    it.each<[string, string]>([
        ['YYYY-MM-DD', '2026-12-25'],
        ['DD.MM.YYYY', '25.12.2026'],
    ])('writes 25 December under %s as its digits, without a zone', (form, written) => {
        const value = writtenValue({ kind: 'kalendertag', day: dayOf('2026-12-25') }, { form, type: 'string' });

        expect(value).toBe(written);
        expect(readCalendarDay(value, form)).toEqual({ kind: 'day', day: dayOf('2026-12-25') });
    });

    it('writes 25 December in Berlin as tag: the midnight it starts with there, 24 December 23:00 UTC', () => {
        const value = writtenValue(
            { kind: 'kalendertag', day: dayOf('2026-12-25') },
            { form: 'tag', type: 'number', zone: 'Europe/Berlin' },
        );

        expect(value).toBe(Date.parse('2026-12-24T23:00:00Z'));
        expect(readCalendarDay(value, 'tag')).toEqual({ kind: 'day', day: dayOf('2026-12-25') });
    });

    it.each<[string]>([['Europe/Berlin'], ['UTC'], ['Pacific/Auckland'], ['Pacific/Honolulu']])(
        'reads the tag it wrote in %s back as the same day',
        zone => {
            for (const iso of ['2026-12-25', '2026-03-29', '2026-10-25', '2026-04-05', '2026-09-27']) {
                const value = writtenValue(
                    { kind: 'kalendertag', day: dayOf(iso) },
                    { form: 'tag', type: 'number', zone },
                );
                expect(readCalendarDay(value, 'tag')).toEqual({ kind: 'day', day: dayOf(iso) });
            }
        },
    );

    it('writes the start of the day as tag where the clocks skip midnight', () => {
        // Santiago springs forward at midnight on 6 September 2026: the day starts at 01:00 (UTC−3).
        expect(
            writtenValue(
                { kind: 'kalendertag', day: dayOf('2026-09-06') },
                { form: 'tag', type: 'number', zone: 'America/Santiago' },
            ),
        ).toBe(Date.parse('2026-09-06T04:00:00Z'));
    });

    it('writes no tag without a known zone; a pattern needs none', () => {
        expect(
            writtenValue({ kind: 'kalendertag', day: dayOf('2026-12-25') }, { form: 'tag', type: 'number' }),
        ).toBeUndefined();
        expect(
            writtenValue({ kind: 'kalendertag', day: dayOf('2026-12-25') }, { form: 'YYYY-MM-DD', type: 'string' }),
        ).toBe('2026-12-25');
    });

    it('writes and reads back the leap day of 2028: 2028-02-29, and tag on 28 February 23:00 UTC in Berlin', () => {
        const day = dayOf('2028-02-29');
        const text = writtenValue({ kind: 'kalendertag', day }, { form: 'YYYY-MM-DD', type: 'string' });
        const tag = writtenValue({ kind: 'kalendertag', day }, { form: 'tag', type: 'number', zone: 'Europe/Berlin' });

        expect(text).toBe('2028-02-29');
        expect(tag).toBe(Date.parse('2028-02-28T23:00:00Z'));
        expect(readCalendarDay(text, 'YYYY-MM-DD')).toEqual({ kind: 'day', day });
        expect(readCalendarDay(tag, 'tag')).toEqual({ kind: 'day', day });
    });

    it.each<[string, string]>([
        ['YYYY-MM-DD', 'number'],
        ['tag', 'string'],
        ['tag', 'boolean'],
        ['YYYY-MM-DD', 'json'],
    ])('writes nothing where the form %s does not fit a %s state', (form, type) => {
        expect(
            writtenValue({ kind: 'kalendertag', day: dayOf('2026-12-25') }, { form, type, zone: 'Europe/Berlin' }),
        ).toBeUndefined();
    });

    it.each<[string]>([['HH:mm'], ['YYYY-MM-DD HH:mm'], ['YYYY-MM'], ['iso'], ['timestamp'], ['minuten']])(
        'writes nothing in the form %j, no Kalendertag form',
        form => {
            expect(
                writtenValue({ kind: 'kalendertag', day: dayOf('2026-12-25') }, { form, type: 'mixed', zone: 'UTC' }),
            ).toBeUndefined();
        },
    );

    it('writes nothing a conversion on the way would change: YYYYMMDD into mixed', () => {
        expect(
            writtenValue({ kind: 'kalendertag', day: dayOf('2026-12-25') }, { form: 'YYYYMMDD', type: 'mixed' }),
        ).toBeUndefined();
    });
});

describe('a Zeitpunkt written in its form', () => {
    /** Fr. 4. 9. 2026, 14:05:42.123 Berlin. */
    const AT = Date.parse('2026-09-04T12:05:42.123Z');
    const WHOLE = Date.parse('2026-09-04T12:05:00Z');

    it.each<[string, string, unknown]>([
        ['timestamp', 'number', WHOLE],
        ['iso', 'string', '2026-09-04T12:05:00.000Z'],
        ['YYYY-MM-DD HH:mm', 'string', '2026-09-04 14:05'],
        ['DD.MM.YYYY HH:mm:ss', 'string', '04.09.2026 14:05:00'],
    ])('writes the moment in whole minutes under %s, on the clock of the widget zone', (form, type, written) => {
        const value = writtenValue({ kind: 'zeitpunkt', at: AT }, { form, type, zone: 'Europe/Berlin' });

        expect(value).toBe(written);
        expect(readMoment(value, form, 'Europe/Berlin')).toEqual({ kind: 'moment', at: WHOLE });
    });

    it('writes a pattern on the clock of the widget zone, not of the device', () => {
        expect(
            writtenValue(
                { kind: 'zeitpunkt', at: AT },
                { form: 'YYYY-MM-DD HH:mm', type: 'string', zone: 'Pacific/Auckland' },
            ),
        ).toBe('2026-09-05 00:05');
    });

    it('writes no Zeitpunkt without a known zone', () => {
        for (const form of ['timestamp', 'iso', 'YYYY-MM-DD HH:mm']) {
            expect(writtenValue({ kind: 'zeitpunkt', at: AT }, { form, type: 'mixed' })).toBeUndefined();
        }
    });

    it('writes the clock digits in the hour the clocks show twice; they read back as the earlier one', () => {
        // 25. 10. 2026: 02:30 Berlin is 00:30 UTC (summer time) and 01:30 UTC (winter time).
        const earlier = Date.parse('2026-10-25T00:30:00Z');
        const later = Date.parse('2026-10-25T01:30:00Z');
        const target = { form: 'YYYY-MM-DD HH:mm', type: 'string', zone: 'Europe/Berlin' };

        expect(writtenValue({ kind: 'zeitpunkt', at: earlier }, target)).toBe('2026-10-25 02:30');
        expect(writtenValue({ kind: 'zeitpunkt', at: later }, target)).toBe('2026-10-25 02:30');
        expect(readMoment('2026-10-25 02:30', target.form, target.zone)).toEqual({ kind: 'moment', at: earlier });
        // timestamp and iso keep which one.
        const iso = writtenValue({ kind: 'zeitpunkt', at: later }, { ...target, form: 'iso' });
        expect(readMoment(iso, 'iso', target.zone)).toEqual({ kind: 'moment', at: later });
    });

    it.each<[string, string]>([
        ['timestamp', 'string'],
        ['iso', 'number'],
        ['YYYY-MM-DD HH:mm', 'number'],
        ['iso', 'boolean'],
        ['timestamp', 'array'],
    ])('writes nothing where the form %s does not fit a %s state', (form, type) => {
        expect(writtenValue({ kind: 'zeitpunkt', at: AT }, { form, type, zone: 'UTC' })).toBeUndefined();
    });

    it.each<[string]>([['HH:mm'], ['YYYY-MM-DD'], ['tag'], ['minuten'], ['YYYY-MM-DD HH']])(
        'writes nothing in the form %j, no Zeitpunkt form',
        form => {
            expect(writtenValue({ kind: 'zeitpunkt', at: AT }, { form, type: 'mixed', zone: 'UTC' })).toBeUndefined();
        },
    );
});

describe('Aktiv written as a truth value', () => {
    it.each<[boolean, string]>([
        [true, 'boolean'],
        [false, 'boolean'],
        [true, 'mixed'],
        [false, 'mixed'],
    ])('writes %s into a %s state and reads it back', (on, type) => {
        const value = writtenValue({ kind: 'aktiv', on }, { type });

        expect(value).toBe(on);
        expect(readActive(value)).toEqual({ kind: 'aktiv', on });
    });

    it.each<[string]>([['number'], ['string'], ['json'], ['array']])('writes nothing into a %s state', type => {
        expect(writtenValue({ kind: 'aktiv', on: true }, { type })).toBeUndefined();
    });

    it.each<[unknown, unknown]>([
        [true, { kind: 'aktiv', on: true }],
        ['false', { kind: 'aktiv', on: false }],
        ['true', { kind: 'aktiv', on: true }],
        [null, { kind: 'leer' }],
        ['', { kind: 'leer' }],
        ['undefined', { kind: 'leer' }],
        [1, undefined],
        ['an', undefined],
        ['TRUE', undefined],
    ])('reads %j as %j', (value, read) => {
        expect(readActive(value)).toEqual(read);
    });
});

describe('Wochentage written as a JSON list', () => {
    it.each<[string]>([['string'], ['json'], ['array'], ['mixed']])('writes them ascending into a %s state', type => {
        const value = writtenValue({ kind: 'wochentage', days: [5, 1, 3, 1] }, { type });

        expect(value).toBe('[1,3,5]');
        expect(readWeekdays(value)).toEqual({ kind: 'days', days: [1, 3, 5] });
    });

    it('writes [] once the last day is taken off', () => {
        expect(writtenValue({ kind: 'wochentage', days: [] }, { type: 'string' })).toBe('[]');
    });

    it.each<[string]>([['number'], ['boolean']])('writes nothing into a %s state', type => {
        expect(writtenValue({ kind: 'wochentage', days: [1] }, { type })).toBeUndefined();
    });
});

describe('Wochentage written in the form kuerzel (ADR-0132 Nachtrag 2026-12-11)', () => {
    it.each<[string]>([['string'], ['mixed']])('writes the codes into a %s state, read back unchanged', type => {
        const value = writtenValue({ kind: 'wochentage', days: [5, 1, 3, 1] }, { form: 'kuerzel', type });

        expect(value).toBe('MO,WE,FR');
        expect(readWeekdays(value, 'kuerzel')).toEqual({ kind: 'days', days: [1, 3, 5] });
    });

    it("writes '' once the last day is taken off", () => {
        expect(writtenValue({ kind: 'wochentage', days: [] }, { form: 'kuerzel', type: 'string' })).toBe('');
    });

    it.each<[string]>([['json'], ['array'], ['number'], ['boolean']])('writes nothing into a %s state', type => {
        expect(writtenValue({ kind: 'wochentage', days: [1] }, { form: 'kuerzel', type })).toBeUndefined();
    });

    it('writes the list in the form liste and without a form, nothing in a form this version does not know', () => {
        expect(writtenValue({ kind: 'wochentage', days: [1] }, { form: 'liste', type: 'array' })).toBe('[1]');
        expect(writtenValue({ kind: 'wochentage', days: [1] }, { type: 'string' })).toBe('[1]');
        expect(writtenValue({ kind: 'wochentage', days: [1] }, { form: 'bitmaske', type: 'string' })).toBeUndefined();
    });
});

describe('a Tageszeit reads back as written', () => {
    it.each<[string, string]>([
        ['HH:mm', 'string'],
        ['HH:mm:ss', 'string'],
        ['minuten', 'number'],
        ['HH.mm', 'string'],
        ['HH:mm', 'mixed'],
    ])('under %s, from midnight to 23:59', (form, type) => {
        for (const minutes of [0, 1, 390, 720, 1439]) {
            const value = writtenValue({ kind: 'tageszeit', time: minutes * 60_000 }, { form, type });
            expect(readTimeOfDay(value, form)).toEqual({ kind: 'timeOfDay', time: minutes * 60_000 });
        }
    });
});

describe('whether a form fits its data point', () => {
    it.each<[Parameters<typeof fitsDataPoint>[0], string | undefined, string, boolean]>([
        ['tageszeit', 'HH:mm', 'string', true],
        ['tageszeit', 'HH:mm', 'mixed', true],
        ['tageszeit', 'HH:mm', 'number', false],
        ['tageszeit', 'minuten', 'number', true],
        ['tageszeit', 'minuten', 'mixed', true],
        ['tageszeit', 'minuten', 'string', false],
        ['tageszeit', 'HH:mm', 'boolean', false],
        ['tageszeit', 'HH', 'string', false],
        ['tageszeit', 'YYYY-MM-DD', 'string', false],
        ['kalendertag', 'tag', 'number', true],
        ['kalendertag', 'tag', 'string', false],
        ['kalendertag', 'DD.MM.YYYY', 'string', true],
        ['kalendertag', 'YYYY-MM-DD', 'object', false],
        ['kalendertag', 'iso', 'string', false],
        ['zeitpunkt', 'timestamp', 'number', true],
        ['zeitpunkt', 'iso', 'string', true],
        ['zeitpunkt', 'iso', 'number', false],
        ['zeitpunkt', 'YYYY-MM-DD HH:mm', 'mixed', true],
        ['zeitpunkt', 'YYYY-MM-DD', 'string', false],
        ['zeitpunkt', 'iso', 'json', false],
        ['zeitpunkt', undefined, 'number', false],
        ['wochentage', undefined, 'string', true],
        ['wochentage', undefined, 'json', true],
        ['wochentage', undefined, 'array', true],
        ['wochentage', undefined, 'mixed', true],
        ['wochentage', undefined, 'number', false],
        ['wochentage', 'liste', 'array', true],
        ['wochentage', 'kuerzel', 'string', true],
        ['wochentage', 'kuerzel', 'mixed', true],
        ['wochentage', 'kuerzel', 'json', false],
        ['wochentage', 'kuerzel', 'array', false],
        ['wochentage', 'bitmaske', 'string', false],
        ['aktiv', undefined, 'boolean', true],
        ['aktiv', undefined, 'mixed', true],
        ['aktiv', undefined, 'number', false],
        ['aktiv', undefined, 'string', false],
    ])('%s in %j on a %s state: %s', (kind, form, type, fits) => {
        expect(fitsDataPoint(kind, form, type)).toBe(fits);
    });

    it('does not count a type that is not known yet against a form', () => {
        expect(fitsDataPoint('tageszeit', 'HH:mm', undefined)).toBe(true);
        expect(fitsDataPoint('aktiv', undefined, undefined)).toBe(true);
        expect(fitsDataPoint('tageszeit', 'YYYY', undefined)).toBe(false);
    });
});

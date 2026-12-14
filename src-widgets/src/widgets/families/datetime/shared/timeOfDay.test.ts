/**
 * How the family writes a time of day: the Stundenformat in the eleven languages (ADR-0129).
 *
 * @module widgets/families/datetime/shared/timeOfDay.test
 */
import { describe, expect, it } from 'vitest';

import { formatTimeOfDay, timeOfDayParts, type TimeOfDayFormat } from './timeOfDay';

/** Times of 4 September 2026 in Berlin. */
const MIDNIGHT = Date.parse('2026-09-03T22:00:00Z');
const FIVE_PAST_MIDNIGHT = Date.parse('2026-09-03T22:05:00Z');
const NOON = Date.parse('2026-09-04T10:00:00Z');
const EVENING = Date.parse('2026-09-04T19:05:09Z');

/** The four times as a format writes them, its narrow and fixed spaces read as plain ones. */
const written = (format: Partial<TimeOfDayFormat>): string[] =>
    [MIDNIGHT, FIVE_PAST_MIDNIGHT, NOON, EVENING].map(at =>
        formatTimeOfDay(at, { lang: 'de', hours: undefined, zone: 'Europe/Berlin', ...format }).replace(/\s/g, ' '),
    );

const WITH_24_HOURS = ['00:00', '00:05', '12:00', '21:05'];

const WITH_12_HOURS = {
    en: ['12:00 AM', '12:05 AM', '12:00 PM', '9:05 PM'],
    de: ['12:00 AM', '12:05 AM', '12:00 PM', '9:05 PM'],
    ru: ['12:00 AM', '12:05 AM', '12:00 PM', '9:05 PM'],
    pt: ['12:00 AM', '12:05 AM', '12:00 PM', '9:05 PM'],
    nl: ['12:00 a.m.', '12:05 a.m.', '12:00 p.m.', '9:05 p.m.'],
    fr: ['12:00 AM', '12:05 AM', '12:00 PM', '9:05 PM'],
    it: ['12:00 AM', '12:05 AM', '12:00 PM', '9:05 PM'],
    es: ['12:00 a. m.', '12:05 a. m.', '12:00 p. m.', '9:05 p. m.'],
    pl: ['12:00 AM', '12:05 AM', '12:00 PM', '9:05 PM'],
    uk: ['12:00 дп', '12:05 дп', '12:00 пп', '9:05 пп'],
    'zh-cn': ['上午12:00', '上午12:05', '下午12:00', '下午9:05'],
};

describe.each(Object.entries(WITH_12_HOURS))('a time of day in %s', (lang, with12Hours) => {
    it('has 24 hours in two digits', () => {
        expect(written({ lang, hours: 'h24' })).toEqual(WITH_24_HOURS);
    });

    it('has 12 hours without a leading zero, AM and PM as the language says', () => {
        expect(written({ lang, hours: 'h12' })).toEqual(with12Hours);
    });

    it('follows the language unless the widget says otherwise: 12 hours in English alone', () => {
        const expected = lang === 'en' ? with12Hours : WITH_24_HOURS;

        expect(written({ lang, hours: 'sprache' })).toEqual(expected);
        expect(written({ lang, hours: undefined })).toEqual(expected);
        expect(written({ lang, hours: 'h25' })).toEqual(expected);
    });
});

describe('a time of day', () => {
    it('is the one of its zone', () => {
        expect(written({ zone: 'America/New_York' })).toEqual(['18:00', '18:05', '06:00', '15:05']);
    });
});

describe('the parts of a time of day, for a clock that draws each in its own size', () => {
    const partsIn = (lang: string, hours?: string): unknown =>
        timeOfDayParts(EVENING, { lang, hours, zone: 'Europe/Berlin' });

    it('are the time, its seconds and, with 12 hours, AM or PM where the language has it', () => {
        expect(partsIn('de')).toEqual({ time: '21:05', seconds: '09' });
        expect(partsIn('en')).toEqual({ time: '9:05', seconds: '09', period: 'PM' });
        expect(partsIn('es', 'h12')).toEqual({
            time: '9:05',
            seconds: '09',
            period: expect.stringMatching(/^p\.\sm\.$/),
        });
        expect(partsIn('zh-cn', 'h12')).toEqual({ time: '9:05', seconds: '09', period: '下午', periodFirst: true });
    });
});

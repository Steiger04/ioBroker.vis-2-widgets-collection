/**
 * How the family writes a date: the five Datumsformate, in eleven languages (ADR-0128).
 *
 * @module lib/datetime/dateFormat.test
 */
import { describe, expect, it } from 'vitest';

import { formatDate, hasShortForm, longestDate, type DateFormat } from './dateFormat';

/** A calendar day. */
const dayOf = (date: string): number => Date.parse(date) / 86_400_000;

/** Friday. */
const DAY = dayOf('2026-09-04');

const written = (format: Partial<DateFormat>, day = DAY): string =>
    formatDate(day, { lang: 'de', name: undefined, ...format }).replace(/\s/g, ' ');

describe('a date', () => {
    it.each([
        ['lang', 'Freitag, 4. September', 'Friday, September 4'],
        ['langJahr', 'Freitag, 4. September 2026', 'Friday, September 4, 2026'],
        ['kurz', 'Fr., 4. Sept.', 'Fri, Sep 4'],
        ['system', '04.09.2026', '04.09.2026'],
        ['muster', '04.09.2026', '04.09.2026'],
        [undefined, 'Freitag, 4. September', 'Friday, September 4'],
    ])('in the format %s', (name, german, english) => {
        expect(written({ name })).toBe(german);
        expect(written({ name, lang: 'en' })).toBe(english);
    });
});

describe('a pattern', () => {
    const byPattern = (pattern: string, lang = 'de', day = DAY): string =>
        written({ name: 'muster', pattern, lang }, day);

    it.each([
        ['DD-MMM', '08-Sept'],
        ['D. MMMM YY', '8. September 26'],
        ['ddd D.M.', 'Di 8.9.'],
        ['dddd, DD.MM.YYYY', 'Dienstag, 08.09.2026'],
        ['dddD', 'Di8'],
        ['ddddDDMMMM', 'Dienstag08September'],
        // Text in brackets; what else is no token shows as typed.
        ['D [de] MMMM', '8 de September'],
        ['yyyy/Q DDD [offen', 'yyyy/Q DDD [offen'],
        ['  ', '08.09.2026'],
        ['', '08.09.2026'],
    ])('„%s“ reads „%s“', (pattern, text) => {
        expect(byPattern(pattern, 'de', dayOf('2026-09-08'))).toBe(text);
    });

    it('is the way for ioBroker’s own format, too', () => {
        expect(written({ name: 'system', system: 'MM/DD/YYYY' })).toBe('09/04/2026');
        expect(written({ name: 'system', system: 'YYYY.MM.DD', lang: 'en' })).toBe('2026.09.04');
        expect(written({ name: 'system', system: '' })).toBe('04.09.2026');
    });

    it('names the month as the language does beside a day, and alone without one', () => {
        expect(byPattern('D MMMM', 'ru')).toBe('4 сентября');
        expect(byPattern('MMMM YYYY', 'ru')).toBe('сентябрь 2026');
        expect(byPattern('D MMMM', 'pl')).toBe('4 września');
        expect(byPattern('MMMM', 'pl')).toBe('wrzesień');
        expect(byPattern('MMMM D', 'uk')).toBe('вересня 4');
        expect(byPattern('[D] MMMM', 'uk')).toBe('D вересень');
    });

    it('keeps the 月 of Chinese months', () => {
        expect(byPattern('MMMD', 'zh-cn')).toBe('9月4');
        expect(byPattern('MMMM D', 'zh-cn')).toBe('9月 4');
    });
});

describe('the short form', () => {
    it('shortens the names of the long formats and leaves nothing out', () => {
        expect(written({ name: 'lang', short: true })).toBe('Fr., 4. Sept.');
        expect(written({ name: 'langJahr', short: true })).toBe('Fr., 4. Sept. 2026');
        expect(written({ name: 'langJahr', short: true, lang: 'en' })).toBe('Fri, Sep 4, 2026');
    });

    it('does not exist for the others', () => {
        expect(['lang', 'langJahr', 'kurz', 'system', 'muster', undefined].filter(hasShortForm)).toEqual([
            'lang',
            'langJahr',
            undefined,
        ]);
    });
});

const LANGUAGES = ['en', 'de', 'ru', 'pt', 'nl', 'fr', 'it', 'es', 'pl', 'uk', 'zh-cn'];

const FORMATS: Partial<DateFormat>[] = [
    { name: 'lang' },
    { name: 'lang', short: true },
    { name: 'langJahr' },
    { name: 'langJahr', short: true },
    { name: 'kurz' },
    { name: 'system' },
    { name: 'muster', pattern: 'dddd D. MMMM YYYY [Uhr]' },
    { name: 'muster', pattern: 'ddd D/MMM' },
    { name: 'muster', pattern: 'MMMM M' },
];

/** Fonts of which each makes other letters and digits wide. */
const FONTS = [1, 2, 3, 4, 5].map(
    font =>
        (text: string): number =>
            [...text].reduce((sum, letter) => sum + 5 + (((letter.codePointAt(0) ?? 0) * font * 7919) % 11), 0),
);

describe.each(LANGUAGES)('in %s', lang => {
    /** Every day of 2026 and 2027. */
    const days = Array.from({ length: 730 }, (_day, index) => dayOf('2026-01-01') + index);

    it('a named format has a weekday, a month with a name and the day', () => {
        for (const format of FORMATS.slice(0, 5)) {
            for (const day of days) {
                const text = written({ ...format, lang }, day).replace(/20\d\d/, '');
                const date = new Date(day * 86_400_000).getUTCDate();
                expect(text).toMatch(lang === 'zh-cn' ? /\d+月\d+日(周|星期)./ : /^\D*\d+\D*$/);
                expect(text.match(/\d+/g)).toContain(String(date));
                expect(text.match(/\p{L}{2,}/gu)?.length).toBeGreaterThanOrEqual(lang === 'zh-cn' ? 1 : 2);
            }
        }
    });

    it.each(FORMATS)('no day is longer than the longest date of $name $short $pattern', format => {
        const longest = longestDate({ lang, name: undefined, ...format });
        for (const widthOf of FONTS) {
            const room = longest.reduce((sum, readings) => sum + Math.max(...readings.map(widthOf)), 0);
            const widest = Math.max(...days.map(day => widthOf(written({ ...format, lang }, day))));
            expect(widest).toBeLessThanOrEqual(room);
        }
    });
});

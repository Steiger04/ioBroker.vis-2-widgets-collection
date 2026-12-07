/**
 * The Wochentage (ADR-0132): read leniently — a real array, 7 as Sunday, repeats, any order —, written as a JSON text
 * ascending without repeats, 0 = Sunday; ordered by the Wochenbeginn of ioBroker's system settings, else of the
 * language; worded by a short text and the names of `Intl`.
 *
 * @module lib/datetime/weekdays.test
 */
import '../testing/hostWidgetClass';

import { de, enUS, es, fr, it as italian, nl, pl, pt, ru, uk, zhCN, type Locale } from 'date-fns/locale';
import { describe, expect, it } from 'vitest';

import { LANGUAGES, speak } from '../testing/hostLanguage';

import {
    readWeekdays,
    takesWeekdays,
    weekdayName,
    weekdaysText,
    weekOrder,
    weekStartOf,
    writeWeekdays,
} from './weekdays';

describe('reading Wochentage', () => {
    it('reads the stored JSON text, the empty list too', () => {
        expect(readWeekdays('[1,2,3,4,5]')).toEqual({ kind: 'days', days: [1, 2, 3, 4, 5] });
        expect(readWeekdays('[]')).toEqual({ kind: 'days', days: [] });
        expect(readWeekdays('[0,1,2,3,4,5,6]')).toEqual({ kind: 'days', days: [0, 1, 2, 3, 4, 5, 6] });
    });

    it('reads a real array, 7 as Sunday, repeats and any order, as the stored form', () => {
        expect(readWeekdays([0, 6])).toEqual({ kind: 'days', days: [0, 6] });
        expect(readWeekdays([])).toEqual({ kind: 'days', days: [] });
        expect(readWeekdays('[7,1,1]')).toEqual({ kind: 'days', days: [0, 1] });
        expect(readWeekdays(' [5, 3, 0, 7] ')).toEqual({ kind: 'days', days: [0, 3, 5] });
    });

    it('reads nothing else, never as daily: text, a number, entries that are no Wochentag', () => {
        for (const value of [
            'Mo-Fr',
            '1,2,3',
            31,
            '31',
            true,
            { 1: true },
            '[1.5]',
            '[8]',
            '[-1]',
            '["1"]',
            '[null]',
            '[',
        ]) {
            expect(readWeekdays(value)).toBeUndefined();
        }
    });

    it('reports nothing for null and the empty texts', () => {
        for (const value of [null, '', 'null', 'undefined']) {
            expect(readWeekdays(value)).toEqual({ kind: 'leer' });
        }
    });
});

describe('writing Wochentage', () => {
    it('writes a JSON text, ascending, without repeats, 0 = Sunday; the empty list too', () => {
        expect(writeWeekdays([5, 1, 3, 2, 4])).toBe('[1,2,3,4,5]');
        expect(writeWeekdays([6, 0, 6])).toBe('[0,6]');
        expect(writeWeekdays([])).toBe('[]');
    });

    it('writes into string, json, array and mixed states, never into a number state', () => {
        for (const type of ['string', 'json', 'array', 'mixed']) {
            expect(takesWeekdays(type)).toBe(true);
        }
        for (const type of ['number', 'boolean', 'object', 'file', undefined]) {
            expect(takesWeekdays(type)).toBe(false);
        }
    });
});

/** The date-fns locale of each vis-2 language, as the heating's pickers take it. */
const DATE_FNS: Readonly<Record<(typeof LANGUAGES)[number], Locale>> = {
    en: enUS,
    de,
    ru,
    pt,
    nl,
    fr,
    it: italian,
    es,
    pl,
    uk,
    'zh-cn': zhCN,
};

describe('the Wochenbeginn', () => {
    it('follows firstDayOfWeek of ioBroker’s system settings, whatever the language', () => {
        expect(weekStartOf({ firstDayOfWeek: 'sunday' }, 'de')).toBe(0);
        expect(weekStartOf({ firstDayOfWeek: 'monday' }, 'en')).toBe(1);
    });

    it('follows the language without one: en Sunday, de Monday', () => {
        expect(weekStartOf({}, 'en')).toBe(0);
        expect(weekStartOf({}, 'de')).toBe(1);
        expect(weekStartOf(undefined, 'en')).toBe(0);
        expect(weekStartOf({ firstDayOfWeek: 'saturday' }, 'de')).toBe(1);
        expect(weekStartOf({ firstDayOfWeek: 'toString' }, 'en')).toBe(0);
    });

    it.each(LANGUAGES)('in %s starts where the date-fns locale starts the week', lang => {
        expect(weekStartOf({}, lang)).toBe(DATE_FNS[lang].options?.weekStartsOn);
    });
});

describe('the order and the names of the Wochentage', () => {
    it('orders the seven days from the Wochenbeginn', () => {
        expect(weekOrder(1)).toEqual([1, 2, 3, 4, 5, 6, 0]);
        expect(weekOrder(0)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    });

    it('names a day short without a dot and long, as Intl does in the language', () => {
        expect(weekOrder(1).map(day => weekdayName(day, 'de', 'kurz'))).toEqual([
            'Mo',
            'Di',
            'Mi',
            'Do',
            'Fr',
            'Sa',
            'So',
        ]);
        expect(weekOrder(0).map(day => weekdayName(day, 'en', 'kurz'))).toEqual([
            'Sun',
            'Mon',
            'Tue',
            'Wed',
            'Thu',
            'Fri',
            'Sat',
        ]);
        expect(weekdayName(1, 'fr', 'kurz')).toBe('lun');
        expect(weekdayName(1, 'de', 'lang')).toBe('Montag');
        expect(weekdayName(0, 'en', 'lang')).toBe('Sunday');
    });
});

/** Monday and Sunday as the Wochenbeginn. */
const MONDAY = 1;
const SUNDAY = 0;

describe('the short text of the Wochentage (the words here are their keys)', () => {
    it.each([
        ['de', MONDAY],
        ['en', SUNDAY],
    ])('in %s names all seven, none and exactly the weekend by a word', (lang, start) => {
        expect(weekdaysText([0, 1, 2, 3, 4, 5, 6], lang, start)).toBe('datetime_wochentage_taeglich');
        expect(weekdaysText([], lang, start)).toBe('datetime_wochentage_keiner');
        expect(weekdaysText([6, 0], lang, start)).toBe('datetime_wochentage_wochenende');
    });

    it.each([
        // Days, Monday first in de, Sunday first in en.
        [[1, 2, 3, 4, 5], 'Mo–Fr', 'Mon–Fri'],
        [[1, 2, 3], 'Mo–Mi', 'Mon–Wed'],
        [[1, 2], 'Mo, Di', 'Mon, Tue'],
        [[1, 3, 5], 'Mo, Mi, Fr', 'Mon, Wed, Fri'],
        [[6], 'Sa', 'Sat'],
        [[0], 'So', 'Sun'],
        [[1, 2, 3, 4, 5, 6], 'Mo–Sa', 'Mon–Sat'],
        [[2, 3, 4, 6], 'Di–Do, Sa', 'Tue–Thu, Sat'],
        [[1, 2, 4, 5, 6], 'Mo, Di, Do–Sa', 'Mon, Tue, Thu–Sat'],
    ])('words %j by runs of three days or more as a span, else one by one: de %s, en %s', (days, inDe, inEn) => {
        expect(weekdaysText(days, 'de', MONDAY)).toBe(inDe);
        expect(weekdaysText(days, 'en', SUNDAY)).toBe(inEn);
    });

    it.each([
        // Days, Monday first, Sunday first: a run never jumps over the end of the week back to its start.
        [[0, 1, 2], 'Mo, Di, So', 'So–Di'],
        [[5, 6, 0], 'Fr–So', 'So, Fr, Sa'],
        [[0, 1, 2, 3, 4, 5], 'Mo–Fr, So', 'So–Fr'],
        [[6, 0, 1], 'Mo, Sa, So', 'So, Mo, Sa'],
        [[0, 1, 2, 3, 4, 6], 'Mo–Do, Sa, So', 'So–Do, Sa'],
    ])('orders %j from the Wochenbeginn: from Monday %s, from Sunday %s', (days, fromMonday, fromSunday) => {
        expect(weekdaysText(days, 'de', MONDAY)).toBe(fromMonday);
        expect(weekdaysText(days, 'de', SUNDAY)).toBe(fromSunday);
    });
});

describe('the short text in the words of the language', () => {
    it('says every day, no day and weekend in English', () => {
        speak('en');
        expect(weekdaysText([0, 1, 2, 3, 4, 5, 6], 'en', SUNDAY)).toBe('every day');
        expect(weekdaysText([], 'en', SUNDAY)).toBe('no day');
        expect(weekdaysText([0, 6], 'en', SUNDAY)).toBe('weekend');
    });
});
